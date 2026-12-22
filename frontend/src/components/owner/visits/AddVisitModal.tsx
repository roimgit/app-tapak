import { useState } from "react";
import { X, Calendar } from "lucide-react";
import type { OwnerPropertyOption } from "@/lib/owner-api";

interface AddVisitModalProps {
  isOpen: boolean;
  properties: OwnerPropertyOption[];
  onClose: () => void;
  onSubmit: (payload: {
    listing_id: string;
    sender_name: string;
    sender_phone: string;
    visit_date: string;
    message: string;
  }) => Promise<void>;
}

export default function AddVisitModal({
  isOpen,
  properties,
  onClose,
  onSubmit,
}: AddVisitModalProps) {
  const [listingId, setListingId] = useState(properties[0]?.id || "");
  const [senderName, setSenderName] = useState("");
  const [senderPhone, setSenderPhone] = useState("");
  const [visitDate, setVisitDate] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const selectedListingId = listingId || properties[0]?.id || "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedListingId || !senderName.trim() || !visitDate) {
      setErrorMsg("Unit properti, nama calon pengunjung, dan waktu kunjungan wajib diisi.");
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onSubmit({
        listing_id: selectedListingId,
        sender_name: senderName.trim(),
        sender_phone: senderPhone.trim(),
        visit_date: new Date(visitDate).toISOString(),
        message: message.trim(),
      });
      setSenderName("");
      setSenderPhone("");
      setVisitDate("");
      setMessage("");
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal menyimpan jadwal kunjungan.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-900/50" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-white rounded-[24px] border border-[#E2E8F0] p-6 z-10 space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-[10px] bg-[#3D77EE] text-white flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#111827]">Tambah Jadwal Kunjungan</h2>
              <p className="text-xs text-[#687280]">Catat janji temu survei lokasi bersama calon penyewa/pembeli.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
            aria-label="Tutup modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-[10px] bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="text-xs font-bold text-[#111827] block mb-1.5">Unit Properti</label>
            <select
              value={selectedListingId}
              onChange={(e) => setListingId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#E2E8F0] text-xs text-[#111827] bg-white outline-none focus:border-[#3D77EE]"
              required
            >
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} — {p.district}, {p.city}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-[#111827] block mb-1.5">Nama Pengunjung</label>
              <input
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="Contoh: Budi Santoso"
                className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#E2E8F0] text-xs text-[#111827] outline-none focus:border-[#3D77EE]"
                required
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#111827] block mb-1.5">Nomor WhatsApp</label>
              <input
                type="tel"
                value={senderPhone}
                onChange={(e) => setSenderPhone(e.target.value)}
                placeholder="081234567890"
                className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#E2E8F0] text-xs text-[#111827] outline-none focus:border-[#3D77EE]"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-[#111827] block mb-1.5">Tanggal &amp; Jam Survei</label>
            <input
              type="datetime-local"
              value={visitDate}
              onChange={(e) => setVisitDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#E2E8F0] text-xs text-[#111827] outline-none focus:border-[#3D77EE]"
              required
            />
          </div>

          <div>
            <label className="text-xs font-bold text-[#111827] block mb-1.5">Catatan Tambahan</label>
            <textarea
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Catatan pertemuan atau permintaan khusus pengunjung..."
              className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#E2E8F0] text-xs text-[#111827] outline-none focus:border-[#3D77EE]"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-[10px] border border-[#E2E8F0] text-xs font-bold text-[#687280] hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting || properties.length === 0}
              className="px-5 py-2.5 rounded-[10px] bg-[#3D77EE] hover:bg-[#2B55AB] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {submitting ? "Menyimpan..." : "Simpan Jadwal"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
