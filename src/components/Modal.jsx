import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({ title, description, onClose, children, maxWidth = 'max-w-lg' }) {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-brand-maroon/60 backdrop-blur-sm md:items-center md:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className={`my-0 max-h-[90dvh] w-full overflow-y-auto rounded-t-3xl border-2 border-b-0 border-brand-maroon bg-brand-cream p-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] shadow-[4px_0px_0px_#3E1A2B] md:my-auto md:max-h-[90vh] md:rounded-3xl md:border-b-2 md:p-6 md:shadow-[6px_6px_0px_#3E1A2B] ${maxWidth}`}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 id="modal-title" className="font-display text-xl font-extrabold text-brand-maroon">{title}</h2>
            {description && <p className="mt-1 text-sm text-gray-500">{description}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Tutup dialog" className="flex h-10 w-10 items-center justify-center rounded-lg text-brand-maroon hover:bg-brand-maroon/10 active:bg-brand-maroon/10">
            <X size={20} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
