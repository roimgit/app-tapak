"use client";

import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  User,
  Phone,
  Mail,
  Building,
  FileText,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
} from "lucide-react";
import { formatRupiah } from "@/lib/utils";

interface PaymentCustomerInfoFormProps {
  planId: string;
  billingMode: string;
  initialName: string;
  initialPhone: string;
  initialEmail: string;
  onProceed: (data: {
    name: string;
    phone: string;
    agency?: string;
    notes?: string;
  }) => void;
  isLoading?: boolean;
}

export default function PaymentCustomerInfoForm({
  planId,
  billingMode,
  initialName,
  initialPhone,
  initialEmail,
  onProceed,
  isLoading = false,
}: PaymentCustomerInfoFormProps) {
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [agency, setAgency] = useState("");
  const [notes, setNotes] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Detail paket ringkas
  const isHemat = billingMode === "hemat";
  const planName =
    planId === "single"
      ? "Single Lapak"
      : planId === "juragan"
      ? "Juragan Properti"
      : "Multi Lapak";

  const quota =
    planId === "single" ? "1 Listing" : planId === "juragan" ? "15 Listing" : "5 Listing";

  const duration =
    planId === "single"
      ? isHemat
        ? "90 Hari"
        : "30 Hari"
      : planId === "juragan"
      ? isHemat
        ? "180 Hari"
        : "90 Hari"
      : isHemat
      ? "90 Hari"
      : "60 Hari";

  const priceBase =
    planId === "single"
      ? isHemat
        ? 190000
        : 75000
      : planId === "juragan"
      ? isHemat
        ? 1150000
        : 450000
      : isHemat
      ? 499000
      : 199000;

  const tax = Math.round(priceBase * 0.11);
  const totalPrice = priceBase + tax;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();

    if (!trimmedName) {
      setErrorMsg("Nama lengkap penanggung jawab wajib diisi.");
      return;
    }

    // Validasi nomor telepon Indonesia (minimal 10 digit, format 08 atau 62)
    const phoneClean = trimmedPhone.replace(/[\s-]/g, "");
    if (phoneClean.length < 10 || !/^(08|628|\+628)[0-9]{8,12}$/.test(phoneClean)) {
      setErrorMsg("Nomor WhatsApp tidak valid. Masukkan nomor aktif (contoh: 08123456789).");
      return;
    }

    onProceed({
      name: trimmedName,
      phone: phoneClean,
      agency: agency.trim(),
      notes: notes.trim(),
    });
  };

  return (
    <div className="bg-white rounded-[18px] border border-[#E2E8F0] shadow-2xs p-6 sm:p-8">
      {/* Header Form */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100">
        <div>
          <span className="text-[11px] font-bold text-[#3D77EE] uppercase tracking-wider block">
            Langkah 1 Dari 2
          </span>
          <h2 className="text-lg sm:text-xl font-bold text-[#111827] mt-0.5">
            Lengkapi Data Informasi Pemilik Properti
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Data ini digunakan untuk aktivasi kuota sewa lapak dan integrasi tombol kontak WhatsApp.
          </p>
        </div>

        {/* Rincian Singkat Paket Terpilih */}
        <div className="self-start sm:self-auto px-3.5 py-2 rounded-[12px] bg-blue-50 border border-blue-100 flex items-center gap-3">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block">
              Paket Terpilih
            </span>
            <span className="text-xs font-bold text-[#111827]">
              {planName} • {quota}
            </span>
          </div>
          <Link
            to="/paket-iklan"
            className="text-[11px] font-bold text-[#3D77EE] hover:underline"
          >
            Ubah
          </Link>
        </div>
      </div>

      {errorMsg && (
        <div className="mt-4 p-3 rounded-[10px] bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Form Input */}
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Nama Lengkap */}
          <div>
            <label className="block text-xs font-bold text-[#111827] mb-1.5">
              Nama Lengkap / Kontak Utama <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Budi Santoso"
                required
                className="w-full pl-10 pr-3.5 py-2.5 rounded-[10px] border border-slate-200 text-xs text-[#111827] focus:outline-hidden focus:border-[#3D77EE] focus:ring-1 focus:ring-[#3D77EE]"
              />
            </div>
            <span className="text-[10px] text-slate-400 mt-1 block">
              Ditampilkan sebagai penanggung jawab unit listing.
            </span>
          </div>

          {/* Nomor WhatsApp */}
          <div>
            <label className="block text-xs font-bold text-[#111827] mb-1.5">
              Nomor WhatsApp Aktif <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="08xxxxxxxxxx"
                required
                className="w-full pl-10 pr-3.5 py-2.5 rounded-[10px] border border-slate-200 text-xs text-[#111827] focus:outline-hidden focus:border-[#3D77EE] focus:ring-1 focus:ring-[#3D77EE]"
              />
            </div>
            <span className="text-[10px] text-slate-400 mt-1 block">
              Calon penyewa/pembeli akan langsung menghubungi nomor ini.
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Email Terdaftar */}
          <div>
            <label className="block text-xs font-bold text-[#111827] mb-1.5">
              Email Akun Tapak (Terverifikasi)
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={initialEmail}
                readOnly
                disabled
                className="w-full pl-10 pr-3.5 py-2.5 rounded-[10px] border border-slate-200 bg-slate-50 text-xs text-slate-500 cursor-not-allowed"
              />
            </div>
            <span className="text-[10px] text-emerald-600 font-semibold mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              Terkonfirmasi dengan sesi login Anda.
            </span>
          </div>

          {/* Nama Agensi / Kantor */}
          <div>
            <label className="block text-xs font-bold text-[#111827] mb-1.5">
              Nama Agensi / Bisnis Properti <span className="text-slate-400 font-normal">(Opsional)</span>
            </label>
            <div className="relative">
              <Building className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={agency}
                onChange={(e) => setAgency(e.target.value)}
                placeholder="Contoh: Era Prima / Independen"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-[10px] border border-slate-200 text-xs text-[#111827] focus:outline-hidden focus:border-[#3D77EE] focus:ring-1 focus:ring-[#3D77EE]"
              />
            </div>
            <span className="text-[10px] text-slate-400 mt-1 block">
              Kosongkan bila Anda pemilik langsung perorangan.
            </span>
          </div>
        </div>

        {/* Catatan Tambahan */}
        <div>
          <label className="block text-xs font-bold text-[#111827] mb-1.5">
            Catatan Tambahan / Preferensi Khusus <span className="text-slate-400 font-normal">(Opsional)</span>
          </label>
          <div className="relative">
            <FileText className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Mohon aktivasi diprioritaskan sebelum pukul 17:00 WIB"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-[10px] border border-slate-200 text-xs text-[#111827] focus:outline-hidden focus:border-[#3D77EE] focus:ring-1 focus:ring-[#3D77EE]"
            />
          </div>
        </div>

        {/* Banner Keamanan & Total Biaya */}
        <div className="mt-5 p-4 rounded-[14px] bg-[#F3F6FB] border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-slate-600">
            <ShieldCheck className="w-4 h-4 text-[#3D77EE] shrink-0" />
            <span>
              Total Tagihan Termasuk PPN 11%:{" "}
              <strong className="text-[#111827] font-bold text-sm">
                {formatRupiah(totalPrice)}
              </strong>{" "}
              ({duration})
            </span>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[10px] bg-[#3D77EE] hover:bg-[#2B55AB] text-white text-xs font-bold transition-all shadow-md shadow-blue-500/20 active:scale-[0.98] cursor-pointer disabled:opacity-50"
          >
            <span>{isLoading ? "Menyiapkan Transaksi..." : "Lanjut ke Pembayaran"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
