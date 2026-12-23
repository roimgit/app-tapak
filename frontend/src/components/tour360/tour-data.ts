import { ListingItem } from "@/lib/types";
import { isPositiveSpecNumber } from "@/lib/listing-specs";
import { Tour360Room } from "./types";

/**
 * Procedural fallback panorama data-URL jika gambar CDN lambat/gagal dimuat.
 */
export function createFallbackPanorama(roomName: string, specsHighlight: string): string {
  if (typeof document === "undefined") return "";
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  // Sky & Ceiling gradient (atas)
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 480);
  skyGrad.addColorStop(0, "#1E293B");
  skyGrad.addColorStop(0.7, "#334155");
  skyGrad.addColorStop(1, "#475569");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, 2048, 480);

  // Floor gradient (lantai parquet / marmer elegan)
  const floorGrad = ctx.createLinearGradient(0, 540, 0, 1024);
  floorGrad.addColorStop(0, "#334155");
  floorGrad.addColorStop(0.3, "#1E293B");
  floorGrad.addColorStop(1, "#0F172A");
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, 540, 2048, 484);

  // Wall band (tengah)
  const wallGrad = ctx.createLinearGradient(0, 400, 0, 600);
  wallGrad.addColorStop(0, "#475569");
  wallGrad.addColorStop(0.5, "#64748B");
  wallGrad.addColorStop(1, "#475569");
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 460, 2048, 100);

  // Grid garis perspektif ruangan
  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
  ctx.lineWidth = 2;
  for (let x = 0; x < 2048; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 1024);
    ctx.stroke();
  }

  // Label Ruangan 360 di tengah panorama
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 44px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`Tur 360° Tapak. — ${roomName}`, 1024, 490);

  ctx.fillStyle = "#93C5FD";
  ctx.font = "26px Inter, sans-serif";
  ctx.fillText(specsHighlight, 1024, 535);

  return canvas.toDataURL("image/jpeg", 0.85);
}

const PANORAMAS = {
  living: "https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/anniversary_lounge.jpg",
  bedroom: "https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/hotel_room.jpg",
  bathroom: "https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/modern_bathroom.jpg",
  balcony: "https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/balcony.jpg",
  workspace: "https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/reading_room.jpg",
  garden: "https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/studio_garden.jpg",
  commercial: "https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/sculpture_exhibition.jpg",
};

export function getTourRoomsForListing(listing: ListingItem): Tour360Room[] {
  const isCommercial = listing.property_type === "Ruko" || listing.property_type === "Kantor" || listing.property_type === "Gudang";
  const isLandedOrVilla = listing.property_type === "Rumah" || listing.property_type === "Vila";
  const livingSpecHighlight = isPositiveSpecNumber(listing.area_sqm)
    ? `Luas Bangunan ${listing.area_sqm} m² • Aksen Kayu & Marmer`
    : isPositiveSpecNumber(listing.land_area_sqm)
      ? `Luas Tanah ${listing.land_area_sqm} m² • Aksen Kayu & Marmer`
      : "Desain Modern • Aksen Kayu & Marmer";
  const bedroomSpecHighlight = isPositiveSpecNumber(listing.bedrooms)
    ? `${listing.bedrooms} Kamar Tidur • Privasi Maksimal`
    : "Kamar Tidur Utama • Privasi Maksimal";
  const bathroomSpecHighlight = isPositiveSpecNumber(listing.bathrooms)
    ? `${listing.bathrooms} Kamar Mandi • Sanitari Modern`
    : "Kamar Mandi En-Suite • Sanitari Modern";
  const gardenArea = isPositiveSpecNumber(listing.land_area_sqm)
    ? listing.land_area_sqm
    : isPositiveSpecNumber(listing.area_sqm)
      ? listing.area_sqm
      : null;
  const gardenSpecHighlight = gardenArea
    ? `Luas Tanah ${gardenArea} m² • Suasana Sejuk`
    : "Taman Tropis • Suasana Sejuk";

  if (isCommercial) {
    return [
      {
        id: "room-comm-main",
        name: "Lobby & Area Utama",
        category: "WORKSPACE",
        panoramaUrl: PANORAMAS.commercial,
        description: "Area bisnis utama dengan pencahayaan optimal dan visibilitas terbaik.",
        specsHighlight: "Row Jalan Luas • High Traffic Commercial",
        hotspots: [
          {
            id: "hs-to-workspace",
            type: "teleport",
            targetRoomId: "room-comm-office",
            title: "Ke Ruang Kerja & Meeting",
            yaw: 65,
            pitch: -2,
          },
          {
            id: "hs-to-balcony",
            type: "teleport",
            targetRoomId: "room-comm-terrace",
            title: "Ke Teras Rooftop",
            yaw: -115,
            pitch: 2,
          },
          {
            id: "hs-comm-power",
            type: "info",
            title: "Kapasitas Daya & Genset",
            description: `Daya ${listing.specs?.electricity || "3500W"} siap pakai dengan instalasi pipa AC tersembunyi.`,
            yaw: 15,
            pitch: 12,
          },
        ],
      },
      {
        id: "room-comm-office",
        name: "Ruang Kerja & Meeting",
        category: "WORKSPACE",
        panoramaUrl: PANORAMAS.workspace,
        description: "Ruang kantor privat dengan partisi kedap suara dan instalasi jaringan cepat.",
        specsHighlight: "Partisi Akustik • Siap Huni",
        hotspots: [
          {
            id: "hs-back-to-comm",
            type: "teleport",
            targetRoomId: "room-comm-main",
            title: "Kembali ke Area Utama",
            yaw: -120,
            pitch: -4,
          },
          {
            id: "hs-office-info",
            type: "info",
            title: "Infrastruktur Internet",
            description: "Jalur kabel fiber optik ganda (dual-homed) dengan rack server siap terhubung.",
            yaw: 155,
            pitch: 8,
          },
        ],
      },
      {
        id: "room-comm-terrace",
        name: "Teras Rooftop & Pemandangan",
        category: "BALCONY",
        panoramaUrl: PANORAMAS.balcony,
        description: "Area teras santai di lantai atas dengan sirkulasi udara bebas dan view perkotaan.",
        specsHighlight: "Rooftop Terbuka • Panorama Kota",
        hotspots: [
          {
            id: "hs-back-to-comm-main",
            type: "teleport",
            targetRoomId: "room-comm-main",
            title: "Kembali ke Area Utama",
            yaw: 175,
            pitch: -4,
          },
        ],
      },
    ];
  }

  // Residensial: Apartemen, Rumah, Kost, Vila
  return [
    {
      id: "room-living",
      name: "Ruang Tamu & Keluarga",
      category: "LIVING",
      panoramaUrl: PANORAMAS.living,
      description: "Ruang keluarga lapang dengan sirkulasi udara silang dan pencahayaan alami melimpah.",
      specsHighlight: livingSpecHighlight,
      hotspots: [
        {
          id: "hs-to-bedroom",
          type: "teleport",
          targetRoomId: "room-bedroom",
          title: "Ke Kamar Tidur Utama",
          yaw: 70,
          pitch: -4,
        },
        {
          id: "hs-to-balcony",
          type: "teleport",
          targetRoomId: isLandedOrVilla ? "room-garden" : "room-balcony",
          title: isLandedOrVilla ? "Ke Taman & Teras Luar" : "Ke Balkon & City View",
          yaw: -110,
          pitch: 1,
        },
        {
          id: "hs-to-workspace",
          type: "teleport",
          targetRoomId: "room-workspace",
          title: "Ke Ruang Kerja & Belajar",
          yaw: -30,
          pitch: -2,
        },
        {
          id: "hs-living-ceiling",
          type: "info",
          title: "Tinggi Plafon & Pencahayaan",
          description: "Ceiling setinggi 3.6 meter dengan downlight LED hemat daya dan jendela kaca ganda.",
          yaw: 0,
          pitch: 18,
        },
        {
          id: "hs-living-ac",
          type: "info",
          title: "Sistem Pendingin Udara",
          description: "Dilengkapi AC Inverter berdaya hemat listrik dengan sirkulasi udara bersih terstandarisasi.",
          yaw: 140,
          pitch: 16,
        },
      ],
    },
    {
      id: "room-bedroom",
      name: "Kamar Tidur Utama",
      category: "BEDROOM",
      panoramaUrl: PANORAMAS.bedroom,
      description: "Kamar tidur utama bernuansa hangat dengan tempat tidur ukuran King dan lemari built-in.",
      specsHighlight: bedroomSpecHighlight,
      hotspots: [
        {
          id: "hs-back-to-living",
          type: "teleport",
          targetRoomId: "room-living",
          title: "Kembali ke Ruang Tamu",
          yaw: -130,
          pitch: -4,
        },
        {
          id: "hs-to-bathroom",
          type: "teleport",
          targetRoomId: "room-bathroom",
          title: "Ke Kamar Mandi En-Suite",
          yaw: 45,
          pitch: -3,
        },
        {
          id: "hs-bed-info",
          type: "info",
          title: "Furnitur & Kasur Premium",
          description: "Dilengkapi kasur pegas ortopedik kelas hotel dan pencahayaan ambient warm white.",
          yaw: -10,
          pitch: -6,
        },
      ],
    },
    {
      id: "room-bathroom",
      name: "Kamar Mandi En-Suite",
      category: "BATHROOM",
      panoramaUrl: PANORAMAS.bathroom,
      description: "Kamar mandi bersih dengan shower kaca tempered, water heater terpasang, dan sanitari premium.",
      specsHighlight: bathroomSpecHighlight,
      hotspots: [
        {
          id: "hs-back-to-bed",
          type: "teleport",
          targetRoomId: "room-bedroom",
          title: "Kembali ke Kamar Utama",
          yaw: -150,
          pitch: -5,
        },
        {
          id: "hs-bath-sanitary",
          type: "info",
          title: "Sanitari & Water Heater",
          description: "Water heater otomatis siap pakai dengan shower bertekanan tinggi dan ventilasi aktif.",
          yaw: 25,
          pitch: 8,
        },
      ],
    },
    isLandedOrVilla
      ? {
          id: "room-garden",
          name: "Taman & Teras Luar",
          category: "BALCONY",
          panoramaUrl: PANORAMAS.garden,
          description: "Halaman asri dengan tanaman tropis hijau, cocok untuk area bersantai pagi dan sore hari.",
          specsHighlight: gardenSpecHighlight,
          hotspots: [
            {
              id: "hs-back-to-living-garden",
              type: "teleport",
              targetRoomId: "room-living",
              title: "Kembali ke Ruang Tamu",
              yaw: 170,
              pitch: -4,
            },
          ],
        }
      : {
          id: "room-balcony",
          name: "Balkon & City Skyline",
          category: "BALCONY",
          panoramaUrl: PANORAMAS.balcony,
          description: "Balkon pribadi dengan pemandangan terbuka bebas hambatan menghadap cakrawala kota.",
          specsHighlight: `Arah Hadap ${listing.specs?.facing || "Terbuka"} • View Spektakuler`,
          hotspots: [
            {
              id: "hs-back-to-living-balcony",
              type: "teleport",
              targetRoomId: "room-living",
              title: "Kembali ke Ruang Tamu",
              yaw: 175,
              pitch: -3,
            },
            {
              id: "hs-balcony-view",
              type: "info",
              title: "Panorama Terbuka",
              description: `Pemandangan luas kawasan ${listing.district}, ${listing.city} tanpa halangan bangunan tinggi di depannya.`,
              yaw: 5,
              pitch: 4,
            },
          ],
        },
    {
      id: "room-workspace",
      name: "Ruang Kerja & Belajar",
      category: "WORKSPACE",
      panoramaUrl: PANORAMAS.workspace,
      description: "Area hening untuk bekerja dari rumah (WFH) atau membaca, didukung pencahayaan alami tenang.",
      specsHighlight: "Koneksi Cepat • Ruang Tenang",
      hotspots: [
        {
          id: "hs-back-to-living-ws",
          type: "teleport",
          targetRoomId: "room-living",
          title: "Kembali ke Ruang Tamu",
          yaw: -100,
          pitch: -4,
        },
      ],
    },
  ];
}
