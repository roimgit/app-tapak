export interface BillboardItem {
  id: string;
  tag: string;
  partnerName: string;
  title: string;
  subtitle: string;
  image: string;
  ctaText: string;
  link: string;
  isActive: boolean;
}

export interface SupportContactItem {
  id: string;
  name: string;
  type: "whatsapp" | "email" | "phone";
  value: string;
  actionUrl: string;
  description: string;
  badge?: string;
  isActive: boolean;
}

export interface SupportSettings {
  title: string;
  subtitle: string;
  workingHours: string;
  emergencyNote: string;
  contacts: SupportContactItem[];
}

export interface SideBannerItem {
  id: string;
  position: "LEFT" | "RIGHT" | "BOTH";
  title: string;
  sponsorName: string;
  tag?: string;
  image: string;
  link: string;
  ctaText: string;
  isActive: boolean;
  isExclusive?: boolean;
}

export interface SideBannersSettings {
  isActive: boolean;
  rotationIntervalSeconds: number;
  items: SideBannerItem[];
}

export interface SiteSettings {
  defaultLanguage: "ID" | "KOR" | "ENG";
  branding: {
    logoType: "text" | "image";
    logoText: string;
    logoDotColor: string;
    logoImageUrl: string;
    tagline: string;
    badgeText: string;
    faviconUrl: string;
  };
  hero: {
    headline: string;
    subheadline: string;
    searchPlaceholder: string;
    stats: Array<{
      value: string;
      label: string;
    }>;
  };
  billboard: BillboardItem[];
  promoModal: {
    isActive: boolean;
    badge: string;
    title: string;
    subtitle: string;
    image: string;
    ctaText: string;
    link: string;
  };
  sideBanners: SideBannersSettings;
  support: SupportSettings;
}

export const EMPTY_SITE_SETTINGS: SiteSettings = {
  defaultLanguage: "ID",
  branding: {
    logoType: "text",
    logoText: "Tapak",
    logoDotColor: "#3D77EE",
    logoImageUrl: "",
    tagline: "Platform Properti Terverifikasi & Transparan",
    badgeText: "",
    faviconUrl: "/favicon.ico",
  },
  hero: {
    headline: "Temukan Hunian Terverifikasi Tanpa Biaya Tersembunyi",
    subheadline:
      "Jelajahi pilihan apartemen, rumah, vila, dan ruko dengan transparansi biaya IPL, sertifikat resmi, dan jaminan lokasi akurat.",
    searchPlaceholder: "Contoh: SCBD, Kebayoran Baru, BSD City...",
    stats: [],
  },
  billboard: [],
  promoModal: {
    isActive: false,
    badge: "",
    title: "",
    subtitle: "",
    image: "",
    ctaText: "",
    link: "/paket-iklan",
  },
  sideBanners: {
    isActive: false,
    rotationIntervalSeconds: 6,
    items: [],
  },
  support: {
    title: "Pusat Bantuan & Dukungan Mitra Tapak.",
    subtitle:
      "Tim konsultan dan dukungan teknis Tapak. siap membantu Anda mengelola listing dan verifikasi properti.",
    workingHours: "Senin – Minggu: 08.00 – 22.00 WIB",
    emergencyNote: "",
    contacts: [],
  },
};
