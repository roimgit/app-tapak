import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { FileText, Plus, ExternalLink, Trash2, X } from "lucide-react";
import { ArticleItem } from "@/lib/articles-data";

export default function AdminArticlesPage() {
  const [articles, setArticles] = useState<ArticleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Panduan Sewa");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);

  const loadArticles = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/articles", { credentials: "include" });
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setArticles(json.data);
      }
    } catch {
      setArticles([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadArticles();
  }, [loadArticles]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/articles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ title, category, excerpt, content }),
      });
      const json = await res.json();
      if (json.success) {
        setIsModalOpen(false);
        setTitle("");
        setExcerpt("");
        setContent("");
        loadArticles();
      } else {
        alert(json.error || "Gagal menyimpan artikel.");
      }
    } catch {
      alert("Terjadi kesalahan saat menyimpan artikel.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, artTitle: string) => {
    if (!window.confirm(`Hapus artikel "${artTitle}"?`)) return;
    try {
      const res = await fetch(`/api/admin/articles/${encodeURIComponent(id)}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (res.ok) {
        setArticles((prev) => prev.filter((a) => a.id !== id));
      }
    } catch {
      alert("Gagal menghapus artikel.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-[8px] bg-blue-50 text-[#3D77EE]">
              <FileText className="w-5 h-5" />
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#111827]">
              Kelola Artikel &amp; Edukasi Properti
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-[#687280] mt-1">
            Publikasikan panduan hukum, ulasan wilayah, dan tips properti terverifikasi untuk pembaca Tapak.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/artikel"
            target="_blank"
            className="px-3.5 py-2 rounded-[10px] text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors inline-flex items-center gap-1.5"
          >
            <span>Halaman Artikel Publik</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-60" />
          </Link>
        </div>
      </div>

      <div className="bg-white rounded-[18px] border border-[#E2E8F0] shadow-2xs overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[#E2E8F0] flex items-center justify-between">
          <div>
            <h2 className="font-bold text-sm sm:text-base text-[#111827]">
              Daftar Artikel Terpublikasi
            </h2>
            <span className="text-xs text-slate-500">Total {articles.length} artikel aktif</span>
          </div>

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="px-3.5 py-2 rounded-[8px] text-xs font-bold text-white bg-[#3D77EE] hover:bg-[#2B55AB] transition-colors inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tulis Artikel Baru</span>
          </button>
        </div>

        {loading ? (
          <div className="p-10 text-center text-xs text-slate-400">Memuat artikel...</div>
        ) : articles.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            Belum ada artikel yang dipublikasikan.
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {articles.map((art) => (
              <div
                key={art.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/60 transition-colors"
              >
                <div className="space-y-1 max-w-2xl">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="px-2 py-0.5 rounded-[4px] font-semibold bg-blue-50 text-[#3D77EE] text-[10.5px]">
                      {art.category}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-500">{art.publishedAt}</span>
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-500">oleh {art.author.name}</span>
                  </div>
                  <Link
                    to={`/artikel/${art.slug}`}
                    target="_blank"
                    className="font-bold text-sm sm:text-base text-[#111827] hover:text-[#3D77EE] transition-colors block"
                  >
                    {art.title}
                  </Link>
                  <p className="text-xs text-slate-500 line-clamp-1">{art.excerpt}</p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Tayang
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDelete(art.id, art.title)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    title="Hapus artikel"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[20px] max-w-lg w-full p-6 border border-slate-200 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-bold text-base text-[#111827]">Tulis Artikel Baru</h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Judul artikel..."
                className="w-full px-3.5 py-2 rounded-[10px] border border-slate-200 text-xs"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2 rounded-[10px] border border-slate-200 text-xs"
              >
                <option value="Panduan Sewa">Panduan Sewa</option>
                <option value="Tips Finansial">Tips Finansial</option>
                <option value="Tren Properti">Tren Properti</option>
                <option value="Legalitas & Biaya">Legalitas &amp; Biaya</option>
              </select>
              <textarea
                rows={2}
                required
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="Ringkasan singkat artikel..."
                className="w-full px-3.5 py-2 rounded-[10px] border border-slate-200 text-xs"
              />
              <textarea
                rows={5}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Konten artikel (mendukung format HTML)..."
                className="w-full px-3.5 py-2 rounded-[10px] border border-slate-200 text-xs"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-[10px] text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-[10px] text-xs font-bold text-white bg-[#3D77EE] hover:bg-[#2B55AB] cursor-pointer disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Publikasikan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
