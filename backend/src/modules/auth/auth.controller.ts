import crypto from "crypto";
import { Request, Response, NextFunction } from "express";
import {
  createEmailVerificationForUserService,
  getUserByEmailService,
  loginUserService,
  registerUserService,
  requestPasswordResetService,
  resetPasswordByTokenService,
  verifyEmailByTokenService,
  verifyEmailOtpService,
} from "./auth.service";
import { issueEmailOtp, issueEmailVerificationToken } from "./auth.tokens";
import { sendPasswordResetEmail, sendVerificationEmail } from "./auth.email";
import {
  SessionUser,
  clearSessionCookies,
  consumeAndVerifyOAuthState,
  getRequestSessionUser,
  issueOAuthStateCookie,
  setSessionCookie,
} from "./auth.session";
import { prisma } from "../../config/prisma";
import { toPreferredLanguage } from "./auth.validation";

export async function loginHandler(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, password } = req.body ?? {};

    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
      res.status(400).json({ success: false, error: "Email dan kata sandi wajib diisi." });
      return;
    }

    const result = await loginUserService(email, password);

    if (!result.success || !result.user) {
      res.status(result.status || 400).json({
        success: false,
        error: result.error,
        ...(result.needsVerification ? { needsVerification: true } : {}),
      });
      return;
    }

    setSessionCookie(res, result.user);

    res.json({
      success: true,
      user: result.user,
    });
  } catch (error) {
    next(error);
  }
}

function resolveRequestBaseUrl(req: Request): string {
  const configured = process.env.FRONTEND_APP_URL?.trim();
  if (process.env.NODE_ENV !== "production") {
    const origin = typeof req.headers.origin === "string" ? req.headers.origin.trim() : "";
    if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
      return origin;
    }
    const forwardedHost = typeof req.headers["x-forwarded-host"] === "string"
      ? req.headers["x-forwarded-host"].trim()
      : "";
    if (/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(forwardedHost)) {
      return `${req.protocol || "http"}://${forwardedHost}`;
    }
    const referer = typeof req.headers.referer === "string" ? req.headers.referer.trim() : "";
    if (referer) {
      try {
        const refOrigin = new URL(referer).origin;
        if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(refOrigin)) {
          return refOrigin;
        }
      } catch {
        // ignore invalid referer
      }
    }
    const host = typeof req.headers.host === "string" ? req.headers.host.trim() : "";
    if (/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host)) {
      return "http://localhost:5173";
    }
  }
  return configured || "http://localhost:5173";
}

export async function registerHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email, password, name, phone, preferredLanguage } = req.body ?? {};
    if (typeof email !== "string" || typeof password !== "string") {
      res.status(400).json({ success: false, error: "Email dan kata sandi wajib diisi." });
      return;
    }
    if (
      (name !== undefined && name !== null && typeof name !== "string") ||
      (phone !== undefined && phone !== null && typeof phone !== "string") ||
      (preferredLanguage !== undefined && preferredLanguage !== null && typeof preferredLanguage !== "string")
    ) {
      res.status(400).json({
        success: false,
        error: "Format nama, nomor telepon, dan bahasa harus berupa teks.",
      });
      return;
    }

    const result = await registerUserService(email, password, name, phone, preferredLanguage);
    if (!result.success || !result.user) {
      res.status(result.status || 400).json({
        success: false,
        error: result.error,
        ...(result.needsVerification ? { needsVerification: true } : {}),
      });
      return;
    }

    const baseUrl = resolveRequestBaseUrl(req);
    const token = issueEmailVerificationToken({ id: result.user.id, email: result.user.email });
    const otpCode = issueEmailOtp("verify_email", { id: result.user.id, email: result.user.email });
    const verificationUrl = `${baseUrl}/api/auth/verify-email?token=${encodeURIComponent(token)}`;
    const emailRes = await sendVerificationEmail({
      to: result.user.email,
      name: result.user.name,
      otpCode,
      verificationUrl,
    });

    const isProd = process.env.NODE_ENV === "production";
    res.status(201).json({
      success: true,
      email: result.user.email,
      deliveredViaResend: emailRes.delivered,
      notice: emailRes.notice,
      ...(!emailRes.delivered && !isProd ? { verificationLink: verificationUrl, otpCode } : {}),
    });
  } catch (error) {
    next(error);
  }
}

export async function verifyEmailHandler(req: Request, res: Response): Promise<void> {
  const token = typeof req.query.token === "string" ? req.query.token : "";
  const baseUrl = resolveRequestBaseUrl(req);

  if (!token) {
    res.redirect(`${baseUrl}/login?error=invalid_token`);
    return;
  }

  try {
    const result = await verifyEmailByTokenService(token);
    if (!result.ok) {
      res.redirect(`${baseUrl}/login?error=${result.reason}`);
      return;
    }
    res.redirect(`${baseUrl}/login?verified=true&email=${encodeURIComponent(result.email)}`);
  } catch {
    res.redirect(`${baseUrl}/login?error=invalid_token`);
  }
}

export async function resendVerificationHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email } = req.body ?? {};
    if (typeof email !== "string" || !email.trim()) {
      res.status(400).json({ success: false, error: "Alamat email wajib diisi." });
      return;
    }

    const result = await createEmailVerificationForUserService(email);
    if (!result.success) {
      res.status(result.status).json({ success: false, error: result.error });
      return;
    }

    const baseUrl = resolveRequestBaseUrl(req);
    const verificationUrl = `${baseUrl}/api/auth/verify-email?token=${encodeURIComponent(result.token)}`;
    const emailRes = await sendVerificationEmail({
      to: result.email,
      name: result.name,
      otpCode: result.otpCode,
      verificationUrl,
    });

    const isProd = process.env.NODE_ENV === "production";
    res.json({
      success: true,
      email: result.email,
      deliveredViaResend: emailRes.delivered,
      notice: emailRes.notice,
      ...(!emailRes.delivered && !isProd
        ? { verificationLink: verificationUrl, otpCode: result.otpCode }
        : {}),
    });
  } catch (error) {
    next(error);
  }
}

export async function verifyCodeHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email, code } = req.body ?? {};
    if (typeof email !== "string" || typeof code !== "string") {
      res.status(400).json({ success: false, error: "Email dan kode verifikasi wajib diisi." });
      return;
    }

    const result = await verifyEmailOtpService(email, code);
    if (!result.success) {
      res.status(result.status).json({ success: false, error: result.error });
      return;
    }

    res.json({ success: true, email: result.email, message: "Email berhasil diverifikasi." });
  } catch (error) {
    next(error);
  }
}

export async function forgotPasswordHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email } = req.body ?? {};
    if (typeof email !== "string" || !email.trim()) {
      res.status(400).json({ success: false, error: "Alamat email wajib diisi." });
      return;
    }

    const result = await requestPasswordResetService(email);
    if (!result.success) {
      res.status(result.status).json({
        success: false,
        error: result.error,
        notRegistered: result.notRegistered,
      });
      return;
    }

    const baseUrl = resolveRequestBaseUrl(req);
    const resetUrl = `${baseUrl}/reset-password?token=${encodeURIComponent(result.token)}&email=${encodeURIComponent(result.email)}`;
    const emailRes = await sendPasswordResetEmail({
      to: result.email,
      name: result.name,
      otpCode: result.otpCode,
      resetUrl,
    });

    const isProd = process.env.NODE_ENV === "production";
    res.json({
      success: true,
      email: result.email,
      deliveredViaResend: emailRes.delivered,
      notice: emailRes.notice,
      ...(!emailRes.delivered && !isProd ? { resetLink: resetUrl, otpCode: result.otpCode } : {}),
    });
  } catch (error) {
    next(error);
  }
}

export async function resetPasswordHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { token, code, email, newPassword } = req.body ?? {};
    if (typeof email !== "string" || typeof newPassword !== "string") {
      res.status(400).json({ success: false, error: "Parameter reset kata sandi tidak lengkap." });
      return;
    }

    const result = await resetPasswordByTokenService({
      token: typeof token === "string" ? token : undefined,
      code: typeof code === "string" ? code : undefined,
      email,
      newPassword,
    });
    if (!result.success) {
      res.status(result.status).json({ success: false, error: result.error });
      return;
    }

    res.json({ success: true, message: "Kata sandi berhasil diperbarui." });
  } catch (error) {
    next(error);
  }
}

export async function meHandler(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const sessionUser = getRequestSessionUser(req);
    if (!sessionUser) {
      res.json({ authenticated: false, user: null });
      return;
    }

    // Segarkan profil dari DB bila tersedia; tetap gunakan sesi bertanda tangan jika DB offline
    try {
      const dbUser = await getUserByEmailService(sessionUser.email);
      if (dbUser) {
        const now = new Date();
        const [activeSub, quotaUsed] = await Promise.all([
          prisma.subscription.findFirst({
            where: { user_id: dbUser.id, is_active: true, end_date: { gt: now } },
            orderBy: { end_date: "desc" },
          }),
          prisma.listing.count({
            where: {
              OR: [
                { owner_id: dbUser.id },
                { owner_email: { equals: dbUser.email.toLowerCase(), mode: "insensitive" } },
              ],
            },
          }),
        ]);
        res.json({
          authenticated: true,
          user: {
            id: dbUser.id,
            email: dbUser.email,
            name: dbUser.name || sessionUser.name,
            role: dbUser.role || sessionUser.role,
            phone: dbUser.phone ?? null,
            type: sessionUser.type,
            verified: dbUser.is_verified,
            preferredLanguage: toPreferredLanguage(dbUser.preferred_language),
            hasActiveSubscription: Boolean(activeSub),
            activePackage: activeSub?.package_name ?? null,
            quotaTotal: activeSub?.quota_total ?? 0,
            quotaUsed,
          },
        });
        return;
      }
    } catch {
      // Database sedang offline, gunakan klaim sesi terverifikasi
    }

    res.json({
      authenticated: true,
      user: sessionUser,
    });
  } catch (error) {
    next(error);
  }
}

export async function googleAuthHandler(_req: Request, res: Response): Promise<void> {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const frontendUrl = process.env.FRONTEND_APP_URL || "http://localhost:5173";
  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI || `${frontendUrl}/api/auth/google/callback`;

  if (!clientId || clientId.includes("your_google_client_id_here")) {
    res.status(400).json({
      success: false,
      error: "GOOGLE_CLIENT_ID belum dikonfigurasi di file .env backend.",
      redirectUri,
    });
    return;
  }

  const state = issueOAuthStateCookie(res);

  const scope = encodeURIComponent("openid email profile");
  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(
    clientId
  )}&redirect_uri=${encodeURIComponent(
    redirectUri
  )}&response_type=code&scope=${scope}&state=${encodeURIComponent(
    state
  )}&access_type=offline&prompt=consent`;

  res.redirect(authUrl);
}

export async function googleCallbackHandler(req: Request, res: Response): Promise<void> {
  const { code, error, state } = req.query;
  const frontendUrl = process.env.FRONTEND_APP_URL || "http://localhost:5173";

  if (!consumeAndVerifyOAuthState(req, res, state)) {
    res.redirect(`${frontendUrl}/login?error=invalid_state`);
    return;
  }

  if (error || !code) {
    res.redirect(`${frontendUrl}/login?error=${encodeURIComponent(String(error || "no_code"))}`);
    return;
  }

  const clientId = process.env.GOOGLE_CLIENT_ID || "";
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET || "";
  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI || `${frontendUrl}/api/auth/google/callback`;

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code: String(code),
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = (await tokenRes.json()) as { error?: string; access_token?: string };

    if (tokenData?.error || !tokenData?.access_token) {
      console.error("[GoogleAuth] Token exchange error:", tokenData?.error);
      res.redirect(`${frontendUrl}/login?error=token_failed`);
      return;
    }

    const userRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const userData = (await userRes.json()) as { email?: string; name?: string };
    const cleanEmail =
      typeof userData?.email === "string" ? userData.email.toLowerCase().trim() : "";

    if (!cleanEmail) {
      res.redirect(`${frontendUrl}/login?error=invalid_email`);
      return;
    }

    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    let userId = `usr_${crypto.createHash("sha256").update(cleanEmail).digest("hex").slice(0, 16)}`;
    let userRole = adminEmail && cleanEmail === adminEmail ? "SUPER_ADMIN" : "USER";
    let userName = userData.name || cleanEmail.split("@")[0];
    let preferredLanguage = toPreferredLanguage(undefined);

    try {
      const dbUser = await prisma.user.upsert({
        where: { email: cleanEmail },
        update: {
          name: userName,
          is_verified: true,
        },
        create: {
          email: cleanEmail,
          name: userName,
          role: userRole,
          is_verified: true,
        },
      });
      userId = dbUser.id;
      userRole = dbUser.role;
      userName = dbUser.name || userName;
      preferredLanguage = toPreferredLanguage(dbUser.preferred_language);
    } catch {
      console.warn("[GoogleAuth] Database sedang tidak dapat dijangkau, melanjutkan dengan sesi terverifikasi.");
    }

    const sessionUser: SessionUser = {
      id: userId,
      email: cleanEmail,
      name: userName,
      role: userRole,
      type: "google",
      verified: true,
      phone: null,
      preferredLanguage,
    };

    setSessionCookie(res, sessionUser);
    res.redirect(`${frontendUrl}/?auth=google_success`);
  } catch (err) {
    console.error("[GoogleAuth] Callback error:", err);
    res.redirect(`${frontendUrl}/login?error=google_auth_failed`);
  }
}

export async function logoutHandler(_req: Request, res: Response): Promise<void> {
  clearSessionCookies(res);
  res.json({ success: true, message: "Berhasil logout." });
}
