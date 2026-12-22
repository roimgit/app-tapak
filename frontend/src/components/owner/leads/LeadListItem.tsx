import { Building2, Home } from "lucide-react";
import {
  formatIndonesianDateTime,
  LEAD_STATUS_META,
  OwnerLeadItem,
} from "@/lib/owner-api";

interface LeadListItemProps {
  lead: OwnerLeadItem;
  isSelected: boolean;
  onSelect: (lead: OwnerLeadItem) => void;
}

export default function LeadListItem({ lead, isSelected, onSelect }: LeadListItemProps) {
  const statusMeta = LEAD_STATUS_META[lead.status];
  const isHouse = lead.listing.propertyType === "Rumah";

  return (
    <button
      type="button"
      onClick={() => onSelect(lead)}
      className={`w-full text-left p-4 rounded-[14px] border transition-all cursor-pointer flex flex-col gap-2 ${
        isSelected
          ? "bg-blue-50/60 border-[#3D77EE]"
          : "bg-white border-[#E2E8F0] hover:border-slate-300 hover:bg-slate-50/60"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-full bg-[#3D77EE] text-white font-bold text-xs flex items-center justify-center shrink-0">
            {lead.senderName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-bold text-[#111827] truncate">
                {lead.senderName}
              </span>
              <span className="px-2 py-0.5 rounded bg-blue-50 text-[#3D77EE] text-[10px] font-bold">
                {lead.tag}
              </span>
            </div>
            <span className="text-[11px] text-[#687280] block">
              {formatIndonesianDateTime(lead.createdAt)}
            </span>
          </div>
        </div>

        <span
          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border shrink-0 ${statusMeta.badgeClass}`}
        >
          {statusMeta.label}
        </span>
      </div>

      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{lead.message}</p>

      <div className="flex items-center justify-between text-[11px] text-[#687280] pt-1 border-t border-slate-100">
        <span className="flex items-center gap-1.5 font-medium truncate">
          {isHouse ? (
            <Home className="w-3.5 h-3.5 text-[#3D77EE] shrink-0" />
          ) : (
            <Building2 className="w-3.5 h-3.5 text-[#3D77EE] shrink-0" />
          )}
          <span className="truncate">{lead.listing.title}</span>
        </span>
        {lead.senderPhone && <span className="font-mono shrink-0 ml-2">{lead.senderPhone}</span>}
      </div>
    </button>
  );
}
