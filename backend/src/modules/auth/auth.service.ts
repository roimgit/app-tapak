import crypto from "crypto";
import { prisma } from "../../config/prisma";
import { SessionUser } from "./auth.session";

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
    },
  };
}

export async function registerUserService(
  email: string,
  password: string,
  name?: string,
  phone?: string
): Promise<AuthServiceResult> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { success: false, status: 400, error: "Format alamat email tidak valid." };
  }
  if (!password || password.length < 8) {
    return { success: false, status: 400, error: "Kata sandi minimal 8 karakter." };
  }

  const existing = await prisma.user.findUnique({ where: { email: cleanEmail } });
  if (existing) {
    return { success: false, status: 409, error: "Email sudah terdaftar. Silakan masuk." };
  }

  const created = await prisma.user.create({
    data: {
      email: cleanEmail,
      name: name?.trim() || cleanEmail.split("@")[0],
      phone: phone?.trim() || null,
      password_hash: hashPassword(password),
      role: "USER",
      is_verified: false,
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
    },
  };
}

export async function getUserByEmailService(email: string) {
  const cleanEmail = email.trim().toLowerCase();
  return prisma.user.findUnique({
    where: { email: cleanEmail },
    select: { id: true, email: true, name: true, phone: true, role: true, is_verified: true },
  });
}
