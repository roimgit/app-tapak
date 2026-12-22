import { prisma } from "../../config/prisma";
import { hashPassword, verifyPasswordHash } from "../auth/auth.service";
import { SessionUser } from "../auth/auth.session";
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
  input: { name: string; phone?: string }
) {
  const cleanName = input.name.trim();
  if (cleanName.length < 2 || cleanName.length > 100) {
    throw Object.assign(new Error("Nama lengkap harus terdiri dari 2 sampai 100 karakter."), {
      status: 400,
    });
  }

  const cleanPhone = input.phone ? input.phone.trim() : "";
  if (cleanPhone && !/^[0-9+\-\s()]{8,20}$/.test(cleanPhone)) {
    throw Object.assign(new Error("Format nomor WhatsApp/telepon tidak valid."), { status: 400 });
  }

  const cleanEmail = user.email.toLowerCase();
  const updated = await prisma.user.upsert({
    where: { email: cleanEmail },
    update: {
      name: cleanName,
      phone: cleanPhone || null,
    },
    create: {
      email: cleanEmail,
      name: cleanName,
      phone: cleanPhone || null,
      role: user.role,
      is_verified: user.verified,
    },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      role: true,
      is_verified: true,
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
  };

  const profile = await getOwnerProfileService(updatedSessionUser);
  return { profile, sessionUser: updatedSessionUser };
}

export async function updateOwnerPasswordService(
  user: SessionUser,
  input: { currentPassword?: string; newPassword: string }
) {
  if (!input.newPassword || input.newPassword.length < 8) {
    throw Object.assign(new Error("Kata sandi baru minimal 8 karakter."), { status: 400 });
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
