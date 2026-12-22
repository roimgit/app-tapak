import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { Tour360Room } from "./types";
import Tour360Canvas, { ProjectedHotspot } from "./Tour360Canvas";
import Tour360HotspotsOverlay from "./Tour360HotspotsOverlay";
import Tour360Controls from "./Tour360Controls";
import Tour360RoomSwitcher from "./Tour360RoomSwitcher";

interface Tour360ModalProps {
  isOpen: boolean;
  onClose: () => void;
  rooms: Tour360Room[];
  initialRoomId?: string;
  propertyTitle: string;
}

export default function Tour360Modal({
  isOpen,
  onClose,
  rooms,
  initialRoomId,
  propertyTitle,
}: Tour360ModalProps) {
  const [activeRoomId, setActiveRoomId] = useState(initialRoomId || rooms[0]?.id || "");
  const [autoRotate, setAutoRotate] = useState(false);
  const [fovZoom, setFovZoom] = useState(72);
  const [exposure, setExposure] = useState(1.4);
  const [headingDegrees, setHeadingDegrees] = useState(0);
  const [projectedHotspots, setProjectedHotspots] = useState<ProjectedHotspot[]>([]);

  const handleToggleBrightness = () => {
    setExposure((prev) => (prev >= 1.85 ? 1.05 : Number((prev + 0.35).toFixed(2))));
  };

  useEffect(() => {
    if (initialRoomId) setActiveRoomId(initialRoomId);
  }, [initialRoomId]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || rooms.length === 0) return null;

  const currentRoom = rooms.find((r) => r.id === activeRoomId) || rooms[0];

  const modalContent = (
    <div className="fixed inset-0 z-[999999] bg-black/95 flex flex-col animate-in fade-in duration-200">
      {/* Top Modal Header */}
      <div className="shrink-0 h-14 bg-slate-900 border-b border-white/10 px-4 sm:px-6 flex items-center justify-between text-white z-30">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-2.5 h-2.5 rounded-full bg-[#3D77EE] animate-pulse shrink-0" />
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-bold truncate">{propertyTitle}</h2>
            <span className="text-[11px] text-slate-400 block truncate">
              Eksplorasi Interior 360° — {currentRoom.name}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-white/10 text-[11px] text-slate-300 border border-white/10">
            <span>Tekan</span>
            <kbd className="px-1.5 py-0.5 rounded bg-white/20 text-white font-mono text-[10px] font-bold">Esc</kbd>
            <span>untuk keluar</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-[8px] bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-md transition-all cursor-pointer hover:scale-102 active:scale-98"
            title="Keluar dari mode layar penuh (Esc)"
          >
            <X className="w-4 h-4" />
            <span>Keluar</span>
          </button>
        </div>
      </div>

      {/* Full Canvas View */}
      <div className="flex-1 relative w-full h-full min-h-0 bg-black overflow-hidden">
        <Tour360Canvas
          room={currentRoom}
          autoRotate={autoRotate}
          fovZoom={fovZoom}
          exposure={exposure}
          onHeadingChange={setHeadingDegrees}
          onHotspotsUpdate={setProjectedHotspots}
        />

        <Tour360HotspotsOverlay
          projectedHotspots={projectedHotspots}
          onSelectRoom={(roomId) => setActiveRoomId(roomId)}
        />

        <Tour360Controls
          currentRoom={currentRoom}
          autoRotate={autoRotate}
          onToggleAutoRotate={() => setAutoRotate(!autoRotate)}
          onZoomIn={() => setFovZoom((z) => Math.max(45, z - 8))}
          onZoomOut={() => setFovZoom((z) => Math.min(85, z + 8))}
          onToggleBrightness={handleToggleBrightness}
          headingDegrees={headingDegrees}
        />

        <Tour360RoomSwitcher
          rooms={rooms}
          activeRoomId={activeRoomId}
          onSelectRoom={(roomId) => setActiveRoomId(roomId)}
          compact={false}
        />
      </div>
    </div>
  );

  return typeof document !== "undefined"
    ? createPortal(modalContent, document.body)
    : modalContent;
}
