import { MessageSquare, Clock, CheckCircle2, Calendar } from "lucide-react";
import type { OwnerLeadsSummary } from "@/lib/owner-api";

interface LeadsSummaryCardsProps {
  summary: OwnerLeadsSummary;
}

export default function LeadsSummaryCards({ summary }: LeadsSummaryCardsProps) {
  const cards = [
    {
      label: "Total Prospek",
      value: summary.total,
      icon: MessageSquare,
      accent: "bg-blue-50 text-[#3D77EE]",
    },
    {
      label: "Belum Dibalas",
      value: summary.unread,
      icon: Clock,
      accent: "bg-amber-50 text-amber-700",
    },
    {
      label: "Sudah Dibalas",
      value: summary.replied,
      icon: CheckCircle2,
      accent: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Survei & Selesai",
      value: summary.scheduled + summary.done,
      icon: Calendar,
      accent: "bg-sky-50 text-sky-700",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="bg-white rounded-[18px] p-4 sm:p-5 border border-[#E2E8F0] flex items-center justify-between gap-3"
          >
            <div>
              <span className="text-xs font-medium text-[#687280] block">{card.label}</span>
              <span className="text-2xl font-extrabold text-[#111827] mt-1 block">
                {card.value}
              </span>
            </div>
            <div className={`w-10 h-10 rounded-[10px] flex items-center justify-center shrink-0 ${card.accent}`}>
              <Icon className="w-5 h-5" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
