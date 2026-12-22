export type SupportedLanguage = "ID" | "KOR" | "ENG";

export interface GoogleTranslateTimers {
  pollInterval: ReturnType<typeof setInterval> | null;
  resetFallback: ReturnType<typeof setTimeout> | null;
}

const IPV4_REGEX = /^\d{1,3}(\.\d{1,3}){3}$/;

export function canSetDomainCookie(hostname: string): boolean {
  const clean = hostname.trim().toLowerCase();
  if (!clean || clean === "localhost" || clean.includes(":")) return false;
  if (IPV4_REGEX.test(clean)) return false;
  return clean.includes(".");
}

export function getGoogleLangCode(lang: SupportedLanguage): string {
  return lang === "ENG" ? "en" : lang === "KOR" ? "ko" : "id";
}

export function hasActiveGoogleTranslateCookie(): boolean {
  if (typeof document === "undefined") return false;
  const match = document.cookie.match(/(?:^|;\s*)googtrans=([^;]+)/);
  if (!match) return false;
  const val = decodeURIComponent(match[1] || "");
  return val.length > 0 && val !== "/id/id";
}

export function isDomTranslated(): boolean {
  if (typeof document === "undefined") return false;
  return (
    document.documentElement.classList.contains("translated-ltr") ||
    document.documentElement.classList.contains("translated-rtl")
  );
}

export function setGoogleTranslateCookie(lang: SupportedLanguage): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const host = window.location.hostname;
  const allowDomain = canSetDomainCookie(host);

  if (lang === "ID") {
    document.cookie = "googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
    if (allowDomain) {
      document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=${host};`;
      document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=.${host};`;
    }
    return;
  }

  const cookieVal = `/id/${getGoogleLangCode(lang)}`;
  document.cookie = `googtrans=${cookieVal}; path=/;`;
  if (allowDomain) {
    document.cookie = `googtrans=${cookieVal}; path=/; domain=${host};`;
    document.cookie = `googtrans=${cookieVal}; path=/; domain=.${host};`;
  }
}

export function clearGoogleTranslateTimers(timers: GoogleTranslateTimers): void {
  if (timers.pollInterval) {
    clearInterval(timers.pollInterval);
    timers.pollInterval = null;
  }
  if (timers.resetFallback) {
    clearTimeout(timers.resetFallback);
    timers.resetFallback = null;
  }
}

export function syncGoogleTranslateWidget(
  lang: SupportedLanguage,
  timers: GoogleTranslateTimers
): void {
  if (typeof window === "undefined") return;
  clearGoogleTranslateTimers(timers);

  const targetCode = getGoogleLangCode(lang);
  const wasTranslated = isDomTranslated() || hasActiveGoogleTranslateCookie();

  try {
    setGoogleTranslateCookie(lang);
    if (lang === "ID" && !wasTranslated) return;

    let attempts = 0;
    timers.pollInterval = setInterval(() => {
      attempts++;
      const select = document.querySelector<HTMLSelectElement>(".goog-te-combo");
      if (select) {
        if (select.value !== targetCode) {
          select.value = targetCode;
          select.dispatchEvent(new Event("change", { bubbles: true }));
        }
        clearGoogleTranslateTimers(timers);
        if (lang === "ID" && wasTranslated) {
          timers.resetFallback = setTimeout(() => {
            if (isDomTranslated()) {
              setGoogleTranslateCookie("ID");
              window.location.reload();
            }
          }, 350);
        }
      } else if (attempts >= 30) {
        clearGoogleTranslateTimers(timers);
        if (lang === "ID" && isDomTranslated()) {
          setGoogleTranslateCookie("ID");
          window.location.reload();
        }
      }
    }, 120);
  } catch {
    // ignore
  }
}
