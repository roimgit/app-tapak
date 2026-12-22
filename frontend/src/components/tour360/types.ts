export type Tour360HotspotType = "teleport" | "info";

export interface Tour360Hotspot {
  id: string;
  type: Tour360HotspotType;
  targetRoomId?: string;
  title: string;
  description?: string;
  yaw: number;   // -180 .. 180 derajat
  pitch: number; // -90 .. 90 derajat
}

export interface Tour360Room {
  id: string;
  name: string;
  category: "LIVING" | "BEDROOM" | "KITCHEN" | "BATHROOM" | "BALCONY" | "WORKSPACE";
  panoramaUrl: string;
  thumbnailUrl?: string;
  description: string;
  specsHighlight?: string;
  hotspots: Tour360Hotspot[];
}
