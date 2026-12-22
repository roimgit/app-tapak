import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Home,
  Store,
  Map,
  BookOpen,
  Tag,
  Menu,
  X,
  LogIn,
  LogOut,
} from "lucide-react";
import MobileNavDrawer from "./MobileNavDrawer";
import LanguageToggle from "./LanguageToggle";
import TapakImage from "@/components/ui/TapakImage";
import { useLanguage } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";
import { useSiteSettings } from "@/context/SiteSettingsContext";

export interface NavLinkItem {
  href: string;
  key: string;
  defaultLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_LINKS: NavLinkItem[] = [
  { href: "/", key: "nav.home", defaultLabel: "Beranda", icon: Home },
  { href: "/marketplace", key: "nav.marketplace", defaultLabel: "Marketplace", icon: Store },
  { href: "/explore", key: "nav.explore", defaultLabel: "Explore", icon: Map },
  { href: "/artikel", key: "nav.articles", defaultLabel: "Artikel", icon: BookOpen },
  { href: "/paket-iklan", key: "nav.pricing", defaultLabel: "Paket Iklan", icon: Tag },
];

export default function Navbar() {
  const location = useLocation();
  const pathname = location.pathname;
  const { t } = useLanguage();
  const { isAuthenticated, user, logout } = useAuth();
  const { settings } = useSiteSettings();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const isExplorePage = pathname.startsWith("/explore");

  return (
    <header className="sticky top-0 z-50 w-full shrink-0 bg-white/95 backdrop-blur-md border-b border-slate-200/80 transition-all">
      <div
        className={`mx-auto h-20 flex items-center justify-between ${
          isExplorePage
            ? "w-full px-4 sm:px-6"
            : "w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-10"
        }`}
      >
        {/* Brand Logo */}
        <Link
          to="/"
          translate="no"
          className="notranslate flex items-center gap-1 group shrink-0 mr-4"
        >
          {settings.branding.logoType === "image" && settings.branding.logoImageUrl ? (
            <div className="relative h-9 w-36 sm:w-44">
              <TapakImage
                src={settings.branding.logoImageUrl}
                alt={settings.branding.logoText || "Tapak."}
                className="object-contain object-left h-full"
              />
            </div>
          ) : (
            <span
              translate="no"
              className="notranslate text-2xl sm:text-3xl font-black text-[#111827] tracking-tight group-hover:opacity-90 transition-opacity font-['Arial',sans-serif]"
            >
              {settings.branding.logoText || "Tapak"}
              <span style={{ color: settings.branding.logoDotColor || "#3D77EE" }}>.</span>
            </span>
          )}
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
          {NAV_LINKS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            const label = t(item.key, item.defaultLabel);
            return (
              <Link
                key={item.href}
                to={item.href}
                className={`flex items-center gap-1.5 xl:gap-2 px-3 xl:px-3.5 py-2 rounded-[6px] text-xs xl:text-sm font-semibold whitespace-nowrap shrink-0 transition-all ${
                  isActive
                    ? "text-[#3D77EE] bg-blue-50/90 font-bold"
                    : "text-[#687280] hover:text-[#111827] hover:bg-slate-100/60"
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-[#3D77EE]" : "opacity-75"}`} />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Actions Area */}
        <div className="hidden lg:flex items-center gap-2.5 xl:gap-3 shrink-0 ml-4">
          <LanguageToggle />

          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              {(user?.role === "SUPER_ADMIN" || user?.role === "ADMIN") && (
                <Link
                  to="/admin"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] bg-slate-900 text-white hover:bg-slate-800 transition-colors text-xs font-bold"
                  title="Masuk ke Super Admin Studio"
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span>Admin Studio</span>
                </Link>
              )}

              <Link
                to="/owner/dashboard"
                className="flex items-center gap-2 px-3 py-1.5 rounded-[6px] bg-blue-50 border border-blue-200 text-[#3D77EE] hover:bg-blue-100 transition-colors text-xs font-bold"
                title="Masuk ke Studio Pemilik"
              >
                <div className="w-6 h-6 rounded-full bg-[#3D77EE] text-white flex items-center justify-center text-[10px] font-extrabold">
                  {user?.name ? user.name.slice(0, 2).toUpperCase() : user?.email?.slice(0, 2).toUpperCase() || "TP"}
                </div>
                <span className="max-w-[130px] truncate">{user?.name || "Studio Pemilik"}</span>
              </Link>

              <button
                type="button"
                onClick={logout}
                title="Keluar dari Akun"
                className="p-2 rounded-[6px] text-slate-400 hover:text-red-600 hover:bg-red-50 border border-[#E2E8F0] transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs xl:text-sm font-semibold text-[#111827] hover:text-[#3D77EE] bg-white hover:bg-slate-50 border border-[#E2E8F0] rounded-[6px] transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-4 h-4 text-slate-500 shrink-0" />
              <span>{t("nav.login", "Masuk")}</span>
            </Link>
          )}
        </div>

        {/* Mobile Hamburger Button */}
        <div className="flex items-center gap-2 lg:hidden">
          <LanguageToggle />
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            type="button"
            aria-label="Buka menu navigasi"
            className="p-2 rounded-[6px] text-gray-600 hover:text-gray-900 hover:bg-gray-100"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      <MobileNavDrawer
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        navLinks={NAV_LINKS}
        activeHref={pathname}
      />
    </header>
  );
}
