import { useRef, useState, useEffect } from "react";
import {
  Armchair,
  Bed,
  Bath,
  Sun,
  Briefcase,
  Eye,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Tour360Room } from "./types";

interface Tour360RoomSwitcherProps {
  rooms: Tour360Room[];
  activeRoomId: string;
  onSelectRoom: (roomId: string) => void;
  compact?: boolean;
}

function getRoomIcon(category: Tour360Room["category"]) {
  switch (category) {
    case "LIVING":
      return <Armchair className="w-3.5 h-3.5" />;
    case "BEDROOM":
      return <Bed className="w-3.5 h-3.5" />;
    case "BATHROOM":
      return <Bath className="w-3.5 h-3.5" />;
    case "BALCONY":
      return <Sun className="w-3.5 h-3.5" />;
    case "WORKSPACE":
      return <Briefcase className="w-3.5 h-3.5" />;
    default:
      return <Eye className="w-3.5 h-3.5" />;
  }
}

export default function Tour360RoomSwitcher({
  rooms,
  activeRoomId,
  onSelectRoom,
  compact = false,
}: Tour360RoomSwitcherProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  // Periksa apakah container dapat di-scroll ke kiri atau kanan
  const updateScrollState = () => {
    const el = scrollRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 4);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 4);
  };

  useEffect(() => {
    updateScrollState();
    window.addEventListener("resize", updateScrollState);
    return () => window.removeEventListener("resize", updateScrollState);
  }, [rooms]);

  // Otomatis scroll pill aktif ke tengah ketika ruangan berubah
  useEffect(() => {
    const activeEl = document.getElementById(`room-pill-${activeRoomId}`);
    if (activeEl && scrollRef.current) {
      activeEl.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      });
    }
    updateScrollState();
  }, [activeRoomId]);

  const handleScrollBy = (offset: number) => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: offset, behavior: "smooth" });
    }
  };

  // Mendukung scroll horizontal via mouse wheel
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.deltaY !== 0 && scrollRef.current) {
      e.preventDefault();
      scrollRef.current.scrollLeft += e.deltaY;
      updateScrollState();
    }
  };

  if (!rooms || rooms.length <= 1) return null;

  return (
    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[94%] sm:max-w-xl w-auto pointer-events-auto">
      <div className="flex items-center gap-1 p-1 sm:p-1.5 rounded-full bg-[#111827]/90 backdrop-blur-md border border-white/20 shadow-2xl">
        {/* Tombol Scroll Kiri */}
        {canScrollLeft && (
          <button
            type="button"
            onClick={() => handleScrollBy(-130)}
            className="w-6 h-6 rounded-full flex items-center justify-center text-slate-300 hover:text-white bg-white/10 hover:bg-white/20 transition-all shrink-0 cursor-pointer"
            aria-label="Scroll ruangan ke kiri"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
        )}

        {/* Baris Pilihan Ruangan (Slim, Clean & Bebas Scrollbar Kuno) */}
        <div
          ref={scrollRef}
          onScroll={updateScrollState}
          onWheel={handleWheel}
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-smooth px-1"
        >
          {rooms.map((room) => {
            const isActive = room.id === activeRoomId;
            return (
              <button
                key={room.id}
                id={`room-pill-${room.id}`}
                type="button"
                onClick={() => onSelectRoom(room.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all shrink-0 cursor-pointer select-none ${
                  isActive
                    ? "bg-[#3D77EE] text-white shadow-sm ring-1 ring-blue-300/40"
                    : "text-slate-300 hover:text-white hover:bg-white/10"
                }`}
                title={room.description}
              >
                <span className={isActive ? "text-white" : "text-slate-400"}>
                  {getRoomIcon(room.category)}
                </span>
                <span
                  className={`${
                    compact ? "inline-block max-w-[100px]" : "inline-block max-w-[130px]"
                  } truncate`}
                >
                  {room.name}
                </span>
              </button>
            );
          })}
        </div>

        {/* Tombol Scroll Kanan */}
        {canScrollRight && (
          <button
            type="button"
            onClick={() => handleScrollBy(130)}
            className="w-6 h-6 rounded-full flex items-center justify-center text-slate-300 hover:text-white bg-white/10 hover:bg-white/20 transition-all shrink-0 cursor-pointer"
            aria-label="Scroll ruangan ke kanan"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

