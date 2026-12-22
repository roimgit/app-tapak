import { useState, useEffect } from "react";
import PropertyTopHeader from "@/components/owner/properties/PropertyTopHeader";
import PropertyListClient from "@/components/owner/properties/PropertyListClient";
import type { PropertyData } from "@/components/owner/properties/PropertyCardRow";
import { useAuth } from "@/context/AuthContext";
import { fetchListings } from "@/lib/api";
import { formatRupiah } from "@/lib/utils";

export default function OwnerPropertiesPage() {
  const { user } = useAuth();
  const [properties, setProperties] = useState<PropertyData[]>([]);
  const [loading, setLoading] = useState(true);

  const ownerEmail = user?.email || "admin@admin.com";

  useEffect(() => {
    fetchListings()
      .then((listings) => {
        const formatted: PropertyData[] = listings.map((item, index) => {
          const isAvailable = item.is_available !== false;
          const status = !isAvailable ? "tersewa" : "aktif";
          const statusText = !isAvailable ? "Tidak Aktif" : "Aktif / Tayang";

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
            statusNote: `Diperbarui ${new Date().toLocaleDateString("id-ID", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}`,
            tier: (item.verification_tier as PropertyData["tier"]) || "SILVER",
            views: 120 + ((index * 37) % 800),
            leads: 4 + ((index * 7) % 25),
            score: 85 + (index % 12),
            scoreLabel: "Optimal",
            slug: item.slug,
          };
        });
        setProperties(formatted);
      })
      .catch((err) => console.error("Gagal memuat listing:", err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
      <PropertyTopHeader totalCount={properties.length} />
      <PropertyListClient initialProperties={properties} ownerEmail={ownerEmail} />
    </main>
  );
}
