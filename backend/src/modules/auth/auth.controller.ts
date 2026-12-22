import crypto from "crypto";
import { Request, Response, NextFunction } from "express";
import {
  getUserByEmailService,
  loginUserService,
  registerUserService,
} from "./auth.service";
import {
  OAUTH_STATE_COOKIE_NAME,
  SessionUser,
  clearSessionCookies,
  getRequestSessionUser,
  setSessionCookie,
} from "./auth.session";
import { prisma } from "../../config/prisma";

export async function loginHandler(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, password } = req.body ?? {};

    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
      res.status(400).json({ success: false, error: "Email dan kata sandi wajib diisi." });
      return;
    }

    const result = await loginUserService(email, password);

    if (!result.success || !result.user) {
      res.status(result.status || 400).json({ success: false, error: result.error });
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

export async function registerHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email, password, name, phone } = req.body ?? {};
    if (typeof email !== "string" || typeof password !== "string") {
      res.status(400).json({ success: false, error: "Email dan kata sandi wajib diisi." });
      return;
    }

    const result = await registerUserService(email, password, name, phone);
    if (!result.success || !result.user) {
      res.status(result.status || 400).json({ success: false, error: result.error });
      return;
    }

    setSessionCookie(res, result.user);
    res.status(201).json({
      success: true,
      user: result.user,
    });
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

  const state = crypto.randomBytes(32).toString("hex");
  const isProd = process.env.NODE_ENV === "production";
  res.cookie(OAUTH_STATE_COOKIE_NAME, state, {
    path: "/",
    maxAge: 10 * 60 * 1000, // 10 menit
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
  });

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

  const isProd = process.env.NODE_ENV === "production";
  const expectedState = req.cookies?.[OAUTH_STATE_COOKIE_NAME];
  res.clearCookie(OAUTH_STATE_COOKIE_NAME, {
    path: "/",
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
  });

  if (
    typeof state !== "string" ||
    typeof expectedState !== "string" ||
    state.length === 0 ||
    state.length !== expectedState.length ||
    !crypto.timingSafeEqual(Buffer.from(state, "utf8"), Buffer.from(expectedState, "utf8"))
  ) {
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
