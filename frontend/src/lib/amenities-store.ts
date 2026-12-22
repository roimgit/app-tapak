export interface AmenityItem {
  id: string;
  name: string;
  icon: string;
  category?: string;
  is_default?: boolean;
}

export async function fetchAmenities(): Promise<AmenityItem[]> {
  const res = await fetch("/api/amenities", { credentials: "include" });
  if (!res.ok) return [];
  const json = await res.json();
  return json.success && Array.isArray(json.amenities) ? json.amenities : [];
}
