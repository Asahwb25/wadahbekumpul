import React, { useState } from 'react';
import { Coffee } from 'lucide-react';

// Gambar menu rasio 16:9. Lebar diatur lewat className oleh pemakai.
// Tanpa gambar, atau bila gagal dimuat, tampil ikon cangkir.
export default function MenuImage({ src, name, className = '' }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const showImage = Boolean(src) && failedSrc !== src;

  return (
    <span className={`flex aspect-video items-center justify-center overflow-hidden rounded-xl border-2 border-brand-maroon bg-[#EBDCA4] ${className}`}>
      {showImage ? (
        <img
          src={src}
          alt={name}
          loading="lazy"
          decoding="async"
          onError={() => setFailedSrc(src)}
          className="h-full w-full object-cover"
        />
      ) : (
        <Coffee size={24} className="text-brand-maroon opacity-60" aria-hidden="true" />
      )}
    </span>
  );
}
