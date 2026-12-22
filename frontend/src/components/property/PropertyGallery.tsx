import TapakImage from "@/components/ui/TapakImage";

interface PropertyGalleryProps {
  images: string[];
  title: string;
}

export default function PropertyGallery({ images, title }: PropertyGalleryProps) {
  const defaultImage =
    "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80";

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 mb-10">
      <div className="md:col-span-2 relative aspect-[16/10] rounded-[8px] overflow-hidden bg-slate-200 shadow-sm border border-slate-200/80">
        <TapakImage
          src={images[0] || defaultImage}
          alt={title}
          fill
          className="object-cover hover:scale-105 transition-transform duration-700 ease-out"
        />
        <a
          href="#tour-360-section"
          className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#111827]/85 hover:bg-[#3D77EE] text-white text-xs font-bold border border-white/20 shadow-md backdrop-blur-xs transition-all hover:scale-102"
        >
          <span className="w-2 h-2 rounded-full bg-[#3D77EE] animate-ping" />
          <span>Tur 360° Interior</span>
        </a>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-1 gap-3 sm:gap-4">
        <div className="relative aspect-[16/10] rounded-[8px] overflow-hidden bg-slate-200 shadow-sm border border-slate-200/80">
          <TapakImage
            src={images[1] || images[0] || defaultImage}
            alt={`${title} - Sudut Ruang`}
            fill
            className="object-cover hover:scale-105 transition-transform duration-700 ease-out"
          />
        </div>
        <div className="relative aspect-[16/10] rounded-[8px] overflow-hidden bg-slate-200 shadow-sm border border-slate-200/80">
          <TapakImage
            src={images[2] || images[0] || defaultImage}
            alt={`${title} - Detail Unit`}
            fill
            className="object-cover hover:scale-105 transition-transform duration-700 ease-out"
          />
        </div>
      </div>
    </div>
  );
}
