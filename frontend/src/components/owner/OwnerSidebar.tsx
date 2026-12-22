"use client";

import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutGrid,
  Home,
  CreditCard,
  Megaphone,
  MessageSquare,
  Calendar,
  Settings,
  Headphones,
  LogOut,
  X,
  Crown,
  Globe,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { OWNER_COUNTS_EVENT } from "@/lib/owner-api";

import OwnerSupportModal from "@/components/owner/OwnerSupportModal";

interface OwnerSidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export default function OwnerSidebar({ isOpen = false, onClose }: OwnerSidebarProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout, isAuthenticated } = useAuth();
  const [isSupportOpen, setIsSupportOpen] = useState(false);
  const [counts, setCounts] = useState({
    propertyCount: 0,
    unreadLeadsCount: 0,
    visitScheduleCount: 0,
  });

  const isSuperAdmin = user?.role === "SUPER_ADMIN" || user?.role === "ADMIN";

  const isDashboard = pathname === "/owner/dashboard";
  const isProperti = pathname.startsWith("/owner/properti") || pathname.startsWith("/owner/properties");
  const isPaketIklan = pathname === "/owner/paket-iklan";
  const isSlotIklan = pathname.startsWith("/owner/iklan");
  const isPesan = pathname.startsWith("/owner/pesan");
  const isKunjungan = pathname.startsWith("/owner/kunjungan");
  const isProfil = pathname.startsWith("/owner/profil");

  useEffect(() => {
    if (!isAuthenticated && !user?.email) return;
    let cancelled = false;
    const fetchCounts = () => {
      fetch("/api/owner/property-count", { credentials: "include" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (cancelled || !d?.success) return;
          setCounts({
            propertyCount: typeof d.count === "number" ? d.count : 0,
            unreadLeadsCount: typeof d.unreadLeadsCount === "number" ? d.unreadLeadsCount : 0,
            visitScheduleCount: typeof d.visitScheduleCount === "number" ? d.visitScheduleCount : 0,
          });
        })
        .catch(() => {});
    };
    fetchCounts();
    window.addEventListener(OWNER_COUNTS_EVENT, fetchCounts);
    return () => {
      cancelled = true;
      window.removeEventListener(OWNER_COUNTS_EVENT, fetchCounts);
    };
  }, [isAuthenticated, user?.email]);

  const navItems = [
    {
      label: "Dashboard",
      href: "/owner/dashboard",
      icon: LayoutGrid,
      isActive: isDashboard,
      badge: null,
    },
    {
      label: "Properti Saya",
      href: "/owner/properti",
      icon: Home,
      isActive: isProperti,
      badge:
        counts.propertyCount > 0
          ? {
              text: counts.propertyCount.toString(),
              bg: isProperti
                ? "bg-white text-[#3D77EE]"
                : "bg-blue-50 text-[#3D77EE] border border-blue-100",
            }
          : null,
    },
    {
      label: "Paket Iklan",
      href: "/owner/paket-iklan",
      icon: CreditCard,
      isActive: isPaketIklan,
      badge: {
        text: "Promo",
        bg: isPaketIklan
          ? "bg-white text-[#3D77EE]"
          : "bg-amber-50 text-amber-700 border border-amber-200",
      },
    },
    {
      label: "Pasang Slot Iklan",
      href: "/owner/iklan",
      icon: Megaphone,
      isActive: isSlotIklan,
      badge: {
        text: "Slot",
        bg: isSlotIklan
          ? "bg-white text-[#3D77EE]"
          : "bg-emerald-50 text-emerald-700 border border-emerald-200",
      },
    },
    {
      label: "Pesan & Prospek",
      href: "/owner/pesan",
      icon: MessageSquare,
      isActive: isPesan,
      badge:
        counts.unreadLeadsCount > 0
          ? {
              text: counts.unreadLeadsCount.toString(),
              bg: isPesan
                ? "bg-white text-[#3D77EE]"
                : "bg-slate-100 text-slate-700",
            }
          : null,
    },
    {
      label: "Jadwal Kunjungan",
      href: "/owner/kunjungan",
      icon: Calendar,
      isActive: isKunjungan,
      badge:
        counts.visitScheduleCount > 0
          ? {
              text: counts.visitScheduleCount.toString(),
              bg: isKunjungan
                ? "bg-white text-[#3D77EE]"
                : "bg-slate-100 text-slate-700",
            }
          : null,
    },
    {
      label: "Pengaturan Profil",
      href: "/owner/profil",
      icon: Settings,
      isActive: isProfil,
      badge: null,
    },
  ];

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/40 backdrop-blur-xs z-40 md:hidden animate-in fade-in"
        />
      )}

      <aside
        className={`fixed left-0 top-0 h-full w-[260px] bg-white border-r border-slate-200/80 shadow-[0_1px_8px_rgba(0,0,0,0.04)] z-50 flex flex-col justify-between pt-5 pb-5 transition-transform duration-300 ease-in-out ${
          isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <div className="flex flex-col">
          <div className="px-6 mb-6 flex items-center justify-between">
            <Link to="/owner/dashboard" className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-[10px] bg-[#3D77EE] flex items-center justify-center text-white font-black text-sm shadow-sm shadow-blue-500/20">
                T
              </div>
              <span
                translate="no"
                className="notranslate text-xl font-extrabold tracking-tight text-[#111827]"
              >
                Tapak<span className="text-[#3D77EE]">.</span>
              </span>
            </Link>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 md:hidden cursor-pointer"
              aria-label="Tutup menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {isSuperAdmin && (
            <div className="px-3 mb-3">
              <Link
                to="/admin"
                onClick={onClose}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white transition-all text-xs font-bold border border-slate-700 shadow-sm group"
              >
                <div className="w-6 h-6 rounded-lg bg-amber-400/20 text-amber-400 flex items-center justify-center shrink-0">
                  <Crown className="w-3.5 h-3.5" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="leading-tight truncate">Super Admin Studio</span>
                  <span className="text-[10px] text-slate-400 font-normal">Kelola Konten &amp; Web</span>
                </div>
              </Link>
            </div>
          )}

          <div className="px-5 mb-1.5">
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block px-2">
              Menu Utama
            </span>
          </div>

          <nav className="flex flex-col gap-1 px-3">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  to={item.href}
                  onClick={onClose}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-xl transition-all text-xs font-semibold ${
                    item.isActive
                      ? "bg-[#3D77EE] text-white shadow-sm font-bold"
                      : "text-slate-600 hover:bg-slate-50 hover:text-[#111827]"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon
                      className={`w-4 h-4 ${item.isActive ? "text-white" : "text-slate-500"}`}
                    />
                    <span>{item.label}</span>
                  </div>

                  {item.badge && (
                    <span
                      className={`flex items-center justify-center font-bold text-[10px] px-2 py-0.5 rounded-full ${item.badge.bg}`}
                    >
                      {item.badge.text}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="px-3 pt-3 border-t border-slate-100 flex flex-col gap-1">
          <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 px-3 mb-1 block">
            Pengaturan &amp; Dukungan
          </span>

          <Link
            to="/"
            onClick={onClose}
            className="flex items-center gap-2.5 px-3 py-2 text-slate-600 hover:bg-slate-50 hover:text-[#111827] rounded-xl transition-all text-xs font-semibold w-full"
          >
            <Globe className="w-4 h-4 text-[#3D77EE]" />
            <span>Lihat Website Publik</span>
          </Link>

          <button
            type="button"
            onClick={() => setIsSupportOpen(true)}
            className="flex items-center gap-2.5 px-3 py-2 text-slate-600 hover:bg-slate-50 hover:text-[#111827] rounded-xl transition-all text-xs font-semibold w-full text-left cursor-pointer"
          >
            <Headphones className="w-4 h-4 text-[#3D77EE]" />
            <span>Bantuan &amp; Dukungan</span>
          </button>

          <button
            type="button"
            onClick={() => {
              logout();
              navigate("/login");
            }}
            className="flex items-center gap-2.5 px-3 py-2 text-red-600 hover:bg-red-50 rounded-xl transition-all text-xs font-semibold w-full text-left cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar (Logout)</span>
          </button>
        </div>
      </aside>

      <OwnerSupportModal
        isOpen={isSupportOpen}
        onClose={() => setIsSupportOpen(false)}
      />
    </>
  );
}
