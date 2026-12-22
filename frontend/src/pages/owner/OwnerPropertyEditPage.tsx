import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, AlertCircle } from "lucide-react";
import PropertyForm from "@/components/owner/properties/PropertyForm";
import { fetchListingBySlug, fetchListings } from "@/lib/api";

export default function OwnerPropertyEditPage() {
  const { id } = useParams<{ id: string }>();
  const [listing, setListing] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    setLoading(true);

    fetchListingBySlug(id)
      .then((data) => {
        if (data) {
          setListing(data);
        } else {
          return fetchListings().then((all) => {
            const found = all.find((item) => item.id === id || item.slug === id);
            setListing(found || null);
          });
        }
      })
      .catch((err) => console.error("Error loading property for edit:", err))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[500px] flex items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="w-8 h-8 rounded-full border-3 border-[#3D77EE]/20 border-t-[#3D77EE] animate-spin" />
          <span className="text-xs text-slate-500">Memuat formulir properti...</span>
        </div>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="max-w-md mx-auto my-16 bg-white p-8 rounded-[20px] border border-slate-200 text-center shadow-xs">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-3" />
        <h3 className="text-base font-bold text-[#111827] mb-1">
          Properti Tidak Ditemukan
        </h3>
        <p className="text-xs text-slate-500 mb-6">
          Unit properti dengan ID &quot;{id}&quot; tidak ditemukan di database.
        </p>
        <Link
          to="/owner/properti"
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#3D77EE] text-white text-xs font-bold rounded-[10px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Portofolio</span>
        </Link>
      </div>
    );
  }

  return <PropertyForm mode="edit" initialData={listing} />;
}
