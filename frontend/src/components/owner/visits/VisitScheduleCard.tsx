import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  Clock,
  MapPin,
  MessageCircle,
  CheckCircle2,
  ExternalLink,
  Phone,
} from "lucide-react";
import {
  buildOwnerWhatsAppReplyUrl,
  formatIndonesianDateTime,
  LEAD_STATUS_META,
  OwnerLeadItem,
  OwnerLeadStatus,
} from "@/lib/owner-api";

interface VisitScheduleCardProps {
  visit: OwnerLeadItem;
  isBusy: boolean;
  onUpdate: (leadId: string, status: OwnerLeadStatus, visitDate?: string | null) => void;
}

function toDatetimeLocalValue(iso: string | null): string {
  if (!iso) return "";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "";
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(
    dt.getHours()
  )}:${pad(dt.getMinutes())}`;
}

export default function VisitScheduleCard({
  visit,
  isBusy,
  onUpdate,
}: VisitScheduleCardProps) {
  const [editingDate, setEditingDate] = useState(false);
  const [dateInput, setDateInput] = useState(() => toDatetimeLocalValue(visit.visitDate));

  const statusMeta = LEAD_STATUS_META[visit.status];
  const visitObj = visit.visitDate ? new Date(visit.visitDate) : null;
  const dayNumber = visitObj && !Number.isNaN(visitObj.getTime()) ? visitObj.getDate() : "--";
  const monthLabel =
    visitObj && !Number.isNaN(visitObj.getTime())
      ? visitObj.toLocaleDateString("id-ID", { month: "short" })
      : "TBD";

  const waConfirmText = `Halo ${visit.senderName}, kami mengonfirmasi jadwal survei untuk unit "${
    visit.listing.title
  }" pada ${formatIndonesianDateTime(visit.visitDate)}. Silakan kabari jika ada penyesuaian waktu.`;

  const handleSaveDate = () => {
    if (!dateInput) return;
    onUpdate(visit.id, "SCHEDULED", new Date(dateInput).toISOString());
    setEditingDate(false);
  };

  return (
    <div className="bg-white rounded-[18px] border border-[#E2E8F0] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
      <div className="flex items-start gap-4 min-w-0 flex-1">
        <div className="w-14 h-14 rounded-[14px] bg-blue-50 border border-blue-100 flex flex-col items-center justify-center shrink-0">
          <span className="text-[10px] font-bold uppercase text-[#3D77EE]">{monthLabel}</span>
          <span className="text-xl font-extrabold text-[#111827] leading-none mt-0.5">
            {dayNumber}
          </span>
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm sm:text-base font-bold text-[#111827]">{visit.senderName}</h3>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusMeta.badgeClass}`}
            >
              {statusMeta.label}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#687280]">
            <span className="inline-flex items-center gap-1 font-medium text-[#111827]">
              <Clock className="w-3.5 h-3.5 text-[#3D77EE]" />
              {formatIndonesianDateTime(visit.visitDate)}
            </span>
            {visit.senderPhone && (
              <span className="inline-flex items-center gap-1 font-mono">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                {visit.senderPhone}
              </span>
            )}
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">{visit.message}</p>

          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className="inline-flex items-center gap-1 font-semibold text-[#111827]">
              <MapPin className="w-3.5 h-3.5 text-[#3D77EE]" />
              {visit.listing.title} ({visit.listing.district}, {visit.listing.city})
            </span>
            <Link
              to={`/property/${visit.listing.slug}`}
              className="inline-flex items-center gap-1 text-[#3D77EE] font-semibold hover:underline"
            >
              <span>Buka Unit</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>

          {editingDate && (
            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 max-w-md">
              <input
                type="datetime-local"
                value={dateInput}
                onChange={(e) => setDateInput(e.target.value)}
                className="flex-1 px-3 py-2 rounded-[10px] border border-[#E2E8F0] text-xs text-[#111827] outline-none focus:border-[#3D77EE]"
              />
              <button
                type="button"
                disabled={!dateInput || isBusy}
                onClick={handleSaveDate}
                className="px-3.5 py-2 rounded-[10px] bg-[#3D77EE] hover:bg-[#2B55AB] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                Simpan Jadwal
              </button>
              <button
                type="button"
                onClick={() => setEditingDate(false)}
                className="px-3 py-2 rounded-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                Batal
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <button
          type="button"
          disabled={isBusy}
          onClick={() => setEditingDate((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-bold text-[#111827] cursor-pointer"
        >
          <Calendar className="w-3.5 h-3.5 text-[#3D77EE]" />
          <span>{visit.visitDate ? "Ubah Waktu" : "Tetapkan Waktu"}</span>
        </button>

        {visit.senderPhone && (
          <a
            href={buildOwnerWhatsAppReplyUrl(
              visit.senderPhone,
              visit.senderName,
              visit.listing.title,
              waConfirmText
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-[#25D366] hover:bg-[#1EBE5D] text-white text-xs font-bold transition-colors"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Konfirmasi WA</span>
          </a>
        )}

        {visit.status !== "DONE" && (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onUpdate(visit.id, "DONE")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-[#3D77EE] hover:bg-[#2B55AB] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Tandai Selesai</span>
          </button>
        )}
      </div>
    </div>
  );
}
