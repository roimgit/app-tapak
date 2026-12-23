import crypto from "crypto";
import { prisma } from "../../config/prisma";
import { SessionUser } from "./auth.session";
import {
  evaluatePasswordStrength,
  normalizePreferredLanguage,
  toPreferredLanguage,
  validateEmailAddress,
  validateIndonesianPhone,
} from "./auth.validation";
import {
  checkAndRecordOtpSendLimit,
  computePasswordFingerprint,
  issueEmailOtp,
  issueEmailVerificationToken,
  issuePasswordResetToken,
  verifyEmailOtp,
  verifyEmailVerificationToken,
  verifyPasswordResetToken,
} from "./auth.tokens";

const SCRYPT_KEYLEN = 64;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const aHash = crypto.createHash("sha256").update(a).digest();
  const bHash = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(aHash, bHash);
}

export function verifyPasswordHash(
  password: string,
  storedHash: string
): { valid: boolean; needsUpgrade: boolean } {
  if (storedHash.startsWith("scrypt$")) {
    const [, salt, keyHex] = storedHash.split("$");
    if (!salt || !keyHex) return { valid: false, needsUpgrade: false };
    const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN);
    const storedBuf = Buffer.from(keyHex, "hex");
    if (derived.length !== storedBuf.length) return { valid: false, needsUpgrade: false };
    return { valid: crypto.timingSafeEqual(derived, storedBuf), needsUpgrade: false };
  }

  // Migrasi aman untuk hash SHA-256 lama (64 karakter hex)
  if (/^[a-f0-9]{64}$/i.test(storedHash)) {
    const legacyHash = crypto.createHash("sha256").update(password).digest("hex");
    const valid = timingSafeStringEqual(legacyHash, storedHash.toLowerCase());
    return { valid, needsUpgrade: valid };
  }

  return { valid: false, needsUpgrade: false };
}

export interface AuthServiceResult {
  success: boolean;
  status?: number;
  error?: string;
  needsVerification?: boolean;
  user?: SessionUser;
}

export async function loginUserService(
  email: string,
  password: string
): Promise<AuthServiceResult> {
  const cleanEmail = email.trim().toLowerCase();
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;

  // 1. Akun Super Admin (wajib dikonfigurasi via env, tanpa fallback hardcoded)
  if (adminEmail && cleanEmail === adminEmail) {
    if (!adminPassword || adminPassword.trim().length === 0) {
      return {
        success: false,
        status: 503,
        error: "Konfigurasi kredensial administrator belum tersedia di server.",
      };
    }

    if (!timingSafeStringEqual(password, adminPassword)) {
      return { success: false, error: "Kata sandi Super Admin tidak valid.", status: 401 };
    }

    let adminId = "admin_primary";
    let adminName = "Super Admin";
    let adminPreferredLanguage = toPreferredLanguage(undefined);
    try {
      const dbAdmin = await prisma.user.upsert({
        where: { email: adminEmail },
        update: { role: "SUPER_ADMIN", is_verified: true },
        create: {
          email: adminEmail,
          name: "Super Admin",
          phone: "081234567890",
          role: "SUPER_ADMIN",
          is_verified: true,
        },
      });
      adminId = dbAdmin.id;
      adminName = dbAdmin.name || "Super Admin";
      adminPreferredLanguage = toPreferredLanguage(dbAdmin.preferred_language);
    } catch {
      // Tetap izinkan login admin berbasis env jika tabel DB belum ter-push
    }

    return {
      success: true,
      user: {
        id: adminId,
        email: adminEmail,
        name: adminName,
        role: "SUPER_ADMIN",
        type: "admin",
        verified: true,
        preferredLanguage: adminPreferredLanguage,
      },
    };
  }

  // 2. Akun Pengguna Reguler (wajib terdaftar & memiliki password_hash valid)
  if (password.length < 6) {
    return { success: false, error: "Kata sandi minimal 6 karakter.", status: 400 };
  }

  const dbUser = await prisma.user.findUnique({
    where: { email: cleanEmail },
  });

  if (!dbUser) {
    return {
      success: false,
      error: "Email atau kata sandi tidak valid.",
      status: 401,
    };
  }

  if (!dbUser.password_hash) {
    return {
      success: false,
      error:
        "Akun ini terdaftar melalui Google atau KakaoTalk. Silakan masuk melalui penyedia tersebut atau atur kata sandi.",
      status: 401,
    };
  }

  const verification = verifyPasswordHash(password, dbUser.password_hash);
  if (!verification.valid) {
    return {
      success: false,
      error: "Email atau kata sandi tidak valid.",
      status: 401,
    };
  }

  if (verification.needsUpgrade) {
    await prisma.user.update({
      where: { id: dbUser.id },
      data: { password_hash: hashPassword(password) },
    });
  }

  if (!dbUser.is_verified) {
    return {
      success: false,
      status: 403,
      needsVerification: true,
      error: "Email Anda belum diverifikasi. Silakan cek kotak masuk email atau kirim ulang tautan verifikasi.",
    };
  }

  return {
    success: true,
    user: {
      id: dbUser.id,
      email: dbUser.email,
      name: dbUser.name || cleanEmail.split("@")[0],
      role: dbUser.role || "USER",
      phone: dbUser.phone || null,
      type: "email",
      verified: dbUser.is_verified,
      preferredLanguage: toPreferredLanguage(dbUser.preferred_language),
    },
  };
}

export async function registerUserService(
  email: string,
  password: string,
  name?: string,
  phone?: string,
  preferredLanguageRaw?: unknown
): Promise<AuthServiceResult> {
  const emailCheck = validateEmailAddress(email);
  if (!emailCheck.valid) {
    return { success: false, status: 400, error: emailCheck.error || "Format alamat email tidak valid." };
  }
  const cleanEmail = emailCheck.normalized;

  const langCheck = normalizePreferredLanguage(preferredLanguageRaw);
  if (!langCheck.ok) {
    return { success: false, status: 400, error: langCheck.error };
  }

  const cleanName = typeof name === "string" ? name.trim() : "";
  const phoneCheck = validateIndonesianPhone(typeof phone === "string" ? phone : "");
  if (!phoneCheck.valid) {
    return { success: false, status: 400, error: phoneCheck.error || "Nomor WhatsApp / HP tidak valid." };
  }
  const cleanPhone = phoneCheck.normalized;

  const pwCheck = evaluatePasswordStrength(password, { email: cleanEmail, name: cleanName });
  if (!pwCheck.isValid) {
    return {
      success: false,
      status: 400,
      error: pwCheck.errors[0] || "Kata sandi belum memenuhi syarat keamanan.",
    };
  }

  const existing = await prisma.user.findUnique({ where: { email: cleanEmail } });
  if (existing) {
    return { success: false, status: 409, error: "Email sudah terdaftar. Silakan masuk." };
  }

  const created = await prisma.user.create({
    data: {
      email: cleanEmail,
      name: cleanName || cleanEmail.split("@")[0],
      phone: cleanPhone || null,
      password_hash: hashPassword(password),
      role: "USER",
      is_verified: false,
      preferred_language: langCheck.value,
    },
  });

  return {
    success: true,
    user: {
      id: created.id,
      email: created.email,
      name: created.name || cleanEmail.split("@")[0],
      role: created.role,
      phone: created.phone || null,
      type: "email",
      verified: created.is_verified,
      preferredLanguage: toPreferredLanguage(created.preferred_language),
    },
  };
}

export async function getUserByEmailService(email: string) {
  const cleanEmail = email.trim().toLowerCase();
  return prisma.user.findUnique({
    where: { email: cleanEmail },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      role: true,
      is_verified: true,
      preferred_language: true,
    },
  });
}

export async function verifyEmailByTokenService(
  token: string
): Promise<{ ok: true; email: string } | { ok: false; reason: "invalid_token" | "token_expired" }> {
  const verified = verifyEmailVerificationToken(token);
  if (!verified.ok) return verified;

  const dbUser = await prisma.user.findUnique({
    where: { email: verified.email },
    select: { id: true, email: true, is_verified: true },
  });
  if (!dbUser) return { ok: false, reason: "invalid_token" };

  if (!dbUser.is_verified) {
    await prisma.user.update({
      where: { id: dbUser.id },
      data: { is_verified: true },
    });
  }
  return { ok: true, email: dbUser.email };
}

export async function createEmailVerificationForUserService(email: string): Promise<
  | { success: true; email: string; name: string; token: string; otpCode: string }
  | { success: false; status: number; error: string }
> {
  const cleanEmail = email.trim().toLowerCase();
  const limitCheck = checkAndRecordOtpSendLimit("verify_email", cleanEmail);
  if (!limitCheck.ok) {
    return { success: false, status: 429, error: limitCheck.error };
  }

  const dbUser = await prisma.user.findUnique({
    where: { email: cleanEmail },
    select: { id: true, email: true, name: true, is_verified: true },
  });
  if (!dbUser) {
    return { success: false, status: 404, error: "Alamat email tersebut belum terdaftar." };
  }
  if (dbUser.is_verified) {
    return { success: false, status: 400, error: "Akun email ini sudah terverifikasi. Silakan langsung masuk." };
  }
  return {
    success: true,
    email: dbUser.email,
    name: dbUser.name || dbUser.email.split("@")[0],
    token: issueEmailVerificationToken({ id: dbUser.id, email: dbUser.email }),
    otpCode: issueEmailOtp("verify_email", { id: dbUser.id, email: dbUser.email }),
  };
}

export async function verifyEmailOtpService(
  email: string,
  code: string
): Promise<{ success: true; email: string } | { success: false; status: number; error: string }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { success: false, status: 400, error: "Format alamat email tidak valid." };
  }

  const dbUser = await prisma.user.findUnique({
    where: { email: cleanEmail },
    select: { id: true, email: true, is_verified: true },
  });
  if (!dbUser) {
    return { success: false, status: 404, error: "Alamat email tersebut belum terdaftar." };
  }
  if (dbUser.is_verified) {
    return {
      success: false,
      status: 400,
      error: "Akun email ini sudah terverifikasi. Silakan langsung masuk.",
    };
  }

  const check = verifyEmailOtp("verify_email", dbUser, code);
  if (!check.ok) {
    return { success: false, status: check.rateLimited ? 429 : 400, error: check.error };
  }

  await prisma.user.update({
    where: { id: dbUser.id },
    data: { is_verified: true },
  });
  return { success: true, email: dbUser.email };
}

export async function requestPasswordResetService(email: string): Promise<
  | { success: true; email: string; name: string; token: string; otpCode: string }
  | { success: false; status: number; notRegistered?: boolean; error: string }
> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { success: false, status: 400, error: "Format alamat email tidak valid." };
  }

  const limitCheck = checkAndRecordOtpSendLimit("reset_password", cleanEmail);
  if (!limitCheck.ok) {
    return { success: false, status: 429, error: limitCheck.error };
  }

  const dbUser = await prisma.user.findUnique({
    where: { email: cleanEmail },
    select: { id: true, email: true, name: true, password_hash: true },
  });
  if (!dbUser) {
    return {
      success: false,
      status: 404,
      notRegistered: true,
      error: "Alamat email tersebut belum terdaftar di Tapak.",
    };
  }

  const token = issuePasswordResetToken(dbUser);
  const otpCode = issueEmailOtp("reset_password", dbUser);
  return {
    success: true,
    email: dbUser.email,
    name: dbUser.name || dbUser.email.split("@")[0],
    token,
    otpCode,
  };
}

export async function resetPasswordByTokenService(
  input: { token?: string; code?: string; email: string; newPassword: string }
): Promise<{ success: true } | { success: false; status: number; error: string }> {
  const cleanEmail = input.email.trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { success: false, status: 400, error: "Format alamat email tidak valid." };
  }
  const pwCheck = evaluatePasswordStrength(input.newPassword, { email: cleanEmail });
  if (!pwCheck.isValid) {
    return {
      success: false,
      status: 400,
      error: pwCheck.errors[0] || "Kata sandi baru belum memenuhi syarat keamanan.",
    };
  }

  if (input.code && input.code.trim()) {
    const cleanCode = input.code.trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      return { success: false, status: 400, error: "Kode verifikasi harus berupa 6 digit angka." };
    }
    const dbUser = await prisma.user.findUnique({
      where: { email: cleanEmail },
      select: { id: true, email: true, name: true, password_hash: true },
    });
    if (!dbUser) {
      return { success: false, status: 400, error: "Kode 6 digit tidak valid atau sudah kedaluwarsa." };
    }
    const otpCheck = verifyEmailOtp("reset_password", dbUser, cleanCode);
    if (!otpCheck.ok) {
      return {
        success: false,
        status: otpCheck.rateLimited ? 429 : 400,
        error: otpCheck.error,
      };
    }

    const pwWithName = evaluatePasswordStrength(input.newPassword, {
      email: dbUser.email,
      name: dbUser.name || undefined,
    });
    if (!pwWithName.isValid) {
      return {
        success: false,
        status: 400,
        error: pwWithName.errors[0] || "Kata sandi baru belum memenuhi syarat keamanan.",
      };
    }

    await prisma.user.update({
      where: { id: dbUser.id },
      data: {
        password_hash: hashPassword(input.newPassword),
        is_verified: true,
      },
    });
    return { success: true };
  }

  if (input.token && input.token.trim()) {
    const verified = verifyPasswordResetToken(input.token);
    if (!verified.ok) {
      return {
        success: false,
        status: 400,
        error:
          verified.reason === "token_expired"
            ? "Masa berlaku tautan reset kata sandi telah habis. Silakan minta tautan baru."
            : "Tautan reset kata sandi tidak valid.",
      };
    }
    if (verified.email !== cleanEmail) {
      return { success: false, status: 400, error: "Tautan reset kata sandi tidak sesuai dengan email." };
    }

    const dbUser = await prisma.user.findUnique({
      where: { email: cleanEmail },
      select: { id: true, name: true, password_hash: true },
    });
    if (!dbUser || computePasswordFingerprint(dbUser.password_hash) !== verified.pwdSig) {
      return {
        success: false,
        status: 400,
        error: "Tautan reset kata sandi sudah pernah digunakan atau tidak lagi berlaku.",
      };
    }

    const pwWithName = evaluatePasswordStrength(input.newPassword, {
      email: cleanEmail,
      name: dbUser.name || undefined,
    });
    if (!pwWithName.isValid) {
      return {
        success: false,
        status: 400,
        error: pwWithName.errors[0] || "Kata sandi baru belum memenuhi syarat keamanan.",
      };
    }

    await prisma.user.update({
      where: { id: dbUser.id },
      data: {
        password_hash: hashPassword(input.newPassword),
        is_verified: true,
      },
    });
    return { success: true };
  }

  return { success: false, status: 400, error: "Kode OTP 6 digit atau tautan reset wajib diisi." };
}
