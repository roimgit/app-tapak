import { useState, useEffect } from "react";
import PropertyTopHeader from "@/components/owner/properties/PropertyTopHeader";
import PropertyListClient from "@/components/owner/properties/PropertyListClient";
import type { PropertyData } from "@/components/owner/properties/PropertyCardRow";
import { useAuth } from "@/context/AuthContext";
import { fetchOwnerDashboard } from "@/lib/api";
import { formatRupiah } from "@/lib/utils";

export default function OwnerPropertiesPage() {
  const { user } = useAuth();
  const [properties, setProperties] = useState<PropertyData[]>([]);
  const [loading, setLoading] = useState(true);

  const ownerEmail = user?.email || "";

  useEffect(() => {
    let cancelled = false;
    fetchOwnerDashboard()
      .then((dashboard) => {
        if (cancelled) return;
        const formatted: PropertyData[] = (dashboard.properties || []).map((item, index) => {
          const isPending = item.approval_status === "PENDING";
          const isRejected = item.approval_status === "REJECTED";
          const isAvailable = item.is_available !== false;
          const status: PropertyData["status"] = isPending
            ? "review"
            : isRejected || !isAvailable
              ? "tersewa"
              : "aktif";
          const statusText = isPending
            ? "Menunggu Kurasi"
            : isRejected
              ? "Perlu Revisi"
              : !isAvailable
                ? "Tidak Aktif"
                : "Aktif / Tayang";

          const pType =
            item.property_type === "Rumah" || item.property_type === "Ruko"
              ? item.property_type
              : "Apartemen";

          return {
            id: item.id,
            code: `#TPK-${(1001 + index).toString()}`,
            type: pType as PropertyData["type"],
            title: item.title,
            location: `${item.district}, ${item.city} • ${item.area_sqm} m²`,
            imageUrl:
              item.images?.[0] ||
              "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=600&auto=format&fit=crop&q=80",
            photoCount: item.images?.length || 1,
            schemaType: item.transaction_type === "DIJUAL" ? "DIJUAL" : "SEWA BULANAN",
            price: formatRupiah(item.price),
            pricePeriod: item.transaction_type === "DIJUAL" ? "" : "/ bln",
            priceNote: `Deposit: ${item.deposit ? formatRupiah(item.deposit) : "-"} • IPL: ${
              item.maintenance_fee ? formatRupiah(item.maintenance_fee) : "-"
            }`,
            status,
            statusText,
            statusNote: `Diperbarui ${new Date(item.updated_at || Date.now()).toLocaleDateString(
              "id-ID",
              { day: "numeric", month: "short", year: "numeric" }
            )}`,
            tier: (item.verification_tier as PropertyData["tier"]) || "SILVER",
            views: item.views_count || 0,
            leads: item.leads_count || 0,
            score: item.approval_status === "APPROVED" ? 92 : 75,
            scoreLabel: item.approval_status === "APPROVED" ? "Optimal" : "Menunggu",
            slug: item.slug,
          };
        });
        setProperties(formatted);
      })
      .catch((err) => console.error("Gagal memuat listing milik Anda:", err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.email]);

  return (
    <main className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
      <PropertyTopHeader totalCount={properties.length} />
      {loading ? (
        <div className="bg-white rounded-[18px] p-12 text-center border border-slate-200/80 text-xs text-slate-500">
          Memuat daftar properti Anda...
        </div>
      ) : (
        <PropertyListClient initialProperties={properties} ownerEmail={ownerEmail} />
      )}
    </main>
  );
}
