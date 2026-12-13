import React from 'react';
import { Calendar } from 'lucide-react';
import CurrentDate from './CurrentDate';

export default function PageHeader({ title, subtitle }) {
  return (
    <div className="mb-5 flex flex-col gap-3 md:mb-8 md:flex-row md:items-center md:justify-between md:gap-4">
      <div>
        <h1 className="font-display text-xl font-extrabold text-brand-maroon md:text-3xl">{title}</h1>
        {subtitle && (
          <p className="mt-1 text-[13px] leading-relaxed text-gray-500 md:text-base">{subtitle}</p>
        )}
      </div>
      
      {/* Tombol Tanggal */}
      <div className="flex w-fit shrink-0 items-center gap-2 rounded-xl border-2 border-brand-maroon bg-white px-3 py-1.5 md:py-2">
        <Calendar size={16} className="text-brand-maroon" />
        <CurrentDate className="whitespace-nowrap text-[13px] font-bold text-brand-maroon md:text-sm" />
      </div>
    </div>
  );
}