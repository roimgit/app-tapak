import { MessageCircle, ArrowRight, Building2, Home, Inbox } from "lucide-react";

export interface LeadFeedItem {
  id: string;
  name: string;
  tag: string;
  timeAgo: string;
  message: string;
  propertyTitle: string;
  propertyType: "apartment" | "house";
  phone: string;
}

interface RecentLeadsFeedProps {
  leads?: LeadFeedItem[];
  unreadCount?: number;
}

export default function RecentLeadsFeed({
  leads = [],
  unreadCount = 0,
}: RecentLeadsFeedProps) {
  return (
    <div
      id="feed-wa"
      className="rounded-[18px] bg-white p-6 shadow-xs border border-slate-200/80 flex flex-col gap-4 scroll-mt-20"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            {leads.length > 0 && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#3D77EE] opacity-75" />
            )}
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#3D77EE]" />
          </span>
          <h2 className="text-base font-bold text-[#111827]">Prospek &amp; WA Terkini</h2>
        </div>
        <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#3D77EE] font-bold text-[10px]">
          Live Feed
        </span>
      </div>

      {leads.length === 0 ? (
        <div className="py-10 text-center space-y-2.5">
          <div className="w-11 h-11 rounded-xl bg-slate-50 text-slate-400 flex items-center justify-center mx-auto border border-slate-100">
            <Inbox className="w-5 h-5" />
          </div>
          <p className="text-xs font-bold text-[#111827]">Belum ada prospek/klik WA</p>
          <p className="text-[11px] text-slate-500 max-w-xs mx-auto leading-relaxed">
            Interaksi calon penyewa dan pembeli yang mengklik tombol WhatsApp atau jadwal survei pada unit Anda akan tampil di sini.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {leads.map((lead) => (
            <div
              key={lead.id}
              className="p-3.5 rounded-xl bg-slate-50/80 hover:bg-blue-50/40 border border-slate-100 transition-colors flex flex-col gap-1.5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-xs text-[#111827]">{lead.name}</span>
                  <span className="px-1.5 py-0.2 rounded bg-blue-100/70 text-[#3D77EE] font-bold text-[10px]">
                    {lead.tag}
                  </span>
                </div>
                <span className="text-[10px] text-slate-400">{lead.timeAgo}</span>
              </div>

              <p className="text-xs text-slate-600 line-clamp-2 italic">
                &ldquo;{lead.message}&rdquo;
              </p>

              <div className="flex items-center justify-between pt-1 text-xs">
                <span className="text-slate-500 font-medium text-[11px] flex items-center gap-1">
                  {lead.propertyType === "apartment" ? (
                    <Building2 className="w-3.5 h-3.5 text-[#3D77EE]" />
                  ) : (
                    <Home className="w-3.5 h-3.5 text-[#3D77EE]" />
                  )}
                  <span>{lead.propertyTitle}</span>
                </span>

                {lead.phone && (
                  <a
                    href={`https://wa.me/${lead.phone.replace(/\D/g, "")}?text=Halo%20${encodeURIComponent(
                      lead.name
                    )},%20terima%20kasih%20telah%20menghubungi%20kami%20terkait%20${encodeURIComponent(
                      lead.propertyTitle
                    )}.`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-[11px] text-[#3D77EE] hover:underline flex items-center gap-0.5"
                  >
                    <span>Balas WA</span>
                    <ArrowRight className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {unreadCount > 0 && (
        <div className="mt-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[10px] bg-blue-50 text-[#3D77EE] font-bold text-xs">
          <MessageCircle className="w-4 h-4" />
          <span>{unreadCount} Prospek Menunggu Tindak Lanjut</span>
        </div>
      )}
    </div>
  );
}
