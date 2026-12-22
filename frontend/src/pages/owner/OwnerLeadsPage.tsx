import { useState, useEffect, useCallback } from "react";
import { Search, Inbox, RefreshCw } from "lucide-react";
import OwnerPageHeader from "@/components/owner/OwnerPageHeader";
import LeadsSummaryCards from "@/components/owner/leads/LeadsSummaryCards";
import LeadListItem from "@/components/owner/leads/LeadListItem";
import LeadDetailPanel from "@/components/owner/leads/LeadDetailPanel";
import {
  fetchOwnerLeads,
  OwnerLeadItem,
  OwnerLeadsSummary,
  OwnerLeadStatus,
  updateOwnerLeadStatus,
} from "@/lib/owner-api";

const EMPTY_SUMMARY: OwnerLeadsSummary = {
  total: 0,
  unread: 0,
  replied: 0,
  scheduled: 0,
  done: 0,
};

const STATUS_TABS: Array<{ key: string; label: string }> = [
  { key: "ALL", label: "Semua" },
  { key: "UNREAD", label: "Belum Dibalas" },
  { key: "REPLIED", label: "Sudah Dibalas" },
  { key: "SCHEDULED", label: "Dijadwalkan" },
  { key: "DONE", label: "Selesai" },
];

export default function OwnerLeadsPage() {
  const [leads, setLeads] = useState<OwnerLeadItem[]>([]);
  const [summary, setSummary] = useState<OwnerLeadsSummary>(EMPTY_SUMMARY);
  const [selectedLead, setSelectedLead] = useState<OwnerLeadItem | null>(null);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadLeads = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchOwnerLeads({
        status: statusFilter,
        type: typeFilter,
        q: searchQuery,
      });
      setLeads(data.leads);
      setSummary(data.summary);
      setSelectedLead((prev) => {
        if (prev) {
          const matched = data.leads.find((l) => l.id === prev.id);
          if (matched) return matched;
        }
        return data.leads[0] || null;
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal memuat pesan dan prospek.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, typeFilter, searchQuery]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadLeads();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadLeads]);

  const handleUpdateStatus = async (
    leadId: string,
    status: OwnerLeadStatus,
    visitDate?: string | null
  ) => {
    setUpdatingId(leadId);
    setErrorMsg(null);
    try {
      await updateOwnerLeadStatus(leadId, { status, visit_date: visitDate });
      await loadLeads();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal memperbarui status prospek.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <main className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
      <OwnerPageHeader
        breadcrumbLabel="Pesan & Prospek"
        title="Pesan & Prospek"
        badgeText={`${summary.unread} Belum Dibalas`}
        description="Pantau seluruh pertanyaan calon penyewa, klik WhatsApp, dan tindak lanjuti prospek unit properti Anda."
        actions={
          <button
            type="button"
            onClick={loadLeads}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-white border border-[#E2E8F0] hover:bg-slate-50 text-xs font-bold text-[#111827] cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#3D77EE]" />
            <span>Muat Ulang</span>
          </button>
        }
      />

      <LeadsSummaryCards summary={summary} />

      <div className="bg-white rounded-[18px] border border-[#E2E8F0] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_TABS.map((tab) => (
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

        <div className="flex flex-col sm:flex-row gap-2.5">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 rounded-[10px] border border-[#E2E8F0] text-xs font-semibold text-[#111827] bg-white outline-none focus:border-[#3D77EE]"
          >
            <option value="ALL">Semua Jenis Prospek</option>
            <option value="WHATSAPP_CLICK">Klik WhatsApp</option>
            <option value="INQUIRY">Pertanyaan / Telepon</option>
            <option value="VISIT_SCHEDULE">Jadwal Survei</option>
          </select>

          <div className="flex items-center gap-2 px-3 py-2 rounded-[10px] border border-[#E2E8F0] bg-[#F3F6FB] focus-within:bg-white focus-within:border-[#3D77EE]">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, nomor HP, properti..."
              className="bg-transparent outline-none text-xs text-[#111827] w-full sm:w-56"
            />
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-[10px] bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-[18px] p-12 text-center border border-[#E2E8F0] text-xs text-[#687280]">
          Memuat daftar pesan dan prospek...
        </div>
      ) : leads.length === 0 ? (
        <div className="bg-white rounded-[18px] p-12 text-center border border-[#E2E8F0] space-y-2">
          <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center mx-auto text-slate-400">
            <Inbox className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-[#111827]">Belum ada pesan atau prospek</h3>
          <p className="text-xs text-[#687280] max-w-md mx-auto">
            Interaksi calon penyewa dan pembeli yang menghubungi Anda dari halaman detail properti akan muncul di sini.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 flex flex-col gap-3">
            {leads.map((lead) => (
              <LeadListItem
                key={lead.id}
                lead={lead}
                isSelected={selectedLead?.id === lead.id}
                onSelect={setSelectedLead}
              />
            ))}
          </div>
          <div className="lg:col-span-7">
            <LeadDetailPanel
              lead={selectedLead}
              updatingId={updatingId}
              onUpdateStatus={handleUpdateStatus}
            />
          </div>
        </div>
      )}
    </main>
  );
}
