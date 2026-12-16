import React, { useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import MenuImage from './MenuImage';
import { fileToResizedDataUrl, useMenuImages } from '../utils/menuImages';

// Isian foto menu. Tidak mengunggah sendiri: perubahan dilaporkan lewat onChange,
// lalu halaman induk mengunggahnya setelah menu tersimpan.
// onChange: null (tidak berubah) | { dataUrl } (ganti) | { remove: true } (hapus)
export default function MenuImageField({ menuId, onChange }) {
  const { imageUrl } = useMenuImages();
  const [preview, setPreview] = useState(null);
  const [removed, setRemoved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const existing = menuId && !removed ? imageUrl(Number(menuId)) : null;
  const shown = preview || existing;

  const pickFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const dataUrl = await fileToResizedDataUrl(file);
      setPreview(dataUrl);
      setRemoved(false);
      onChange({ dataUrl });
    } catch (err) {
      setError(err.message || 'Gambar tidak bisa dibaca.');
    } finally {
      setBusy(false);
    }
  };

  const removeImage = () => {
    setPreview(null);
    setRemoved(true);
    onChange(menuId ? { remove: true } : null);
  };

  return (
    <div>
      <p className="mb-2 block text-[10px] font-bold uppercase tracking-wide text-gray-500">Foto menu (opsional)</p>
      <div className="flex flex-wrap items-center gap-4">
        <MenuImage src={shown} name="Pratinjau foto menu" className="w-48" />
        <div className="space-y-2">
          <label className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border-2 border-brand-maroon bg-white px-4 py-2 text-sm font-bold text-brand-maroon hover:bg-gray-50 ${busy ? 'pointer-events-none opacity-60' : ''}`}>
            <ImagePlus size={16} /> {busy ? 'Memproses…' : shown ? 'Ganti foto' : 'Pilih foto'}
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pickFile} className="sr-only" />
          </label>
          {shown && (
            <button type="button" onClick={removeImage} className="flex items-center gap-1 text-xs font-bold text-gray-500 hover:text-red-600">
              <Trash2 size={13} /> Hapus foto
            </button>
          )}
          <p className="max-w-[16rem] text-[10px] leading-relaxed text-gray-500">
            Disarankan rasio 16:9 (mis. 1376×768). Foto otomatis diperkecil ke lebar 800 px sebelum diunggah.
          </p>
        </div>
      </div>
      {error && <p role="alert" className="mt-2 text-xs font-bold text-red-600">{error}</p>}
    </div>
  );
}
