import React, { useState } from "react";
import { ImageOff } from "lucide-react";

interface TapakImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, "src"> {
  src?: string | null;
  alt: string;
  fill?: boolean;
  fallbackSrc?: string;
  className?: string;
  sizes?: string;
}

export default function TapakImage({
  src,
  alt,
  fill = false,
  fallbackSrc,
  className = "",
  ...props
}: TapakImageProps) {
  const [error, setError] = useState(false);

  const finalSrc = error || !src ? fallbackSrc || "" : src;

  if (!finalSrc || error) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-slate-100 text-slate-400 select-none ${
          fill ? "absolute inset-0 w-full h-full" : "w-full h-48"
        } ${className}`}
      >
        <ImageOff className="w-6 h-6 mb-1 text-slate-300" />
        <span className="text-[11px] font-medium text-slate-400">Gambar Tidak Tersedia</span>
      </div>
    );
  }

  return (
    <img
      src={finalSrc}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setError(true)}
      className={`${fill ? "absolute inset-0 w-full h-full object-cover" : ""} ${className}`}
      {...props}
    />
  );
}
