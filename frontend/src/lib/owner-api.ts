import { formatWhatsAppUrl } from "./utils";

export type OwnerLeadType = "WHATSAPP_CLICK" | "INQUIRY" | "VISIT_SCHEDULE";
export type OwnerLeadStatus = "UNREAD" | "REPLIED" | "SCHEDULED" | "DONE";

export interface OwnerLeadListing {
  id: string;
  title: string;
  slug: string;
  propertyType: string;
  district: string;
  city: string;
  thumbnail: string;
}

export interface OwnerLeadItem {
  id: string;
  listingId: string;
  leadType: OwnerLeadType;
  senderName: string;
  senderPhone: string;
  message: string;
  tag: string;
  visitDate: string | null;
  status: OwnerLeadStatus;
  createdAt: string;
  updatedAt: string;
  listing: OwnerLeadListing;
}

export interface OwnerLeadsSummary {
  total: number;
  unread: number;
  replied: number;
  scheduled: number;
  done: number;
}

export interface OwnerPropertyOption {
  id: string;
  title: string;
  district: string;
  city: string;
}

export interface OwnerLeadsResponse {
  leads: OwnerLeadItem[];
  summary: OwnerLeadsSummary;
  properties: OwnerPropertyOption[];
}

export interface OwnerProfileData {
  id: string;
  email: string;
  name: string;
  phone: string;
  role: string;
  isVerified: boolean;
  preferredLanguage: "ID" | "KOR" | "ENG" | null;
  authProvider: string;
  hasPassword: boolean;
  hasKakao: boolean;
  joinedAt: string | null;
  propertyCount: number;
  subscription: {
    packageName: string;
    quotaTotal: number;
    quotaUsed: number;
    endDate: string;
  } | null;
}

export const LEAD_STATUS_META: Record<
  OwnerLeadStatus,
  { label: string; badgeClass: string }
> = {
  UNREAD: {
    label: "Belum Dibalas",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  REPLIED: {
    label: "Sudah Dibalas",
    badgeClass: "bg-blue-50 text-[#3D77EE] border-blue-200",
  },
  SCHEDULED: {
    label: "Dijadwalkan",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
  DONE: {
    label: "Selesai",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
};

export const LEAD_TYPE_LABELS: Record<OwnerLeadType, string> = {
  WHATSAPP_CLICK: "Klik WhatsApp",
  INQUIRY: "Pertanyaan / Telepon",
  VISIT_SCHEDULE: "Jadwal Survei",
};

export const OWNER_COUNTS_EVENT = "tapak:owner-counts-updated";

export function notifyOwnerCountsUpdated(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(OWNER_COUNTS_EVENT));
  }
}

export function buildOwnerWhatsAppReplyUrl(
  phone: string,
  senderName: string,
  propertyTitle: string,
  customNote?: string
): string {
  const digits = phone.replace(/\D/g, "");
  const normalized = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  const text =
    customNote ||
    `Halo ${senderName}, terima kasih telah menghubungi kami di Tapak terkait unit "${propertyTitle}". Ada yang bisa kami bantu lebih lanjut?`;
  return formatWhatsAppUrl(normalized, text);
}

export function formatIndonesianDateTime(iso: string | null): string {
  if (!iso) return "Belum ditentukan";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "Belum ditentukan";
  return dt.toLocaleDateString("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

async function parseApiJson<T>(res: Response, fallbackError: string): Promise<T> {
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json?.success) {
    throw new Error(json?.error || fallbackError);
  }
  return json.data as T;
}

export async function fetchOwnerLeads(params?: {
  type?: string;
  status?: string;
  q?: string;
}): Promise<OwnerLeadsResponse> {
  const query = new URLSearchParams();
  if (params?.type && params.type !== "ALL") query.set("type", params.type);
  if (params?.status && params.status !== "ALL") query.set("status", params.status);
  if (params?.q?.trim()) query.set("q", params.q.trim());

  const qs = query.toString() ? `?${query.toString()}` : "";
  const res = await fetch(`/api/owner/leads${qs}`, { credentials: "include" });
  return parseApiJson<OwnerLeadsResponse>(res, "Gagal memuat data pesan dan prospek.");
}

export async function updateOwnerLeadStatus(
  leadId: string,
  payload: { status: OwnerLeadStatus; visit_date?: string | null }
): Promise<{ lead: OwnerLeadItem }> {
  const res = await fetch(`/api/owner/leads/${encodeURIComponent(leadId)}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });
  const data = await parseApiJson<{ lead: OwnerLeadItem }>(
    res,
    "Gagal memperbarui status prospek."
  );
  notifyOwnerCountsUpdated();
  return data;
}

export async function createOwnerVisit(payload: {
  listing_id: string;
  sender_name: string;
  sender_phone?: string;
  visit_date: string;
  message?: string;
}): Promise<{ lead: OwnerLeadItem }> {
  const res = await fetch("/api/owner/visits", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });
  const data = await parseApiJson<{ lead: OwnerLeadItem }>(
    res,
    "Gagal membuat jadwal kunjungan baru."
  );
  notifyOwnerCountsUpdated();
  return data;
}

export async function fetchOwnerProfile(): Promise<OwnerProfileData> {
  const res = await fetch("/api/owner/profile", { credentials: "include" });
  return parseApiJson<OwnerProfileData>(res, "Gagal memuat profil akun.");
}

export async function updateOwnerProfile(payload: {
  name: string;
  phone: string;
  preferredLanguage?: "ID" | "KOR" | "ENG" | null;
}): Promise<OwnerProfileData> {
  const res = await fetch("/api/owner/profile", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });
  return parseApiJson<OwnerProfileData>(res, "Gagal menyimpan perubahan profil.");
}

export async function updateOwnerPassword(payload: {
  currentPassword?: string;
  newPassword: string;
}): Promise<{ hasPassword: boolean }> {
  const res = await fetch("/api/owner/profile/password", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });
  return parseApiJson<{ hasPassword: boolean }>(res, "Gagal memperbarui kata sandi.");
}
