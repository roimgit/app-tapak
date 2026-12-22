import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, UserX } from "lucide-react";
import AgentStorefrontClient from "@/components/agent/AgentStorefrontClient";
import { getAgentBySlug, AgentProfile } from "@/lib/agents";
import { ListingItem } from "@/lib/types";

export default function AgentPage() {
  const { slug } = useParams<{ slug: string }>();
  const [data, setData] = useState<{ agent: AgentProfile; listings: ListingItem[] } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    getAgentBySlug(slug)
      .then((res) => {
        setData(res);
      })
      .catch((err) => {
        console.error("Gagal memuat data agen:", err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F3F6FB] flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-3 border-[#3D77EE]/20 border-t-[#3D77EE] animate-spin" />
          <span className="text-xs text-[#687280] font-medium">Memuat katalog agen...</span>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#F3F6FB] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-[20px] border border-[#E2E8F0] p-8 text-center shadow-xs">
          <div className="w-14 h-14 rounded-full bg-blue-50 text-[#3D77EE] flex items-center justify-center mx-auto mb-4">
            <UserX className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold text-[#111827] mb-1">
            Agen Tidak Ditemukan
          </h2>
          <p className="text-xs text-[#687280] leading-relaxed mb-6">
            Profil agen properti yang Anda tuju tidak terdaftar atau tautan mungkin salah.
          </p>
          <Link
            to="/explore"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#3D77EE] text-white text-xs font-bold hover:bg-[#2B55AB] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Explore</span>
          </Link>
        </div>
      </div>
    );
  }

  return <AgentStorefrontClient agent={data.agent} initialListings={data.listings} />;
}
