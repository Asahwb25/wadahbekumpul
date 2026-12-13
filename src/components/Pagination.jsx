import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ page, pageCount, total, pageSize, itemLabel, onPageChange }) {
  if (pageCount <= 1 || total === 0) return null;

  const firstItem = (page - 1) * pageSize + 1;
  const lastItem = Math.min(page * pageSize, total);

  return (
    <nav aria-label="Navigasi halaman" className="mt-4 mb-23 flex flex-col gap-3 border-t border-gray-100 pt-3 sm:flex-row sm:items-center sm:justify-between lg:mb-0">
      <p className="text-[13px] text-gray-500">
        Menampilkan {firstItem}–{lastItem} dari {total} {itemLabel}
      </p>
      <div className="flex items-center justify-between gap-3 sm:justify-end">
        <button
          type="button"
          aria-label="Halaman sebelumnya"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page === 1}
          className="inline-flex min-h-10 min-w-10 items-center justify-center gap-1 rounded-xl border-2 border-brand-maroon px-3 py-2 text-[13px] font-bold text-brand-maroon transition-colors hover:bg-gray-50 active:bg-brand-maroon/10 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft size={16} /> <span className="hidden sm:inline">Sebelumnya</span>
        </button>
        <span aria-current="page" className="whitespace-nowrap text-[13px] font-bold text-brand-maroon">
          Halaman {page} dari {pageCount}
        </span>
        <button
          type="button"
          aria-label="Halaman berikutnya"
          onClick={() => onPageChange(Math.min(pageCount, page + 1))}
          disabled={page === pageCount}
          className="inline-flex min-h-10 min-w-10 items-center justify-center gap-1 rounded-xl border-2 border-brand-maroon px-3 py-2 text-[13px] font-bold text-brand-maroon transition-colors hover:bg-gray-50 active:bg-brand-maroon/10 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span className="hidden sm:inline">Berikutnya</span> <ChevronRight size={16} />
        </button>
      </div>
    </nav>
  );
}
