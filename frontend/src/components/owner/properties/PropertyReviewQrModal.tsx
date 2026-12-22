"use client";

import React, { useState, useEffect, useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  X,
  QrCode,
  Gift,
  Copy,
  Check,
  Download,
  Printer,
  CheckCircle2,
  ShieldCheck,
  ExternalLink,
  ChevronRight,
  Info,
} from "lucide-react";
import { PropertyData } from "./PropertyCardRow";

interface PropertyReviewQrModalProps {
  property: PropertyData | null;
  isOpen: boolean;
  onClose: () => void;
}

const PRESET_PROMOS = [
  {
    title: "Voucher Belanja Furnitur Rp 250.000",
    description: "Voucher belanja mitra IKEA / Informa untuk melengkapi perabotan hunian baru.",
    terms: "Klaim via WhatsApp agen dengan menyertakan bukti kode voucher unik.",
  },
  {
    title: "Potongan Bebas IPL 1 Bulan Pertama",
    description: "Kompensasi subsidi iuran pemeliharaan lingkungan gedung pada bulan pertama tinggal.",
    terms: "Berlaku untuk penyewa dengan masa sewa minimal 6 bulan.",
  },
  {
    title: "Voucher Token Listrik / Utilitas Rp 150.000",
    description: "Token listrik prabayar PLN atau subsidi tagihan air PDAM langsung cair.",
    terms: "Diberikan langsung oleh agen setelah ulasan terverifikasi tayang.",
  },
  {
    title: "Cashback Biaya Notaris / Admin Rp 500.000",
    description: "Cashback tunai atau potongan biaya legalitas transaksi jual-beli properti.",
    terms: "Berlaku khusus untuk transaksi pembelian unit berlegalitas resmi.",
  },
];

export default function PropertyReviewQrModal({
  property,
  isOpen,
  onClose,
}: PropertyReviewQrModalProps) {
  const [activeTab, setActiveTab] = useState<"qr" | "promo">("qr");
  const [selectedPresetIndex, setSelectedPresetIndex] = useState<number>(0);
  const [customPromo, setCustomPromo] = useState(false);
  const [rewardTitle, setRewardTitle] = useState(PRESET_PROMOS[0].title);
  const [rewardDesc, setRewardDesc] = useState(PRESET_PROMOS[0].description);
  const [rewardTerms, setRewardTerms] = useState(PRESET_PROMOS[0].terms);
  const [isCopied, setIsCopied] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const qrRef = useRef<HTMLDivElement>(null);

  // Ambil promo eksisting dari API saat modal dibuka
  useEffect(() => {
    if (!property?.id || !isOpen) return;

    fetch(`/api/properties/${property.id}/review-promo`)
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.promo) {
          setRewardTitle(d.promo.reward_title);
          setRewardDesc(d.promo.reward_description || "");
          setRewardTerms(d.promo.reward_terms || "");
          const matchIdx = PRESET_PROMOS.findIndex(
            (p) => p.title.toLowerCase() === d.promo.reward_title.toLowerCase()
          );
          if (matchIdx >= 0) {
            setSelectedPresetIndex(matchIdx);
            setCustomPromo(false);
          } else {
            setCustomPromo(true);
          }
        }
      })
      .catch(() => {});
  }, [property?.id, isOpen]);

  if (!isOpen || !property) return null;

  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const propertySlug = property.slug || property.id;
  const reviewUrl = `${origin}/property/${propertySlug}/ulasan?propId=${property.id}&reward=${encodeURIComponent(
    rewardTitle
  )}&ref=qr_agent`;

  const handleSelectPreset = (index: number) => {
    setSelectedPresetIndex(index);
    setCustomPromo(false);
    setRewardTitle(PRESET_PROMOS[index].title);
    setRewardDesc(PRESET_PROMOS[index].description);
    setRewardTerms(PRESET_PROMOS[index].terms);
  };

  const handleSavePromo = async () => {
    setIsSaving(true);
    setSaveSuccess(false);
    try {
      await fetch(`/api/properties/${property.id}/review-promo`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          reward_title: rewardTitle,
          reward_description: rewardDesc,
          reward_terms: rewardTerms,
        }),
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error("Gagal menyimpan promo:", err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopyLink = () => {
    if (typeof navigator !== "undefined") {
      navigator.clipboard.writeText(reviewUrl);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    }
  };

  const handleDownloadQr = () => {
    if (!qrRef.current) return;
    const svg = qrRef.current.querySelector("svg");
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new Image();

    img.onload = () => {
      canvas.width = 600;
      canvas.height = 600;
      if (ctx) {
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, 600, 600);
        ctx.drawImage(img, 50, 50, 500, 500);
        const pngFile = canvas.toDataURL("image/png");
        const downloadLink = document.createElement("a");
        downloadLink.download = `QR-Ulasan-${property.code}.png`;
        downloadLink.href = pngFile;
        downloadLink.click();
      }
    };
    img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));
  };

  const handlePrintCard = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-[24px] max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden my-8">
        {/* Header Modal */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 text-[#3D77EE] flex items-center justify-center shadow-2xs">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#111827] flex items-center gap-2">
                <span>QR Ulasan & Promo Hadiah</span>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-blue-100 text-[#3D77EE]">
                  {property.code}
                </span>
              </h2>
              <p className="text-xs text-slate-500">
                Berikan ke pembeli/penyewa riil saat serah terima kunci untuk testimoni terverifikasi.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200/50 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigasi */}
        <div className="px-6 pt-3 border-b border-slate-100 flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("qr")}
            className={`pb-3 px-3 text-xs font-bold border-b-2 transition-all cursor-pointer ${
              activeTab === "qr"
                ? "border-[#3D77EE] text-[#3D77EE]"
                : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
          >
            1. Kode QR & Kartu Pelanggan
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("promo")}
            className={`pb-3 px-3 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === "promo"
                ? "border-[#3D77EE] text-[#3D77EE]"
                : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
          >
            <Gift className="w-3.5 h-3.5 text-amber-500" />
            <span>2. Atur Penawaran Promo Reward</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6">
          {activeTab === "qr" ? (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              {/* Box Kartu Cetak QR Pelanggan */}
              <div
                ref={qrRef}
                className="md:col-span-6 bg-[#F3F6FB] p-5 rounded-[20px] border border-blue-200/80 flex flex-col items-center text-center shadow-xs"
              >
                <div className="flex items-center gap-1.5 mb-2">
                  <span className="text-xs font-black text-[#111827]">
                    Tapak<span className="text-[#3D77EE]">.</span>
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">•</span>
                  <span className="text-[10px] font-bold text-[#3D77EE] uppercase tracking-wider">
                    Ulasan Terverifikasi
                  </span>
                </div>

                {/* QR Code Canvas */}
                <div className="p-3 bg-white rounded-[16px] shadow-sm border border-slate-200/60 my-2">
                  <QRCodeSVG
                    value={reviewUrl}
                    size={160}
                    level="H"
                    includeMargin={false}
                    fgColor="#111827"
                  />
                </div>

                <span className="text-xs font-bold text-[#111827] mt-1 max-w-[200px] truncate">
                  {property.title}
                </span>

                {/* Badge Promo Hadiah Terpasang */}
                <div className="mt-2.5 px-3 py-1.5 rounded-[10px] bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-bold flex items-center gap-1.5 shadow-2xs">
                  <Gift className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span className="truncate">{rewardTitle}</span>
                </div>

                <p className="text-[10px] text-slate-500 mt-2 leading-relaxed">
                  Scan dengan kamera smartphone untuk mengisi testimoni & klaim voucher reward Anda.
                </p>
              </div>

              {/* Sisi Kanan: Panduan Agen & Tombol Aksi */}
              <div className="md:col-span-6 flex flex-col gap-4">
                <div className="bg-blue-50/70 border border-blue-100 p-3.5 rounded-[14px]">
                  <h4 className="text-xs font-bold text-[#111827] flex items-center gap-1.5 mb-1">
                    <CheckCircle2 className="w-4 h-4 text-[#3D77EE]" />
                    <span>Strategi Penawaran Efektif:</span>
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Pelanggan riil akan dengan senang hati meluangkan waktu 1–2 menit memberikan ulasan karena ada kompensasi benefit reward yang jelas.
                  </p>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Tautan Langsung Ulasan:
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={reviewUrl}
                      className="bg-slate-50 border border-slate-200 rounded-[10px] px-3 py-2 text-xs text-slate-700 w-full truncate select-all focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-[10px] text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{isCopied ? "Tersalin" : "Salin"}</span>
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handleDownloadQr}
                    className="flex-1 py-2.5 px-3 bg-[#3D77EE] hover:bg-[#2B55AB] text-white text-xs font-bold rounded-[10px] shadow-2xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Unduh Gambar QR</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("promo")}
                    className="py-2.5 px-3 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold rounded-[10px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Gift className="w-3.5 h-3.5 text-amber-600" />
                    <span>Ubah Promo</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-amber-50/80 border border-amber-200/80 p-3.5 rounded-[14px] flex items-start gap-2.5">
                <Gift className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900 leading-relaxed">
                  <strong>Pilih atau Buat Promo Menarik Sendiri:</strong>
                  <p className="mt-0.5">
                    Penawaran ini akan langsung terpampang di bagian atas formulir ulasan ketika pelanggan memindai QR code Anda.
                  </p>
                </div>
              </div>

              {/* Pilihan Preset Promo */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-[#111827] block">
                  Pilihan Reward Populer:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {PRESET_PROMOS.map((preset, idx) => (
                    <button
                      key={preset.title}
                      type="button"
                      onClick={() => handleSelectPreset(idx)}
                      className={`p-3 rounded-[12px] border text-left transition-all cursor-pointer ${
                        !customPromo && selectedPresetIndex === idx
                          ? "bg-blue-50/80 border-[#3D77EE] text-[#111827] ring-1 ring-[#3D77EE]"
                          : "bg-white border-slate-200 hover:border-slate-300 text-slate-700"
                      }`}
                    >
                      <span className="text-xs font-bold block mb-0.5">
                        {preset.title}
                      </span>
                      <p className="text-[11px] text-slate-500 leading-relaxed line-clamp-2">
                        {preset.description}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Input */}
              <div className="pt-2 border-t border-slate-100 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#111827]">
                    Judul Reward / Benefit Promo:
                  </label>
                  <button
                    type="button"
                    onClick={() => setCustomPromo(true)}
                    className="text-[11px] font-semibold text-[#3D77EE] hover:underline cursor-pointer"
                  >
                    Gunakan Teks Kustom
                  </button>
                </div>
                <input
                  type="text"
                  value={rewardTitle}
                  onChange={(e) => {
                    setRewardTitle(e.target.value);
                    setCustomPromo(true);
                  }}
                  placeholder="Contoh: Voucher Belanja Furnitur Rp 250.000"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-[10px] text-xs font-medium text-[#111827] focus:bg-white focus:border-[#3D77EE] outline-none"
                />

                <label className="text-xs font-bold text-[#111827] block pt-1">
                  Syarat &amp; Cara Klaim Reward:
                </label>
                <textarea
                  rows={2}
                  value={rewardTerms}
                  onChange={(e) => setRewardTerms(e.target.value)}
                  placeholder="Contoh: Klaim via WhatsApp agen dengan menyertakan kode voucher unik setelah ulasan selesai."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-[10px] text-xs font-medium text-[#111827] focus:bg-white focus:border-[#3D77EE] outline-none resize-none"
                />
              </div>

              {/* Simpan & Kembali */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setActiveTab("qr")}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  ← Kembali ke Tampilan QR
                </button>

                <button
                  type="button"
                  onClick={handleSavePromo}
                  disabled={isSaving}
                  className="px-4 py-2 bg-[#3D77EE] hover:bg-[#2B55AB] text-white text-xs font-bold rounded-[10px] shadow-2xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {isSaving ? (
                    <span>Menyimpan...</span>
                  ) : saveSuccess ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Tersimpan!</span>
                    </>
                  ) : (
                    <span>Simpan Pengaturan Promo</span>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
