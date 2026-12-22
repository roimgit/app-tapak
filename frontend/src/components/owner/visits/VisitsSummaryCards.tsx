import { Calendar, Clock, CheckCircle2 } from "lucide-react";
import type { OwnerLeadItem } from "@/lib/owner-api";

interface VisitsSummaryCardsProps {
  visits: OwnerLeadItem[];
}

export default function VisitsSummaryCards({ visits }: VisitsSummaryCardsProps) {
  const scheduledCount = visits.filter((v) => v.status === "SCHEDULED").length;
  const pendingCount = visits.filter((v) => v.status === "UNREAD" || !v.visitDate).length;
  const doneCount = visits.filter((v) => v.status === "DONE").length;

  const cards = [
    {
      label: "Terjadwal Aktif",
      value: scheduledCount,
      icon: Calendar,
      accent: "bg-blue-50 text-[#3D77EE]",
    },
    {
      label: "Menunggu Konfirmasi Waktu",
      value: pendingCount,
      icon: Clock,
      accent: "bg-amber-50 text-amber-700",
    },
    {
      label: "Kunjungan Selesai",
      value: doneCount,
      icon: CheckCircle2,
      accent: "bg-emerald-50 text-emerald-700",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="bg-white rounded-[18px] p-5 border border-[#E2E8F0] flex items-center justify-between gap-3"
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
