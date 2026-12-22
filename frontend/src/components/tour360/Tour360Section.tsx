import { useState, useMemo } from "react";
import { Compass, ExternalLink, Maximize2 } from "lucide-react";
import { ListingItem } from "@/lib/types";
import { getTourRoomsForListing } from "./tour-data";
import Tour360Canvas, { ProjectedHotspot } from "./Tour360Canvas";
import Tour360HotspotsOverlay from "./Tour360HotspotsOverlay";
import Tour360Controls from "./Tour360Controls";
import Tour360RoomSwitcher from "./Tour360RoomSwitcher";
import Tour360Modal from "./Tour360Modal";

interface Tour360SectionProps {
  listing: ListingItem;
  compact?: boolean;
}

export default function Tour360Section({ listing, compact = false }: Tour360SectionProps) {
  const rooms = useMemo(() => getTourRoomsForListing(listing), [listing]);
  const [activeRoomId, setActiveRoomId] = useState(rooms[0]?.id || "");
  const [autoRotate, setAutoRotate] = useState(false);
  const [fovZoom, setFovZoom] = useState(72);
  const [exposure, setExposure] = useState(1.4);
  const [headingDegrees, setHeadingDegrees] = useState(0);
  const [projectedHotspots, setProjectedHotspots] = useState<ProjectedHotspot[]>([]);
  const [isFullscreenModalOpen, setIsFullscreenModalOpen] = useState(false);
  const [tourMode, setTourMode] = useState<"interactive" | "matterport">("interactive");

  const hasMatterport = Boolean(listing.specs?.virtual_tour_url);
  const currentRoom = rooms.find((r) => r.id === activeRoomId) || rooms[0];

  const handleToggleBrightness = () => {
    setExposure((prev) => (prev >= 1.85 ? 1.05 : Number((prev + 0.35).toFixed(2))));
  };

  return (
    <div id="tour-360-section" className="w-full bg-white rounded-[16px] border border-[#E2E8F0] overflow-hidden shadow-2xs">
      {/* Header Tur 360 */}
      <div className="px-4 py-3 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 bg-slate-50/50">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-[8px] bg-blue-50 text-[#3D77EE] flex items-center justify-center shrink-0">
            <Compass className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs sm:text-sm font-bold text-[#111827]">
                Tur Virtual 360° Interior
              </h3>
              <span className="hidden sm:inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-[#3D77EE] border border-blue-200">
                Interaktif
              </span>
            </div>
            <p className="text-[11px] text-[#687280]">
              Jelajahi bagian dalam dan sudut ruangan hunian secara imersif
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 ml-auto">
          {hasMatterport && (
            <div className="flex rounded-[6px] border border-slate-200 p-0.5 bg-white text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setTourMode("interactive")}
                className={`px-2 py-0.5 rounded-[4px] transition-colors cursor-pointer ${
                  tourMode === "interactive"
                    ? "bg-[#3D77EE] text-white"
                    : "text-slate-600 hover:text-black"
                }`}
              >
                Tur 360 Tapak
              </button>
              <button
                type="button"
                onClick={() => setTourMode("matterport")}
                className={`px-2 py-0.5 rounded-[4px] transition-colors cursor-pointer ${
                  tourMode === "matterport"
                    ? "bg-[#3D77EE] text-white"
                    : "text-slate-600 hover:text-black"
                }`}
              >
                Matterport 3D
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsFullscreenModalOpen(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] bg-slate-100 hover:bg-[#3D77EE] hover:text-white text-slate-700 text-xs font-semibold transition-all cursor-pointer"
            title="Buka Tur 360° Layar Penuh"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Layar Penuh</span>
          </button>
        </div>
      </div>

      {/* Area Tampilan 360 */}
      <div
        className={`w-full relative overflow-hidden bg-slate-900 ${
          compact ? "h-[290px] sm:h-[340px]" : "h-[380px] sm:h-[460px]"
        }`}
      >
        {tourMode === "matterport" && listing.specs?.virtual_tour_url ? (
          <div className="w-full h-full relative">
            <iframe
              src={listing.specs.virtual_tour_url}
              title="Virtual Tour Matterport"
              className="w-full h-full border-0"
              allowFullScreen
            />
          </div>
        ) : (
          <>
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
              onOpenFullscreen={() => setIsFullscreenModalOpen(true)}
              headingDegrees={headingDegrees}
            />

            <Tour360RoomSwitcher
              rooms={rooms}
              activeRoomId={activeRoomId}
              onSelectRoom={(roomId) => setActiveRoomId(roomId)}
              compact={compact}
            />
          </>
        )}
      </div>

      {/* Footer Info Tips Navigasi */}
      <div className="px-3.5 py-2 bg-slate-50/80 border-t border-[#E2E8F0] flex items-center justify-between text-[11px] text-[#687280]">
        <span className="truncate">
          Tarik untuk memutar 360° • Klik pin bulat untuk berpindah ke ruangan lain
        </span>
        <span className="text-[#3D77EE] font-bold shrink-0 ml-2">
          {rooms.length} Ruangan Tersedia
        </span>
      </div>

      {/* Fullscreen Immersion Modal */}
      <Tour360Modal
        isOpen={isFullscreenModalOpen}
        onClose={() => setIsFullscreenModalOpen(false)}
        rooms={rooms}
        initialRoomId={activeRoomId}
        propertyTitle={listing.title}
      />
    </div>
  );
}
