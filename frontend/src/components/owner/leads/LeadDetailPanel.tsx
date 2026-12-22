import { useState } from "react";
import { Link } from "react-router-dom";
import {
  MessageCircle,
  Phone,
  Calendar,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Inbox,
} from "lucide-react";
import {
  buildOwnerWhatsAppReplyUrl,
  formatIndonesianDateTime,
  LEAD_STATUS_META,
  LEAD_TYPE_LABELS,
  OwnerLeadItem,
  OwnerLeadStatus,
} from "@/lib/owner-api";

interface LeadDetailPanelProps {
  lead: OwnerLeadItem | null;
  updatingId: string | null;
  onUpdateStatus: (leadId: string, status: OwnerLeadStatus, visitDate?: string | null) => void;
}

export default function LeadDetailPanel({
  lead,
  updatingId,
  onUpdateStatus,
}: LeadDetailPanelProps) {
  const [visitDateInput, setVisitDateInput] = useState("");

  if (!lead) {
    return (
      <div className="bg-white rounded-[18px] border border-[#E2E8F0] p-10 text-center flex flex-col items-center justify-center gap-2 min-h-[360px]">
        <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-400">
          <Inbox className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-bold text-[#111827]">Pilih Pesan Prospek</h3>
        <p className="text-xs text-[#687280] max-w-xs">
          Klik salah satu prospek di sebelah kiri untuk melihat detail pesan, kontak, dan tindak lanjut.
        </p>
      </div>
    );
  }

  const statusMeta = LEAD_STATUS_META[lead.status];
  const isBusy = updatingId === lead.id;

  const handleScheduleVisit = () => {
    if (!visitDateInput) return;
    onUpdateStatus(lead.id, "SCHEDULED", new Date(visitDateInput).toISOString());
    setVisitDateInput("");
  };

  return (
    <div className="bg-white rounded-[18px] border border-[#E2E8F0] p-6 flex flex-col gap-5 sticky top-24">
      <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#3D77EE] block">
            {LEAD_TYPE_LABELS[lead.leadType]}
          </span>
          <h2 className="text-lg font-extrabold text-[#111827] mt-0.5">{lead.senderName}</h2>
          <span className="text-xs text-[#687280]">
            Diterima {formatIndonesianDateTime(lead.createdAt)}
          </span>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-bold border ${statusMeta.badgeClass}`}>
          {statusMeta.label}
        </span>
      </div>

      <div className="p-4 rounded-[12px] bg-[#F3F6FB] border border-[#E2E8F0] space-y-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#687280] block">
          Pesan / Aktivitas Prospek
        </span>
        <p className="text-sm text-[#111827] leading-relaxed">{lead.message}</p>
        {lead.visitDate && (
          <div className="pt-2 border-t border-slate-200/80 flex items-center gap-2 text-xs font-semibold text-[#3D77EE]">
            <Calendar className="w-4 h-4" />
            <span>Jadwal Survei: {formatIndonesianDateTime(lead.visitDate)}</span>
          </div>
        )}
      </div>

      <div className="p-4 rounded-[12px] border border-[#E2E8F0] flex items-center justify-between gap-3">
        <div className="min-w-0">
          <span className="text-[11px] font-semibold text-[#687280] block">Unit Properti Terkait</span>
          <p className="text-sm font-bold text-[#111827] truncate">{lead.listing.title}</p>
          <span className="text-xs text-[#687280] flex items-center gap-1 mt-0.5">
            <MapPin className="w-3.5 h-3.5 text-[#3D77EE] shrink-0" />
            {lead.listing.district}, {lead.listing.city}
          </span>
        </div>
        <Link
          to={`/property/${lead.listing.slug}`}
          className="px-3 py-2 rounded-[10px] border border-[#E2E8F0] hover:border-[#3D77EE] text-xs font-bold text-[#111827] hover:text-[#3D77EE] inline-flex items-center gap-1.5 shrink-0 transition-colors"
        >
          <span>Lihat Unit</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="space-y-3">
        {lead.senderPhone ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <a
              href={buildOwnerWhatsAppReplyUrl(lead.senderPhone, lead.senderName, lead.listing.title)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                if (lead.status === "UNREAD") onUpdateStatus(lead.id, "REPLIED");
              }}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#25D366] hover:bg-[#1EBE5D] text-white text-xs font-bold transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Balas via WhatsApp</span>
            </a>
            <a
              href={`tel:${lead.senderPhone}`}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[10px] bg-white border border-[#E2E8F0] hover:bg-slate-50 text-[#111827] text-xs font-bold transition-colors"
            >
              <Phone className="w-4 h-4 text-[#3D77EE]" />
              <span>{lead.senderPhone}</span>
            </a>
          </div>
        ) : (
          <p className="text-xs text-[#687280] bg-slate-50 p-3 rounded-[10px] border border-slate-200">
            Pengunjung belum mencantumkan nomor WhatsApp atau telepon pada interaksi ini.
          </p>
        )}

        <div className="pt-3 border-t border-slate-100 space-y-2.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#687280] block">
            Perbarui Status Tindak Lanjut
          </span>
          <div className="flex flex-wrap gap-2">
            {(["REPLIED", "DONE", "UNREAD"] as OwnerLeadStatus[]).map((statusKey) => (
              <button
                key={statusKey}
                type="button"
                disabled={isBusy || lead.status === statusKey}
                onClick={() => onUpdateStatus(lead.id, statusKey)}
                className={`px-3 py-2 rounded-[10px] text-xs font-bold border transition-colors cursor-pointer disabled:opacity-50 ${
                  lead.status === statusKey
                    ? "bg-[#3D77EE] text-white border-[#3D77EE]"
                    : "bg-white text-[#111827] border-[#E2E8F0] hover:bg-slate-50"
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {LEAD_STATUS_META[statusKey].label}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 space-y-2">
          <label className="text-[11px] font-bold uppercase tracking-wider text-[#687280] block">
            Konfirmasi ke Jadwal Kunjungan
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="datetime-local"
              value={visitDateInput}
              onChange={(e) => setVisitDateInput(e.target.value)}
              className="flex-1 px-3 py-2 rounded-[10px] border border-[#E2E8F0] text-xs text-[#111827] bg-white outline-none focus:border-[#3D77EE]"
            />
            <button
              type="button"
              disabled={!visitDateInput || isBusy}
              onClick={handleScheduleVisit}
              className="px-4 py-2 rounded-[10px] bg-[#3D77EE] hover:bg-[#2B55AB] text-white text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
            >
              Jadwalkan Survei
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
