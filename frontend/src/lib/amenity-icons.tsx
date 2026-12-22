import React from "react";
import {
  // Transport & General
  Train,
  Stethoscope,
  GraduationCap,
  Building2,
  ShoppingBag,
  Footprints,
  School,
  Check,
  CheckCircle2,
  // Comfort & Climate
  Wind,
  Sun,
  Sunrise,
  Sunset,
  Droplets,
  Flame,
  // Connectivity & Entertainment
  Wifi,
  Tv,
  Film,
  Music,
  Radio,
  Gamepad2,
  // Sports & Wellness
  Waves,
  Dumbbell,
  Activity,
  Bike,
  Trophy,
  Target,
  HeartPulse,
  Timer,
  Bath,
  // Living & Furniture
  Car,
  CarFront,
  Utensils,
  Shirt,
  Sofa,
  Refrigerator,
  Microwave,
  Wine,
  Coffee,
  // Greenery & Outdoor
  Trees,
  Palmtree,
  Flower2,
  // Security & Technology
  ShieldCheck,
  Cctv,
  KeyRound,
  Key,
  Fingerprint,
  Lock,
  DoorOpen,
  Bell,
  Zap,
  BatteryCharging,
  ArrowUpDown,
  Accessibility,
  // Community, Business & Services
  Users,
  Baby,
  Dog,
  Smile,
  Briefcase,
  Laptop,
  Printer,
  BookOpen,
  Presentation,
  ConciergeBell,
  Crown,
  Package,
  CreditCard,
  Plane,
  Warehouse,
  Trash2,
  // Additional Real Estate & Residential Icons
  BedDouble,
  BedSingle,
  ShowerHead,
  Fan,
  CookingPot,
  GlassWater,
  Luggage,
  FlameKindling,
  CigaretteOff,
  Store,
  TreePine,
  Bus,
  Camera,
  Compass,
  Heater,
  PhoneCall,
  Clock,
  ShieldAlert,
} from "lucide-react";

export interface AmenityIconOption {
  key: string;
  label: string;
  category: "olahraga" | "rekreasi" | "rumah" | "keamanan" | "bisnis" | "layanan" | "keluarga";
  icon: React.ComponentType<{ className?: string }>;
}

/**
 * Daftar Lengkap 65+ Icon Fasilitas yang dapat dipilih saat owner menambahkan fasilitas kustom baru
 */
export const AMENITY_ICON_OPTIONS: AmenityIconOption[] = [
  // --- OLAHRAGA & KEBUGARAN ---
  { key: "Dumbbell", label: "Gym / Pusat Kebugaran", category: "olahraga", icon: Dumbbell },
  { key: "Waves", label: "Kolam Renang / Swimming Pool", category: "olahraga", icon: Waves },
  { key: "Activity", label: "Lapangan Tenis / Sport Field", category: "olahraga", icon: Activity },
  { key: "Bike", label: "Jalur Sepeda / Parkir Sepeda", category: "olahraga", icon: Bike },
  { key: "Footprints", label: "Jogging Track / Lintasan Lari", category: "olahraga", icon: Footprints },
  { key: "Trophy", label: "Turnamen / Lapangan Olahraga", category: "olahraga", icon: Trophy },
  { key: "Target", label: "Area Panahan / Darts", category: "olahraga", icon: Target },
  { key: "HeartPulse", label: "Studio Yoga / Aerobik", category: "olahraga", icon: HeartPulse },
  { key: "Timer", label: "Sauna / Steam Room", category: "olahraga", icon: Timer },
  { key: "Gamepad2", label: "Ruang Game / Biliar / Arcade", category: "olahraga", icon: Gamepad2 },

  // --- REKREASI, ALAM & RELAKSASI ---
  { key: "Sun", label: "Balkon / Rooftop Terrace", category: "rekreasi", icon: Sun },
  { key: "Sunrise", label: "Sunrise View / Sky Lounge", category: "rekreasi", icon: Sunrise },
  { key: "Sunset", label: "Sunset Deck / Bar Outdoor", category: "rekreasi", icon: Sunset },
  { key: "Trees", label: "Taman Pribadi / Halaman Hijau", category: "rekreasi", icon: Trees },
  { key: "Palmtree", label: "Taman Tropis / Resort Style", category: "rekreasi", icon: Palmtree },
  { key: "TreePine", label: "Taman Pinus / Alam Asri", category: "rekreasi", icon: TreePine },
  { key: "Flower2", label: "Taman Bunga / Gazebo", category: "rekreasi", icon: Flower2 },
  { key: "Bath", label: "Bathtub / Onsen / Jacuzzi", category: "rekreasi", icon: Bath },
  { key: "Bath", label: "Spa & Refleksi / Perawatan", category: "rekreasi", icon: Bath },
  { key: "Flame", label: "Area Barbeque (BBQ) / Grill", category: "rekreasi", icon: Flame },
  { key: "FlameKindling", label: "Fire Pit / Api Unggun Outdoor", category: "rekreasi", icon: FlameKindling },
  { key: "Tv", label: "Smart TV / Home Theater", category: "rekreasi", icon: Tv },
  { key: "Film", label: "Bioskop Mini / Cinema Room", category: "rekreasi", icon: Film },
  { key: "Music", label: "Music Studio / Karaoke Room", category: "rekreasi", icon: Music },
  { key: "Radio", label: "Podcast Studio / Audio Room", category: "rekreasi", icon: Radio },
  { key: "Camera", label: "Spot Foto Estetik / Photo Corner", category: "rekreasi", icon: Camera },
  { key: "Compass", label: "Pemandangan Bebas / View Panorama", category: "rekreasi", icon: Compass },

  // --- RUMAH, PERABOT & UTILITAS ---
  { key: "Wind", label: "AC / Air Conditioning", category: "rumah", icon: Wind },
  { key: "Fan", label: "Kipas Angin / Exhaust Fan", category: "rumah", icon: Fan },
  { key: "Wifi", label: "WiFi Cepat / Internet Fiber", category: "rumah", icon: Wifi },
  { key: "BedDouble", label: "Kamar Tidur Utama / Double Bed", category: "rumah", icon: BedDouble },
  { key: "BedSingle", label: "Kamar Single / Single Bed", category: "rumah", icon: BedSingle },
  { key: "ShowerHead", label: "Shower Mandi / Rain Shower", category: "rumah", icon: ShowerHead },
  { key: "Droplets", label: "Water Heater / Filter Air", category: "rumah", icon: Droplets },
  { key: "GlassWater", label: "Dispenser Air / Air Bersih", category: "rumah", icon: GlassWater },
  { key: "Utensils", label: "Dapur / Kitchen Set Lengkap", category: "rumah", icon: Utensils },
  { key: "CookingPot", label: "Kompor Gas / Induksi / Cooktop", category: "rumah", icon: CookingPot },
  { key: "Shirt", label: "Mesin Cuci / Laundry Room", category: "rumah", icon: Shirt },
  { key: "Sofa", label: "Full Furnished / Sofa Nyaman", category: "rumah", icon: Sofa },
  { key: "Refrigerator", label: "Kulkas / Cold Storage", category: "rumah", icon: Refrigerator },
  { key: "Microwave", label: "Microwave / Oven Panggang", category: "rumah", icon: Microwave },
  { key: "Heater", label: "Pemanas Ruangan / Room Heater", category: "rumah", icon: Heater },
  { key: "Zap", label: "Smart Home / Genset Cadangan", category: "rumah", icon: Zap },
  { key: "BatteryCharging", label: "EV Charging Station (Mobil Listrik)", category: "rumah", icon: BatteryCharging },
  { key: "Car", label: "Slot Parkir Mobil Dedicated", category: "rumah", icon: Car },
  { key: "Warehouse", label: "Gudang / Storage Locker", category: "rumah", icon: Warehouse },
  { key: "Trash2", label: "Tempat Sampah Terpadu", category: "rumah", icon: Trash2 },

  // --- KEAMANAN & AKSESIBILITAS ---
  { key: "ShieldCheck", label: "Keamanan 24 Jam & Satpam", category: "keamanan", icon: ShieldCheck },
  { key: "ShieldAlert", label: "Alarm Kebakaran / Smoke Detector", category: "keamanan", icon: ShieldAlert },
  { key: "Cctv", label: "Kamera Pengawas (CCTV)", category: "keamanan", icon: Cctv },
  { key: "KeyRound", label: "Kartu Akses Lift / RFID", category: "keamanan", icon: KeyRound },
  { key: "Key", label: "Kunci Brankas / Digital Key", category: "keamanan", icon: Key },
  { key: "Fingerprint", label: "Biometrik / Akses Sidik Jari", category: "keamanan", icon: Fingerprint },
  { key: "Lock", label: "One Gate System / Pagar Otomatis", category: "keamanan", icon: Lock },
  { key: "DoorOpen", label: "Pintu Otomatis / Smart Door", category: "keamanan", icon: DoorOpen },
  { key: "Bell", label: "Intercom / Panic Button", category: "keamanan", icon: Bell },
  { key: "PhoneCall", label: "Direct Phone / Direct Operator", category: "keamanan", icon: PhoneCall },
  { key: "ArrowUpDown", label: "Private Lift / Elevator Khusus", category: "keamanan", icon: ArrowUpDown },
  { key: "Accessibility", label: "Akses Kursi Roda / Disabilitas", category: "keamanan", icon: Accessibility },

  // --- KELUARGA & HEWAN PELIHARAAN ---
  { key: "Baby", label: "Playground / Taman Anak", category: "keluarga", icon: Baby },
  { key: "Dog", label: "Pet Friendly Area / Taman Hewan", category: "keluarga", icon: Dog },
  { key: "School", label: "Daycare / Ruang Belajar Anak", category: "keluarga", icon: School },
  { key: "Smile", label: "Kids Club / Ruang Edukasi", category: "keluarga", icon: Smile },
  { key: "Users", label: "Ruang Komunitas / Family Hall", category: "keluarga", icon: Users },

  // --- BISNIS & PRODUKTIVITAS ---
  { key: "Coffee", label: "Cafe / Co-working Space", category: "bisnis", icon: Coffee },
  { key: "Briefcase", label: "Business Center / Kantor Bersama", category: "bisnis", icon: Briefcase },
  { key: "Laptop", label: "Workstation / Meja Kerja", category: "bisnis", icon: Laptop },
  { key: "Printer", label: "Fasilitas Cetak & Scan Dokumen", category: "bisnis", icon: Printer },
  { key: "BookOpen", label: "Perpustakaan / Reading Lounge", category: "bisnis", icon: BookOpen },
  { key: "Presentation", label: "Meeting Room / Ruang Konferensi", category: "bisnis", icon: Presentation },
  { key: "Building2", label: "Clubhouse / Gedung Serbaguna", category: "bisnis", icon: Building2 },

  // --- LAYANAN & FASILITAS VIP ---
  { key: "ConciergeBell", label: "Concierge 24 Jam / Resepsionis", category: "layanan", icon: ConciergeBell },
  { key: "Clock", label: "Layanan Front Desk 24 Jam", category: "layanan", icon: Clock },
  { key: "CarFront", label: "Layanan Valet Parking", category: "layanan", icon: CarFront },
  { key: "Luggage", label: "Penitipan Koper / Bagasi", category: "layanan", icon: Luggage },
  { key: "Crown", label: "VIP Executive Lounge", category: "layanan", icon: Crown },
  { key: "Wine", label: "Wine Cellar / Bar Mewah", category: "layanan", icon: Wine },
  { key: "Store", label: "Minimarket / Toko Serba Ada", category: "layanan", icon: Store },
  { key: "Package", label: "Smart Locker Kurir / Paket", category: "layanan", icon: Package },
  { key: "ShoppingBag", label: "Pusat Perbelanjaan / Mall", category: "layanan", icon: ShoppingBag },
  { key: "CreditCard", label: "Galeri ATM di Lokasi", category: "layanan", icon: CreditCard },
  { key: "Bus", label: "Shuttle Bus Kawasan / Halte", category: "layanan", icon: Bus },
  { key: "Plane", label: "Helipad / Akses Bandara Cepat", category: "layanan", icon: Plane },
  { key: "CigaretteOff", label: "Kawasan Bebas Asap Rokok", category: "layanan", icon: CigaretteOff },
  { key: "Check", label: "Fasilitas Umum Lainnya", category: "layanan", icon: Check },
];

const ICON_KEY_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Wind,
  Wifi,
  Waves,
  Dumbbell,
  Car,
  CarFront,
  Utensils,
  ShieldCheck,
  Sun,
  Sunrise,
  Sunset,
  Droplets,
  Shirt,
  KeyRound,
  Key,
  Zap,
  BatteryCharging,
  Trees,
  Palmtree,
  Flower2,
  Tv,
  Film,
  Music,
  Radio,
  Sofa,
  Refrigerator,
  Microwave,
  Activity,
  Bike,
  Trophy,
  Target,
  HeartPulse,
  Timer,
  Coffee,
  Flame,
  Building2,
  Bath,
  Baby,
  Dog,
  Smile,
  Users,
  Briefcase,
  Laptop,
  Printer,
  BookOpen,
  Presentation,
  ConciergeBell,
  Crown,
  Package,
  ShoppingBag,
  CreditCard,
  Plane,
  Warehouse,
  Trash2,
  Cctv,
  Fingerprint,
  Lock,
  DoorOpen,
  Bell,
  ArrowUpDown,
  Accessibility,
  Wine,
  Check,
  Train,
  Stethoscope,
  GraduationCap,
  Footprints,
  School,
  BedDouble,
  BedSingle,
  ShowerHead,
  Fan,
  CookingPot,
  GlassWater,
  Luggage,
  FlameKindling,
  CigaretteOff,
  Store,
  TreePine,
  Bus,
  Camera,
  Compass,
  Heater,
  PhoneCall,
  Clock,
  ShieldAlert,
};

/**
 * Render icon berdasarkan key icon string (e.g. "Wind", "Wifi", "Dumbbell")
 */
export function renderAmenityIconByName(iconKey?: string, className = "w-4 h-4"): React.ReactNode {
  if (iconKey && iconKey in ICON_KEY_MAP) {
    const IconComp = ICON_KEY_MAP[iconKey];
    return <IconComp className={className} />;
  }
  return <Check className={className} />;
}

/**
 * Mendapatkan komponen icon monokromatik untuk Fasilitas Sekitar (Nearby POI)
 */
export function getNearbyAmenityIcon(
  category: "TRANSPORT" | "EDUCATION" | "HEALTH" | "WORSHIP" | "SHOPPING" | string,
  className = "w-4 h-4"
): React.ReactNode {
  switch (category.toUpperCase()) {
    case "TRANSPORT":
      return <Train className={className} />;
    case "HEALTH":
      return <Stethoscope className={className} />;
    case "EDUCATION":
      return <GraduationCap className={className} />;
    case "WORSHIP":
      return <Building2 className={className} />;
    case "SHOPPING":
      return <ShoppingBag className={className} />;
    case "WALK":
      return <Footprints className={className} />;
    case "SCHOOL":
      return <School className={className} />;
    default:
      return <Building2 className={className} />;
  }
}

/**
 * Mendapatkan icon monokromatik untuk Fasilitas Unit Properti berdasarkan teks nama fasilitas
 */
export function getUnitAmenityIcon(
  amenityNameOrIcon: string,
  className = "w-3.5 h-3.5"
): React.ReactNode {
  if (!amenityNameOrIcon) return <Check className={className} />;

  // Jika yang di-pass langsung nama icon key (seperti "Wind", "Waves")
  if (amenityNameOrIcon in ICON_KEY_MAP) {
    const Comp = ICON_KEY_MAP[amenityNameOrIcon];
    return <Comp className={className} />;
  }

  const name = amenityNameOrIcon.toLowerCase();

  if (name.includes("ac") || name.includes("air cond") || name.includes("inverter")) return <Wind className={className} />;
  if (name.includes("wifi") || name.includes("internet") || name.includes("fiber")) return <Wifi className={className} />;
  if (name.includes("kolam") || name.includes("pool") || name.includes("swimming") || name.includes("jacuzzi")) return <Waves className={className} />;
  if (name.includes("gym") || name.includes("fitness") || name.includes("pilates") || name.includes("yoga")) return <Dumbbell className={className} />;
  if (name.includes("parkir") || name.includes("carport") || name.includes("garasi") || name.includes("parking") || name.includes("mobil")) return <Car className={className} />;
  if (name.includes("dapur") || name.includes("kitchen") || name.includes("pantry") || name.includes("dining")) return <Utensils className={className} />;
  if (name.includes("keamanan") || name.includes("security") || name.includes("cctv") || name.includes("biometrik") || name.includes("guard") || name.includes("gate")) return <ShieldCheck className={className} />;
  if (name.includes("lift") || name.includes("elevator")) return <ArrowUpDown className={className} />;
  if (name.includes("tv") || name.includes("smart tv") || name.includes("theater") || name.includes("bioskop")) return <Tv className={className} />;
  if (name.includes("smart home") || name.includes("automation") || name.includes("ev") || name.includes("listrik") || name.includes("va")) return <Zap className={className} />;
  if (name.includes("taman") || name.includes("garden") || name.includes("botanical") || name.includes("halaman")) return <Trees className={className} />;
  if (name.includes("balkon") || name.includes("rooftop") || name.includes("terrace") || name.includes("terras")) return <Sun className={className} />;
  if (name.includes("water heater") || name.includes("air panas") || name.includes("pam") || name.includes("sumur") || name.includes("solar water")) return <Droplets className={className} />;
  if (name.includes("cuci") || name.includes("mesin cuci") || name.includes("laundry") || name.includes("washing")) return <Shirt className={className} />;
  if (name.includes("kunci") || name.includes("key") || name.includes("digital lock") || name.includes("card") || name.includes("smart card") || name.includes("rfid") || name.includes("kartu akses")) return <KeyRound className={className} />;
  if (name.includes("furnish") || name.includes("mezzanine") || name.includes("sofa") || name.includes("wood") || name.includes("suite")) return <Sofa className={className} />;
  if (name.includes("sepeda") || name.includes("bike") || name.includes("bicycle")) return <Bike className={className} />;
  if (name.includes("jogging") || name.includes("lari") || name.includes("track")) return <Footprints className={className} />;
  if (name.includes("tennis") || name.includes("tenis") || name.includes("sport") || name.includes("lapangan") || name.includes("futsal") || name.includes("basket")) return <Activity className={className} />;
  if (name.includes("anak") || name.includes("playground") || name.includes("play")) return <Baby className={className} />;
  if (name.includes("pet") || name.includes("hewan") || name.includes("dog") || name.includes("cat")) return <Dog className={className} />;
  if (name.includes("bath") || name.includes("bathtub") || name.includes("sauna") || name.includes("spa")) return <Bath className={className} />;
  if (name.includes("bbq") || name.includes("barbeque") || name.includes("gas") || name.includes("flame")) return <Flame className={className} />;
  if (name.includes("bersih") || name.includes("housekeeping") || name.includes("cleaning")) return <CheckCircle2 className={className} />;
  if (name.includes("coffee") || name.includes("cafe") || name.includes("co-working") || name.includes("lounge")) return <Coffee className={className} />;
  if (name.includes("kasur") || name.includes("ranjang") || name.includes("bed") || name.includes("kamar tidur")) return <BedDouble className={className} />;
  if (name.includes("shower") || name.includes("kamar mandi")) return <ShowerHead className={className} />;
  if (name.includes("kipas") || name.includes("fan") || name.includes("ventilasi")) return <Fan className={className} />;
  if (name.includes("kompor") || name.includes("stove") || name.includes("masak") || name.includes("cook")) return <CookingPot className={className} />;
  if (name.includes("dispenser") || name.includes("air minum") || name.includes("mineral") || name.includes("purifier")) return <GlassWater className={className} />;
  if (name.includes("koper") || name.includes("luggage") || name.includes("bagasi")) return <Luggage className={className} />;
  if (name.includes("rokok") || name.includes("smoke") || name.includes("smoking")) return <CigaretteOff className={className} />;
  if (name.includes("shuttle") || name.includes("bus")) return <Bus className={className} />;
  if (name.includes("toko") || name.includes("minimarket") || name.includes("mart") || name.includes("warung")) return <Store className={className} />;
  if (name.includes("kulkas") || name.includes("chiller") || name.includes("freezer")) return <Refrigerator className={className} />;
  if (name.includes("foto") || name.includes("camera") || name.includes("instagram")) return <Camera className={className} />;
  if (name.includes("view") || name.includes("panorama") || name.includes("pemandangan")) return <Compass className={className} />;
  if (name.includes("hangat") || name.includes("heater") || name.includes("penghangat")) return <Heater className={className} />;
  if (name.includes("telepon") || name.includes("phone") || name.includes("intercom")) return <PhoneCall className={className} />;
  if (name.includes("24 jam") || name.includes("resepsionis") || name.includes("front desk")) return <Clock className={className} />;
  if (name.includes("alarm") || name.includes("fire") || name.includes("kebakaran") || name.includes("apar")) return <ShieldAlert className={className} />;

  return <Check className={className} />;
}
