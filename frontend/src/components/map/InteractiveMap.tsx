"use client";

import "leaflet/dist/leaflet.css";
import React, { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap, Marker as LeafletMarker } from "leaflet";
import { ChevronRight } from "lucide-react";
import { ListingItem, BoundsFilter } from "@/lib/types";
import { formatRupiah, formatShortRupiah, debounce } from "@/lib/utils";
import { formatCombinedAreaLabel, isPositiveSpecNumber } from "@/lib/listing-specs";

interface InteractiveMapProps {
  listings: ListingItem[];
  selectedListingId?: string | null;
  hoveredListingId?: string | null;
  onSelectListing?: (id: string | null) => void;
  onViewDetail?: (id: string) => void;
  onBoundsChange?: (bounds: BoundsFilter) => void;
  onMapClick?: () => void;
  isListOpen?: boolean;
  onToggleListOpen?: () => void;
  center?: [number, number];
  zoom?: number;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function createMarkCardIcon(
  L: typeof import("leaflet"),
  item: ListingItem,
  isActive: boolean
) {
  const fallbackImg =
    "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80";
  const imgSrc =
    Array.isArray(item.images) &&
    item.images.length > 0 &&
    typeof item.images[0] === "string" &&
    item.images[0].trim().length > 0
      ? item.images[0]
      : fallbackImg;
  const safeTitle = escapeHtml(item.title);
  const safeDistrict = escapeHtml(item.district || "");
  const shortPrice = formatShortRupiah(item.price);
  const priceLabel =
    item.transaction_type === "DIJUAL" ? `Jual ${shortPrice}` : `Mulai ${shortPrice}/bln`;
  const categoryTag = escapeHtml((item.property_type || "Hunian").toUpperCase());

  return L.divIcon({
    className: "tapak-leaflet-mark-icon",
    html: `
      <div class="tapak-marker-card-pin ${isActive ? "active" : ""}">
        <div class="tapak-marker-banner">
          <div class="tapak-marker-header-pill">${categoryTag}</div>
          <div class="tapak-marker-body-card">
            <div class="tapak-marker-body-title">${priceLabel}</div>
            <div class="tapak-marker-body-sub">${safeDistrict}</div>
          </div>
        </div>
        <div class="tapak-marker-photo-wrapper">
          <div class="tapak-marker-photo-circle">
            <img src="${imgSrc}" alt="${safeTitle}" onerror="this.src='${fallbackImg}'" />
          </div>
          <div class="tapak-marker-photo-pointer"></div>
        </div>
      </div>
    `,
    iconSize: [110, 94],
    iconAnchor: [55, 94],
    popupAnchor: [0, -96],
  });
}

export default function InteractiveMap({
  listings,
  selectedListingId,
  hoveredListingId,
  onSelectListing,
  onViewDetail,
  onBoundsChange,
  onMapClick,
  isListOpen = true,
  onToggleListOpen,
  center = [-6.2368, 106.8087],
  zoom = 12,
}: InteractiveMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<LeafletMap | null>(null);
  const markersRef = useRef<Record<string, LeafletMarker>>({});
  const leafletLibRef = useRef<typeof import("leaflet") | null>(null);

  const initialCenterRef = useRef(center);
  const initialZoomRef = useRef(zoom);
  const onBoundsChangeRef = useRef(onBoundsChange);
  const onSelectListingRef = useRef(onSelectListing);
  const onMapClickRef = useRef(onMapClick);
  const selectedListingIdRef = useRef(selectedListingId);
  const hoveredListingIdRef = useRef(hoveredListingId);
  const prevSelectedIdRef = useRef<string | null>(null);
  const [isMapReady, setIsMapReady] = useState(false);
  const suppressBoundsRef = useRef(false);
  const suppressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    onBoundsChangeRef.current = onBoundsChange;
    onSelectListingRef.current = onSelectListing;
    onMapClickRef.current = onMapClick;
    selectedListingIdRef.current = selectedListingId;
    hoveredListingIdRef.current = hoveredListingId;
  });

  const flyToWithoutBoundsRefetch = (map: LeafletMap, target: [number, number], targetZoom: number) => {
    if (suppressTimerRef.current) {
      clearTimeout(suppressTimerRef.current);
      suppressTimerRef.current = null;
    }
    suppressBoundsRef.current = true;
    map.once("moveend", () => {
      if (suppressTimerRef.current) clearTimeout(suppressTimerRef.current);
      suppressTimerRef.current = setTimeout(() => {
        suppressBoundsRef.current = false;
        suppressTimerRef.current = null;
      }, 150);
    });
    map.flyTo(target, targetZoom, {
      duration: 0.5,
      easeLinearity: 0.25,
    });
  };

  // Auto-invalidate map size when container width/height changes (e.g. sidebar toggle)
  useEffect(() => {
    if (!mapContainerRef.current) return;
    const observer = new ResizeObserver(() => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize();
      }
    });
    observer.observe(mapContainerRef.current);
    return () => {
      observer.disconnect();
    };
  }, []);

  // Initialize map once on mount
  useEffect(() => {
    let isMounted = true;

    async function initMap() {
      if (!mapContainerRef.current) return;

      if (mapInstanceRef.current) return;

      const container = mapContainerRef.current as unknown as { _leaflet_id?: unknown };
      if (container._leaflet_id) {
        delete container._leaflet_id;
      }

      let L: typeof import("leaflet");
      try {
        const leafletModule = await import("leaflet");
        L = (leafletModule.default || leafletModule) as typeof import("leaflet");
      } catch (err) {
        console.error("[InteractiveMap] Gagal mengimpor leaflet:", err);
        return;
      }
      if (!isMounted || !L) return;

      leafletLibRef.current = L;

      const map = L.map(mapContainerRef.current, {
        center: initialCenterRef.current,
        zoom: initialZoomRef.current,
        zoomControl: false,
        attributionControl: false,
      });

      L.control.zoom({ position: "bottomright" }).addTo(map);

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      // Pastikan ukuran peta disinkronkan ke layar tanpa memicu refetch bounds
      setTimeout(() => {
        if (map) map.invalidateSize({ animate: false, pan: false });
      }, 150);
      setTimeout(() => {
        if (map) map.invalidateSize({ animate: false, pan: false });
      }, 500);

      const debouncedBoundsChange = debounce((activeMap: LeafletMap) => {
        if (!onBoundsChangeRef.current || !activeMap) return;
        const bounds = activeMap.getBounds();
        onBoundsChangeRef.current({
          minLat: bounds.getSouth(),
          minLng: bounds.getWest(),
          maxLat: bounds.getNorth(),
          maxLng: bounds.getEast(),
        });
      }, 300);

      map.on("dragend", () => {
        if (!suppressBoundsRef.current) debouncedBoundsChange(map);
      });
      map.on("zoomend", () => {
        if (!suppressBoundsRef.current) debouncedBoundsChange(map);
      });

      // Click on map outside markers: deselect mark and trigger onMapClick
      map.on("click", () => {
        onMapClickRef.current?.();
        onSelectListingRef.current?.(null);
      });

      mapInstanceRef.current = map;
      setIsMapReady(true);
    }

    initMap();

    return () => {
      isMounted = false;
      if (suppressTimerRef.current) {
        clearTimeout(suppressTimerRef.current);
        suppressTimerRef.current = null;
      }
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Render markers saat listings berubah atau peta selesai inisialisasi (hindari stale closure & warning lint)
  useEffect(() => {
    const L = leafletLibRef.current;
    const map = mapInstanceRef.current;
    if (!isMapReady || !L || !map) return;

    const currentSelectedId = selectedListingIdRef.current;
    const currentHoveredId = hoveredListingIdRef.current;
    const reopenPopupId =
      currentSelectedId && markersRef.current[currentSelectedId]?.isPopupOpen()
        ? currentSelectedId
        : null;

    Object.values(markersRef.current).forEach((m) => m.remove());
    markersRef.current = {};

    if (!listings?.length) return;

    const activeId = currentHoveredId || currentSelectedId;

    listings.forEach((item) => {
      const isActive = item.id === activeId;
      const customIcon = createMarkCardIcon(L, item, isActive);

      const marker = L.marker([item.latitude, item.longitude], {
        icon: customIcon,
        zIndexOffset: isActive ? 1000 : 0,
      }).addTo(map);

      const fallbackImg =
        "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80";
      const imgSrc =
        Array.isArray(item.images) &&
        item.images.length > 0 &&
        typeof item.images[0] === "string" &&
        item.images[0].trim().length > 0
          ? item.images[0]
          : fallbackImg;
      const safeTitle = escapeHtml(item.title);
      const safeDistrict = escapeHtml(item.district || "");
      const safeCity = escapeHtml(item.city || "");
      const safeType = escapeHtml((item.property_type || "Hunian").toUpperCase());
      const formattedPrice = formatRupiah(item.price);
      const areaLabel = formatCombinedAreaLabel(item.area_sqm, item.land_area_sqm);
      const popupSpecTokens: string[] = [];
      if (isPositiveSpecNumber(item.bedrooms)) {
        popupSpecTokens.push(`<span style="display: inline-flex; align-items: center; gap: 4px;"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#64748B" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/></svg>${item.bedrooms} KT</span>`);
      }
      if (isPositiveSpecNumber(item.bathrooms)) {
        popupSpecTokens.push(`<span style="display: inline-flex; align-items: center; gap: 4px;"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#64748B" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6 6.5 3.5a1.5 1.5 0 0 0-1-.5C4.683 3 4 3.683 4 4.5V17a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/><line x1="10" x2="8" y1="5" y2="7"/><line x1="2" x2="22" y1="12" y2="12"/></svg>${item.bathrooms} KM</span>`);
      }
      if (areaLabel) {
        popupSpecTokens.push(`<span style="display: inline-flex; align-items: center; gap: 4px;"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#64748B" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" x2="14" y1="3" y2="10"/><line x1="3" x2="10" y1="21" y2="14"/></svg>${escapeHtml(areaLabel)}</span>`);
      }
      const popupSpecRow =
        popupSpecTokens.length > 0
          ? `<div style="display: flex; align-items: center; gap: 12px; padding: 6px 0; border-top: 1px solid #F1F5F9; border-bottom: 1px solid #F1F5F9; margin-bottom: 8px; font-size: 11px; color: #64748B; font-weight: 500;">${popupSpecTokens.join("")}</div>`
          : "";

      const popupContent = `
        <div class="tapak-explore-popup" style="width: 270px; padding: 10px; font-family: var(--font-inter), system-ui, sans-serif; box-sizing: border-box;">
          <div
            onclick="window.__tapak_open_detail && window.__tapak_open_detail('${item.id}')"
            style="position: relative; width: 100%; height: 130px; border-radius: 10px; overflow: hidden; background-color: #E2E8F0; cursor: pointer;"
          >
            <img
              src="${imgSrc}"
              alt="${safeTitle}"
              style="width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.25s ease;"
              loading="lazy"
              onerror="this.src='${fallbackImg}'"
            />
            <div style="position: absolute; top: 8px; left: 8px; z-index: 2;">
              <span style="background: #1E3A8A; color: #FFFFFF; font-size: 9.5px; font-weight: 700; padding: 2.5px 8px; border-radius: 5px; text-transform: uppercase; letter-spacing: 0.04em; display: inline-block; box-shadow: 0 1px 3px rgba(0,0,0,0.2);">
                ${safeType}
              </span>
            </div>
          </div>
          <div style="padding: 10px 4px 4px 4px;">
            <h4
              onclick="window.__tapak_open_detail && window.__tapak_open_detail('${item.id}')"
              style="font-family: var(--font-poppins), var(--font-inter), sans-serif; font-weight: 700; font-size: 13.5px; line-height: 1.35; margin: 0 0 3px 0; color: #111827; cursor: pointer; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;"
              title="${safeTitle}"
            >
              ${safeTitle}
            </h4>
            <p style="font-size: 11px; color: #64748B; margin: 0 0 8px 0; line-height: 1.2;">
              ${safeDistrict}${safeCity ? `, ${safeCity}` : ""}
            </p>

            ${popupSpecRow}

            <div style="display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-top: 4px;">
              <div>
                <span style="font-size: 10px; color: #64748B; display: block; line-height: 1;">${item.transaction_type === "DIJUAL" ? "Harga Jual" : "Mulai dari"}</span>
                <div style="font-size: 13.5px; font-weight: 800; color: #111827; margin-top: 2px;">
                  ${formattedPrice}${item.transaction_type === "DIJUAL" ? "" : '<span style="font-size: 10px; font-weight: 500; color: #64748B;">/bln</span>'}
                </div>
              </div>
              <button
                type="button"
                onclick="window.__tapak_open_detail && window.__tapak_open_detail('${item.id}')"
                style="background: #3D77EE; color: #FFFFFF; font-size: 11px; font-weight: 700; padding: 6px 14px; border-radius: 8px; border: none; cursor: pointer; transition: background-color 0.15s ease;"
                onmouseover="this.style.backgroundColor='#2B55AB'"
                onmouseout="this.style.backgroundColor='#3D77EE'"
              >
                Lihat Detail
              </button>
            </div>
          </div>
        </div>
      `;

      marker.bindPopup(popupContent, {
        className: "tapak-explore-popup-container",
        minWidth: 270,
        maxWidth: 290,
        autoPan: false,
      });

      marker.on("click", (e) => {
        L.DomEvent.stopPropagation(e);
        prevSelectedIdRef.current = item.id;
        onSelectListingRef.current?.(item.id);

        if (mapInstanceRef.current) {
          const activeMap = mapInstanceRef.current;
          const targetLatLng = L.latLng(item.latitude, item.longitude);
          const targetPoint = activeMap.project(targetLatLng, 15);
          // Geser titik kamera ke atas 130px sehingga marker berada di bawah dan komposisi popup+marker di tengah
          const centerPoint = L.point(targetPoint.x, targetPoint.y - 130);
          const centerLatLng = activeMap.unproject(centerPoint, 15);

          flyToWithoutBoundsRefetch(activeMap, [centerLatLng.lat, centerLatLng.lng], 15);
        }

        marker.openPopup();
      });

      markersRef.current[item.id] = marker;
      if (reopenPopupId && item.id === reopenPopupId) {
        marker.openPopup();
      }
    });
  }, [listings, isMapReady]);

  // Efek kamera flyTo: hanya dijalankan setelah map, targetItem, dan targetMarker benar-benar siap
  useEffect(() => {
    if (!selectedListingId) {
      prevSelectedIdRef.current = null;
      return;
    }

    if (selectedListingId === prevSelectedIdRef.current) return;

    const map = mapInstanceRef.current;
    const targetItem = listings.find((l) => l.id === selectedListingId);
    const targetMarker = markersRef.current[selectedListingId];
    if (!isMapReady || !map || !targetItem || !targetMarker) return;

    prevSelectedIdRef.current = selectedListingId;
    const L = leafletLibRef.current;

    let targetCenter: [number, number] = [targetItem.latitude, targetItem.longitude];
    if (L) {
      const targetLatLng = L.latLng(targetItem.latitude, targetItem.longitude);
      const targetPoint = map.project(targetLatLng, 15);
      // Geser titik tengah kamera ~130px ke atas agar marker di bawah & popup berada di tengah
      const centerPoint = L.point(targetPoint.x, targetPoint.y - 130);
      const centerLatLng = map.unproject(centerPoint, 15);
      targetCenter = [centerLatLng.lat, centerLatLng.lng];
    }

    const currentCenter = map.getCenter();
    const dist = Math.hypot(
      currentCenter.lat - targetCenter[0],
      currentCenter.lng - targetCenter[1]
    );

    if (dist > 0.0001 || map.getZoom() !== 15) {
      flyToWithoutBoundsRefetch(map, targetCenter, 15);
    }

    if (!targetMarker.isPopupOpen()) {
      targetMarker.openPopup();
    }
  }, [selectedListingId, listings, isMapReady]);

  // Efek visual styling pin & popup hover: TIDAK PERNAH memicu flyTo atau menggerakkan zoom kamera peta
  useEffect(() => {
    const activeId = hoveredListingId || selectedListingId;

    listings.forEach((item) => {
      const marker = markersRef.current[item.id];
      if (!marker) return;

      const isActive = item.id === activeId;
      const el = marker.getElement();
      const pinEl = el?.querySelector<HTMLElement>(".tapak-marker-card-pin");

      if (pinEl) {
        if (isActive) {
          pinEl.classList.add("active");
          marker.setZIndexOffset(1000);
        } else {
          pinEl.classList.remove("active");
          marker.setZIndexOffset(0);
        }
      }
    });

    // Buka popup jika di-hover (hanya saat tidak ada pin yang sedang terkunci fokus)
    if (hoveredListingId && !selectedListingId) {
      const targetMarker = markersRef.current[hoveredListingId];
      if (targetMarker && !targetMarker.isPopupOpen()) {
        targetMarker.openPopup();
      }
    } else if (!hoveredListingId && !selectedListingId && mapInstanceRef.current) {
      mapInstanceRef.current.closePopup();
    }
  }, [hoveredListingId, selectedListingId, listings]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      (window as unknown as { __tapak_open_detail?: (id: string) => void }).__tapak_open_detail = (id: string) => {
        onViewDetail?.(id);
      };
    }
    return () => {
      if (typeof window !== "undefined") {
        delete (window as unknown as { __tapak_open_detail?: unknown }).__tapak_open_detail;
      }
    };
  }, [onViewDetail]);

  return (
    <div className="relative w-full h-full min-h-0 rounded-[14px] overflow-hidden border border-[#E2E8F0] shadow-2xs">
      <div
        ref={mapContainerRef}
        translate="no"
        className="notranslate absolute inset-0 w-full h-full z-0"
      />
      <div className="absolute top-3.5 left-3.5 z-[500] flex items-center gap-2 max-w-[calc(100%-28px)] flex-wrap pointer-events-none">
        {!isListOpen && onToggleListOpen && (
          <button
            type="button"
            onClick={onToggleListOpen}
            className="pointer-events-auto hidden lg:flex items-center gap-1.5 bg-white border border-[#E2E8F0] shadow-sm px-3.5 py-2 rounded-[10px] text-xs font-bold text-[#111827] hover:text-[#3D77EE] cursor-pointer transition-colors shrink-0"
          >
            <span>Buka List Properti</span>
            <ChevronRight className="w-4 h-4 text-[#3D77EE]" />
          </button>
        )}

        <div className="pointer-events-auto bg-white/95 backdrop-blur-xs px-3.5 py-2 rounded-[10px] border border-[#E2E8F0] shadow-2xs text-xs flex items-center gap-2 transition-all shrink-0">
          <div className="w-2.5 h-2.5 rounded-full bg-[#3D77EE] shrink-0" />
          <span className="font-semibold text-[#111827] whitespace-nowrap">Harga &amp; Foto Properti:</span>
          <span className="text-[#687280] hidden sm:inline whitespace-nowrap">Klik mark untuk rincian unit</span>
        </div>
      </div>
    </div>
  );
}

