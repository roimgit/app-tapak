"use client";

import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Camera,
  MapPin,
  Award,
  Eye,
  MessageCircle,
  Edit,
  AlertCircle,
  Trash2,
  ExternalLink,
  QrCode,
  Clock,
} from "lucide-react";
import PropertyReviewQrModal from "./PropertyReviewQrModal";
import { invalidateListingsClientCache } from "@/lib/api";

export interface PropertyData {
  id: string;
  code: string;
  type: "Apartemen" | "Rumah" | "Ruko";
  title: string;
  location: string;
  imageUrl: string;
  photoCount: number;
  schemaType: string;
  price: string;
  pricePeriod: string;
  priceNote: string;
  status: "aktif" | "review" | "tersewa" | "draft" | "ditolak";
  statusText: string;
  statusNote: string;
  isFeatured?: boolean;
  tier: "GOLD" | "SILVER" | "BRONZE" | "REVIEW";
  views?: number;
  leads?: number;
  score?: number;
  scoreLabel?: string;
  curatorNote?: string;
  tenantInfo?: string;
  slug?: string;
  hasPendingUpdate?: boolean;
}

interface PropertyCardRowProps {
  property: PropertyData;
  onDelete?: (id: string) => void;
  onToggleStatus?: (id: string, isAvailable: boolean) => void;
}

export default function PropertyCardRow({
  property,
  onDelete,
  onToggleStatus,
}: PropertyCardRowProps) {
  const [isEnabled, setIsEnabled] = useState(property.status === "aktif");
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);

  return (
    <div
      className={`bg-white p-4 lg:p-5 rounded-[18px] shadow-xs border border-slate-200/80 hover:shadow-md transition-all ${
        !isEnabled ? "opacity-75 bg-slate-50/50" : ""
      }`}
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 lg:gap-6 items-center">
        {/* Col 1: Unit Info & Thumbnail (4 Cols) */}
        <div className="xl:col-span-4 flex items-start gap-3.5">
          <div className="relative w-28 h-24 sm:w-32 sm:h-28 rounded-xl overflow-hidden shrink-0 bg-slate-100 border border-slate-200/60">
            <img
              src={property.imageUrl}
              alt={property.title}
              className="w-full h-full object-cover"
            />
            <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/70 text-white font-bold text-[10px] backdrop-blur-xs flex items-center gap-1">
              <Camera className="w-3 h-3" />
              <span>{property.photoCount} Foto</span>
            </span>
          </div>

          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold text-[#3D77EE] bg-blue-50 px-2 py-0.5 rounded-md">
                {property.code}
              </span>
              <span className="text-[10px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                {property.type}
              </span>
            </div>

            <Link
              to={property.slug ? `/property/${property.slug}` : "/explore"}
              className="text-sm font-bold text-[#111827] truncate hover:text-[#3D77EE] transition-colors"
            >
              {property.title}
            </Link>

            <p className="text-xs text-slate-500 flex items-center gap-1 truncate">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{property.location}</span>
            </p>
          </div>
        </div>

        {/* Col 2: Schema & Pricing (2 Cols) */}
        <div className="xl:col-span-2 flex flex-col justify-center">
          <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
            {property.schemaType}
          </span>
          <div className="text-sm sm:text-base font-black text-[#111827] mt-0.5">
            {property.price}{" "}
            {property.pricePeriod && (
              <span className="text-xs font-normal text-slate-500">{property.pricePeriod}</span>
            )}
          </div>
          <span className="text-[11px] text-slate-500 mt-0.5 truncate">{property.priceNote}</span>
        </div>

        {/* Col 3: Listing Status & Tier Badge (2 Cols) */}
        <div className="xl:col-span-2 flex flex-col justify-center gap-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <div
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold w-fit ${
                property.status === "aktif"
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                  : property.status === "review"
                  ? "bg-amber-50 text-amber-800 border border-amber-100"
                  : property.status === "ditolak"
                  ? "bg-rose-50 text-rose-800 border border-rose-200"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  property.status === "aktif"
                    ? "bg-emerald-500"
                    : property.status === "review"
                    ? "bg-amber-500"
                    : property.status === "ditolak"
                    ? "bg-rose-500"
                    : "bg-slate-400"
                }`}
              />
              <span className="uppercase tracking-wider">{property.statusText}</span>
            </div>

            <div
              className={`flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold ${
                property.tier === "GOLD"
                  ? "bg-amber-50 text-amber-900 border-amber-200"
                  : property.tier === "SILVER"
                  ? "bg-slate-100 text-slate-700 border-slate-200"
                  : property.tier === "BRONZE"
                  ? "bg-orange-50 text-orange-900 border-orange-200"
                  : "bg-slate-50 text-slate-500 border-slate-200"
              }`}
            >
              <Award
                className={`w-3.5 h-3.5 ${
                  property.tier === "GOLD"
                    ? "text-amber-500"
                    : property.tier === "SILVER"
                    ? "text-slate-400"
                    : "text-orange-500"
                }`}
              />
              <span>{property.tier}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-slate-500 flex items-center gap-1">
              {property.isFeatured && (
                <span className="px-1.5 py-0.2 rounded text-[9.5px] font-bold bg-blue-50 text-[#3D77EE] border border-blue-200">
                  Unggulan
                </span>
              )}
              <span>{property.statusNote}</span>
            </span>

            {property.hasPendingUpdate && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-[#3D77EE] border border-blue-200">
                <Clock className="w-3 h-3 text-[#3D77EE]" />
                <span>Pembaruan Menunggu Persetujuan</span>
              </span>
            )}
          </div>
        </div>

        {/* Col 4: Views & Leads (1 Col on XL, bersih tanpa performance score) */}
        <div className="xl:col-span-1 flex flex-col justify-center gap-1.5">
          {property.status === "review" && property.curatorNote ? (
            <div className="bg-amber-50/80 border border-amber-200/80 p-2 rounded-lg flex flex-col gap-1">
              <div className="flex items-start gap-1">
                <AlertCircle className="w-3 h-3 text-amber-600 mt-0.5 shrink-0" />
                <p className="text-[10px] text-amber-900 leading-tight font-medium line-clamp-2">
                  {property.curatorNote}
                </p>
              </div>
            </div>
          ) : property.status === "tersewa" ? (
            <div className="flex flex-col gap-0.5">
              <span className="text-[9px] uppercase font-bold text-slate-400">
                Tidak Aktif
              </span>
              <div className="flex items-center gap-1 text-slate-500 text-[11px] font-bold">
                <span>Off-Market</span>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              <div className="inline-flex items-center gap-1 bg-slate-50 px-2 py-1 rounded-md border border-[#E2E8F0] text-slate-600 text-xs w-fit">
                <Eye className="w-3 h-3 text-[#3D77EE] shrink-0" />
                <span>
                  <strong className="text-[#111827]">{property.views ?? 0}</strong>
                </span>
              </div>
              <div className="inline-flex items-center gap-1 bg-slate-50 px-2 py-1 rounded-md border border-[#E2E8F0] text-slate-600 text-xs w-fit">
                <MessageCircle className="w-3 h-3 text-[#0EA5E9] shrink-0" />
                <span>
                  <strong className="text-[#111827]">{property.leads ?? 0}</strong>
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Col 5: Quick Actions (3 Cols on XL, luas, rapi, tidak bertumpuk) */}
        <div className="xl:col-span-3 flex items-center justify-start xl:justify-end gap-2 flex-wrap sm:flex-nowrap border-t xl:border-t-0 pt-3 xl:pt-0 border-slate-100">
          {/* Tombol Edit Properti */}
          <Link
            to={`/owner/properti/${property.id}/edit`}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200/80 transition-colors shadow-2xs shrink-0 cursor-pointer"
            title="Edit Data Properti Ini"
          >
            <Edit className="w-3.5 h-3.5 text-slate-600" />
            <span>Edit</span>
          </Link>

          {/* Tombol QR Promo */}
          <button
            type="button"
            onClick={() => setIsQrModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200/90 transition-colors shadow-2xs cursor-pointer shrink-0"
            title="Buat QR Testimoni & Promo Hadiah untuk Pelanggan"
          >
            <QrCode className="w-3.5 h-3.5 text-amber-600" />
            <span>QR Promo</span>
          </button>

          {/* Tombol Halaman Penuh */}
          {property.slug && (
            <Link
              to={`/property/${property.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#3D77EE] bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors shrink-0"
              title="Buka Halaman Penuh Properti di Tab Baru"
            >
              <span>Lihat</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          )}

          {/* Pembatas Halus */}
          <div className="h-5 w-px bg-slate-200 hidden sm:block shrink-0" />

          {/* Micro-interaction toggle switch */}
          <div className="p-0.5 shrink-0 flex items-center">
            <label
              className="relative inline-flex items-center cursor-pointer"
              title={isEnabled ? "Nonaktifkan Listing" : "Aktifkan Listing (Tayangkan)"}
            >
              <input
                type="checkbox"
                checked={isEnabled}
                onChange={async (e) => {
                  const nextVal = e.target.checked;
                  setIsEnabled(nextVal);
                  onToggleStatus?.(property.id, nextVal);
                  try {
                    const res = await fetch(`/api/listings/${property.id}`, {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      credentials: "include",
                      body: JSON.stringify({ is_available: nextVal }),
                    });
                    if (res.ok) {
                      invalidateListingsClientCache();
                    }
                  } catch (err) {
                    console.error("Gagal mengubah status listing:", err);
                  }
                }}
                className="sr-only peer"
              />
              <div className="w-8 h-4.5 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-[#3D77EE]" />
            </label>
          </div>

          {/* Tombol Hapus */}
          {onDelete && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(property.id);
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer shrink-0"
              title="Hapus Listing"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Modal QR Code Testimoni & Promo Reward */}
      <PropertyReviewQrModal
        property={property}
        isOpen={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
      />
    </div>
  );
}
