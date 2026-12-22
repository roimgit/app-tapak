export interface AmenityItem {
  id: string;
  name: string;
  icon: string;
  is_default?: boolean;
}

export const DEFAULT_AMENITIES: AmenityItem[] = [
  { id: "ac", name: "AC Dingin", icon: "Wind", is_default: true },
  { id: "wifi", name: "WiFi Cepat", icon: "Wifi", is_default: true },
  { id: "pool", name: "Kolam Renang", icon: "Waves", is_default: true },
  { id: "gym", name: "Pusat Kebugaran / Gym", icon: "Dumbbell", is_default: true },
  { id: "parking", name: "Slot Parkir Mobil", icon: "Car", is_default: true },
  { id: "kitchen", name: "Kitchen Set", icon: "Utensils", is_default: true },
  { id: "security", name: "Keamanan 24 Jam & CCTV", icon: "ShieldCheck", is_default: true },
  { id: "balcony", name: "Balkon", icon: "Sun", is_default: true },
  { id: "water_heater", name: "Water Heater", icon: "Droplets", is_default: true },
  { id: "washing_machine", name: "Mesin Cuci", icon: "Shirt", is_default: true },
  { id: "lift_card", name: "Kartu Akses Lift", icon: "KeyRound", is_default: true },
  { id: "smart_home", name: "Smart Home System", icon: "Zap", is_default: true },
  { id: "rooftop", name: "Rooftop Terrace", icon: "Sun", is_default: true },
  { id: "garden", name: "Taman Pribadi", icon: "Trees", is_default: true },
];

export function getAllAmenities(): AmenityItem[] {
  if (typeof window !== "undefined") {
    try {
      const stored = localStorage.getItem("tapak_custom_amenities");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Fallback to default
    }
  }
  return [...DEFAULT_AMENITIES];
}

export function addCustomAmenity(name: string, icon: string): AmenityItem {
  const trimmedName = name.trim();
  if (!trimmedName) {
    throw new Error("Nama fasilitas tidak boleh kosong.");
  }

  const currentList = getAllAmenities();
  const existing = currentList.find(
    (item) => item.name.toLowerCase() === trimmedName.toLowerCase()
  );
  if (existing) {
    return existing;
  }

  const id =
    trimmedName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || `amenity-${Date.now()}`;

  const newAmenity: AmenityItem = {
    id,
    name: trimmedName,
    icon: icon || "Check",
    is_default: false,
  };

  const updatedList = [...currentList, newAmenity];
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem("tapak_custom_amenities", JSON.stringify(updatedList));
    } catch {
      // Ignore localStorage full
    }
  }

  return newAmenity;
}
