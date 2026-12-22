import { Link } from "react-router-dom";
import { Home, ArrowLeft } from "lucide-react";

export default function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4 py-16">
      <div className="w-16 h-16 rounded-full bg-blue-50 text-[#3D77EE] flex items-center justify-center font-black text-2xl mb-4 border border-blue-100">
        404
      </div>
      <h1 className="text-2xl sm:text-3xl font-bold text-[#111827]">Halaman Tidak Ditemukan</h1>
      <p className="text-sm text-[#687280] mt-2 max-w-md">
        Halaman yang Anda cari mungkin telah dipindahkan, dihapus, atau alamat URL yang Anda masukkan salah.
      </p>
      <div className="flex items-center gap-3 mt-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#3D77EE] hover:bg-[#2B55AB] text-white text-xs font-bold rounded-[6px] shadow-sm transition-colors"
        >
          <Home className="w-4 h-4" />
          <span>Kembali ke Beranda</span>
        </Link>
        <Link
          to="/explore"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 hover:border-[#3D77EE] text-[#111827] text-xs font-bold rounded-[6px] shadow-2xs transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Jelajah Properti</span>
        </Link>
      </div>
    </div>
  );
}
