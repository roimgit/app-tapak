import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import DashboardHeaderArea from "@/components/owner/DashboardHeaderArea";
import QuotaStatusHeroCard from "@/components/owner/QuotaStatusHeroCard";
import KpiPerformanceRow from "@/components/owner/KpiPerformanceRow";
import ActivePropertiesTable from "@/components/owner/ActivePropertiesTable";
import RecentLeadsFeed from "@/components/owner/RecentLeadsFeed";
import BillingHistorySection from "@/components/owner/BillingHistorySection";
import { useAuth } from "@/context/AuthContext";
import { fetchOwnerDashboard, OwnerDashboardResponse } from "@/lib/api";
import { formatRupiah } from "@/lib/utils";

export default function OwnerDashboardPage() {
  const [searchParams] = useSearchParams();
  const isPaymentSuccess = searchParams.get("payment") === "success";
  const orderId = searchParams.get("orderId");
  const { user } = useAuth();

  const [dashboard, setDashboard] = useState<OwnerDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const ownerName = user?.name || (user?.email ? user.email.split("@")[0] : "Mitra Pemilik");

  useEffect(() => {
    let cancelled = false;
    fetchOwnerDashboard()
      .then((data) => {
        if (!cancelled) setDashboard(data);
      })
      .catch((err) => console.error("Error loading owner dashboard:", err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.email]);

  const subscription = dashboard?.subscription ?? null;
  const quotaTotal = subscription?.quota_total ?? 0;
  const quotaUsed = subscription?.quota_used ?? (dashboard?.properties?.length || 0);
  const quotaAvailable = Math.max(0, quotaTotal - quotaUsed);

  const activePropertiesData = (dashboard?.properties || []).map((l) => ({
    id: l.id,
    title: l.title,
    specs: `${l.district}, ${l.city} • ${l.area_sqm} m²`,
    type: (l.property_type === "Rumah" ? "rumah" : "apartemen") as "rumah" | "apartemen",
    price: formatRupiah(l.price),
    pricePeriod: l.transaction_type === "DIJUAL" ? "" : "/ bulan",
    daysRemaining: subscription?.remaining_days ?? 0,
    waContacts: l.leads_count || 0,
    imageUrl:
      l.images?.[0] ||
      "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=600&auto=format&fit=crop&q=80",
  }));

  const endDateFormatted = subscription?.end_date
    ? new Date(subscription.end_date).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : undefined;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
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

      <DashboardHeaderArea
        ownerName={ownerName}
        quotaAvailable={quotaAvailable}
        packageName={subscription?.package_name ?? null}
        endDateFormatted={endDateFormatted}
      />

      <QuotaStatusHeroCard
        hasActiveSubscription={Boolean(subscription)}
        packageName={subscription?.package_name}
        quotaTotal={quotaTotal}
        quotaUsed={quotaUsed}
        remainingDays={subscription?.remaining_days ?? 0}
        endDateFormatted={endDateFormatted}
        loading={loading}
      />

      <KpiPerformanceRow kpi={dashboard?.kpi} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8">
          <ActivePropertiesTable initialProperties={activePropertiesData} />
        </div>
        <div className="lg:col-span-4">
          <RecentLeadsFeed
            leads={dashboard?.recentLeads || []}
            unreadCount={dashboard?.sidebarCounts?.unreadLeadsCount || 0}
          />
        </div>
      </div>

      <BillingHistorySection
        payments={(dashboard?.payments || []).map((p) => ({
          ...p,
          created_at: new Date(p.created_at),
        }))}
      />
    </div>
  );
}
