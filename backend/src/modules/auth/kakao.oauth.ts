import { Request, Response } from "express";
import { prisma } from "../../config/prisma";
import {
  SessionUser,
  consumeAndVerifyOAuthState,
  issueOAuthStateCookie,
  setSessionCookie,
} from "./auth.session";
import { toPreferredLanguage } from "./auth.validation";

interface KakaoTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface KakaoUserResponse {
  id?: number | string;
  properties?: {
    nickname?: string;
  };
  kakao_account?: {
    email?: string;
    is_email_valid?: boolean;
    is_email_verified?: boolean;
    profile?: {
      nickname?: string;
    };
  };
}

function getKakaoOAuthConfig() {
  const frontendUrl = process.env.FRONTEND_APP_URL || "http://localhost:5173";
  const clientId = process.env.KAKAO_CLIENT_ID?.trim() || "";
  const clientSecret = process.env.KAKAO_CLIENT_SECRET?.trim() || "";
  const redirectUri =
    process.env.KAKAO_REDIRECT_URI?.trim() || `${frontendUrl}/api/auth/kakao/callback`;
  const scopes = process.env.KAKAO_SCOPES?.trim() || "";
  return { frontendUrl, clientId, clientSecret, redirectUri, scopes };
}

async function exchangeKakaoToken(
  code: string,
  clientId: string,
  clientSecret: string,
  redirectUri: string
): Promise<KakaoTokenResponse> {
  const params = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: clientId,
    redirect_uri: redirectUri,
    code,
  });
  if (clientSecret) {
    params.set("client_secret", clientSecret);
  }

  const res = await fetch("https://kauth.kakao.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" },
    body: params,
  });
  return (await res.json()) as KakaoTokenResponse;
}

async function fetchKakaoProfile(accessToken: string): Promise<KakaoUserResponse> {
  const res = await fetch("https://kapi.kakao.com/v2/user/me", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/x-www-form-urlencoded;charset=utf-8",
    },
  });
  return (await res.json()) as KakaoUserResponse;
}

async function upsertKakaoUser(
  kakaoId: string,
  cleanEmail: string,
  displayName: string,
  hasVerifiedEmail: boolean,
  defaultRole: string
) {
  const existingByKakao = await prisma.user.findUnique({ where: { kakao_id: kakaoId } });
  if (existingByKakao) {
    return prisma.user.update({
      where: { id: existingByKakao.id },
      data: { name: existingByKakao.name || displayName, is_verified: true },
    });
  }

  if (hasVerifiedEmail) {
    const existingByEmail = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (existingByEmail) {
      return prisma.user.update({
        where: { id: existingByEmail.id },
        data: {
          kakao_id: kakaoId,
          name: existingByEmail.name || displayName,
          is_verified: true,
        },
      });
    }
  }

  return prisma.user.create({
    data: {
      email: cleanEmail,
      kakao_id: kakaoId,
      name: displayName,
      role: defaultRole,
      is_verified: true,
    },
  });
}

async function resolveKakaoSessionUser(profile: KakaoUserResponse): Promise<SessionUser | null> {
  if (profile?.id === undefined || profile?.id === null || String(profile.id).trim() === "") {
    return null;
  }

  const kakaoId = String(profile.id).trim();
  const account = profile.kakao_account;
  const rawEmail =
    typeof account?.email === "string" ? account.email.toLowerCase().trim() : "";
  const hasVerifiedEmail = Boolean(
    rawEmail && account?.is_email_valid !== false && account?.is_email_verified !== false
  );
  const cleanEmail = hasVerifiedEmail ? rawEmail : `kakao_${kakaoId}@users.tapak.local`;
  const displayName =
    account?.profile?.nickname?.trim() ||
    profile.properties?.nickname?.trim() ||
    `Pengguna Kakao ${kakaoId.slice(-4)}`;
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const defaultRole =
    hasVerifiedEmail && adminEmail && cleanEmail === adminEmail ? "SUPER_ADMIN" : "USER";

  try {
    const dbUser = await upsertKakaoUser(
      kakaoId,
      cleanEmail,
      displayName,
      hasVerifiedEmail,
      defaultRole
    );
    return {
      id: dbUser.id,
      email: dbUser.email,
      name: dbUser.name || displayName,
      role: dbUser.role || defaultRole,
      type: "kakao",
      verified: true,
      phone: dbUser.phone ?? null,
      preferredLanguage: toPreferredLanguage(dbUser.preferred_language),
    };
  } catch {
    console.warn("[KakaoAuth] Database sedang tidak dapat dijangkau, melanjutkan dengan sesi terverifikasi.");
    return {
      id: `usr_kakao_${kakaoId}`,
      email: cleanEmail,
      name: displayName,
      role: defaultRole,
      type: "kakao",
      verified: true,
      phone: null,
      preferredLanguage: null,
    };
  }
}

export async function kakaoAuthHandler(_req: Request, res: Response): Promise<void> {
  const { frontendUrl, clientId, redirectUri, scopes } = getKakaoOAuthConfig();

  if (!clientId || clientId.includes("your_kakao_client_id")) {
    res.redirect(`${frontendUrl}/login?error=kakao_not_configured`);
    return;
  }

  const state = issueOAuthStateCookie(res);
  const query = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    state,
  });
  if (scopes) {
    query.set("scope", scopes);
  }

  res.redirect(`https://kauth.kakao.com/oauth/authorize?${query.toString()}`);
}

export async function kakaoCallbackHandler(req: Request, res: Response): Promise<void> {
  const { code, error, state } = req.query;
  const { frontendUrl, clientId, clientSecret, redirectUri } = getKakaoOAuthConfig();

  if (!consumeAndVerifyOAuthState(req, res, state)) {
    res.redirect(`${frontendUrl}/login?error=invalid_state`);
    return;
  }

  if (error || !code) {
    res.redirect(`${frontendUrl}/login?error=${encodeURIComponent(String(error || "no_code"))}`);
    return;
  }

  if (!clientId || clientId.includes("your_kakao_client_id")) {
    res.redirect(`${frontendUrl}/login?error=kakao_not_configured`);
    return;
  }

  try {
    const tokenData = await exchangeKakaoToken(
      String(code),
      clientId,
      clientSecret,
      redirectUri
    );
    if (tokenData?.error || !tokenData?.access_token) {
      console.error("[KakaoAuth] Token exchange error:", tokenData?.error);
      res.redirect(`${frontendUrl}/login?error=token_failed`);
      return;
    }

    const profile = await fetchKakaoProfile(tokenData.access_token);
    const sessionUser = await resolveKakaoSessionUser(profile);
    if (!sessionUser) {
      res.redirect(`${frontendUrl}/login?error=kakao_auth_failed`);
      return;
    }

    setSessionCookie(res, sessionUser);
    res.redirect(`${frontendUrl}/?auth=kakao_success`);
  } catch (err) {
    console.error("[KakaoAuth] Callback error:", err);
    res.redirect(`${frontendUrl}/login?error=kakao_auth_failed`);
  }
}
