const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com",
  "tempmail.com",
  "temp-mail.org",
  "10minutemail.com",
  "guerrillamail.com",
  "yopmail.com",
  "trashmail.com",
  "sharklasers.com",
  "dispostable.com",
  "maildrop.cc",
  "fakeinbox.com",
]);

const BLOCKED_DUMMY_DOMAINS = new Set([
  "localhost",
  "example.com",
  "example.org",
  "example.net",
  "test.com",
  "domain.com",
  "email.com",
]);

const DOMAIN_TYPO_SUGGESTIONS: Record<string, string> = {
  "gamil.com": "gmail.com",
  "gmial.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gmail.co": "gmail.com",
  "yaho.com": "yahoo.com",
  "yahooo.com": "yahoo.com",
  "outlok.com": "outlook.com",
  "hotmal.com": "hotmail.com",
};

const COMMON_WEAK_PASSWORDS = [
  "password",
  "12345678",
  "87654321",
  "qwerty",
  "admin123",
  "tapak123",
  "abcdef",
];

export type PreferredLanguage = "ID" | "KOR" | "ENG";

export function toPreferredLanguage(raw: unknown): PreferredLanguage | null {
  return raw === "ID" || raw === "KOR" || raw === "ENG" ? raw : null;
}

export function normalizePreferredLanguage(
  raw: unknown
): { ok: true; value: PreferredLanguage | null } | { ok: false; error: string } {
  if (raw === undefined || raw === null || raw === "") {
    return { ok: true, value: null };
  }
  if (raw === "ID" || raw === "KOR" || raw === "ENG") {
    return { ok: true, value: raw };
  }
  return {
    ok: false,
    error: "Pilihan bahasa harus berupa ID, KOR, ENG, atau kosong untuk default platform.",
  };
}

export type PasswordStrengthLevel =
  | "Sangat Lemah"
  | "Lemah"
  | "Sedang"
  | "Kuat"
  | "Sangat Kuat";

export interface PasswordStrengthResult {
  isValid: boolean;
  score: 0 | 1 | 2 | 3 | 4;
  level: PasswordStrengthLevel;
  checks: {
    minLength: boolean;
    hasUpper: boolean;
    hasLower: boolean;
    hasNumber: boolean;
    hasSymbol: boolean;
    notCommon: boolean;
  };
  errors: string[];
}

export function validateEmailAddress(raw: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const normalized = raw.trim().toLowerCase();
  if (!normalized || normalized.length > 254) {
    return { valid: false, normalized, error: "Format alamat email tidak valid." };
  }
  if (normalized.includes("..") || !/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(normalized)) {
    return { valid: false, normalized, error: "Gunakan alamat email yang valid (contoh: nama@gmail.com)." };
  }
  const [localPart, domain] = normalized.split("@");
  const domainLabels = domain ? domain.split(".") : [];
  const hasValidLabels =
    domainLabels.length >= 2 &&
    domainLabels.every((label) => /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label)) &&
    /^[a-z]{2,}$/.test(domainLabels[domainLabels.length - 1]);
  if (!localPart || !domain || localPart.startsWith(".") || localPart.endsWith(".") || !hasValidLabels) {
    return { valid: false, normalized, error: "Format alamat email tidak valid." };
  }
  if (
    BLOCKED_DUMMY_DOMAINS.has(domain) ||
    domain.endsWith(".local") ||
    domain.endsWith(".invalid") ||
    domain.endsWith(".test")
  ) {
    return { valid: false, normalized, error: "Gunakan alamat email asli yang aktif, bukan domain contoh/lokal." };
  }
  if (DISPOSABLE_DOMAINS.has(domain)) {
    return { valid: false, normalized, error: "Email sementara (disposable) tidak diizinkan." };
  }
  if (DOMAIN_TYPO_SUGGESTIONS[domain]) {
    return {
      valid: false,
      normalized,
      error: `Domain email terlihat keliru. Apakah maksud Anda ${localPart}@${DOMAIN_TYPO_SUGGESTIONS[domain]}?`,
    };
  }
  return { valid: true, normalized };
}

export function validateIndonesianPhone(raw: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const stripped = raw.replace(/[\s\-()]/g, "");
  if (!/^(?:0|\+?62)8[1-9][0-9]{7,11}$/.test(stripped)) {
    return {
      valid: false,
      normalized: stripped,
      error: "Masukkan nomor WhatsApp/HP Indonesia yang valid (contoh: 081277889900 atau +6281277889900).",
    };
  }
  const effectiveDigits = stripped.startsWith("+62")
    ? stripped.slice(3)
    : stripped.startsWith("62")
      ? stripped.slice(2)
      : stripped.slice(1);
  const canonicalPhone = `0${effectiveDigits}`;
  if (/(\d)\1{6,}/.test(effectiveDigits) || /(01234567|12345678|23456789|98765432|87654321)/.test(effectiveDigits)) {
    return {
      valid: false,
      normalized: canonicalPhone,
      error: "Nomor telepon terlihat tidak valid (angka berulang/berurutan).",
    };
  }
  return { valid: true, normalized: canonicalPhone };
}

function containsPersonalOrCommonPattern(
  password: string,
  context?: { email?: string; name?: string }
): boolean {
  const lower = password.toLowerCase();
  if (COMMON_WEAK_PASSWORDS.some((word) => lower.includes(word))) {
    return true;
  }
  const emailLocal = context?.email?.trim().toLowerCase().split("@")[0] || "";
  if (emailLocal.length >= 3 && lower.includes(emailLocal)) {
    return true;
  }
  const nameTokens = (context?.name || "")
    .toLowerCase()
    .split(/\s+/)
    .filter((token) => token.length >= 3);
  return nameTokens.some((token) => lower.includes(token));
}

export function evaluatePasswordStrength(
  password: string,
  context?: { email?: string; name?: string }
): PasswordStrengthResult {
  const checks = {
    minLength: password.length >= 8 && password.length <= 128,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSymbol: /[^A-Za-z0-9\s]/.test(password),
    notCommon: password.length > 0 && !containsPersonalOrCommonPattern(password, context),
  };

  const errors: string[] = [];
  if (!checks.minLength) errors.push("Minimal 8 karakter (maksimal 128 karakter).");
  if (!checks.hasUpper) errors.push("Sertakan minimal 1 huruf besar (A–Z).");
  if (!checks.hasLower) errors.push("Sertakan minimal 1 huruf kecil (a–z).");
  if (!checks.hasNumber) errors.push("Sertakan minimal 1 angka (0–9).");
  if (!checks.hasSymbol) errors.push("Sertakan minimal 1 simbol (mis. !@#$%&*).");
  if (password.length > 0 && !checks.notCommon) {
    errors.push("Hindari kata umum, urutan angka, nama, atau bagian email Anda.");
  }

  const isValid =
    checks.minLength &&
    checks.hasUpper &&
    checks.hasLower &&
    checks.hasNumber &&
    checks.hasSymbol &&
    checks.notCommon;

  const corePassed = [
    checks.minLength,
    checks.hasUpper && checks.hasLower,
    checks.hasNumber,
    checks.hasSymbol,
  ].filter(Boolean).length;

  let score: 0 | 1 | 2 | 3 | 4 = 0;
  if (!password) {
    score = 0;
  } else if (!checks.minLength || !checks.notCommon) {
    score = 1;
  } else if (isValid) {
    score = password.length >= 12 ? 4 : 3;
  } else if (corePassed >= 3) {
    score = 2;
  } else {
    score = 1;
  }

  const levels: Record<0 | 1 | 2 | 3 | 4, PasswordStrengthLevel> = {
    0: "Sangat Lemah",
    1: "Lemah",
    2: "Sedang",
    3: "Kuat",
    4: "Sangat Kuat",
  };

  return { isValid, score, level: levels[score], checks, errors };
}
