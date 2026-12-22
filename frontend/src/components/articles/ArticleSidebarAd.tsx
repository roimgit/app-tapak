import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Megaphone,
  ArrowRight,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";
import TapakImage from "@/components/ui/TapakImage";
import { useSiteSettings } from "@/context/SiteSettingsContext";

interface SidebarAdItem {
  id: string;
  tag: string;
  sponsorName: string;
  title: string;
  subtitle: string;
  image: string;
  ctaText: string;
  link: string;
}

const DEFAULT_ARTICLE_ADS: SidebarAdItem[] = [
  {
    id: "side-ad-pakubuwono",
    tag: "SPONSOR EKSKLUSIF",
    sponsorName: "The Pakubuwono Signature",
    title: "Penthouse Mewah Jakarta Selatan — Akses Lift Privat & Kolam Renang",
    subtitle:
      "Bebas iuran pemeliharaan (IPL) 6 bulan pertama & voucher perabot untuk kontrak sewa 1 tahun.",
    image:
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=600&q=80",
    ctaText: "Lihat Detail Unit",
    link: "/explore?slug=the-pakubuwono-signature-3br-full-furnished",
  },
  {
    id: "side-ad-navapark",
    tag: "DEVELOPER RESMI",
    sponsorName: "Navapark BSD City",
    title: "Cluster Lancewood — Hunian Resort Botanikal Premium",
    subtitle:
      "Unit sewa dan jual siap huni dengan subsidi DP 10% dan sertifikat fisik terverifikasi Gold.",
    image:
      "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=600&q=80",
    ctaText: "Eksplorasi Cluster",
    link: "/explore?q=Navapark",
  },
  {
    id: "side-ad-scbd",
    tag: "PREMIUM LIVING",
    sponsorName: "District 8 SCBD Suites",
    title: "Suite Eksekutif Senopati — Akses Langsung Ashta Mall",
    subtitle:
      "Pilihan hunian profesional di koridor finansial Jakarta dengan layanan concierge 24 jam.",
    image:
      "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=600&q=80",
    ctaText: "Cek Ketersediaan",
    link: "/explore?q=SCBD",
  },
];

export default function ArticleSidebarAd() {
  const { settings } = useSiteSettings();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Gabungkan banner dari site settings jika tersedia
  const ads: SidebarAdItem[] = useMemo(() => {
    if (settings?.sideBanners?.items && settings.sideBanners.items.length > 0) {
      const activeFromSettings = settings.sideBanners.items
        .filter((b) => b.isActive)
        .map((b) => ({
          id: b.id,
          tag: b.tag || "SPONSOR RESMI",
          sponsorName: b.sponsorName || "Mitra Tapak.",
          title: b.title,
          subtitle: "Unit terverifikasi dengan legalitas aman & tanpa biaya tersembunyi.",
          image: b.image,
          ctaText: b.ctaText || "Lihat Unit",
          link: b.link || "/explore",
        }));

      if (activeFromSettings.length > 0) {
        return activeFromSettings;
      }
    }
    return DEFAULT_ARTICLE_ADS;
  }, [settings?.sideBanners?.items]);

  // Rotasi otomatis setiap 6 detik
  useEffect(() => {
    if (isPaused || ads.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % ads.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [isPaused, ads.length]);

  const currentAd = ads[currentIndex] || ads[0];
  if (!currentAd) return null;

  return (
    <div
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="bg-white rounded-[18px] p-5 border border-[#E2E8F0] shadow-2xs space-y-3.5 transition-all group"
    >
      {/* Top Tag & Verified Badge */}
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
        <div className="flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-[#3D77EE] border border-blue-200">
            <Megaphone className="w-3 h-3 text-[#3D77EE]" />
            <span>{currentAd.tag}</span>
          </span>
        </div>

        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
          <ShieldCheck className="w-3 h-3 text-emerald-600" />
          <span>Terverifikasi</span>
        </span>
      </div>

      {/* Visual Image with Sponsor Tag Overlay */}
      <Link
        to={currentAd.link}
        className="block relative aspect-video rounded-[12px] overflow-hidden bg-slate-100 group/img"
      >
        <TapakImage
          src={currentAd.image}
          alt={currentAd.title}
          className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-300"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        <span className="absolute bottom-2 left-2 text-[10px] font-bold text-white bg-black/50 backdrop-blur-xs px-2 py-0.5 rounded-[6px] border border-white/20">
          {currentAd.sponsorName}
        </span>
      </Link>

      {/* Title & Description */}
      <div>
        <Link to={currentAd.link}>
          <h4 className="text-xs sm:text-sm font-bold text-[#111827] group-hover:text-[#3D77EE] transition-colors leading-snug line-clamp-2">
            {currentAd.title}
          </h4>
        </Link>
        <p className="text-[11px] text-[#687280] line-clamp-2 mt-1 leading-relaxed">
          {currentAd.subtitle}
        </p>
      </div>

      {/* Primary CTA Button */}
      <Link
        to={currentAd.link}
        className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 px-4 bg-[#3D77EE] hover:bg-[#2B55AB] text-white text-xs font-bold rounded-[10px] transition-colors shadow-2xs"
      >
        <span>{currentAd.ctaText}</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </Link>

      {/* Footer Advertiser Referral Link & Slide Indicator */}
      <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
        {/* Slide Indicator Dots */}
        <div className="flex items-center gap-1">
          {ads.map((ad, idx) => (
            <button
              key={ad.id}
              type="button"
              onClick={() => setCurrentIndex(idx)}
              aria-label={`Lihat iklan ${idx + 1}`}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                idx === currentIndex
                  ? "w-4 bg-[#3D77EE]"
                  : "w-1.5 bg-slate-200 hover:bg-slate-300"
              }`}
            />
          ))}
        </div>

        <Link
          to="/paket-iklan"
          className="text-slate-400 hover:text-[#3D77EE] font-semibold transition-colors inline-flex items-center gap-1"
          title="Pasang iklan properti atau brand Anda di Tapak."
        >
          <span>Pasang Iklan</span>
          <ExternalLink className="w-3 h-3" />
        </Link>
      </div>
    </div>
  );
}
