import { MessageCircle, Eye, Layers, TrendingUp, MapPin, ShieldCheck } from "lucide-react";

interface SparklinePoint {
  day: string;
  count: number;
  height: number;
  isPeak: boolean;
}

interface KpiProps {
  kpi?: {
    whatsappClicksTotal: number;
    whatsappClicksDeltaPct: number;
    sparkline: SparklinePoint[];
    viewsTotal30d: number;
    viewsAvgPerDay: number;
    statusDistribution: { active: number; pending: number; expired: number };
  };
}

const EMPTY_SPARKLINE: SparklinePoint[] = [
  { day: "Senin", count: 0, height: 6, isPeak: false },
  { day: "Selasa", count: 0, height: 6, isPeak: false },
  { day: "Rabu", count: 0, height: 6, isPeak: false },
  { day: "Kamis", count: 0, height: 6, isPeak: false },
  { day: "Jumat", count: 0, height: 6, isPeak: false },
  { day: "Sabtu", count: 0, height: 6, isPeak: false },
  { day: "Minggu", count: 0, height: 6, isPeak: false },
];

export default function KpiPerformanceRow({ kpi }: KpiProps) {
  const waTotal = kpi?.whatsappClicksTotal ?? 0;
  const waDelta = kpi?.whatsappClicksDeltaPct ?? 0;
  const sparklineData = kpi?.sparkline?.length ? kpi.sparkline : EMPTY_SPARKLINE;
  const viewsTotal = kpi?.viewsTotal30d ?? 0;
  const viewsAvg = kpi?.viewsAvgPerDay ?? 0;
  const dist = kpi?.statusDistribution ?? { active: 0, pending: 0, expired: 0 };

  return (
    <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
      <div className="rounded-[18px] bg-white p-5 flex flex-col justify-between shadow-xs border border-slate-200/80">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-[8px] bg-blue-50 flex items-center justify-center text-[#3D77EE]">
              <MessageCircle className="w-4 h-4" />
            </div>
            <span className="text-xs font-semibold text-slate-500">
              Klik WhatsApp Calon Pembeli
            </span>
          </div>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-[#3D77EE] font-bold text-[10px]">
            <TrendingUp className="w-3 h-3" />
            {waDelta >= 0 ? `+${waDelta}%` : `${waDelta}%`}
          </span>
        </div>

        <div className="my-4 flex items-end justify-between">
          <div>
            <span className="text-3xl sm:text-4xl font-black text-[#111827] tracking-tight block">
              {waTotal.toLocaleString("id-ID")}
            </span>
            <span className="text-xs text-slate-500">Calon Pembeli Terhubung</span>
          </div>

          <div className="flex items-end gap-1.5 h-10 pb-1">
            {sparklineData.map((bar) => (
              <div
                key={bar.day}
                className={`w-2 rounded-t transition-all ${
                  bar.isPeak ? "bg-[#3D77EE]" : "bg-blue-100 hover:bg-blue-200"
                }`}
                style={{ height: `${bar.height}px` }}
                title={`${bar.day}: ${bar.count} leads`}
              />
            ))}
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 text-slate-500 text-xs flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#3D77EE] shrink-0" />
          <span>
            {waTotal > 0 ? "Statistik leads 7 hari terakhir" : "Belum ada aktivitas klik WhatsApp"}
          </span>
        </div>
      </div>

      <div className="rounded-[18px] bg-white p-5 flex flex-col justify-between shadow-xs border border-slate-200/80">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-[8px] bg-blue-50 flex items-center justify-center text-[#3D77EE]">
              <Eye className="w-4 h-4" />
            </div>
            <span className="text-xs font-semibold text-slate-500">Total Tayangan Listing</span>
          </div>
          <span className="text-[10px] text-slate-400 font-semibold">30 Hari Terakhir</span>
        </div>

        <div className="my-4 flex items-baseline gap-2">
          <span className="text-3xl sm:text-4xl font-black text-[#111827] tracking-tight">
            {viewsTotal.toLocaleString("id-ID")}
          </span>
          <span className="text-xs text-slate-500">Kali Dilihat</span>
        </div>

        <div className="pt-2 border-t border-slate-100 text-slate-500 text-xs flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-[#3D77EE] shrink-0" />
          <span>Rata-rata {viewsAvg} tayangan / hari</span>
        </div>
      </div>

      <div className="rounded-[18px] bg-white p-5 flex flex-col justify-between shadow-xs border border-slate-200/80">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-[8px] bg-blue-50 flex items-center justify-center text-[#3D77EE]">
              <Layers className="w-4 h-4" />
            </div>
            <span className="text-xs font-semibold text-slate-500">Distribusi Status Iklan</span>
          </div>
          <span className="text-[10px] font-bold text-[#3D77EE] bg-blue-50 px-2 py-0.5 rounded-full">
            Real-time
          </span>
        </div>

        <div className="my-4 flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-[#111827] text-xs font-bold">
            <span className="w-2 h-2 rounded-full bg-[#3D77EE]" />
            <span>{dist.active} Aktif</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            <span>{dist.pending} Review</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-50 text-slate-400 text-xs font-medium">
            <span className="w-2 h-2 rounded-full bg-slate-300" />
            <span>{dist.expired} Nonaktif</span>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 text-slate-500 text-xs flex items-center justify-between">
          <span>
            {dist.active + dist.pending + dist.expired > 0
              ? "Data status terhubung langsung ke basis data"
              : "Belum ada listing properti terdaftar"}
          </span>
          <ShieldCheck className="w-4 h-4 text-[#3D77EE]" />
        </div>
      </div>
    </section>
  );
}
