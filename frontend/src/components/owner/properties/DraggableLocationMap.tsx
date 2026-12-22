"use client";

import React, { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import { Crosshair } from "lucide-react";

interface DraggableLocationMapProps {
  initialLat: number;
  initialLng: number;
  onLocationChange: (lat: number, lng: number) => void;
}

export default function DraggableLocationMap({
  initialLat,
  initialLng,
  onLocationChange,
}: DraggableLocationMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    let isMounted = true;
    let resizeObserver: ResizeObserver | null = null;

    async function init() {
      let L: typeof import("leaflet");
      try {
        const leafletModule = await import("leaflet");
        L = (leafletModule.default || leafletModule) as typeof import("leaflet");
      } catch (err) {
        console.error("[DraggableLocationMap] Gagal mengimpor leaflet:", err);
        return;
      }
      if (!isMounted || !L) return;

      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      const map = L.map(mapContainerRef.current!, {
        center: [initialLat, initialLng],
        zoom: 16,
        zoomControl: false,
        attributionControl: false,
      });

      L.control.zoom({ position: "topright" }).addTo(map);

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      // Pin kustom berdesain tetes air biru Tapak #3D77EE
      const pinHtml = `
        <div style="position: relative; width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; cursor: grab;">
          <div style="position: absolute; width: 44px; height: 44px; background: rgba(61, 119, 238, 0.25); border-radius: 50%;"></div>
          <div style="width: 34px; height: 34px; background: #3D77EE; border: 3px solid #FFFFFF; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); box-shadow: 0 4px 12px rgba(61, 119, 238, 0.4); display: flex; align-items: center; justify-content: center;">
            <div style="width: 10px; height: 10px; background: #FFFFFF; border-radius: 50%; transform: rotate(45deg);"></div>
          </div>
        </div>
      `;

      const pinIcon = L.divIcon({
        html: pinHtml,
        className: "custom-draggable-pin",
        iconSize: [44, 44],
        iconAnchor: [22, 38],
      });

      const marker = L.marker([initialLat, initialLng], {
        icon: pinIcon,
        draggable: true,
      }).addTo(map);

      marker.on("dragend", () => {
        const pos = marker.getLatLng();
        onLocationChange(pos.lat, pos.lng);
      });

      map.on("click", (e: L.LeafletMouseEvent) => {
        marker.setLatLng(e.latlng);
        onLocationChange(e.latlng.lat, e.latlng.lng);
      });

      markerRef.current = marker;
      mapInstanceRef.current = map;

      // Pemicu render ubin peta Leaflet secara penuh agar tidak terpotong saat pertama kali dimuat
      setTimeout(() => {
        if (map && isMounted) {
          map.invalidateSize();
        }
      }, 100);

      // Pantau perubahan ukuran kontainer agar ubin peta selalu mengisi 100% tanpa celah
      if (mapContainerRef.current) {
        resizeObserver = new ResizeObserver(() => {
          if (mapInstanceRef.current) {
            mapInstanceRef.current.invalidateSize();
          }
        });
        resizeObserver.observe(mapContainerRef.current);
      }
    }

    init();

    return () => {
      isMounted = false;
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [initialLat, initialLng, onLocationChange]);

  // Fungsi memusatkan peta langsung ke marker tanpa goyangan / osilasi
  const handleRecenterToMarker = () => {
    if (mapInstanceRef.current && markerRef.current) {
      const map = mapInstanceRef.current;
      map.invalidateSize();
      const markerPos = markerRef.current.getLatLng();

      // Gunakan panTo terarah dengan durasi pas agar stabil tanpa goyangan
      map.panTo(markerPos, {
        animate: true,
        duration: 0.5,
      });
    }
  };

  return (
    <div className="relative w-full h-[360px] rounded-[18px] overflow-hidden border border-slate-200/80 bg-slate-100 shadow-inner group/map">
      <div ref={mapContainerRef} translate="no" className="notranslate w-full h-full z-0" />

      {/* Info Petunjuk Kiri Bawah */}
      <div className="absolute bottom-3 left-3 z-[400] bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm text-[11px] text-slate-600 flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-[#3D77EE]" />
        <span>Geser pin atau klik peta untuk pindah lokasi</span>
      </div>

      {/* Tombol Pusatkan ke Marker (Hanya Icon Diperbesar) */}
      <button
        type="button"
        onClick={handleRecenterToMarker}
        className="absolute bottom-3 right-3 z-[400] w-10 h-10 rounded-xl bg-white hover:bg-slate-50 text-[#3D77EE] hover:text-[#2B55AB] shadow-md border border-slate-200/90 flex items-center justify-center transition-all cursor-pointer active:scale-95 group/btn"
        title="Pusatkan Peta ke Pin"
      >
        <Crosshair className="w-5.5 h-5.5 stroke-[2.2] group-hover/btn:rotate-90 transition-transform duration-300" />
      </button>
    </div>
  );
}
