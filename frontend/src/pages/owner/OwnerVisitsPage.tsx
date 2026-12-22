import { useState, useEffect, useCallback } from "react";
import { Plus, Search, Calendar } from "lucide-react";
import OwnerPageHeader from "@/components/owner/OwnerPageHeader";
import VisitsSummaryCards from "@/components/owner/visits/VisitsSummaryCards";
import VisitScheduleCard from "@/components/owner/visits/VisitScheduleCard";
import AddVisitModal from "@/components/owner/visits/AddVisitModal";
import {
  createOwnerVisit,
  fetchOwnerLeads,
  OwnerLeadItem,
  OwnerLeadStatus,
  OwnerPropertyOption,
  updateOwnerLeadStatus,
} from "@/lib/owner-api";

const VISIT_STATUS_TABS: Array<{ key: string; label: string }> = [
  { key: "ALL", label: "Semua Jadwal" },
  { key: "SCHEDULED", label: "Terjadwal" },
  { key: "UNREAD", label: "Menunggu Konfirmasi" },
  { key: "DONE", label: "Selesai" },
];

export default function OwnerVisitsPage() {
  const [visits, setVisits] = useState<OwnerLeadItem[]>([]);
  const [properties, setProperties] = useState<OwnerPropertyOption[]>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadVisits = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchOwnerLeads({
        type: "VISIT_SCHEDULE",
        status: statusFilter,
        q: searchQuery,
      });
      setVisits(data.leads);
      setProperties(data.properties);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal memuat jadwal kunjungan.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchQuery]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadVisits();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadVisits]);

  const handleUpdateVisit = async (
    leadId: string,
    status: OwnerLeadStatus,
    visitDate?: string | null
  ) => {
    setBusyId(leadId);
    setErrorMsg(null);
    try {
      await updateOwnerLeadStatus(leadId, { status, visit_date: visitDate });
      await loadVisits();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal memperbarui jadwal kunjungan.");
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateVisit = async (payload: {
    listing_id: string;
    sender_name: string;
    sender_phone: string;
    visit_date: string;
    message: string;
  }) => {
    await createOwnerVisit(payload);
    await loadVisits();
  };

  return (
    <main className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
      <OwnerPageHeader
        breadcrumbLabel="Jadwal Kunjungan"
        title="Jadwal Kunjungan"
        badgeText={`${visits.length} Agenda Survei`}
        description="Atur jadwal survei fisik unit bersama calon penyewa dan pembeli agar proses transaksi berjalan tepat waktu."
        actions={
          <button
            type="button"
            disabled={properties.length === 0}
            onClick={() => setIsAddOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[10px] bg-[#3D77EE] hover:bg-[#2B55AB] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Jadwal Survei</span>
          </button>
        }
      />

      <VisitsSummaryCards visits={visits} />

      <div className="bg-white rounded-[18px] border border-[#E2E8F0] p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {VISIT_STATUS_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 rounded-[10px] text-xs font-bold transition-colors cursor-pointer ${
                statusFilter === tab.key
                  ? "bg-[#3D77EE] text-white"
                  : "bg-[#F3F6FB] text-[#687280] hover:text-[#111827]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 px-3 py-2 rounded-[10px] border border-[#E2E8F0] bg-[#F3F6FB] focus-within:bg-white focus-within:border-[#3D77EE]">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama pengunjung atau unit..."
            className="bg-transparent outline-none text-xs text-[#111827] w-full sm:w-64"
          />
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-[10px] bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-[18px] p-12 text-center border border-[#E2E8F0] text-xs text-[#687280]">
          Memuat agenda jadwal kunjungan...
        </div>
      ) : visits.length === 0 ? (
        <div className="bg-white rounded-[18px] p-12 text-center border border-[#E2E8F0] space-y-2.5">
          <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center mx-auto text-slate-400">
            <Calendar className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-[#111827]">Belum ada jadwal kunjungan</h3>
          <p className="text-xs text-[#687280] max-w-md mx-auto">
            Permintaan survei lokasi dari halaman properti atau jadwal yang Anda tambahkan secara manual akan tampil di sini.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3.5">
          {visits.map((visit) => (
            <VisitScheduleCard
              key={visit.id}
              visit={visit}
              isBusy={busyId === visit.id}
              onUpdate={handleUpdateVisit}
            />
          ))}
        </div>
      )}

      <AddVisitModal
        isOpen={isAddOpen}
        properties={properties}
        onClose={() => setIsAddOpen(false)}
        onSubmit={handleCreateVisit}
      />
    </main>
  );
}
