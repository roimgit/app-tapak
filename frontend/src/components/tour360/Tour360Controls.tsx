import { Play, Pause, ZoomIn, ZoomOut, Maximize, Compass, Sun } from "lucide-react";
import { Tour360Room } from "./types";

interface Tour360ControlsProps {
  currentRoom: Tour360Room;
  autoRotate: boolean;
  onToggleAutoRotate: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onToggleBrightness?: () => void;
  onOpenFullscreen?: () => void;
  headingDegrees: number;
}

function getCardinalDirection(deg: number): string {
  const directions = ["U", "TL", "T", "TG", "S", "BD", "B", "BL"];
  const index = Math.round(deg / 45) % 8;
  return directions[index] || "U";
}

export default function Tour360Controls({
  currentRoom,
  autoRotate,
  onToggleAutoRotate,
  onZoomIn,
  onZoomOut,
  onToggleBrightness,
  onOpenFullscreen,
  headingDegrees,
}: Tour360ControlsProps) {
  const cardinal = getCardinalDirection(headingDegrees);

  return (
    <>
      {/* Top Left: Indikator Ruangan & Highlight */}
      <div className="absolute top-3 left-3 z-20 pointer-events-none flex flex-col gap-1 max-w-[70%]">
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#111827]/80 backdrop-blur-xs text-white border border-white/20 shadow-md">
          <span className="w-2 h-2 rounded-full bg-[#3D77EE]" />
          <span className="text-xs font-bold truncate">{currentRoom.name}</span>
        </div>
        {currentRoom.specsHighlight && (
          <span className="text-[10.5px] font-medium text-white/90 drop-shadow-md ml-1 truncate">
            {currentRoom.specsHighlight}
          </span>
        )}
      </div>

      {/* Top Right: Kompas & Arah Hadap (Layar Penuh jika di mode embed) */}
      <div className="absolute top-3 right-3 z-20 flex items-center gap-2">
        <div
          className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#111827]/80 backdrop-blur-xs text-white border border-white/20 text-xs font-semibold shadow-md"
          title={`Arah pandang: ${headingDegrees}° (${cardinal})`}
        >
          <Compass
            className="w-3.5 h-3.5 text-[#3D77EE] transition-transform duration-100"
            style={{ transform: `rotate(${headingDegrees}deg)` }}
          />
          <span className="text-[11px] font-bold text-sky-300">{cardinal}</span>
          <span className="text-[10px] text-slate-300">{headingDegrees}°</span>
        </div>

        {onOpenFullscreen && (
          <button
            type="button"
            onClick={onOpenFullscreen}
            className="p-1.5 rounded-full bg-[#111827]/80 hover:bg-[#3D77EE] text-white border border-white/20 shadow-md backdrop-blur-xs transition-colors cursor-pointer"
            title="Buka Tur 360° Layar Penuh"
          >
            <Maximize className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Floating Right Controls: Zoom & Auto-rotate */}
      <div className="absolute right-3 top-14 z-20 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={onToggleAutoRotate}
          className={`p-2 rounded-[8px] border shadow-md backdrop-blur-xs transition-all cursor-pointer ${
            autoRotate
              ? "bg-[#3D77EE] text-white border-blue-400"
              : "bg-[#111827]/80 text-white hover:bg-slate-800 border-white/20"
          }`}
          title={autoRotate ? "Jeda Rotasi Otomatis" : "Mulai Rotasi Otomatis 360°"}
        >
          {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
        </button>

        <button
          type="button"
          onClick={onZoomIn}
          className="p-2 rounded-[8px] bg-[#111827]/80 hover:bg-slate-800 text-white border border-white/20 shadow-md backdrop-blur-xs transition-colors cursor-pointer"
          title="Perbesar Tampilan (+)"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onZoomOut}
          className="p-2 rounded-[8px] bg-[#111827]/80 hover:bg-slate-800 text-white border border-white/20 shadow-md backdrop-blur-xs transition-colors cursor-pointer"
          title="Perkecil Tampilan (-)"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>

        {onToggleBrightness && (
          <button
            type="button"
            onClick={onToggleBrightness}
            className="p-2 rounded-[8px] bg-[#111827]/80 hover:bg-slate-800 text-white border border-white/20 shadow-md backdrop-blur-xs transition-colors cursor-pointer"
            title="Ubah Kecerahan Ruangan"
          >
            <Sun className="w-3.5 h-3.5 text-amber-300" />
          </button>
        )}
      </div>
    </>
  );
}
