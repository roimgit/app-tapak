import { useState } from "react";
import { ProjectedHotspot } from "./Tour360Canvas";
import { ArrowRight, Info, X } from "lucide-react";

interface Tour360HotspotsOverlayProps {
  projectedHotspots: ProjectedHotspot[];
  onSelectRoom: (roomId: string) => void;
}

export default function Tour360HotspotsOverlay({
  projectedHotspots,
  onSelectRoom,
}: Tour360HotspotsOverlayProps) {
  const [activeInfoId, setActiveInfoId] = useState<string | null>(null);

  if (!projectedHotspots || projectedHotspots.length === 0) return null;

  return (
    <div className="absolute inset-0 pointer-events-none z-20 overflow-hidden">
      {projectedHotspots.map(({ hotspot, x, y, visible }) => {
        if (!visible) return null;

        const isInfoOpen = activeInfoId === hotspot.id;

        if (hotspot.type === "teleport") {
          return (
            <div
              key={hotspot.id}
              style={{
                left: `${x}px`,
                top: `${y}px`,
                transform: "translate(-50%, -50%)",
              }}
              className="absolute pointer-events-auto transition-transform duration-75"
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (hotspot.targetRoomId) {
                    onSelectRoom(hotspot.targetRoomId);
                  }
                }}
                className="group flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#111827]/85 hover:bg-[#3D77EE] text-white text-xs font-bold border border-white/40 shadow-lg backdrop-blur-xs transition-all hover:scale-105 active:scale-95 cursor-pointer"
                title={`Pindah ke ${hotspot.title}`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping mr-0.5" />
                <span className="truncate max-w-[130px] sm:max-w-[180px]">{hotspot.title}</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>
          );
        }

        // Info Hotspot
        return (
          <div
            key={hotspot.id}
            style={{
              left: `${x}px`,
              top: `${y}px`,
              transform: "translate(-50%, -50%)",
            }}
            className="absolute pointer-events-auto transition-transform duration-75"
          >
            <div className="relative">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveInfoId(isInfoOpen ? null : hotspot.id);
                }}
                className={`w-7 h-7 rounded-full flex items-center justify-center border shadow-md transition-all cursor-pointer ${
                  isInfoOpen
                    ? "bg-[#3D77EE] text-white border-white scale-110"
                    : "bg-white/90 hover:bg-[#3D77EE] text-[#111827] hover:text-white border-slate-300 hover:border-white scale-100"
                }`}
                title={hotspot.title}
              >
                <Info className="w-3.5 h-3.5" />
              </button>

              {/* Tooltip Info Card */}
              {isInfoOpen && (
                <div className="absolute bottom-9 left-1/2 -translate-x-1/2 w-64 p-3 rounded-[12px] bg-white border border-[#E2E8F0] shadow-xl text-left z-30 animate-in fade-in zoom-in-95 duration-150">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <span className="text-xs font-bold text-[#111827] leading-snug">
                      {hotspot.title}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveInfoId(null);
                      }}
                      className="text-slate-400 hover:text-slate-600 p-0.5 -mr-1 -mt-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {hotspot.description && (
                    <p className="text-[11px] text-[#687280] leading-relaxed">
                      {hotspot.description}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
