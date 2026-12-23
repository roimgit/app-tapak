import crypto from "crypto";
import { getSessionSecret } from "./auth.session";

export type TokenPurpose = "verify_email" | "reset_password";

interface BaseAuthTokenPayload {
  purpose: TokenPurpose;
  sub: string;
  email: string;
  exp: number;
  pwdSig?: string;
}

const VERIFY_EMAIL_TTL_MS = 24 * 60 * 60 * 1000; // 24 jam
const RESET_PASSWORD_TTL_MS = 30 * 60 * 1000; // 30 menit
const OTP_BUCKET_MS = 15 * 60 * 1000; // 15 menit
const MAX_OTP_ATTEMPTS = 5;
const MAX_OTP_SEND_PER_WINDOW = 5;

const otpAttempts = new Map<string, { count: number; resetAt: number }>();
const otpSendLimits = new Map<string, { count: number; resetAt: number }>();

function signPayload(encoded: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
}

function encodeSignedToken(payload: BaseAuthTokenPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${encoded}.${signPayload(encoded)}`;
}

function decodeSignedToken(
  token: string,
  expectedPurpose: TokenPurpose
): { ok: true; payload: BaseAuthTokenPayload } | { ok: false; reason: "invalid_token" | "token_expired" } {
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { ok: false, reason: "invalid_token" };
  }

  const [encoded, providedSig] = parts;
  const expectedSig = signPayload(encoded);
  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    return { ok: false, reason: "invalid_token" };
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as BaseAuthTokenPayload;
    if (!parsed || parsed.purpose !== expectedPurpose || !parsed.sub || !parsed.email) {
      return { ok: false, reason: "invalid_token" };
    }
    if (typeof parsed.exp !== "number" || Date.now() > parsed.exp) {
      return { ok: false, reason: "token_expired" };
    }
    return { ok: true, payload: parsed };
  } catch {
    return { ok: false, reason: "invalid_token" };
  }
}

export function computePasswordFingerprint(passwordHash: string | null | undefined): string {
  return crypto.createHash("sha256").update(passwordHash || "oauth").digest("hex").slice(0, 16);
}

function computeOtpForBucket(
  purpose: TokenPurpose,
  user: { id: string; email: string; password_hash?: string | null },
  bucket: number
): string {
  const pwdSig = purpose === "reset_password" ? computePasswordFingerprint(user.password_hash) : "v";
  const digest = crypto
    .createHmac("sha256", getSessionSecret())
    .update(`otp:${purpose}:${user.id}:${user.email.toLowerCase()}:${pwdSig}:${bucket}`)
    .digest();
  const num = digest.readUInt32BE(0) % 1_000_000;
  return num.toString().padStart(6, "0");
}

export function checkAndRecordOtpSendLimit(
  purpose: TokenPurpose,
  email: string
): { ok: true } | { ok: false; error: string } {
  const rateKey = `send:${purpose}:${email.trim().toLowerCase()}`;
  const now = Date.now();
  const entry = otpSendLimits.get(rateKey);
  if (entry && entry.resetAt > now && entry.count >= MAX_OTP_SEND_PER_WINDOW) {
    return {
      ok: false,
      error: "Terlalu banyak permintaan pengiriman kode. Silakan tunggu 15 menit sebelum mencoba lagi.",
    };
  }
  const nextCount = entry && entry.resetAt > now ? entry.count + 1 : 1;
  otpSendLimits.set(rateKey, {
    count: nextCount,
    resetAt: entry && entry.resetAt > now ? entry.resetAt : now + OTP_BUCKET_MS,
  });
  return { ok: true };
}

export function issueEmailOtp(
  purpose: TokenPurpose,
  user: { id: string; email: string; password_hash?: string | null }
): string {
  const currentBucket = Math.floor(Date.now() / OTP_BUCKET_MS);
  return computeOtpForBucket(purpose, user, currentBucket);
}

export function verifyEmailOtp(
  purpose: TokenPurpose,
  user: { id: string; email: string; password_hash?: string | null },
  rawCode: string
): { ok: true } | { ok: false; rateLimited?: boolean; error: string } {
  const rateKey = `${purpose}:${user.email.toLowerCase()}`;
  const now = Date.now();
  const entry = otpAttempts.get(rateKey);
  if (entry && entry.resetAt > now && entry.count >= MAX_OTP_ATTEMPTS) {
    return {
      ok: false,
      rateLimited: true,
      error: "Terlalu banyak percobaan kode salah. Silakan tunggu 15 menit atau kirim ulang kode.",
    };
  }

  const code = rawCode.trim();
  if (!/^\d{6}$/.test(code)) {
    return { ok: false, error: "Kode verifikasi harus berupa 6 digit angka." };
  }

  const currentBucket = Math.floor(now / OTP_BUCKET_MS);
  const codeBuf = Buffer.from(code, "utf8");
  const matched = [currentBucket, currentBucket - 1].some((bucket) => {
    const expected = Buffer.from(computeOtpForBucket(purpose, user, bucket), "utf8");
    return crypto.timingSafeEqual(codeBuf, expected);
  });

  if (matched) {
    otpAttempts.delete(rateKey);
    return { ok: true };
  }

  const nextCount = entry && entry.resetAt > now ? entry.count + 1 : 1;
  otpAttempts.set(rateKey, { count: nextCount, resetAt: now + OTP_BUCKET_MS });
  return { ok: false, error: "Kode 6 digit tidak valid atau sudah kedaluwarsa." };
}

export function issueEmailVerificationToken(user: { id: string; email: string }): string {
  return encodeSignedToken({
    purpose: "verify_email",
    sub: user.id,
    email: user.email.toLowerCase(),
    exp: Date.now() + VERIFY_EMAIL_TTL_MS,
  });
}

export function verifyEmailVerificationToken(
  token: string
): { ok: true; id: string; email: string } | { ok: false; reason: "invalid_token" | "token_expired" } {
  const res = decodeSignedToken(token, "verify_email");
  if (!res.ok) return res;
  return { ok: true, id: res.payload.sub, email: res.payload.email };
}

export function issuePasswordResetToken(user: {
  id: string;
  email: string;
  password_hash: string | null;
}): string {
  return encodeSignedToken({
    purpose: "reset_password",
    sub: user.id,
    email: user.email.toLowerCase(),
    pwdSig: computePasswordFingerprint(user.password_hash),
    exp: Date.now() + RESET_PASSWORD_TTL_MS,
  });
}

export function verifyPasswordResetToken(
  token: string
): { ok: true; id: string; email: string; pwdSig: string } | { ok: false; reason: "invalid_token" | "token_expired" } {
  const res = decodeSignedToken(token, "reset_password");
  if (!res.ok) return res;
  return {
    ok: true,
    id: res.payload.sub,
    email: res.payload.email,
    pwdSig: res.payload.pwdSig || "",
  };
}
