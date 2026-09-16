"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { X, ExternalLink, Sparkles } from "lucide-react";
import { useSiteSettings } from "@/context/SiteSettingsContext";
import { SideBannerItem } from "@/lib/site-settings";

interface SideBannerDisplayItem {
  id: string;
  title: string;
  sponsorName: string;
  tag?: string;
  image: string;
  link: string;
  ctaText: string;
  isExclusive?: boolean;
}

export default function SideBanners() {
  const pathname = usePathname();
  const { settings } = useSiteSettings();

  // Pengecualian rute: JANGAN tampilkan pada halaman explore atau dashboard internal
  const isExcludedPage =
    pathname?.startsWith("/explore") ||
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/owner") ||
    pathname?.startsWith("/sandbox");

  const [activeBookings, setActiveBookings] = useState<any[]>([]);
  const [leftDismissed, setLeftDismissed] = useState(false);
  const [rightDismissed, setRightDismissed] = useState(false);
  const [rotationTick, setRotationTick] = useState(0);

  // Fetch booking iklan aktif khusus slot SIDE_BANNER
  useEffect(() => {
    if (isExcludedPage) return;
    let isMounted = true;
    fetch("/api/ads/bookings?status=ACTIVE_TODAY&slotType=SIDE_BANNER")
      .then((res) => res.json())
      .then((data) => {
        if (isMounted && data.success && Array.isArray(data.data)) {
          setActiveBookings(data.data);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, [isExcludedPage]);

  // Interval rotasi untuk banner reguler (default 6 detik)
  const rotationSeconds = settings?.sideBanners?.rotationIntervalSeconds || 6;
  useEffect(() => {
    if (isExcludedPage) return;
    const interval = setInterval(() => {
      setRotationTick((t) => t + 1);
    }, rotationSeconds * 1000);
    return () => clearInterval(interval);
  }, [rotationSeconds, isExcludedPage]);

  // Pisahkan daftar iklan untuk Sisi Kiri
  const leftAds: SideBannerDisplayItem[] = useMemo(() => {
    const list: SideBannerDisplayItem[] = [];

    // 1. Dari booking aktif (database/json)
    activeBookings
      .filter((b) => b.sidePosition === "LEFT" || b.sidePosition === "BOTH" || !b.sidePosition)
      .forEach((b) => {
        list.push({
          id: b.id,
          title: b.title,
          sponsorName: b.ownerName,
          tag: b.tag || "DEVELOPER RESMI",
          image: b.imageUrl,
          link: b.targetUrl || "/explore",
          ctaText: b.ctaText || "Lihat Unit",
          isExclusive: Boolean(b.isExclusive),
        });
      });

    // 2. Dari site settings
    if (settings?.sideBanners?.items) {
      settings.sideBanners.items
        .filter((item) => item.isActive && (item.position === "LEFT" || item.position === "BOTH"))
        .forEach((item) => {
          // Cegah duplikat id jika ada
          if (!list.some((l) => l.id === item.id)) {
            list.push({
              id: item.id,
              title: item.title,
              sponsorName: item.sponsorName,
              tag: item.tag || "DEVELOPER RESMI",
              image: item.image,
              link: item.link,
              ctaText: item.ctaText,
              isExclusive: Boolean(item.isExclusive),
            });
          }
        });
    }

    return list;
  }, [activeBookings, settings?.sideBanners?.items]);

  // Pisahkan daftar iklan untuk Sisi Kanan
  const rightAds: SideBannerDisplayItem[] = useMemo(() => {
    const list: SideBannerDisplayItem[] = [];

    // 1. Dari booking aktif
    activeBookings
      .filter((b) => b.sidePosition === "RIGHT" || b.sidePosition === "BOTH")
      .forEach((b) => {
        list.push({
          id: b.id,
          title: b.title,
          sponsorName: b.ownerName,
          tag: b.tag || "SPONSOR RESMI",
          image: b.imageUrl,
          link: b.targetUrl || "/explore",
          ctaText: b.ctaText || "Lihat Unit",
          isExclusive: Boolean(b.isExclusive),
        });
      });

    // 2. Dari site settings
    if (settings?.sideBanners?.items) {
      settings.sideBanners.items
        .filter((item) => item.isActive && (item.position === "RIGHT" || item.position === "BOTH"))
        .forEach((item) => {
          if (!list.some((l) => l.id === item.id)) {
            list.push({
              id: item.id,
              title: item.title,
              sponsorName: item.sponsorName,
              tag: item.tag || "SPONSOR RESMI",
              image: item.image,
              link: item.link,
              ctaText: item.ctaText,
              isExclusive: Boolean(item.isExclusive),
            });
          }
        });
    }

    return list;
  }, [activeBookings, settings?.sideBanners?.items]);

  // Jika di halaman explore atau dashboard, tidak di-render sama sekali
  if (isExcludedPage) {
    return null;
  }

  // Jika master toggle dinonaktifkan di pengaturan admin
  if (settings?.sideBanners && settings.sideBanners.isActive === false) {
    return null;
  }

  // Render Kolom Banner Samping (Left / Right)
  const renderSideColumn = (
    position: "left" | "right",
    ads: SideBannerDisplayItem[],
    isDismissed: boolean,
    onDismiss: () => void
  ) => {
    if (isDismissed || ads.length === 0) return null;

    // Logika Pemilihan Iklan:
    // Jika ada iklan yang berstatus EKSKLUSIF (owner membayar lebih),
    // tampilkan FIX HANYA 1 IKLAN EKSKLUSIF tersebut tanpa rotasi!
    const exclusiveAd = ads.find((ad) => ad.isExclusive);
    const activeAd = exclusiveAd
      ? exclusiveAd
      : ads[Math.abs(rotationTick % ads.length)];

    const isFixedSolo = Boolean(exclusiveAd);

    const positionClasses =
      position === "left"
        ? "left-2 xl:left-3 2xl:left-5"
        : "right-2 xl:right-3 2xl:right-5";

    const isExternal = activeAd.link.startsWith("http");

    return (
      <aside
        key={position}
        aria-label={`Iklan Samping ${position === "left" ? "Kiri" : "Kanan"}`}
        className={`fixed ${positionClasses} top-20 2xl:top-24 z-40 hidden min-[1340px]:flex flex-col w-[140px] 2xl:w-[165px] h-[540px] 2xl:h-[620px] bg-white rounded-[16px] border border-[#E2E8F0] shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden select-none group`}
      >
        {/* Header Bar Kecil: Label Iklan & Tombol Tutup */}
        <div className="flex items-center justify-between px-2.5 py-1.5 bg-slate-50 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-1 min-w-0">
            {isFixedSolo ? (
              <span className="inline-flex items-center gap-0.5 text-[8.5px] font-extrabold uppercase tracking-wide text-amber-600 bg-amber-50 px-1 py-0.5 rounded-[4px] border border-amber-200">
                <Sparkles className="w-2.5 h-2.5 text-amber-500 shrink-0" />
                <span className="truncate">Eksklusif</span>
              </span>
            ) : (
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                Iklan
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Tutup iklan samping"
            title="Tutup Iklan"
            className="p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-200/80 transition-colors cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </div>

        {/* Konten Kartu Iklan */}
        <div className="flex-1 relative flex flex-col justify-between p-2.5 overflow-hidden">
          {/* Visual Banner (Format Vertikal Panjang/Tinggi) */}
          <div className="relative w-full h-[300px] 2xl:h-[360px] rounded-[10px] overflow-hidden bg-slate-100 border border-slate-200 shrink-0 mb-2">
            <Image
              src={activeAd.image}
              alt={activeAd.title}
              fill
              sizes="165px"
              className="object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
            />
            {activeAd.tag && (
              <div className="absolute top-1.5 left-1.5 z-10 max-w-[90%]">
                <span className="px-1.5 py-0.5 rounded-[4px] text-[8px] font-extrabold uppercase tracking-wider bg-[#111827]/85 text-white backdrop-blur-xs block truncate shadow-2xs">
                  {activeAd.tag}
                </span>
              </div>
            )}
          </div>

          {/* Informasi & Sponsor */}
          <div className="flex-1 flex flex-col justify-between min-h-0">
            <div>
              <span className="text-[9px] font-bold text-[#3D77EE] block truncate mb-0.5">
                {activeAd.sponsorName}
              </span>
              <h4 className="text-[11px] 2xl:text-[11.5px] font-bold text-[#111827] line-clamp-3 leading-snug group-hover:text-[#3D77EE] transition-colors">
                {activeAd.title}
              </h4>
            </div>

            {/* Tombol Aksi CTA */}
            <div className="mt-2 pt-2 border-t border-slate-100">
              {isExternal ? (
                <a
                  href={activeAd.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-1.5 px-2 bg-[#3D77EE] hover:bg-[#2B55AB] text-white text-[10px] 2xl:text-[10.5px] font-bold rounded-[8px] transition-all flex items-center justify-center gap-1 shadow-2xs active:scale-95"
                >
                  <span className="truncate">{activeAd.ctaText}</span>
                  <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                </a>
              ) : (
                <Link
                  href={activeAd.link}
                  className="w-full py-1.5 px-2 bg-[#3D77EE] hover:bg-[#2B55AB] text-white text-[10px] 2xl:text-[10.5px] font-bold rounded-[8px] transition-all flex items-center justify-center gap-1 shadow-2xs active:scale-95"
                >
                  <span className="truncate">{activeAd.ctaText}</span>
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Indikator Status di Bawah: Fix Solo vs Rotasi */}
        <div className="px-2 py-1 bg-slate-50 border-t border-slate-100 flex items-center justify-center text-[8.5px] text-slate-400 font-medium">
          {isFixedSolo ? (
            <span className="text-amber-700 font-semibold truncate">Fix Solo Slot</span>
          ) : ads.length > 1 ? (
            <div className="flex items-center gap-1">
              {ads.map((_, idx) => (
                <span
                  key={idx}
                  className={`inline-block rounded-full transition-all duration-300 ${
                    idx === Math.abs(rotationTick % ads.length)
                      ? "w-3 h-1 bg-[#3D77EE]"
                      : "w-1 h-1 bg-slate-300"
                  }`}
                />
              ))}
            </div>
          ) : (
            <span>Tapak Sponsor</span>
          )}
        </div>
      </aside>
    );
  };

  return (
    <>
      {/* Kolom Iklan Sisi Kiri */}
      {renderSideColumn("left", leftAds, leftDismissed, () => setLeftDismissed(true))}

      {/* Kolom Iklan Sisi Kanan */}
      {renderSideColumn("right", rightAds, rightDismissed, () => setRightDismissed(true))}
    </>
  );
}
