"use client";

import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  MapPin,
  Check,
  CheckCircle2,
  RefreshCw,
  DollarSign,
  Maximize2,
  Image as ImageIcon,
  ShieldCheck,
  Upload,
  Trash2,
  Plus,
  X,
  Search,
} from "lucide-react";
import type { AmenityPOI } from "@/lib/types";
import { TransactionType, CertificateType, PriceStatus, PaymentMethod, PropertyFeeItem } from "@/lib/types";
import { formatRupiah } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { AMENITY_ICON_OPTIONS, renderAmenityIconByName } from "@/lib/amenity-icons";
import type { AmenityItem } from "@/lib/amenities-store";
import DraggableLocationMap from "@/components/owner/properties/DraggableLocationMap";

const PRESET_IMAGES = [
  "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800&auto=format&fit=crop&q=80",
];

const ICON_CATEGORIES = [
  { id: "semua", label: "Semua" },
  { id: "rumah", label: "Rumah & Unit" },
  { id: "olahraga", label: "Olahraga" },
  { id: "rekreasi", label: "Rekreasi" },
  { id: "keamanan", label: "Keamanan" },
  { id: "layanan", label: "Layanan" },
  { id: "bisnis", label: "Bisnis" },
  { id: "keluarga", label: "Keluarga" },
];

export const RENTAL_FEE_PRESETS = [
  { id: "fee-deposit", name: "Deposit Jaminan (Refundable)", defaultAmount: 4500000, period: "SEKALI_BAYAR" as const },
  { id: "fee-ipl", name: "Iuran IPL / Pemeliharaan Gedung", defaultAmount: 450000, period: "BULANAN" as const },
  { id: "fee-utilitas", name: "Estimasi Utilitas (Listrik & Air)", defaultAmount: 350000, period: "BULANAN" as const },
  { id: "fee-parkir", name: "Biaya Parkir Dedicated", defaultAmount: 150000, period: "BULANAN" as const },
  { id: "fee-kebersihan", name: "Iuran Kebersihan & Sampah", defaultAmount: 50000, period: "BULANAN" as const },
  { id: "fee-internet", name: "Internet Fiber / Wi-Fi", defaultAmount: 300000, period: "BULANAN" as const },
  { id: "fee-sinking", name: "Sinking Fund / Dana Cadangan", defaultAmount: 100000, period: "BULANAN" as const },
  { id: "fee-service", name: "Service Charge Gedung", defaultAmount: 200000, period: "BULANAN" as const },
];

export const SALE_FEE_PRESETS = [
  { id: "fee-notaris", name: "Estimasi Biaya Notaris / PPAT (~1%)", defaultRate: 0.01, period: "SEKALI_BAYAR" as const, payer: "PEMBELI" as const },
  { id: "fee-bphtb", name: "Pajak Pembeli (BPHTB 5%)", defaultRate: 0.05, period: "SEKALI_BAYAR" as const, payer: "PEMBELI" as const },
  { id: "fee-bbn", name: "Estimasi Biaya Balik Nama (BBN ~0.5%)", defaultRate: 0.005, period: "SEKALI_BAYAR" as const, payer: "PEMBELI" as const },
  { id: "fee-provisi", name: "Biaya Provisi & KPR (1-2%)", defaultRate: 0.015, period: "SEKALI_BAYAR" as const, payer: "PEMBELI" as const },
  { id: "fee-booking", name: "Booking Fee / Uang Tanda Jadi", defaultAmount: 10000000, period: "SEKALI_BAYAR" as const, payer: "PEMBELI" as const },
  { id: "fee-ipl-sale", name: "Iuran IPL / Lingkungan Sementara", defaultAmount: 500000, period: "BULANAN" as const, payer: "PEMBELI" as const },
  { id: "fee-pph", name: "Pajak Penjual (PPh Final 2.5% Ditanggung Bersama)", defaultRate: 0.025, period: "SEKALI_BAYAR" as const, payer: "BAGI_DUA" as const },
];

export interface PropertyFormProps {
  mode?: "create" | "edit";
  initialData?: any;
}

export default function PropertyForm({ mode = "create", initialData }: PropertyFormProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isEdit = mode === "edit";
  const isAdmin = user?.role === "SUPER_ADMIN" || user?.email === "admin@admin.com";
  const packageName = user?.activePackage || "Belum Berlangganan";
  const pkgLower = (user?.activePackage || "").toLowerCase();
  const isSingle = pkgLower.includes("single");
  const isMulti = pkgLower.includes("multi");
  const maxPhotos = isSingle ? 5 : isMulti ? 15 : 25;

  const quotaTotal = isAdmin ? 999 : (user?.quotaTotal ?? 0);
  const quotaUsed = user?.quotaUsed ?? 0;
  const isQuotaFull = !isEdit && !isAdmin && quotaTotal > 0 && quotaUsed >= quotaTotal;
  const hasNoPackage = !isAdmin && !user?.hasActiveSubscription;

  // Foto galeri
  const [photoList, setPhotoList] = useState<string[]>(() => {
    if (initialData?.images && Array.isArray(initialData.images) && initialData.images.length > 0) {
      return initialData.images;
    }
    return [PRESET_IMAGES[0]];
  });
  const [customPhotoInput, setCustomPhotoInput] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState("");
  const [isDragOver, setIsDragOver] = useState(false);

  // Status & Tier
  const [verificationTier, setVerificationTier] = useState<"BRONZE" | "SILVER" | "GOLD">(
    initialData?.verification_tier || (isSingle ? "BRONZE" : "SILVER")
  );

  // Jenis Transaksi
  const [transactionType, setTransactionType] = useState<TransactionType>(
    initialData?.transaction_type || "DISEWAKAN"
  );

  // Form Data
  const [formData, setFormData] = useState({
    title: initialData?.title || "Apartemen Kalibata City Studio Full Furnished",
    property_type: initialData?.property_type || "Apartemen",
    // Finansial Sewa
    rental_price: initialData?.price ? String(initialData.price) : "4500000",
    deposit: initialData?.deposit ? String(initialData.deposit) : "4500000",
    maintenance_fee: initialData?.maintenance_fee ? String(initialData.maintenance_fee) : "450000",
    utility_estimate: initialData?.utility_estimate ? String(initialData.utility_estimate) : "350000",
    // Finansial Jual
    sale_price: initialData?.price ? String(initialData.price) : "1500000000",
    price_status: (initialData?.price_status || "NEGO") as PriceStatus,
    certificate_type: (initialData?.certificate_type || "SHM") as CertificateType,
    // Deskripsi & Alamat
    description:
      initialData?.description ||
      "Unit hunian terawat dengan pencahayaan alami optimal dan sirkulasi udara sejuk. Berlokasi sangat strategis dengan akses transportasi publik prima dan fasilitas lengkap siap huni.",
    address: initialData?.address || "Jl. Raya Kalibata No. 1, Rawajati",
    city: initialData?.city || "Jakarta Selatan",
    district: initialData?.district || "Pancoran",
    // Dimensi
    area_sqm: initialData?.area_sqm ?? 36,
    land_area_sqm: initialData?.land_area_sqm ? String(initialData.land_area_sqm) : "",
    bedrooms: initialData?.bedrooms ?? 1,
    bathrooms: initialData?.bathrooms ?? 1,
    // Spesifikasi Teknis
    garage: initialData?.specs?.garage ? String(initialData.specs.garage) : "",
    carport: initialData?.specs?.carport ? String(initialData.specs.carport) : "",
    electricity: initialData?.specs?.electricity || "2200W",
    facing: initialData?.specs?.facing || "Utara",
    furnishing: initialData?.specs?.furnishing || "Full-Furnished",
    water_source: initialData?.specs?.water_source || "PAM",
    // Media Tambahan
    virtual_tour_url: initialData?.specs?.virtual_tour_url || "",
    youtube_url: initialData?.specs?.youtube_url || "",
    floor_plan_url: initialData?.specs?.floor_plan_url || "",
    // Privasi & Co-Broking
    is_private: initialData?.is_private ?? false,
    co_broking_enabled: initialData?.co_broking_enabled ?? false,
    co_broking_commission: initialData?.co_broking_commission
      ? String(initialData.co_broking_commission)
      : "2.5",
    // Agen
    agent_name: initialData?.agent_name || user?.name || "Mitra Pemilik Tapak",
    agent_phone: initialData?.agent_phone || "6281234567890",
  });

  // Opsi Pembayaran untuk Listing DIJUAL
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>(
    initialData?.payment_methods || ["BISA_KPR", "CASH_KERAS", "CASH_BERTAHAP"]
  );

  // Fasilitas Unit Global & State Tambah Fasilitas Baru
  const [allAmenities, setAllAmenities] = useState<AmenityItem[]>([
    { id: "ac", name: "AC Dingin", icon: "Wind" },
    { id: "wifi", name: "WiFi Cepat", icon: "Wifi" },
    { id: "pool", name: "Kolam Renang", icon: "Waves" },
    { id: "gym", name: "Pusat Kebugaran / Gym", icon: "Dumbbell" },
    { id: "parking", name: "Slot Parkir Mobil", icon: "Car" },
    { id: "kitchen", name: "Kitchen Set", icon: "Utensils" },
    { id: "security", name: "Keamanan 24 Jam & CCTV", icon: "ShieldCheck" },
    { id: "balcony", name: "Balkon", icon: "Sun" },
    { id: "water_heater", name: "Water Heater", icon: "Droplets" },
    { id: "washing_machine", name: "Mesin Cuci", icon: "Shirt" },
    { id: "lift_card", name: "Kartu Akses Lift", icon: "KeyRound" },
    { id: "smart_home", name: "Smart Home System", icon: "Zap" },
    { id: "rooftop", name: "Rooftop Terrace", icon: "Sun" },
    { id: "garden", name: "Taman Pribadi", icon: "Trees" },
  ]);

  const [selectedAmenities, setSelectedAmenities] = useState<string[]>(
    initialData?.amenities || ["AC Dingin", "WiFi Cepat", "Kitchen Set", "Keamanan 24 Jam & CCTV"]
  );

  const [isAddAmenityOpen, setIsAddAmenityOpen] = useState(false);
  const [newAmenityName, setNewAmenityName] = useState("");
  const [selectedIconKey, setSelectedIconKey] = useState("Activity");
  const [iconSearchQuery, setIconSearchQuery] = useState("");
  const [selectedIconCategory, setSelectedIconCategory] = useState<string>("semua");
  const [isSavingAmenity, setIsSavingAmenity] = useState(false);

  // Filter icon secara dinamis berdasarkan pencarian kata kunci dan tab kategori
  const filteredAmenityIcons = useMemo(() => {
    return AMENITY_ICON_OPTIONS.filter((opt) => {
      const matchCategory =
        selectedIconCategory === "semua" || opt.category === selectedIconCategory;
      const q = iconSearchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        opt.label.toLowerCase().includes(q) ||
        opt.key.toLowerCase().includes(q);
      return matchCategory && matchSearch;
    });
  }, [selectedIconCategory, iconSearchQuery]);

  // Ambil daftar fasilitas global dari server saat mount agar seluruh fasilitas kustom tampil untuk semua owner
  useEffect(() => {
    async function loadGlobalAmenities() {
      try {
        const res = await fetch("/api/amenities");
        if (res.ok) {
          const json = await res.json();
          if (json?.amenities && Array.isArray(json.amenities) && json.amenities.length > 0) {
            setAllAmenities(json.amenities);
          }
        }
      } catch (err) {
        console.warn("Gagal memuat fasilitas global:", err);
      }
    }
    loadGlobalAmenities();
  }, []);

  // Simpan fasilitas kustom baru ke server (otomatis tersedia untuk semua owner)
  const handleCreateCustomAmenity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAmenityName.trim()) {
      alert("Nama fasilitas wajib diisi.");
      return;
    }

    setIsSavingAmenity(true);
    try {
      const res = await fetch("/api/amenities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newAmenityName.trim(),
          icon: selectedIconKey,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Gagal menyimpan fasilitas baru");
      }

      const savedItem: AmenityItem = json.amenity;

      // Update state lokal
      setAllAmenities((prev) => {
        if (prev.some((a) => a.name.toLowerCase() === savedItem.name.toLowerCase())) {
          return prev;
        }
        return [...prev, savedItem];
      });

      // Otomatis centang fasilitas baru untuk properti yang sedang diedit/dibuat
      setSelectedAmenities((prev) =>
        prev.includes(savedItem.name) ? prev : [...prev, savedItem.name]
      );

      // Reset form modal
      setNewAmenityName("");
      setSelectedIconKey("Activity");
      setIconSearchQuery("");
      setSelectedIconCategory("semua");
      setIsAddAmenityOpen(false);
    } catch (err: any) {
      alert(`Terjadi kendala: ${err.message}`);
    } finally {
      setIsSavingAmenity(false);
    }
  };

  // Periode Sewa Properti
  const [rentalPeriod, setRentalPeriod] = useState<"BULAN" | "TAHUN">(
    initialData?.specs?.rental_period || "BULAN"
  );

  // Komponen Biaya Fleksibel
  const [feeItems, setFeeItems] = useState<PropertyFeeItem[]>(() => {
    if (
      initialData?.specs?.fee_items &&
      Array.isArray(initialData.specs.fee_items) &&
      initialData.specs.fee_items.length > 0
    ) {
      return initialData.specs.fee_items;
    }
    if (initialData) {
      if (initialData.transaction_type === "DIJUAL") {
        const salePrice = Number(initialData.price || 1500000000);
        return [
          {
            id: "fee-notaris",
            name: "Estimasi Biaya Notaris / PPAT (~1%)",
            amount: Math.round(salePrice * 0.01),
            period: "SEKALI_BAYAR",
            payer: "PEMBELI",
            is_active: true,
          },
          {
            id: "fee-bphtb",
            name: "Pajak Pembeli (BPHTB 5%)",
            amount: Math.round(salePrice * 0.05),
            period: "SEKALI_BAYAR",
            payer: "PEMBELI",
            is_active: true,
          },
          {
            id: "fee-bbn",
            name: "Estimasi Biaya Balik Nama (BBN ~0.5%)",
            amount: Math.round(salePrice * 0.005),
            period: "SEKALI_BAYAR",
            payer: "PEMBELI",
            is_active: true,
          },
        ];
      } else {
        return [
          {
            id: "fee-deposit",
            name: "Deposit Jaminan (Refundable)",
            amount: Number(initialData.deposit ?? 4500000),
            period: "SEKALI_BAYAR",
            payer: "PENYEWA",
            is_active: true,
          },
          {
            id: "fee-ipl",
            name: "Iuran IPL / Pemeliharaan Gedung",
            amount: Number(initialData.maintenance_fee ?? 450000),
            period: "BULANAN",
            payer: "PENYEWA",
            is_active: true,
          },
          {
            id: "fee-utilitas",
            name: "Estimasi Utilitas Listrik & Air",
            amount: Number(initialData.utility_estimate ?? 350000),
            period: "BULANAN",
            payer: "PENYEWA",
            is_active: true,
          },
        ];
      }
    }

    return [
      {
        id: "fee-deposit",
        name: "Deposit Jaminan (Refundable)",
        amount: 4500000,
        period: "SEKALI_BAYAR",
        payer: "PENYEWA",
        is_active: true,
      },
      {
        id: "fee-ipl",
        name: "Iuran IPL / Pemeliharaan Gedung",
        amount: 450000,
        period: "BULANAN",
        payer: "PENYEWA",
        is_active: true,
      },
      {
        id: "fee-utilitas",
        name: "Estimasi Utilitas Listrik & Air",
        amount: 350000,
        period: "BULANAN",
        payer: "PENYEWA",
        is_active: true,
      },
    ];
  });

  // Modal Tambah Biaya Kustom State
  const [isAddCustomFeeOpen, setIsAddCustomFeeOpen] = useState(false);
  const [customFeeName, setCustomFeeName] = useState("");
  const [customFeeAmount, setCustomFeeAmount] = useState("");
  const [customFeePeriod, setCustomFeePeriod] = useState<PropertyFeeItem["period"]>("BULANAN");
  const [customFeePayer, setCustomFeePayer] = useState<PropertyFeeItem["payer"]>("PENYEWA");

  // Handler Ganti Tipe Transaksi
  const handleTransactionTypeChange = (newType: TransactionType) => {
    if (newType === transactionType) return;
    setTransactionType(newType);

    if (newType === "DIJUAL") {
      const salePrice = Number(formData.sale_price) || 1500000000;
      setFeeItems([
        {
          id: "fee-notaris",
          name: "Estimasi Biaya Notaris / PPAT (~1%)",
          amount: Math.round(salePrice * 0.01),
          period: "SEKALI_BAYAR",
          payer: "PEMBELI",
          is_active: true,
        },
        {
          id: "fee-bphtb",
          name: "Pajak Pembeli (BPHTB 5%)",
          amount: Math.round(salePrice * 0.05),
          period: "SEKALI_BAYAR",
          payer: "PEMBELI",
          is_active: true,
        },
        {
          id: "fee-bbn",
          name: "Estimasi Biaya Balik Nama (BBN ~0.5%)",
          amount: Math.round(salePrice * 0.005),
          period: "SEKALI_BAYAR",
          payer: "PEMBELI",
          is_active: true,
        },
      ]);
    } else {
      setFeeItems([
        {
          id: "fee-deposit",
          name: "Deposit Jaminan (Refundable)",
          amount: Number(formData.deposit) || 4500000,
          period: "SEKALI_BAYAR",
          payer: "PENYEWA",
          is_active: true,
        },
        {
          id: "fee-ipl",
          name: "Iuran IPL / Pemeliharaan Gedung",
          amount: Number(formData.maintenance_fee) || 450000,
          period: "BULANAN",
          payer: "PENYEWA",
          is_active: true,
        },
        {
          id: "fee-utilitas",
          name: "Estimasi Utilitas Listrik & Air",
          amount: Number(formData.utility_estimate) || 350000,
          period: "BULANAN",
          payer: "PENYEWA",
          is_active: true,
        },
      ]);
    }
  };

  // Handler Biaya Fleksibel
  const handleToggleFeeActive = (id: string) => {
    setFeeItems((prev) =>
      prev.map((f) => (f.id === id ? { ...f, is_active: !f.is_active } : f))
    );
  };

  const handleUpdateFeeName = (id: string, name: string) => {
    setFeeItems((prev) =>
      prev.map((f) => (f.id === id ? { ...f, name } : f))
    );
  };

  const handleUpdateFeeAmount = (id: string, amount: number) => {
    setFeeItems((prev) =>
      prev.map((f) => (f.id === id ? { ...f, amount: isNaN(amount) ? 0 : amount } : f))
    );
  };

  const handleUpdateFeePeriod = (id: string, period: PropertyFeeItem["period"]) => {
    setFeeItems((prev) =>
      prev.map((f) => (f.id === id ? { ...f, period } : f))
    );
  };

  const handleUpdateFeePayer = (id: string, payer: PropertyFeeItem["payer"]) => {
    setFeeItems((prev) =>
      prev.map((f) => (f.id === id ? { ...f, payer } : f))
    );
  };

  const handleDeleteFeeItem = (id: string) => {
    setFeeItems((prev) => prev.filter((f) => f.id !== id));
  };

  const handleAddPresetFee = (preset: (typeof RENTAL_FEE_PRESETS)[0] | (typeof SALE_FEE_PRESETS)[0]) => {
    const existing = feeItems.find(
      (f) => f.id === preset.id || f.name.toLowerCase() === preset.name.toLowerCase()
    );
    if (existing) {
      if (!existing.is_active) {
        setFeeItems((prev) =>
          prev.map((f) => (f.id === existing.id ? { ...f, is_active: true } : f))
        );
      }
      return;
    }

    let amount = 0;
    if ("defaultAmount" in preset && preset.defaultAmount) {
      amount = preset.defaultAmount;
    } else if ("defaultRate" in preset && preset.defaultRate) {
      const basePrice = Number(formData.sale_price) || 1500000000;
      amount = Math.round(basePrice * preset.defaultRate);
    }

    const newItem: PropertyFeeItem = {
      id: preset.id,
      name: preset.name,
      amount,
      period: preset.period,
      payer: "payer" in preset && preset.payer ? preset.payer : "PENYEWA",
      is_active: true,
      is_custom: false,
    };

    setFeeItems((prev) => [...prev, newItem]);
  };

  const handleCreateCustomFee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customFeeName.trim()) {
      alert("Nama biaya wajib diisi.");
      return;
    }
    const amt = Number(customFeeAmount) || 0;
    const newItem: PropertyFeeItem = {
      id: `fee-custom-${Date.now()}`,
      name: customFeeName.trim(),
      amount: amt,
      period: customFeePeriod,
      payer: customFeePayer,
      is_active: true,
      is_custom: true,
    };

    setFeeItems((prev) => [...prev, newItem]);
    setCustomFeeName("");
    setCustomFeeAmount("");
    setCustomFeePeriod("BULANAN");
    setCustomFeePayer(transactionType === "DIJUAL" ? "PEMBELI" : "PENYEWA");
    setIsAddCustomFeeOpen(false);
  };

  // Live Biaya Memos
  const baseRentalPrice = Number(formData.rental_price) || 0;
  const baseSalePrice = Number(formData.sale_price) || 0;

  const monthlyFeesTotal = useMemo(() => {
    return feeItems
      .filter((f) => f.is_active && f.period === "BULANAN" && f.payer !== "PEMILIK")
      .reduce((sum, f) => sum + (Number(f.amount) || 0), 0);
  }, [feeItems]);

  const oneTimeFeesTotal = useMemo(() => {
    return feeItems
      .filter((f) => f.is_active && f.period === "SEKALI_BAYAR" && f.payer !== "PEMILIK")
      .reduce((sum, f) => sum + (Number(f.amount) || 0), 0);
  }, [feeItems]);

  const firstMonthAllInTotal = useMemo(() => {
    return baseRentalPrice + monthlyFeesTotal + oneTimeFeesTotal;
  }, [baseRentalPrice, monthlyFeesTotal, oneTimeFeesTotal]);

  const saleTransactionFeesTotal = useMemo(() => {
    return feeItems
      .filter((f) => f.is_active && f.payer !== "PENJUAL")
      .reduce((sum, f) => {
        const amt = Number(f.amount) || 0;
        if (f.payer === "BAGI_DUA") return sum + Math.round(amt / 2);
        return sum + amt;
      }, 0);
  }, [feeItems]);

  const saleTotalAllIn = useMemo(() => {
    return baseSalePrice + saleTransactionFeesTotal;
  }, [baseSalePrice, saleTransactionFeesTotal]);

  // Koordinat Peta
  const [coords, setCoords] = useState({
    lat: initialData?.latitude ? Number(initialData.latitude) : -6.2558,
    lng: initialData?.longitude ? Number(initialData.longitude) : 106.8542,
  });

  // Deteksi Fasilitas OSM
  const [detectedAmenities, setDetectedAmenities] = useState<AmenityPOI[]>(
    initialData?.nearby_amenities || []
  );
  const [selectedAmenityIds, setSelectedAmenityIds] = useState<Set<string>>(new Set());
  const [isDetecting, setIsDetecting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isEdit && user && hasNoPackage) {
      navigate("/paket-iklan?notice=no_package");
    }
  }, [isEdit, user, hasNoPackage, navigate]);

  // Debounced fetch nearby amenities
  const fetchAmenitiesDebounced = useCallback((lat: number, lng: number) => {
    setIsDetecting(true);
    const timeoutId = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/properties/nearby-amenities?lat=${lat}&lng=${lng}&radius=1000`
        );
        if (!res.ok) throw new Error("Gagal mendeteksi fasilitas");
        const data = await res.json();
        if (data.amenities) {
          setDetectedAmenities(data.amenities);
          setSelectedAmenityIds(new Set(data.amenities.map((a: AmenityPOI) => a.id)));
        }
      } catch (err) {
        console.error("Auto-detect amenities error:", err);
      } finally {
        setIsDetecting(false);
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, []);

  useEffect(() => {
    if (!initialData?.nearby_amenities?.length) {
      fetchAmenitiesDebounced(coords.lat, coords.lng);
    } else {
      setSelectedAmenityIds(new Set(initialData.nearby_amenities.map((a: any) => a.id)));
    }
  }, [coords.lat, coords.lng, fetchAmenitiesDebounced, initialData]);

  const handleLocationChange = (lat: number, lng: number) => {
    setCoords({ lat: parseFloat(lat.toFixed(6)), lng: parseFloat(lng.toFixed(6)) });
  };

  const toggleAmenity = (id: string) => {
    setSelectedAmenityIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedAmenityIds.size === detectedAmenities.length) {
      setSelectedAmenityIds(new Set());
    } else {
      setSelectedAmenityIds(new Set(detectedAmenities.map((a) => a.id)));
    }
  };

  const toggleUnitAmenity = (amenity: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(amenity) ? prev.filter((a) => a !== amenity) : [...prev, amenity]
    );
  };

  // MULTI-UPLOAD FOTO KE /api/upload
  const handleFilesUpload = async (files: FileList | File[]) => {
    if (!files || files.length === 0) return;

    const fileArray = Array.from(files);
    const availableSlots = maxPhotos - photoList.length;

    if (availableSlots <= 0) {
      alert(`Batas maksimal foto (${maxPhotos} foto) sudah tercapai.`);
      return;
    }

    const filesToUpload = fileArray.slice(0, availableSlots);
    if (fileArray.length > availableSlots) {
      alert(`Hanya ${availableSlots} foto yang dapat diunggah sesuai batas kuota paket.`);
    }

    setIsUploading(true);
    const uploadedUrls: string[] = [];

    for (let i = 0; i < filesToUpload.length; i++) {
      const file = filesToUpload[i];
      setUploadProgress(`Mengunggah foto ${i + 1} dari ${filesToUpload.length}...`);

      try {
        const uploadData = new FormData();
        uploadData.append("file", file);
        uploadData.append("folder", "properties");

        const res = await fetch("/api/upload", {
          method: "POST",
          body: uploadData,
        });

        if (res.ok) {
          const json = await res.json();
          if (json?.data?.url) {
            uploadedUrls.push(json.data.url);
            continue;
          }
        }

        // Fallback: create client object URL jika upload cloud mock
        const objectUrl = URL.createObjectURL(file);
        uploadedUrls.push(objectUrl);
      } catch (err) {
        console.error("Gagal mengunggah file:", file.name, err);
        const objectUrl = URL.createObjectURL(file);
        uploadedUrls.push(objectUrl);
      }
    }

    setPhotoList((prev) => [...prev, ...uploadedUrls]);
    setIsUploading(false);
    setUploadProgress("");
  };

  // JADIKAN FOTO UTAMA (COVER IKLAN)
  const handleSetAsPrimary = (index: number) => {
    if (index === 0) return;
    setPhotoList((prev) => {
      const target = prev[index];
      const rest = prev.filter((_, i) => i !== index);
      return [target, ...rest];
    });
  };

  // HAPUS FOTO
  const handleRemovePhoto = (index: number) => {
    if (photoList.length <= 1) {
      alert("Properti wajib memiliki minimal 1 foto.");
      return;
    }
    setPhotoList((prev) => prev.filter((_, i) => i !== index));
  };

  // SUBMIT HANDLER
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const chosenAmenities = detectedAmenities.filter((a) => selectedAmenityIds.has(a.id));
      const isDijual = transactionType === "DIJUAL";
      const price = isDijual ? Number(formData.sale_price) : Number(formData.rental_price);

      // Kalkulasi legacy fields dari feeItems aktif untuk menjaga kompatibilitas ke belakang
      const activeDeposit = feeItems.find(
        (f) =>
          f.is_active &&
          (f.id === "fee-deposit" || f.name.toLowerCase().includes("deposit"))
      );
      const activeIpl = feeItems.find(
        (f) =>
          f.is_active &&
          (f.id === "fee-ipl" ||
            f.name.toLowerCase().includes("ipl") ||
            f.name.toLowerCase().includes("pemeliharaan"))
      );
      const activeUtilitas = feeItems.find(
        (f) =>
          f.is_active &&
          (f.id === "fee-utilitas" ||
            f.name.toLowerCase().includes("utilitas") ||
            f.name.toLowerCase().includes("listrik"))
      );

      const specs: Record<string, any> = {
        ...(initialData?.specs || {}),
        fee_items: feeItems,
        rental_period: rentalPeriod,
      };
      if (formData.garage) specs.garage = Number(formData.garage);
      if (formData.carport) specs.carport = Number(formData.carport);
      if (formData.electricity) specs.electricity = formData.electricity;
      if (formData.facing) specs.facing = formData.facing;
      if (formData.furnishing) specs.furnishing = formData.furnishing;
      if (formData.water_source) specs.water_source = formData.water_source;
      if (formData.virtual_tour_url) specs.virtual_tour_url = formData.virtual_tour_url;
      if (formData.youtube_url) specs.youtube_url = formData.youtube_url;
      if (formData.floor_plan_url) specs.floor_plan_url = formData.floor_plan_url;

      const payload = {
        title: formData.title,
        description: formData.description,
        transaction_type: transactionType,
        price,
        deposit: !isDijual
          ? activeDeposit
            ? Number(activeDeposit.amount)
            : formData.deposit
            ? Number(formData.deposit)
            : null
          : null,
        maintenance_fee: !isDijual
          ? activeIpl
            ? Number(activeIpl.amount)
            : formData.maintenance_fee
            ? Number(formData.maintenance_fee)
            : null
          : null,
        utility_estimate: !isDijual
          ? activeUtilitas
            ? Number(activeUtilitas.amount)
            : formData.utility_estimate
            ? Number(formData.utility_estimate)
            : null
          : null,
        certificate_type: isDijual ? formData.certificate_type : undefined,
        price_status: isDijual ? formData.price_status : undefined,
        payment_methods: isDijual ? paymentMethods : [],
        verification_tier: verificationTier,
        property_type: formData.property_type,
        bedrooms: Number(formData.bedrooms),
        bathrooms: Number(formData.bathrooms),
        area_sqm: Number(formData.area_sqm),
        land_area_sqm: formData.land_area_sqm ? Number(formData.land_area_sqm) : null,
        address: formData.address,
        district: formData.district,
        city: formData.city,
        specs: Object.keys(specs).length > 0 ? specs : undefined,
        is_private: formData.is_private,
        co_broking_enabled: formData.co_broking_enabled,
        co_broking_commission:
          formData.co_broking_enabled && formData.co_broking_commission
            ? Number(formData.co_broking_commission)
            : null,
        latitude: coords.lat,
        longitude: coords.lng,
        images: photoList.length > 0 ? photoList : [PRESET_IMAGES[0]],
        amenities: selectedAmenities,
        agent_name: user?.name || formData.agent_name || "Mitra Pemilik Tapak",
        agent_phone: formData.agent_phone || "6281234567890",
        owner_email: user?.email ? user.email.toLowerCase().trim() : "admin@admin.com",
        nearby_amenities: chosenAmenities.map((a) => ({
          category: a.category,
          name: a.name,
          distance: a.distanceFormatted,
          duration: a.durationFormatted,
          latitude: a.latitude,
          longitude: a.longitude,
        })),
      };

      const url = isEdit ? `/api/listings/${initialData.id}` : "/api/listings";
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const jsonRes = await res.json();
      if (!res.ok) {
        throw new Error(jsonRes.error || "Gagal menyimpan listing");
      }

      alert(
        jsonRes.message ||
          (isEdit
            ? "Pembaruan properti telah diajukan dan sedang menunggu persetujuan kurator. Iklan versi sebelumnya tetap aktif tayang sampai disetujui."
            : "Properti baru berhasil disimpan dan diajukan untuk publikasi!")
      );
      navigate("/owner/properti");
    } catch (err: any) {
      alert(`Terjadi kesalahan: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="w-full max-w-[1080px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header & Back Button */}
      <div className="flex items-center justify-between mb-6">
        <Link
          to="/owner/properti"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-[#3D77EE] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Portofolio Properti</span>
        </Link>
        <span className="text-xs font-medium text-slate-400">
          {isEdit ? "Mode Edit Properti" : "Tambah Listing Baru"}
        </span>
      </div>

      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-bold text-[#111827]">
          {isEdit ? `Edit Data Properti: ${initialData?.title || ""}` : "Tambah Unit Properti Baru"}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          {isEdit
            ? "Perbarui foto utama, rincian biaya, spesifikasi unit, dan fasilitas properti."
            : "Lengkapi data unit properti dengan rincian biaya transparan untuk dipublikasikan di Tapak."}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Step 1: Status & Tier Verifikasi */}
        <section className="bg-white rounded-[18px] border border-[#E2E8F0] p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#3D77EE]" />
              <h2 className="text-sm sm:text-base font-bold text-[#111827]">
                1. Status &amp; Tier Verifikasi
              </h2>
            </div>
            <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
              Paket: {packageName}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(["BRONZE", "SILVER", "GOLD"] as const).map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setVerificationTier(tier)}
                className={`p-3.5 rounded-[12px] border text-left transition-all cursor-pointer ${
                  verificationTier === tier
                    ? "border-[#3D77EE] bg-blue-50/50 shadow-xs"
                    : "border-slate-200 hover:border-slate-300 bg-white"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-xs text-[#111827]">{tier} TIER</span>
                  {verificationTier === tier && (
                    <CheckCircle2 className="w-4 h-4 text-[#3D77EE]" />
                  )}
                </div>
                <p className="text-[11px] text-slate-500">
                  {tier === "GOLD"
                    ? "Inspeksi fisik langsung oleh tim surveyor Tapak."
                    : tier === "SILVER"
                    ? "Verifikasi dokumen legalitas tanah (SHM/HGB)."
                    : "Verifikasi dasar kepemilikan unit dan identitas agen."}
                </p>
              </button>
            ))}
          </div>
        </section>

        {/* Step 2: Tipe Transaksi & Jenis Properti */}
        <section className="bg-white rounded-[18px] border border-[#E2E8F0] p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Building2 className="w-4 h-4 text-[#3D77EE]" />
            <h2 className="text-sm sm:text-base font-bold text-[#111827]">
              2. Tipe Transaksi &amp; Jenis Properti
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="font-bold text-[#111827] block mb-1">Jenis Transaksi *</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleTransactionTypeChange("DISEWAKAN")}
                  className={`p-2.5 rounded-[10px] border font-bold text-center cursor-pointer transition-colors ${
                    transactionType === "DISEWAKAN"
                      ? "bg-[#3D77EE] text-white border-[#3D77EE]"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  Disewakan
                </button>
                <button
                  type="button"
                  onClick={() => handleTransactionTypeChange("DIJUAL")}
                  className={`p-2.5 rounded-[10px] border font-bold text-center cursor-pointer transition-colors ${
                    transactionType === "DIJUAL"
                      ? "bg-[#3D77EE] text-white border-[#3D77EE]"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  Dijual
                </button>
              </div>
            </div>

            <div>
              <label className="font-bold text-[#111827] block mb-1">Kategori Properti *</label>
              <select
                value={formData.property_type}
                onChange={(e) => setFormData({ ...formData, property_type: e.target.value })}
                className="w-full p-2.5 rounded-[10px] border border-slate-200 text-[#111827] focus:outline-none focus:border-[#3D77EE]"
              >
                <option value="Apartemen">Apartemen</option>
                <option value="Rumah">Rumah Tapak</option>
                <option value="Kost">Kost Eksklusif / Co-Living</option>
                <option value="Ruko">Ruko / Komersial</option>
                <option value="Vila">Vila / Resort</option>
              </select>
            </div>
          </div>
        </section>

        {/* Step 3: Finansial & Transparansi Biaya */}
        <section className="bg-white rounded-[18px] border border-[#E2E8F0] p-5 sm:p-6 shadow-2xs space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-[#3D77EE]" />
              <h2 className="text-sm sm:text-base font-bold text-[#111827]">
                3. Rincian Finansial &amp; Biaya All-In
              </h2>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 bg-blue-50 text-[#3D77EE] rounded-full border border-blue-100">
              {transactionType === "DISEWAKAN" ? "Format Sewa Fleksibel" : "Format Jual Transparan"}
            </span>
          </div>

          {/* Sub A: Harga Pokok Properti */}
          {transactionType === "DISEWAKAN" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="font-bold text-[#111827] block mb-1">
                  Harga Sewa Pokok (Rp) *
                </label>
                <input
                  type="number"
                  value={formData.rental_price}
                  onChange={(e) => setFormData({ ...formData, rental_price: e.target.value })}
                  placeholder="Contoh: 4500000"
                  className="w-full p-2.5 rounded-[10px] border border-slate-200 text-[#111827] font-semibold focus:outline-none focus:border-[#3D77EE]"
                  required
                />
                <span className="text-[11px] text-slate-400 mt-1 block">
                  Nilai sewa pokok yang ditagihkan kepada penyewa.
                </span>
              </div>

              <div>
                <label className="font-bold text-[#111827] block mb-1">
                  Periode Pembayaran Sewa
                </label>
                <select
                  value={rentalPeriod}
                  onChange={(e) => setRentalPeriod(e.target.value as "BULAN" | "TAHUN")}
                  className="w-full p-2.5 rounded-[10px] border border-slate-200 text-[#111827] focus:outline-none focus:border-[#3D77EE]"
                >
                  <option value="BULAN">Per Bulan (Bulanan)</option>
                  <option value="TAHUN">Per Tahun (Tahunan)</option>
                </select>
                <span className="text-[11px] text-slate-400 mt-1 block">
                  Siklus penagihan pembayaran sewa hunian.
                </span>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="font-bold text-[#111827] block mb-1">Harga Jual Properti (Rp) *</label>
                <input
                  type="number"
                  value={formData.sale_price}
                  onChange={(e) => setFormData({ ...formData, sale_price: e.target.value })}
                  placeholder="Contoh: 1500000000"
                  className="w-full p-2.5 rounded-[10px] border border-slate-200 text-[#111827] font-bold focus:outline-none focus:border-[#3D77EE]"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-[#111827] block mb-1">Status Harga</label>
                <select
                  value={formData.price_status}
                  onChange={(e) =>
                    setFormData({ ...formData, price_status: e.target.value as PriceStatus })
                  }
                  className="w-full p-2.5 rounded-[10px] border border-slate-200 text-[#111827] focus:outline-none focus:border-[#3D77EE]"
                >
                  <option value="NEGO">Bisa Nego</option>
                  <option value="NETT">Harga Nett</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-[#111827] block mb-1">Jenis Sertifikat</label>
                <select
                  value={formData.certificate_type}
                  onChange={(e) =>
                    setFormData({ ...formData, certificate_type: e.target.value as CertificateType })
                  }
                  className="w-full p-2.5 rounded-[10px] border border-slate-200 text-[#111827] focus:outline-none focus:border-[#3D77EE]"
                >
                  <option value="SHM">SHM (Sertifikat Hak Milik)</option>
                  <option value="HGB">HGB (Hak Guna Bangunan)</option>
                  <option value="STRATA_TITLE">Strata Title</option>
                  <option value="PPJB">PPJB</option>
                </select>
              </div>
            </div>
          )}

          {/* Sub B: Komponen Biaya Fleksibel */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold text-[#111827]">
                    Komponen Biaya Tambahan &amp; Estimasi Operasional
                  </h3>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    {feeItems.filter((f) => f.is_active).length} Aktif
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Dapat ditambah, diedit, atau dinonaktifkan sesuai ketentuan unit properti Anda.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsAddCustomFeeOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-blue-50 border border-blue-200 text-xs font-bold text-[#3D77EE] hover:bg-[#3D77EE] hover:text-white transition-all cursor-pointer shadow-2xs self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Biaya Kustom</span>
              </button>
            </div>

            {/* List Biaya Fleksibel */}
            <div className="space-y-2">
              {feeItems.length === 0 ? (
                <div className="p-4 rounded-[12px] bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
                  Belum ada komponen biaya tambahan. Klik preset di bawah atau tambah biaya kustom baru.
                </div>
              ) : (
                feeItems.map((fee) => (
                  <div
                    key={fee.id}
                    className={`p-3 rounded-[12px] border transition-all ${
                      fee.is_active
                        ? "bg-white border-slate-200 shadow-2xs"
                        : "bg-slate-50/70 border-slate-200/60 opacity-60"
                    }`}
                  >
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center text-xs">
                      {/* Toggle & Nama Biaya */}
                      <div className="md:col-span-5 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleFeeActive(fee.id)}
                          className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                            fee.is_active
                              ? "bg-[#3D77EE] border-[#3D77EE] text-white"
                              : "bg-white border-slate-300 text-transparent hover:border-slate-400"
                          }`}
                          title={fee.is_active ? "Nonaktifkan biaya ini" : "Aktifkan biaya ini"}
                        >
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </button>
                        <input
                          type="text"
                          value={fee.name}
                          onChange={(e) => handleUpdateFeeName(fee.id, e.target.value)}
                          placeholder="Nama komponen biaya"
                          className="w-full px-2.5 py-1.5 rounded-[8px] border border-slate-200 text-[#111827] font-semibold focus:outline-none focus:border-[#3D77EE]"
                        />
                      </div>

                      {/* Nominal */}
                      <div className="md:col-span-3">
                        <div className="relative">
                          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-medium text-xs">
                            Rp
                          </span>
                          <input
                            type="number"
                            value={fee.amount === 0 ? "" : fee.amount}
                            onChange={(e) => handleUpdateFeeAmount(fee.id, Number(e.target.value))}
                            placeholder="0"
                            className="w-full pl-8 pr-2.5 py-1.5 rounded-[8px] border border-slate-200 text-[#111827] font-bold focus:outline-none focus:border-[#3D77EE]"
                          />
                        </div>
                      </div>

                      {/* Periode */}
                      <div className="md:col-span-2">
                        <select
                          value={fee.period}
                          onChange={(e) =>
                            handleUpdateFeePeriod(fee.id, e.target.value as PropertyFeeItem["period"])
                          }
                          className="w-full px-2 py-1.5 rounded-[8px] border border-slate-200 text-[#111827] bg-white focus:outline-none focus:border-[#3D77EE]"
                        >
                          <option value="BULANAN">Bulanan</option>
                          <option value="SEKALI_BAYAR">Sekali Bayar</option>
                          <option value="TAHUNAN">Tahunan</option>
                          <option value="KUSTOM">Fleksibel</option>
                        </select>
                      </div>

                      {/* Payer (Penanggung) */}
                      <div className="md:col-span-2 flex items-center gap-1.5">
                        <select
                          value={fee.payer || (transactionType === "DIJUAL" ? "PEMBELI" : "PENYEWA")}
                          onChange={(e) =>
                            handleUpdateFeePayer(fee.id, e.target.value as PropertyFeeItem["payer"])
                          }
                          className="w-full px-2 py-1.5 rounded-[8px] border border-slate-200 text-[#111827] bg-white focus:outline-none focus:border-[#3D77EE]"
                        >
                          {transactionType === "DISEWAKAN" ? (
                            <>
                              <option value="PENYEWA">Penyewa</option>
                              <option value="PEMILIK">Pemilik (Free)</option>
                            </>
                          ) : (
                            <>
                              <option value="PEMBELI">Pembeli</option>
                              <option value="BAGI_DUA">Bagi Dua (50:50)</option>
                              <option value="PENJUAL">Penjual</option>
                            </>
                          )}
                        </select>

                        <button
                          type="button"
                          onClick={() => handleDeleteFeeItem(fee.id)}
                          className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-colors cursor-pointer shrink-0"
                          title="Hapus komponen biaya ini"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Preset Cepat */}
            <div className="pt-2">
              <span className="text-[11px] font-bold text-slate-500 block mb-1.5">
                Preset Cepat Komponen Biaya (Klik untuk menambahkan):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(transactionType === "DISEWAKAN" ? RENTAL_FEE_PRESETS : SALE_FEE_PRESETS).map((preset) => {
                  const isAlreadyAdded = feeItems.some(
                    (f) => f.id === preset.id || f.name.toLowerCase() === preset.name.toLowerCase()
                  );
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleAddPresetFee(preset)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] text-[11px] font-semibold border transition-all cursor-pointer ${
                        isAlreadyAdded
                          ? "bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200"
                          : "bg-white text-slate-700 border-slate-200 hover:border-[#3D77EE] hover:text-[#3D77EE]"
                      }`}
                    >
                      <Plus className="w-3 h-3 text-[#3D77EE]" />
                      <span>{preset.name.replace(/\(.*?\)/g, "").trim()}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Sub C: Live Calculation Summary Card */}
          {transactionType === "DISEWAKAN" ? (
            <div className="p-4 rounded-[14px] bg-gradient-to-br from-blue-50/70 via-slate-50 to-white border border-blue-100 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-blue-100">
                <span className="text-xs font-bold text-[#111827]">
                  Simulasi Ringkasan Biaya All-In (Sisi Penyewa)
                </span>
                <span className="text-[11px] font-semibold text-[#3D77EE]">
                  Otomatis Dihitung Realtime
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-2.5 rounded-[10px] bg-white border border-slate-200">
                  <span className="text-[11px] text-slate-500 block">Sewa Pokok</span>
                  <span className="text-sm font-bold text-[#111827]">
                    {formatRupiah(baseRentalPrice)} / {rentalPeriod.toLowerCase()}
                  </span>
                </div>
                <div className="p-2.5 rounded-[10px] bg-white border border-slate-200">
                  <span className="text-[11px] text-slate-500 block">Total Iuran Rutin Bulanan</span>
                  <span className="text-sm font-bold text-[#3D77EE]">
                    + {formatRupiah(monthlyFeesTotal)} / bln
                  </span>
                </div>
                <div className="p-2.5 rounded-[10px] bg-white border border-slate-200">
                  <span className="text-[11px] text-slate-500 block">Biaya Awal (Deposit &amp; Sekali Bayar)</span>
                  <span className="text-sm font-bold text-amber-700">
                    + {formatRupiah(oneTimeFeesTotal)}
                  </span>
                </div>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-blue-100">
                <div>
                  <span className="text-xs font-bold text-[#111827] block">
                    Estimasi Total Biaya Bulan Pertama:
                  </span>
                  <span className="text-[11px] text-slate-500">
                    (Sewa Bulan 1 + Seluruh Biaya Rutin + Deposit Jaminan)
                  </span>
                </div>
                <span className="text-xl font-extrabold text-[#3D77EE]">
                  {formatRupiah(firstMonthAllInTotal)}
                </span>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-[14px] bg-gradient-to-br from-blue-50/70 via-slate-50 to-white border border-blue-100 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-blue-100">
                <span className="text-xs font-bold text-[#111827]">
                  Simulasi Ringkasan Transaksi Pembelian Properti
                </span>
                <span className="text-[11px] font-semibold text-[#3D77EE]">
                  Otomatis Dihitung Realtime
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-2.5 rounded-[10px] bg-white border border-slate-200">
                  <span className="text-[11px] text-slate-500 block">Harga Pokok Properti</span>
                  <span className="text-sm font-bold text-[#111827]">
                    {formatRupiah(baseSalePrice)}
                  </span>
                </div>
                <div className="p-2.5 rounded-[10px] bg-white border border-slate-200">
                  <span className="text-[11px] text-slate-500 block">Estimasi Biaya Transaksi &amp; Pajak (Pembeli)</span>
                  <span className="text-sm font-bold text-[#3D77EE]">
                    + {formatRupiah(saleTransactionFeesTotal)}
                  </span>
                </div>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-blue-100">
                <div>
                  <span className="text-xs font-bold text-[#111827] block">
                    Estimasi Total Investasi Pembeli (All-In):
                  </span>
                  <span className="text-[11px] text-slate-500">
                    (Harga Properti + Pajak Pembeli BPHTB + Notaris / BBN)
                  </span>
                </div>
                <span className="text-xl font-extrabold text-[#3D77EE]">
                  {formatRupiah(saleTotalAllIn)}
                </span>
              </div>
            </div>
          )}
        </section>

        {/* Modal Tambah Biaya Kustom */}
        {isAddCustomFeeOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
            <div className="bg-white rounded-[24px] border border-slate-200 w-full max-w-md p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-[#3D77EE]" />
                  <h3 className="font-bold text-sm sm:text-base text-[#111827]">
                    Tambah Komponen Biaya Kustom
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddCustomFeeOpen(false)}
                  className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateCustomFee} className="space-y-3.5 text-xs">
                <div>
                  <label className="font-bold text-[#111827] block mb-1">
                    Nama Komponen Biaya *
                  </label>
                  <input
                    type="text"
                    value={customFeeName}
                    onChange={(e) => setCustomFeeName(e.target.value)}
                    placeholder="Contoh: Iuran Keamanan Tambahan, Kartu Akses"
                    className="w-full p-2.5 rounded-[10px] border border-slate-200 text-[#111827] focus:outline-none focus:border-[#3D77EE]"
                    required
                  />
                </div>

                <div>
                  <label className="font-bold text-[#111827] block mb-1">
                    Nominal Biaya (Rp) *
                  </label>
                  <input
                    type="number"
                    value={customFeeAmount}
                    onChange={(e) => setCustomFeeAmount(e.target.value)}
                    placeholder="Contoh: 150000"
                    className="w-full p-2.5 rounded-[10px] border border-slate-200 text-[#111827] font-bold focus:outline-none focus:border-[#3D77EE]"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-[#111827] block mb-1">
                      Frekuensi Pembayaran
                    </label>
                    <select
                      value={customFeePeriod}
                      onChange={(e) => setCustomFeePeriod(e.target.value as any)}
                      className="w-full p-2.5 rounded-[10px] border border-slate-200 text-[#111827] focus:outline-none focus:border-[#3D77EE]"
                    >
                      <option value="BULANAN">Bulanan</option>
                      <option value="SEKALI_BAYAR">Sekali Bayar</option>
                      <option value="TAHUNAN">Tahunan</option>
                      <option value="KUSTOM">Fleksibel</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-[#111827] block mb-1">
                      Ditanggung Oleh
                    </label>
                    <select
                      value={customFeePayer}
                      onChange={(e) => setCustomFeePayer(e.target.value as any)}
                      className="w-full p-2.5 rounded-[10px] border border-slate-200 text-[#111827] focus:outline-none focus:border-[#3D77EE]"
                    >
                      {transactionType === "DISEWAKAN" ? (
                        <>
                          <option value="PENYEWA">Penyewa</option>
                          <option value="PEMILIK">Pemilik (Free)</option>
                        </>
                      ) : (
                        <>
                          <option value="PEMBELI">Pembeli</option>
                          <option value="BAGI_DUA">Bagi Dua (50:50)</option>
                          <option value="PENJUAL">Penjual</option>
                        </>
                      )}
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsAddCustomFeeOpen(false)}
                    className="px-4 py-2 rounded-[10px] border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-[10px] bg-[#3D77EE] hover:bg-[#2B55AB] text-white font-bold transition-colors cursor-pointer"
                  >
                    Tambahkan Biaya
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Step 4: Deskripsi & Dimensi Fisik */}
        <section className="bg-white rounded-[18px] border border-[#E2E8F0] p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Maximize2 className="w-4 h-4 text-[#3D77EE]" />
            <h2 className="text-sm sm:text-base font-bold text-[#111827]">
              4. Deskripsi &amp; Dimensi Properti
            </h2>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <label className="font-bold text-[#111827] block mb-1">Judul Listing Properti *</label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Contoh: The Pakubuwono Signature 3BR Full Furnished"
                className="w-full p-2.5 rounded-[10px] border border-slate-200 text-[#111827] font-semibold focus:outline-none focus:border-[#3D77EE]"
                required
              />
            </div>

            <div>
              <label className="font-bold text-[#111827] block mb-1">Deskripsi Lengkap *</label>
              <textarea
                rows={4}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Jelaskan kondisi unit, keunggulan, pencahayaan, fasilitas terdekat..."
                className="w-full p-2.5 rounded-[10px] border border-slate-200 text-[#111827] focus:outline-none focus:border-[#3D77EE]"
                required
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="font-bold text-[#111827] block mb-1">Luas Bangunan (m²) *</label>
                <input
                  type="number"
                  value={formData.area_sqm}
                  onChange={(e) => setFormData({ ...formData, area_sqm: Number(e.target.value) })}
                  className="w-full p-2.5 rounded-[10px] border border-slate-200 text-[#111827] focus:outline-none focus:border-[#3D77EE]"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-[#111827] block mb-1">Luas Tanah (m²)</label>
                <input
                  type="number"
                  value={formData.land_area_sqm}
                  onChange={(e) => setFormData({ ...formData, land_area_sqm: e.target.value })}
                  placeholder="Opsional"
                  className="w-full p-2.5 rounded-[10px] border border-slate-200 text-[#111827] focus:outline-none focus:border-[#3D77EE]"
                />
              </div>

              <div>
                <label className="font-bold text-[#111827] block mb-1">Kamar Tidur *</label>
                <input
                  type="number"
                  min={0}
                  value={formData.bedrooms}
                  onChange={(e) => setFormData({ ...formData, bedrooms: Number(e.target.value) })}
                  className="w-full p-2.5 rounded-[10px] border border-slate-200 text-[#111827] focus:outline-none focus:border-[#3D77EE]"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-[#111827] block mb-1">Kamar Mandi *</label>
                <input
                  type="number"
                  min={0}
                  value={formData.bathrooms}
                  onChange={(e) => setFormData({ ...formData, bathrooms: Number(e.target.value) })}
                  className="w-full p-2.5 rounded-[10px] border border-slate-200 text-[#111827] focus:outline-none focus:border-[#3D77EE]"
                  required
                />
              </div>
            </div>
          </div>
        </section>

        {/* Step 5: GALERI FOTO & MULTI-UPLOAD DENGAN FOTO UTAMA */}
        <section className="bg-white rounded-[18px] border border-[#E2E8F0] p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-[#3D77EE]" />
              <h2 className="text-sm sm:text-base font-bold text-[#111827]">
                5. Galeri Foto Properti &amp; Foto Utama (Cover)
              </h2>
            </div>
            <span className="text-[11px] font-bold text-[#3D77EE]">
              {photoList.length} / {maxPhotos} Foto
            </span>
          </div>

          <div className="space-y-4 text-xs">
            {/* Multi-upload Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setIsDragOver(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragOver(false);
                if (e.dataTransfer.files) {
                  handleFilesUpload(e.dataTransfer.files);
                }
              }}
              className={`p-6 rounded-[14px] border-2 border-dashed transition-all text-center flex flex-col items-center justify-center gap-2.5 ${
                isDragOver
                  ? "border-[#3D77EE] bg-blue-50/70"
                  : "border-slate-300 hover:border-[#3D77EE] bg-slate-50/50"
              }`}
            >
              <div className="w-12 h-12 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center text-[#3D77EE]">
                <Upload className="w-6 h-6" />
              </div>

              <div>
                <p className="font-bold text-sm text-[#111827]">
                  Tarik &amp; lepas beberapa foto ke sini, atau klik untuk memilih file
                </p>
                <p className="text-slate-500 text-[11px] mt-0.5">
                  Mendukung multi-upload sekaligus (PNG, JPG, WebP maksimal 5MB per file)
                </p>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*"
                onChange={(e) => {
                  if (e.target.files) {
                    handleFilesUpload(e.target.files);
                  }
                }}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading || photoList.length >= maxPhotos}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-[10px] bg-[#3D77EE] hover:bg-[#2B55AB] text-white font-bold text-xs cursor-pointer disabled:opacity-50 transition-colors"
              >
                {isUploading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>{uploadProgress || "Mengunggah..."}</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5" />
                    <span>Pilih Foto dari Perangkat (Multi-Upload)</span>
                  </>
                )}
              </button>
            </div>

            {/* Alternatif Tambah URL Foto */}
            <div className="pt-2 border-t border-slate-100">
              <label className="text-slate-500 text-[11px] block mb-1">
                Atau masukkan URL gambar langsung:
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={customPhotoInput}
                  onChange={(e) => setCustomPhotoInput(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="flex-1 p-2 rounded-[8px] border border-slate-200 text-[#111827] focus:outline-none focus:border-[#3D77EE]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!customPhotoInput.trim()) return;
                    if (photoList.length >= maxPhotos) {
                      alert(`Batas maksimal foto adalah ${maxPhotos} foto.`);
                      return;
                    }
                    setPhotoList([...photoList, customPhotoInput.trim()]);
                    setCustomPhotoInput("");
                  }}
                  className="px-3 py-2 rounded-[8px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer shrink-0"
                >
                  Tambah URL
                </button>
              </div>

              {/* Preset contoh */}
              <div className="flex items-center gap-1.5 flex-wrap mt-2">
                <span className="text-slate-400 text-[10.5px]">Contoh preset:</span>
                {PRESET_IMAGES.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      if (!photoList.includes(img) && photoList.length < maxPhotos) {
                        setPhotoList([...photoList, img]);
                      }
                    }}
                    className="text-[10px] px-2 py-0.5 rounded border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    + Contoh {idx + 1}
                  </button>
                ))}
              </div>
            </div>

            {/* Grid Thumbnail dengan Indikator Foto Utama */}
            <div className="pt-3 border-t border-slate-100">
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-[#111827]">
                  Daftar Foto Galeri ({photoList.length} Foto)
                </span>
                <span className="text-[11px] text-slate-500">
                  Foto di urutan pertama (paling kiri/atas) otomatis menjadi <strong>Foto Utama</strong> saat beriklan.
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {photoList.map((url, idx) => {
                  const isPrimary = idx === 0;
                  return (
                    <div
                      key={idx}
                      className={`relative rounded-[14px] overflow-hidden border transition-all bg-slate-100 aspect-video flex flex-col justify-between p-2.5 group ${
                        isPrimary
                          ? "border-[#3D77EE] ring-2 ring-[#3D77EE]/30 shadow-xs"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      {/* Background Image */}
                      <img
                        src={url}
                        alt={`Foto ${idx + 1}`}
                        className="absolute inset-0 w-full h-full object-cover -z-0"
                      />

                      {/* Top Badges */}
                      <div className="relative z-10 flex items-center justify-between gap-1 w-full">
                        {isPrimary ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#3D77EE] text-white font-bold text-[10px] shadow-sm">
                            <CheckCircle2 className="w-3 h-3 text-white" />
                            <span>Foto Utama (Cover Iklan)</span>
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-md bg-black/60 text-white font-bold text-[10px] backdrop-blur-xs">
                            Foto #{idx + 1}
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => handleRemovePhoto(idx)}
                          className="p-1 rounded-md bg-red-600/90 hover:bg-red-700 text-white transition-colors cursor-pointer shadow-sm"
                          title="Hapus foto ini"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Bottom Action: Jadikan Foto Utama */}
                      <div className="relative z-10 flex items-center justify-between w-full pt-2">
                        {!isPrimary ? (
                          <button
                            type="button"
                            onClick={() => handleSetAsPrimary(idx)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/95 hover:bg-white text-slate-800 font-bold text-[11px] shadow-sm border border-slate-200 hover:text-[#3D77EE] transition-colors cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5 text-[#3D77EE]" />
                            <span>Jadikan Foto Utama</span>
                          </button>
                        ) : (
                          <span className="text-[10px] font-bold text-white/90 drop-shadow-xs bg-black/40 px-2 py-0.5 rounded-md">
                            Tampil di Banner Iklan
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Step 6: Fasilitas Unit (Dinamis & Global) */}
        <section className="bg-white rounded-[18px] border border-[#E2E8F0] p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#3D77EE]" />
              <h2 className="text-sm sm:text-base font-bold text-[#111827]">
                6. Fasilitas Utama Unit
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setIsAddAmenityOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] text-xs font-bold text-[#3D77EE] bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors cursor-pointer shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Fasilitas Baru</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {allAmenities.map((amenity) => {
              const checked = selectedAmenities.includes(amenity.name);
              return (
                <button
                  key={amenity.id || amenity.name}
                  type="button"
                  onClick={() => toggleUnitAmenity(amenity.name)}
                  className={`p-2.5 rounded-[10px] border text-left text-xs font-medium flex items-center justify-between gap-2 transition-all cursor-pointer ${
                    checked
                      ? "bg-blue-50/80 border-[#3D77EE] text-[#1E40AF] shadow-2xs"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <span className={checked ? "text-[#3D77EE]" : "text-slate-400"}>
                      {renderAmenityIconByName(amenity.icon, "w-4 h-4")}
                    </span>
                    <span className="truncate">{amenity.name}</span>
                  </div>
                  <div
                    className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                      checked ? "bg-[#3D77EE] text-white" : "border border-slate-300"
                    }`}
                  >
                    {checked && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </button>
              );
            })}
          </div>

          <p className="text-[11px] text-slate-500 pt-1">
            * Fasilitas yang dicentang akan otomatis tampil di halaman detail properti dengan icon representatif. Fasilitas baru yang Anda tambahkan otomatis tersimpan secara global untuk seluruh pemilik.
          </p>
        </section>

        {/* Modal Tambah Fasilitas Baru & Pemilihan Icon */}
        {isAddAmenityOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-[24px] border border-slate-200 shadow-2xl w-full max-w-xl sm:max-w-2xl overflow-hidden animate-in zoom-in-95 duration-200">
              {/* Header Modal */}
              <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base text-[#111827]">
                    Tambah Fasilitas Unit Baru
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Tersimpan global dan langsung tersedia untuk semua pemilik properti
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsAddAmenityOpen(false);
                    setIconSearchQuery("");
                    setSelectedIconCategory("semua");
                  }}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Form Input & Icon Picker */}
              <form onSubmit={handleCreateCustomAmenity} className="p-5 space-y-4">
                <div>
                  <label className="font-bold text-xs text-[#111827] block mb-1">
                    Nama Fasilitas *
                  </label>
                  <input
                    type="text"
                    value={newAmenityName}
                    onChange={(e) => setNewAmenityName(e.target.value)}
                    placeholder="Contoh: Lapangan Padel, Sauna & Spa, EV Charger, Rooftop Garden..."
                    className="w-full p-2.5 rounded-[10px] border border-slate-200 text-xs text-[#111827] focus:outline-none focus:border-[#3D77EE]"
                    required
                    autoFocus
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="font-bold text-xs text-[#111827]">
                      Pilih Icon Representatif *
                    </label>
                    <span className="text-[11px] text-slate-500 font-medium">
                      {filteredAmenityIcons.length} dari {AMENITY_ICON_OPTIONS.length} icon tersedia
                    </span>
                  </div>

                  {/* Kolom Pencarian Icon */}
                  <div className="relative mb-2">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={iconSearchQuery}
                      onChange={(e) => setIconSearchQuery(e.target.value)}
                      placeholder="Ketik untuk mencari icon... (contoh: gym, kasur, wifi, kolam, shower, lift, cctv, parkir)"
                      className="w-full pl-8 pr-8 py-2 rounded-[10px] border border-slate-200 text-xs text-[#111827] placeholder:text-slate-400 focus:outline-none focus:border-[#3D77EE] bg-white shadow-2xs"
                    />
                    {iconSearchQuery && (
                      <button
                        type="button"
                        onClick={() => setIconSearchQuery("")}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Filter Kategori Icon */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 mb-2 scrollbar-none">
                    {ICON_CATEGORIES.map((cat) => {
                      const isActive = selectedIconCategory === cat.id;
                      const count =
                        cat.id === "semua"
                          ? AMENITY_ICON_OPTIONS.length
                          : AMENITY_ICON_OPTIONS.filter((o) => o.category === cat.id).length;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setSelectedIconCategory(cat.id)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer border ${
                            isActive
                              ? "bg-[#3D77EE] text-white border-[#3D77EE] shadow-2xs"
                              : "bg-slate-100 text-slate-600 border-transparent hover:bg-slate-200/70"
                          }`}
                        >
                          {cat.label} ({count})
                        </button>
                      );
                    })}
                  </div>

                  {/* Grid Pilihan Icon */}
                  <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2 max-h-56 sm:max-h-64 overflow-y-auto p-2 border border-slate-200 rounded-[12px] bg-slate-50/50">
                    {filteredAmenityIcons.length === 0 ? (
                      <div className="col-span-full py-8 text-center text-slate-400 text-xs">
                        Tidak ada icon yang cocok dengan kata kunci &ldquo;{iconSearchQuery}&rdquo;.
                      </div>
                    ) : (
                      filteredAmenityIcons.map((opt) => {
                        const IconComponent = opt.icon;
                        const isSelected = selectedIconKey === opt.key;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => setSelectedIconKey(opt.key)}
                            className={`p-2 rounded-[10px] border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer text-center group ${
                              isSelected
                                ? "bg-blue-50 border-[#3D77EE] text-[#3D77EE] shadow-xs ring-2 ring-[#3D77EE]/30"
                                : "bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-100"
                            }`}
                            title={opt.label}
                          >
                            <IconComponent className={`w-4 h-4 transition-transform group-hover:scale-110 ${isSelected ? "text-[#3D77EE]" : "text-slate-600"}`} />
                            <span className="text-[9px] font-medium leading-tight truncate w-full">
                              {opt.label.split("/")[0]}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Pratinjau Tampilan */}
                <div className="p-3 rounded-[12px] bg-slate-50 border border-slate-200/80">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1.5">
                    Pratinjau Tombol Fasilitas:
                  </span>
                  <div className="inline-flex items-center gap-2 p-2 px-3 rounded-[8px] bg-blue-50 border border-[#3D77EE] text-[#1E40AF] text-xs font-medium shadow-2xs">
                    <span className="text-[#3D77EE]">
                      {renderAmenityIconByName(selectedIconKey, "w-4 h-4")}
                    </span>
                    <span>{newAmenityName.trim() || "Nama Fasilitas Baru"}</span>
                    <Check className="w-3.5 h-3.5 text-[#3D77EE] ml-1 stroke-[3]" />
                  </div>
                </div>

                <div className="p-2.5 rounded-[10px] bg-amber-50/80 border border-amber-200/80 text-[11px] text-amber-900 leading-snug">
                  💡 <strong>Otomatisasi Global:</strong> Setelah disimpan, fasilitas ini akan otomatis muncul pada formulir semua pemilik properti tanpa perlu input ulang manual.
                </div>

                {/* Aksi Modal */}
                <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddAmenityOpen(false);
                      setIconSearchQuery("");
                      setSelectedIconCategory("semua");
                    }}
                    className="px-4 py-2 rounded-[10px] border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingAmenity || !newAmenityName.trim()}
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-[10px] bg-[#3D77EE] hover:bg-[#2B55AB] text-white text-xs font-bold shadow-sm transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isSavingAmenity ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Menyimpan...</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Simpan &amp; Terapkan Fasilitas</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Step 7: Alamat & Lokasi Peta Interaktif OSM */}
        <section className="bg-white rounded-[18px] border border-[#E2E8F0] p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#3D77EE]" />
              <h2 className="text-sm sm:text-base font-bold text-[#111827]">
                7. Lokasi Presisi Peta &amp; POI Terdekat
              </h2>
            </div>
            <div className="text-[11px] font-mono text-slate-500 bg-slate-50 px-2.5 py-1 rounded-md border border-slate-200">
              Lat: {coords.lat} • Lng: {coords.lng}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="sm:col-span-3">
              <label className="font-bold text-[#111827] block mb-1">Alamat Lengkap *</label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full p-2.5 rounded-[10px] border border-slate-200 text-[#111827] focus:outline-none focus:border-[#3D77EE]"
                required
              />
            </div>

            <div>
              <label className="font-bold text-[#111827] block mb-1">Kecamatan / Distrik *</label>
              <input
                type="text"
                value={formData.district}
                onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                className="w-full p-2.5 rounded-[10px] border border-slate-200 text-[#111827] focus:outline-none focus:border-[#3D77EE]"
                required
              />
            </div>

            <div>
              <label className="font-bold text-[#111827] block mb-1">Kota / Kabupaten *</label>
              <input
                type="text"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                className="w-full p-2.5 rounded-[10px] border border-slate-200 text-[#111827] focus:outline-none focus:border-[#3D77EE]"
                required
              />
            </div>

            <div>
              <label className="font-bold text-[#111827] block mb-1">No. WhatsApp Agen *</label>
              <input
                type="text"
                value={formData.agent_phone}
                onChange={(e) => setFormData({ ...formData, agent_phone: e.target.value })}
                className="w-full p-2.5 rounded-[10px] border border-slate-200 text-[#111827] focus:outline-none focus:border-[#3D77EE]"
                required
              />
            </div>
          </div>

          <p className="text-xs text-slate-500 pt-2">
            Geser pin lokasi pada peta di bawah ini untuk menentukan titik koordinat akurat.
          </p>

          <DraggableLocationMap
            initialLat={coords.lat}
            initialLng={coords.lng}
            onLocationChange={handleLocationChange}
          />
        </section>

        {/* Submit Actions */}
        <div className="flex items-center justify-end gap-3 pt-3">
          <Link
            to="/owner/properti"
            className="px-5 py-2.5 rounded-[10px] bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Batal
          </Link>

          <button
            type="submit"
            disabled={isSubmitting || isQuotaFull}
            className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-[10px] text-white text-xs font-bold transition-all shadow-sm ${
              isQuotaFull
                ? "bg-slate-400 cursor-not-allowed"
                : "bg-[#3D77EE] hover:bg-[#2B55AB] cursor-pointer disabled:opacity-50"
            }`}
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Menyimpan ke Database...</span>
              </>
            ) : isQuotaFull ? (
              <span>Kuota Listing Penuh</span>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {isEdit ? "Simpan Perubahan Properti" : "Simpan & Publikasikan Listing"}
                </span>
              </>
            )}
          </button>
        </div>
      </form>
    </main>
  );
}
