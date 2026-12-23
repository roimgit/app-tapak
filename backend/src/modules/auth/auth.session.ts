import crypto from "crypto";
import { Request, Response, NextFunction } from "express";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: string;
  type: "admin" | "email" | "google" | "kakao";
  verified: boolean;
  phone?: string | null;
  preferredLanguage?: "ID" | "KOR" | "ENG" | null;
}

interface SessionPayload extends SessionUser {
  exp: number;
}

export interface AuthenticatedRequest extends Request {
  authUser?: SessionUser;
}

export const SESSION_COOKIE_NAME = "tapak_session";
export const OAUTH_STATE_COOKIE_NAME = "tapak_oauth_state";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 hari

const ephemeralFallbackSecret = crypto.randomBytes(32).toString("hex");

function isSecureRuntime(): boolean {
  return process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);
}

export function getSessionSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (isSecureRuntime()) {
    throw new Error(
      "SESSION_SECRET wajib dikonfigurasi (minimal 16 karakter) pada environment production."
    );
  }
  return ephemeralFallbackSecret;
}

function signPayload(encodedPayload: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(encodedPayload)
    .digest("base64url");
}

export function createSessionToken(user: SessionUser, ttlMs = SESSION_TTL_MS): string {
  const payload: SessionPayload = {
    ...user,
    exp: Date.now() + ttlMs,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = signPayload(encoded);
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionUser | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = signPayload(encoded);
  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as SessionPayload;
    if (!parsed || typeof parsed.exp !== "number" || Date.now() > parsed.exp) {
      return null;
    }
    if (!parsed.id || !parsed.email || !parsed.role) {
      return null;
    }
    return {
      id: parsed.id,
      email: parsed.email,
      name: parsed.name,
      role: parsed.role,
      type: parsed.type,
      verified: Boolean(parsed.verified),
      phone: parsed.phone ?? null,
      preferredLanguage:
        parsed.preferredLanguage === "ID" ||
        parsed.preferredLanguage === "KOR" ||
        parsed.preferredLanguage === "ENG"
          ? parsed.preferredLanguage
          : null,
    };
  } catch {
    return null;
  }
}

export function getSessionCookieOptions(maxAge = SESSION_TTL_MS) {
  const isProd = isSecureRuntime();
  return {
    path: "/",
    maxAge,
    httpOnly: true,
    secure: isProd,
    sameSite: (isProd ? "none" : "lax") as "none" | "lax",
  };
}

export function setSessionCookie(res: Response, user: SessionUser): void {
  const token = createSessionToken(user);
  res.cookie(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
}

export function getOAuthStateCookieOptions() {
  const isProd = isSecureRuntime();
  return {
    path: "/",
    httpOnly: true,
    secure: isProd,
    sameSite: "lax" as const,
  };
}

export function issueOAuthStateCookie(res: Response): string {
  const state = crypto.randomBytes(32).toString("hex");
  res.cookie(OAUTH_STATE_COOKIE_NAME, state, {
    ...getOAuthStateCookieOptions(),
    maxAge: 10 * 60 * 1000, // 10 menit
  });
  return state;
}

export function consumeAndVerifyOAuthState(
  req: Request,
  res: Response,
  state: unknown
): boolean {
  const expectedState = req.cookies?.[OAUTH_STATE_COOKIE_NAME];
  res.clearCookie(OAUTH_STATE_COOKIE_NAME, getOAuthStateCookieOptions());

  if (
    typeof state !== "string" ||
    typeof expectedState !== "string" ||
    state.length === 0 ||
    state.length !== expectedState.length
  ) {
    return false;
  }

  return crypto.timingSafeEqual(
    Buffer.from(state, "utf8"),
    Buffer.from(expectedState, "utf8")
  );
}

export function clearSessionCookies(res: Response): void {
  const isProd = isSecureRuntime();
  const opts = {
    path: "/",
    httpOnly: true,
    secure: isProd,
    sameSite: (isProd ? "none" : "lax") as "none" | "lax",
  };
  res.clearCookie(SESSION_COOKIE_NAME, opts);
  res.clearCookie("tapak_session_email", { path: "/" });
  res.clearCookie("tapak_google_session", { path: "/" });
}

export function getRequestSessionUser(req: Request): SessionUser | null {
  const token = req.cookies?.[SESSION_COOKIE_NAME];
  return verifySessionToken(token);
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const user = getRequestSessionUser(req);
  if (!user) {
    res.status(401).json({
      success: false,
      error: "Autentikasi diperlukan. Silakan masuk terlebih dahulu.",
    });
    return;
  }
  req.authUser = user;
  next();
}

export function isAdminRole(role?: string | null): boolean {
  return role === "SUPER_ADMIN" || role === "ADMIN";
}
