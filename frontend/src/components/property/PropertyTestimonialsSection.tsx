"use client";

import React, { useState, useEffect } from "react";
import {
  Star,
  CheckCircle2,
  Gift,
  ThumbsUp,
  ShieldCheck,
  Award,
  MessageSquare,
  QrCode,
  Building,
} from "lucide-react";
import { TestimonialItem } from "@/lib/testimonials-store";

interface PropertyTestimonialsSectionProps {
  propertyId: string;
  propertySlug: string;
  propertyTitle: string;
}

export default function PropertyTestimonialsSection({
  propertyId,
  propertySlug,
  propertyTitle,
}: PropertyTestimonialsSectionProps) {
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);
  const [stats, setStats] = useState({
    averageRating: 5.0,
    totalCount: 0,
    aspects: { accuracy: 5.0, cost_transparency: 5.0, agent_service: 5.0 },
  });
  const [promo, setPromo] = useState<{ reward_title: string; reward_description: string } | null>(null);
  const [filterType, setFilterType] = useState<"ALL" | "SEWA" | "BELI">("ALL");
  const [helpfulMap, setHelpfulMap] = useState<Record<string, number>>({});
  const [hasVotedMap, setHasVotedMap] = useState<Record<string, boolean>>({});

  useEffect(() => {
    // 1. Ambil data ulasan
    fetch(`/api/properties/${propertyId}/testimonials`)
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.testimonials)) {
          setTestimonials(d.testimonials);
          if (d.stats) setStats(d.stats);
        }
      })
      .catch(() => {});

    // 2. Ambil promo reward aktif
    fetch(`/api/properties/${propertyId}/review-promo`)
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.promo) {
          setPromo(d.promo);
        }
      })
      .catch(() => {});
  }, [propertyId]);

  const handleHelpfulClick = (id: string, initialCount: number) => {
    if (hasVotedMap[id]) return;
    setHelpfulMap((prev) => ({
      ...prev,
      [id]: (prev[id] ?? initialCount) + 1,
    }));
    setHasVotedMap((prev) => ({
      ...prev,
      [id]: true,
    }));
    fetch(`/api/properties/${encodeURIComponent(propertyId)}/testimonials/${encodeURIComponent(id)}/helpful`, {
      method: "POST",
    }).catch(() => {});
  };

  const filteredList = testimonials.filter((item) => {
    if (filterType === "SEWA") return item.transaction_type === "SEWA";
    if (filterType === "BELI") return item.transaction_type === "BELI";
    return true;
  });

  return (
    <section className="bg-white rounded-[20px] sm:rounded-[24px] border border-slate-200/80 p-6 sm:p-8 shadow-xs space-y-6">
      {/* 1. Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-[#3D77EE] text-[10.5px] font-bold uppercase tracking-wider mb-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Testimoni Riil Terverifikasi QR</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-[#111827] tracking-tight">
            Ulasan Pelanggan Terverifikasi
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Seluruh ulasan berasal dari penyewa &amp; pembeli riil yang memindai kode QR serah terima transaksi bersama agen resmi.
          </p>
        </div>

        {/* Skor Rating Utama */}
        <div className="flex items-center gap-3 bg-slate-50 border border-slate-200/70 p-3.5 rounded-[16px] shrink-0">
          <div className="text-3xl font-black text-[#111827]">
            {stats.totalCount > 0 ? stats.averageRating.toFixed(1) : "5.0"}
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  className={`w-4 h-4 ${
                    s <= Math.round(stats.averageRating)
                      ? "text-amber-400 fill-amber-400"
                      : "text-slate-200"
                  }`}
                />
              ))}
            </div>
            <span className="text-[11px] font-semibold text-slate-500 mt-0.5">
              Berdasarkan {stats.totalCount > 0 ? stats.totalCount : testimonials.length} Ulasan
            </span>
          </div>
        </div>
      </div>

      {/* 2. Aspek Penilaian Kualitas */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="p-3.5 rounded-[14px] bg-[#F3F6FB] border border-slate-200/60 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-[#111827] block">
              Kesesuaian Fisik &amp; Legalitas
            </span>
            <span className="text-[10px] text-slate-500">Foto inspeksi akurat</span>
          </div>
          <span className="text-sm font-black text-[#3D77EE]">
            {stats.aspects.accuracy.toFixed(1)}/5
          </span>
        </div>

        <div className="p-3.5 rounded-[14px] bg-[#F3F6FB] border border-slate-200/60 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-[#111827] block">
              Transparansi Biaya &amp; IPL
            </span>
            <span className="text-[10px] text-slate-500">Bebas biaya siluman</span>
          </div>
          <span className="text-sm font-black text-[#3D77EE]">
            {stats.aspects.cost_transparency.toFixed(1)}/5
          </span>
        </div>

        <div className="p-3.5 rounded-[14px] bg-[#F3F6FB] border border-slate-200/60 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-[#111827] block">
              Layanan &amp; Respon Agen
            </span>
            <span className="text-[10px] text-slate-500">Pendampingan sigap</span>
          </div>
          <span className="text-sm font-black text-[#3D77EE]">
            {stats.aspects.agent_service.toFixed(1)}/5
          </span>
        </div>
      </div>

      {/* 3. Banner Benefit Promo Ulasan Pelanggan Baru */}
      {promo && promo.reward_title && (
        <div className="bg-amber-50/90 border border-amber-200/90 rounded-[16px] p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-bold text-amber-950 block">
                Penawaran Reward untuk Pelanggan Unit Ini:
              </span>
              <p className="text-xs text-amber-900/90 mt-0.5">
                Penyewa atau pembeli unit ini berhak memperoleh <strong>{promo.reward_title}</strong> setelah memindai Kode QR Serah Terima dari agen kami.
              </p>
            </div>
          </div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-800 bg-white/80 border border-amber-200 px-3 py-1.5 rounded-lg shrink-0">
            <QrCode className="w-3.5 h-3.5" />
            <span>Klaim via QR Transaksi</span>
          </div>
        </div>
      )}

      {/* 4. Filter Tab Ulasan */}
      <div className="flex items-center justify-between pt-2">
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-[10px]">
          <button
            type="button"
            onClick={() => setFilterType("ALL")}
            className={`px-3 py-1 rounded-[8px] text-xs font-bold transition-all cursor-pointer ${
              filterType === "ALL"
                ? "bg-white text-[#111827] shadow-xs"
                : "text-slate-600 hover:text-[#111827]"
            }`}
          >
            Semua ({testimonials.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterType("SEWA")}
            className={`px-3 py-1 rounded-[8px] text-xs font-bold transition-all cursor-pointer ${
              filterType === "SEWA"
                ? "bg-white text-[#3D77EE] shadow-xs"
                : "text-slate-600 hover:text-[#111827]"
            }`}
          >
            Penyewa ({testimonials.filter((t) => t.transaction_type === "SEWA").length})
          </button>
          <button
            type="button"
            onClick={() => setFilterType("BELI")}
            className={`px-3 py-1 rounded-[8px] text-xs font-bold transition-all cursor-pointer ${
              filterType === "BELI"
                ? "bg-white text-emerald-700 shadow-xs"
                : "text-slate-600 hover:text-[#111827]"
            }`}
          >
            Pembeli ({testimonials.filter((t) => t.transaction_type === "BELI").length})
          </button>
        </div>
      </div>

      {/* 5. Daftar Kartu Ulasan */}
      <div className="space-y-4 pt-1">
        {filteredList.length === 0 ? (
          <div className="text-center py-10 bg-slate-50 rounded-[16px] border border-slate-200/60 space-y-2">
            <MessageSquare className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-xs font-semibold text-slate-500">
              Belum ada ulasan untuk kategori ini.
            </p>
          </div>
        ) : (
          filteredList.map((testi) => {
            const currentHelpful = helpfulMap[testi.id] ?? testi.helpful_count;
            const hasVoted = hasVotedMap[testi.id] ?? false;
            const initials = testi.customer_name
              .split(" ")
              .map((n) => n[0])
              .slice(0, 2)
              .join("")
              .toUpperCase();

            const dateStr = new Date(testi.created_at).toLocaleDateString("id-ID", {
              day: "numeric",
              month: "long",
              year: "numeric",
            });

            return (
              <div
                key={testi.id}
                className="p-5 rounded-[18px] bg-white border border-slate-200/80 shadow-2xs space-y-3 hover:border-slate-300 transition-colors"
              >
                {/* Header Reviewer */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-[#3D77EE] text-white flex items-center justify-center text-xs font-black shadow-xs">
                      {initials}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs sm:text-sm font-bold text-[#111827]">
                          {testi.customer_name}
                        </span>
                        {testi.is_verified && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>
                              {testi.transaction_type === "SEWA"
                                ? "Penyewa Terverifikasi via QR"
                                : "Pembeli Terverifikasi via QR"}
                            </span>
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-500">
                        {testi.stay_duration || (testi.transaction_type === "SEWA" ? "Penyewa Unit" : "Pembeli")} • {dateStr}
                      </span>
                    </div>
                  </div>

                  {/* Rating Bintang */}
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-3.5 h-3.5 ${
                          star <= testi.rating
                            ? "text-amber-400 fill-amber-400"
                            : "text-slate-200"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Badge Reward yang Diklaim */}
                {testi.reward_claimed && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] bg-amber-50 border border-amber-200/80 text-[11px] font-bold text-amber-900 shadow-2xs">
                    <Gift className="w-3 h-3 text-amber-600" />
                    <span>Benefit Terklaim: {testi.reward_claimed}</span>
                  </div>
                )}

                {/* Isi Komentar Ulasan */}
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  "{testi.comment}"
                </p>

                {/* Footer Kartu & Tombol Membantu */}
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3 text-[11px] text-slate-500">
                    <span>Akurasi: {testi.aspect_ratings.accuracy}/5</span>
                    <span>•</span>
                    <span>Biaya: {testi.aspect_ratings.cost_transparency}/5</span>
                    <span>•</span>
                    <span>Layanan Agen: {testi.aspect_ratings.agent_service}/5</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleHelpfulClick(testi.id, testi.helpful_count)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                      hasVoted
                        ? "bg-blue-50 text-[#3D77EE] font-bold"
                        : "bg-slate-100 hover:bg-slate-200 text-slate-600"
                    }`}
                  >
                    <ThumbsUp className="w-3 h-3" />
                    <span>Membantu ({currentHelpful})</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
