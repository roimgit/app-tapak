import { prisma } from "../../config/prisma";
import { hashPassword, verifyPasswordHash } from "../auth/auth.service";
import { SessionUser } from "../auth/auth.session";
import {
  evaluatePasswordStrength,
  normalizePreferredLanguage,
  toPreferredLanguage,
  validateIndonesianPhone,
} from "../auth/auth.validation";
import { buildOwnerWhere } from "./owner.service";

export async function getOwnerProfileService(user: SessionUser) {
  const cleanEmail = user.email.toLowerCase();
  const now = new Date();

  const [dbUser, activeSub, propertyCount] = await Promise.all([
    prisma.user.findUnique({
      where: { email: cleanEmail },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        is_verified: true,
        preferred_language: true,
        kakao_id: true,
        password_hash: true,
        created_at: true,
      },
    }),
    prisma.subscription.findFirst({
      where: { user_id: user.id, is_active: true, end_date: { gt: now } },
      orderBy: { end_date: "desc" },
    }),
    prisma.listing.count({ where: buildOwnerWhere(user) }),
  ]);

  return {
    id: dbUser?.id || user.id,
    email: dbUser?.email || cleanEmail,
    name: dbUser?.name || user.name || cleanEmail.split("@")[0],
    phone: dbUser?.phone ?? user.phone ?? "",
    role: dbUser?.role || user.role,
    isVerified: dbUser?.is_verified ?? user.verified,
    preferredLanguage: toPreferredLanguage(dbUser?.preferred_language) ?? user.preferredLanguage ?? null,
    authProvider: user.type,
    hasPassword: Boolean(dbUser?.password_hash),
    hasKakao: Boolean(dbUser?.kakao_id),
    joinedAt: dbUser?.created_at ? dbUser.created_at.toISOString() : null,
    propertyCount,
    subscription: activeSub
      ? {
          packageName: activeSub.package_name,
          quotaTotal: activeSub.quota_total,
          quotaUsed: propertyCount,
          endDate: activeSub.end_date.toISOString(),
        }
      : null,
  };
}

export async function updateOwnerProfileService(
  user: SessionUser,
  input: { name: string; phone?: string; preferredLanguage?: unknown }
) {
  const cleanName = input.name.trim();
  if (cleanName.length < 2 || cleanName.length > 100) {
    throw Object.assign(new Error("Nama lengkap harus terdiri dari 2 sampai 100 karakter."), {
      status: 400,
    });
  }

  let nextPreferredLanguage: "ID" | "KOR" | "ENG" | null | undefined;
  if (input.preferredLanguage !== undefined) {
    const langCheck = normalizePreferredLanguage(input.preferredLanguage);
    if (!langCheck.ok) {
      throw Object.assign(new Error(langCheck.error), { status: 400 });
    }
    nextPreferredLanguage = langCheck.value;
  }

  const cleanPhone = input.phone ? input.phone.trim() : "";
  let normalizedPhone: string | null = null;
  if (cleanPhone) {
    const phoneCheck = validateIndonesianPhone(cleanPhone);
    if (!phoneCheck.valid) {
      throw Object.assign(
        new Error(phoneCheck.error || "Format nomor WhatsApp/telepon tidak valid."),
        { status: 400 }
      );
    }
    normalizedPhone = phoneCheck.normalized;
  }

  const cleanEmail = user.email.toLowerCase();
  const updated = await prisma.user.upsert({
    where: { email: cleanEmail },
    update: {
      name: cleanName,
      phone: normalizedPhone,
      ...(nextPreferredLanguage !== undefined ? { preferred_language: nextPreferredLanguage } : {}),
    },
    create: {
      email: cleanEmail,
      name: cleanName,
      phone: normalizedPhone,
      role: user.role,
      is_verified: user.verified,
      ...(nextPreferredLanguage !== undefined ? { preferred_language: nextPreferredLanguage } : {}),
    },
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

  const updatedSessionUser: SessionUser = {
    id: updated.id,
    email: updated.email,
    name: updated.name || cleanName,
    role: updated.role,
    type: user.type,
    verified: updated.is_verified,
    phone: updated.phone ?? null,
    preferredLanguage: toPreferredLanguage(updated.preferred_language),
  };

  const profile = await getOwnerProfileService(updatedSessionUser);
  return { profile, sessionUser: updatedSessionUser };
}

export async function updateOwnerPasswordService(
  user: SessionUser,
  input: { currentPassword?: string; newPassword: string }
) {
  const pwCheck = evaluatePasswordStrength(input.newPassword, { email: user.email, name: user.name });
  if (!pwCheck.isValid) {
    throw Object.assign(
      new Error(pwCheck.errors[0] || "Kata sandi baru belum memenuhi syarat keamanan."),
      { status: 400 }
    );
  }

  const cleanEmail = user.email.toLowerCase();
  const dbUser = await prisma.user.findUnique({
    where: { email: cleanEmail },
    select: { id: true, password_hash: true },
  });

  if (!dbUser) {
    throw Object.assign(new Error("Akun pengguna tidak ditemukan di basis data."), { status: 404 });
  }

  if (dbUser.password_hash) {
    if (!input.currentPassword) {
      throw Object.assign(new Error("Kata sandi saat ini wajib diisi."), { status: 400 });
    }
    const verified = verifyPasswordHash(input.currentPassword, dbUser.password_hash);
    if (!verified.valid) {
      throw Object.assign(new Error("Kata sandi saat ini tidak sesuai."), { status: 401 });
    }
  }

  await prisma.user.update({
    where: { id: dbUser.id },
    data: { password_hash: hashPassword(input.newPassword) },
  });

  return { hasPassword: true };
}
