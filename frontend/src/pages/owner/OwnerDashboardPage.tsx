import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import DashboardHeaderArea from "@/components/owner/DashboardHeaderArea";
import QuotaStatusHeroCard from "@/components/owner/QuotaStatusHeroCard";
import KpiPerformanceRow from "@/components/owner/KpiPerformanceRow";
import ActivePropertiesTable from "@/components/owner/ActivePropertiesTable";
import RecentLeadsFeed from "@/components/owner/RecentLeadsFeed";
import BillingHistorySection from "@/components/owner/BillingHistorySection";
import { useAuth } from "@/context/AuthContext";
import { fetchListings } from "@/lib/api";
import { formatRupiah } from "@/lib/utils";

export default function OwnerDashboardPage() {
  const [searchParams] = useSearchParams();
  const isPaymentSuccess = searchParams.get("payment") === "success";
  const orderId = searchParams.get("orderId");
  const { user } = useAuth();

  const [activePropertiesData, setActivePropertiesData] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const ownerName = user?.name || (user?.email ? user.email.split("@")[0] : "Mitra Pemilik");
  const packageName = user?.activePackage || "Paket Multi-Lapak";
  const quotaTotal = user?.quotaTotal || 5;

  useEffect(() => {
    fetchListings()
      .then((listings) => {
        const ownerEmail = user?.email || "admin@admin.com";
        const ownerListings = listings.filter(
          (l) => !l.owner_email || l.owner_email.toLowerCase() === ownerEmail.toLowerCase()
        );

        const formatted = (ownerListings.length > 0 ? ownerListings : listings.slice(0, 4)).map(
          (l, idx) => ({
            id: l.id,
            title: l.title,
            specs: `${l.district}, ${l.city} • ${l.area_sqm} m²`,
            type: l.property_type === "Rumah" ? "rumah" : "apartemen",
            price: formatRupiah(l.price),
            pricePeriod: "/ bulan",
            daysRemaining: 30 - ((idx * 4) % 20),
            waContacts: 18 + idx * 6,
            imageUrl:
              l.images?.[0] ||
              "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=600&auto=format&fit=crop&q=80",
          })
        );
        setActivePropertiesData(formatted);
      })
      .catch((err) => console.error("Error loading listings:", err))
      .finally(() => setLoading(false));

    // Riwayat pembayaran
    setPayments([
      {
        id: "pay-1",
        order_id: "TPK-SUB-9942",
        amount: 220890,
        payment_method: "QRIS INSTANT",
        status: "SETTLED",
        created_at: new Date(),
      },
    ]);
  }, [user]);

  const quotaUsed = activePropertiesData.length > 0 ? Math.min(activePropertiesData.length, quotaTotal) : 3;
  const quotaAvailable = Math.max(0, quotaTotal - quotaUsed);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
      {/* Banner Konfirmasi Pembayaran Sukses */}
      {isPaymentSuccess && (
        <div className="p-4 sm:p-5 rounded-[18px] bg-emerald-500 text-white shadow-lg shadow-emerald-500/10 animate-in fade-in slide-in-from-top-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[12px] bg-white/20 flex items-center justify-center font-bold text-lg">
                ✓
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                  Pembayaran Terverifikasi
                </span>
                <h2 className="text-lg font-black">Kuota Lapak Berhasil Aktif!</h2>
                <p className="text-xs opacity-90">
                  Transaksi {orderId ? `#${orderId}` : ""} telah lunas. Kuota iklan siap digunakan sekarang.
                </p>
              </div>
            </div>
            <a
              href="#properti"
              className="px-4 py-2 rounded-[10px] bg-white text-emerald-800 text-xs font-bold hover:bg-emerald-50 transition-colors shadow-2xs shrink-0"
            >
              Lihat Properti Saya &darr;
            </a>
          </div>
        </div>
      )}

      {/* 1. Header Area & Banner Notifikasi */}
      <DashboardHeaderArea ownerName={ownerName} quotaAvailable={quotaAvailable} />

      {/* 2. Hero Card: WIDGET STATUS KUOTA LAPAK AKTIF */}
      <QuotaStatusHeroCard
        packageName={packageName}
        quotaTotal={quotaTotal}
        quotaUsed={quotaUsed}
        remainingDays={24}
        endDateFormatted="2 Oktober 2026"
      />

      {/* 3. Row Metrik KPI: Leads WhatsApp, Tayangan, Status Distribusi */}
      <KpiPerformanceRow />

      {/* 4. Grid Utama: Tabel Properti Tayang (8 cols) & Feed Leads WhatsApp (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8">
          <ActivePropertiesTable initialProperties={activePropertiesData} />
        </div>
        <div className="lg:col-span-4">
          <RecentLeadsFeed />
        </div>
      </div>

      {/* 5. Riwayat Tagihan & Pembayaran Otomatis */}
      <BillingHistorySection payments={payments} />
    </div>
  );
}
