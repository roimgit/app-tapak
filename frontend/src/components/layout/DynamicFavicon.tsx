import { useEffect } from "react";
import { useSiteSettings } from "@/context/SiteSettingsContext";

export default function DynamicFavicon() {
  const { settings } = useSiteSettings();

  useEffect(() => {
    const rawFaviconUrl = settings?.branding?.faviconUrl?.trim();
    if (!rawFaviconUrl) return;

    const updateFaviconTags = (href: string, mimeType: string) => {
      const rels = ["icon", "shortcut icon", "apple-touch-icon"];
      rels.forEach((rel) => {
        let el = document.querySelector<HTMLLinkElement>(`link[rel='${rel}']`);
        if (el) {
          el.href = href;
          el.type = mimeType;
        } else {
          el = document.createElement("link");
          el.rel = rel;
          el.type = mimeType;
          el.href = href;
          document.head.appendChild(el);
        }
      });
    };

    if (rawFaviconUrl.startsWith("data:image/svg")) {
      updateFaviconTags(rawFaviconUrl, "image/svg+xml");
      return;
    }

    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.clearRect(0, 0, 64, 64);
          ctx.drawImage(img, 0, 0, 64, 64);
          const pngDataUri = canvas.toDataURL("image/png");
          updateFaviconTags(pngDataUri, "image/png");
        } else {
          updateFaviconTags(`${rawFaviconUrl}?v=${Date.now()}`, "image/png");
        }
      } catch {
        updateFaviconTags(`${rawFaviconUrl}?v=${Date.now()}`, "image/png");
      }
    };

    img.onerror = () => {
      const cacheBustUrl = rawFaviconUrl.includes("?")
        ? `${rawFaviconUrl}&v=${Date.now()}`
        : `${rawFaviconUrl}?v=${Date.now()}`;
      updateFaviconTags(cacheBustUrl, "image/png");
    };

    img.src = rawFaviconUrl;
  }, [settings?.branding?.faviconUrl]);

  return null;
}
