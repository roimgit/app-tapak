"use client";

import { useEffect } from "react";
import { useSiteSettings } from "@/context/SiteSettingsContext";

export default function DynamicFavicon() {
  const { settings } = useSiteSettings();

  useEffect(() => {
    const rawFaviconUrl = settings?.branding?.faviconUrl?.trim();
    if (!rawFaviconUrl) return;

    // Helper untuk memperbarui link icon di <head> tanpa memanggil el.remove()
    // Menghindari error React "Cannot read properties of null (reading 'removeChild')" saat navigasi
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

    // Kasus 1: SVG Data URI
    if (rawFaviconUrl.startsWith("data:image/svg")) {
      updateFaviconTags(rawFaviconUrl, "image/svg+xml");
      return;
    }

    // Kasus 2: Gambar (WebP, PNG, JPG, SVG URL)
    // Gunakan HTML5 Canvas untuk merender gambar ke format PNG Data URI
    // Mengapa? Karena semua tab peramban (Chrome, Edge, Firefox, Safari) 100% mendukung PNG Data URI
    // dan bebas dari bug cache peramban lokal sehingga tab icon langsung berubah seketika.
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
      // Fallback jika canvas terkendala cross-origin
      const cacheBustUrl = rawFaviconUrl.includes("?")
        ? `${rawFaviconUrl}&v=${Date.now()}`
        : `${rawFaviconUrl}?v=${Date.now()}`;
      updateFaviconTags(cacheBustUrl, "image/png");
    };

    img.src = rawFaviconUrl;
  }, [settings?.branding?.faviconUrl]);

  return null;
}
