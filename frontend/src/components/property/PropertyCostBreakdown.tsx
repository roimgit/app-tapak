import React from "react";
import { ShieldCheck } from "lucide-react";
import { ListingItem } from "@/lib/types";
import { formatRupiah } from "@/lib/utils";

interface PropertyCostBreakdownProps {
  listing: ListingItem;
}

export default function PropertyCostBreakdown({ listing }: PropertyCostBreakdownProps) {
  const isDijual = listing.transaction_type === "DIJUAL";
  const customFeeItems = listing.specs?.fee_items;
  const hasCustomFees = Array.isArray(customFeeItems) && customFeeItems.length > 0;
  const activeFeeItems = hasCustomFees ? customFeeItems.filter((f) => f.is_active !== false) : [];

  // ==========================================
  // 1. TAMPILAN PROPERTI DIJUAL
  // ==========================================
  if (isDijual) {
    if (hasCustomFees && activeFeeItems.length > 0) {
      const buyerAdditionalCost = activeFeeItems
        .filter((f) => f.payer !== "PENJUAL")
        .reduce((sum, f) => {
          const amt = Number(f.amount) || 0;
          if (f.payer === "BAGI_DUA") return sum + Math.round(amt / 2);
          return sum + amt;
        }, 0);

      const totalEstimate = listing.price + buyerAdditionalCost;

      return (
        <div className="bg-white rounded-[10px] p-6 sm:p-7 border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
            <div>
              <h2 className="text-lg font-bold text-[#111827]">Estimasi Biaya Transaksi &amp; Pembelian</h2>
              <p className="text-xs text-[#687280] mt-0.5">
                Rincian transparansi biaya dari pemilik unit. Angka final sesuai kesepakatan notaris &amp; PPAT.
              </p>
            </div>
            <span className="hidden sm:flex items-center gap-1 text-xs font-semibold px-2.5 py-1 bg-blue-50 text-[#3D77EE] rounded-full border border-blue-200">
              <ShieldCheck className="w-4 h-4" />
              Panduan Tapak.
            </span>
          </div>

          <div className="space-y-3.5">
            {/* Harga Pokok */}
            <div className="flex items-center justify-between p-3.5 rounded-[8px] bg-slate-50 border border-slate-200">
              <div>
                <span className="text-sm font-bold text-[#111827] block">Harga Jual Pokok Properti</span>
                <span className="text-xs text-[#687280]">Nilai dasar kesepakatan transaksi unit</span>
              </div>
              <span className="text-base font-extrabold text-[#111827]">{formatRupiah(listing.price)}</span>
            </div>

            {/* Dynamic Active Fees */}
            {activeFeeItems.map((fee) => {
              const isBagiDua = fee.payer === "BAGI_DUA";
              const isPenjual = fee.payer === "PENJUAL";
              const effectiveAmount = isBagiDua ? Math.round(fee.amount / 2) : fee.amount;

              return (
                <div
                  key={fee.id}
                  className={`flex items-center justify-between p-3.5 rounded-[8px] border transition-colors ${
                    isPenjual
                      ? "bg-emerald-50/50 border-emerald-100"
                      : "bg-blue-50/40 border-blue-100"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#111827]">{fee.name}</span>
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                          isPenjual
                            ? "bg-emerald-100 text-emerald-700"
                            : isBagiDua
                            ? "bg-purple-100 text-purple-700"
                            : "bg-blue-100 text-[#3D77EE]"
                        }`}
                      >
                        {isPenjual
                          ? "Ditanggung Penjual"
                          : isBagiDua
                          ? "Bagi Dua (50% Pembeli)"
                          : "Ditanggung Pembeli"}
                      </span>
                    </div>
                    <span className="text-xs text-[#687280]">
                      {fee.period === "BULANAN"
                        ? "Iuran rutin bulanan"
                        : fee.period === "SEKALI_BAYAR"
                        ? "Biaya legalitas / sekali bayar saat transaksi"
                        : "Biaya berkala"}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-base font-bold text-[#111827]">
                      {isPenjual ? "Gratis (0)" : `+ ${formatRupiah(effectiveAmount)}`}
                    </span>
                    {isBagiDua && (
                      <span className="text-[10px] text-slate-400 block">
                        (Total: {formatRupiah(fee.amount)})
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 pt-5 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-blue-50/50 to-transparent p-4 rounded-[8px]">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#3D77EE]">
                Total Estimasi Investasi Pembeli:
              </span>
              <p className="text-xs text-[#687280]">
                (Harga Jual + Seluruh Biaya &amp; Pajak yang Ditanggung Pembeli)
              </p>
            </div>
            <span className="text-2xl font-extrabold text-[#111827]">{formatRupiah(totalEstimate)}</span>
          </div>
        </div>
      );
    }

    // Fallback Legacy DIJUAL
    const notaryCost = Math.round(listing.price * 0.01);
    const transferCost = Math.round(listing.price * 0.005);
    const totalEstimate = listing.price + notaryCost + transferCost;

    return (
      <div className="bg-white rounded-[10px] p-6 sm:p-7 border border-slate-200 shadow-xs">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
          <div>
            <h2 className="text-lg font-bold text-[#111827]">Estimasi Biaya Pembelian</h2>
            <p className="text-xs text-[#687280] mt-0.5">
              Estimasi biaya di luar harga jual. Angka final sesuai kesepakatan notaris.
            </p>
          </div>
          <span className="hidden sm:flex items-center gap-1 text-xs font-semibold px-2.5 py-1 bg-blue-50 text-[#3D77EE] rounded-full border border-blue-200">
            <ShieldCheck className="w-4 h-4" />
            Panduan Tapak.
          </span>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between p-3.5 rounded-[8px] bg-slate-50 border border-slate-200">
            <div>
              <span className="text-sm font-bold text-[#111827] block">Harga Jual Properti</span>
              <span className="text-xs text-[#687280]">Harga yang disepakati antara penjual dan pembeli</span>
            </div>
            <span className="text-base font-extrabold text-[#111827]">{formatRupiah(listing.price)}</span>
          </div>

          <div className="flex items-center justify-between p-3.5 rounded-[8px] bg-blue-50/50 border border-blue-100">
            <div>
              <span className="text-sm font-bold text-[#111827] block">Estimasi Biaya Notaris / PPAT</span>
              <span className="text-xs text-[#687280]">~1% dari nilai transaksi (bervariasi per notaris)</span>
            </div>
            <span className="text-base font-bold text-[#3D77EE]">~{formatRupiah(notaryCost)}</span>
          </div>

          <div className="flex items-center justify-between p-3.5 rounded-[8px] bg-slate-50 border border-slate-200">
            <div>
              <span className="text-sm font-bold text-[#111827] block">Estimasi Biaya Balik Nama (BBN)</span>
              <span className="text-xs text-[#687280]">~0.5% dari NJOP/nilai transaksi</span>
            </div>
            <span className="text-base font-bold text-[#111827]">~{formatRupiah(transferCost)}</span>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-blue-50/50 to-transparent p-4 rounded-[8px]">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#3D77EE]">
              Total Estimasi Biaya:
            </span>
            <p className="text-xs text-[#687280]">(Harga Jual + Notaris + Balik Nama)</p>
          </div>
          <span className="text-2xl font-extrabold text-[#111827]">{formatRupiah(totalEstimate)}</span>
        </div>
      </div>
    );
  }

  // ==========================================
  // 2. TAMPILAN PROPERTI DISEWAKAN
  // ==========================================
  if (hasCustomFees && activeFeeItems.length > 0) {
    const rentalPeriodLabel = listing.specs?.rental_period === "TAHUN" ? "/thn" : "/bln";
    const monthlyFeesTotal = activeFeeItems
      .filter((f) => f.period === "BULANAN" && f.payer !== "PEMILIK")
      .reduce((sum, f) => sum + (Number(f.amount) || 0), 0);

    const oneTimeFeesTotal = activeFeeItems
      .filter((f) => f.period === "SEKALI_BAYAR" && f.payer !== "PEMILIK")
      .reduce((sum, f) => sum + (Number(f.amount) || 0), 0);

    const firstMonthTotal = listing.price + monthlyFeesTotal + oneTimeFeesTotal;

    return (
      <div className="bg-white rounded-[10px] p-6 sm:p-7 border border-slate-200 shadow-xs">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
          <div>
            <h2 className="text-lg font-bold text-[#111827]">Rincian Biaya Transparan Sewa</h2>
            <p className="text-xs text-[#687280] mt-0.5">
              Standar transparansi Tapak.: Rincian biaya all-in terverifikasi dari pemilik unit tanpa biaya terselubung.
            </p>
          </div>
          <span className="hidden sm:flex items-center gap-1 text-xs font-semibold px-2.5 py-1 bg-blue-50 text-[#3D77EE] rounded-full border border-blue-200">
            <ShieldCheck className="w-4 h-4" />
            Audit Tim Tapak.
          </span>
        </div>

        <div className="space-y-3.5">
          {/* Harga Sewa Pokok */}
          <div className="flex items-center justify-between p-3.5 rounded-[8px] bg-slate-50 border border-slate-200">
            <div>
              <span className="text-sm font-bold text-[#111827] block">Harga Sewa Pokok Unit</span>
              <span className="text-xs text-[#687280]">
                Pembayaran pokok sewa hunian {listing.specs?.rental_period === "TAHUN" ? "per tahun" : "per bulan"}
              </span>
            </div>
            <span className="text-base font-extrabold text-[#111827]">
              {formatRupiah(listing.price)} {rentalPeriodLabel}
            </span>
          </div>

          {/* Dynamic Active Fees */}
          {activeFeeItems.map((fee) => {
            const isPemilik = fee.payer === "PEMILIK";
            const isDeposit = fee.id.includes("deposit") || fee.name.toLowerCase().includes("deposit");

            return (
              <div
                key={fee.id}
                className={`flex items-center justify-between p-3.5 rounded-[8px] border transition-colors ${
                  isDeposit
                    ? "bg-amber-50/70 border-amber-200"
                    : isPemilik
                    ? "bg-emerald-50/50 border-emerald-100"
                    : "bg-blue-50/40 border-blue-100"
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-sm font-bold ${
                        isDeposit ? "text-amber-950" : "text-[#111827]"
                      }`}
                    >
                      {fee.name}
                    </span>
                    {isPemilik ? (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-700">
                        Ditanggung Pemilik (Free)
                      </span>
                    ) : isDeposit ? (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                        Refundable
                      </span>
                    ) : (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-blue-100 text-[#3D77EE]">
                        {fee.period === "BULANAN" ? "Iuran Rutin" : "Sekali Bayar"}
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-xs ${
                      isDeposit ? "text-amber-800" : "text-[#687280]"
                    }`}
                  >
                    {isDeposit
                      ? "Uang jaminan yang dikembalikan 100% setelah masa sewa selesai tanpa kerusakan"
                      : fee.period === "BULANAN"
                      ? "Ditagihkan setiap bulan bersama sewa pokok"
                      : "Dibayarkan satu kali di muka saat tanda tangan sewa"}
                  </span>
                </div>
                <span
                  className={`text-base font-bold ${
                    isDeposit
                      ? "text-amber-900"
                      : isPemilik
                      ? "text-emerald-700"
                      : "text-[#111827]"
                  }`}
                >
                  {isPemilik
                    ? "Gratis"
                    : `${formatRupiah(fee.amount)} ${
                        fee.period === "BULANAN" ? "/bln" : ""
                      }`}
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-6 pt-5 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-blue-50/50 to-transparent p-4 rounded-[8px]">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#3D77EE]">
              Total Estimasi Masuk Pertama:
            </span>
            <p className="text-xs text-[#687280]">
              (Sewa Pokok + Seluruh Iuran Rutin Bulanan + Deposit Jaminan)
            </p>
          </div>
          <div className="text-left sm:text-right">
            <span className="text-2xl font-extrabold text-[#111827]">
              {formatRupiah(firstMonthTotal)}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // Fallback Legacy DISEWAKAN
  const firstMonthTotal =
    listing.price + listing.maintenance_fee + listing.utility_estimate + listing.deposit;

  return (
    <div className="bg-white rounded-[10px] p-6 sm:p-7 border border-slate-200 shadow-xs">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
        <div>
          <h2 className="text-lg font-bold text-[#111827]">Rincian Biaya Transparan</h2>
          <p className="text-xs text-[#687280] mt-0.5">
            Standar transparansi Tapak.: Tidak ada biaya tersembunyi saat tanda tangan kontrak
          </p>
        </div>
        <span className="hidden sm:flex items-center gap-1 text-xs font-semibold px-2.5 py-1 bg-blue-50 text-[#3D77EE] rounded-full border border-blue-200">
          <ShieldCheck className="w-4 h-4" />
          Audit Tim Tapak.
        </span>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between p-3.5 rounded-[8px] bg-slate-50 border border-slate-200">
          <div>
            <span className="text-sm font-bold text-[#111827] block">Harga Sewa Pokok</span>
            <span className="text-xs text-[#687280]">Pembayaran sewa unit hunian per bulan</span>
          </div>
          <span className="text-base font-extrabold text-[#111827]">
            {formatRupiah(listing.price)}/bln
          </span>
        </div>

        <div className="flex items-center justify-between p-3.5 rounded-[8px] bg-blue-50/50 border border-blue-100">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold text-[#111827]">
                Biaya Pengelolaan Lingkungan (IPL)
              </span>
              <span className="text-[11px] font-bold text-[#3D77EE] bg-blue-100 px-1.5 py-0.5 rounded">
                Transparan
              </span>
            </div>
            <span className="text-xs text-[#687280]">
              Maintenance gedung, kebersihan, keamanan 24 jam, dan fasilitas klub
            </span>
          </div>
          <span className="text-base font-bold text-[#3D77EE]">
            {formatRupiah(listing.maintenance_fee)}/bln
          </span>
        </div>

        <div className="flex items-center justify-between p-3.5 rounded-[8px] bg-slate-50 border border-slate-200">
          <div>
            <span className="text-sm font-bold text-[#111827] block">
              Estimasi Utilitas (Listrik, Air &amp; Wifi)
            </span>
            <span className="text-xs text-[#687280]">
              Perkiraan pemakaian normal berdasarkan data historis unit sejenis
            </span>
          </div>
          <span className="text-base font-bold text-[#111827]">
            {formatRupiah(listing.utility_estimate)}/bln
          </span>
        </div>

        <div className="flex items-center justify-between p-3.5 rounded-[8px] bg-amber-50/60 border border-amber-200">
          <div>
            <span className="text-sm font-bold text-amber-950 block">
              Deposit Jaminan (Refundable)
            </span>
            <span className="text-xs text-amber-800">
              Uang jaminan yang dikembalikan 100% saat masa sewa selesai tanpa kerusakan
            </span>
          </div>
          <span className="text-base font-bold text-amber-900">{formatRupiah(listing.deposit)}</span>
        </div>
      </div>

      <div className="mt-6 pt-5 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-blue-50/50 to-transparent p-4 rounded-[8px]">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#3D77EE]">
            Total Estimasi Masuk Pertama:
          </span>
          <p className="text-xs text-[#687280]">(Sewa Bln 1 + IPL + Utilitas + Deposit)</p>
        </div>
        <div className="text-left sm:text-right">
          <span className="text-2xl font-extrabold text-[#111827]">
            {formatRupiah(firstMonthTotal)}
          </span>
        </div>
      </div>
    </div>
  );
}
