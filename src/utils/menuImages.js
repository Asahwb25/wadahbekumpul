import { useCallback, useEffect, useState } from 'react';
import { api } from './api';

const BASE_URL = import.meta.env.VITE_API_URL;

export function menuImageUrl(menuId, version) {
  return `${BASE_URL}/menu-images/${menuId}${version ? `?v=${version}` : ''}`;
}

// Daftar menu yang punya gambar beserta versinya. Versi dipakai di alamat gambar
// supaya browser memuat ulang hanya ketika gambarnya diganti.
export function useMenuImages() {
  const [versions, setVersions] = useState(() => new Map());

  const reload = useCallback(async () => {
    try {
      const rows = await api('/menu-images');
      setVersions(new Map(rows.map((row) => [row.menu_id, row.version])));
    } catch {
      /* gambar hanya pelengkap: tanpa daftar, kartu memakai ikon bawaan */
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const imageUrl = useCallback(
    (menuId) => (versions.has(menuId) ? menuImageUrl(menuId, versions.get(menuId)) : null),
    [versions]
  );

  return { imageUrl, reload };
}

// Memperkecil gambar di browser (lebar maksimal 800 px, JPEG) sebelum diunggah
export async function fileToResizedDataUrl(file, { maxWidth = 800, quality = 0.82 } = {}) {
  if (!file.type.startsWith('image/')) throw new Error('File harus berupa gambar (JPG, PNG, atau WebP).');
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('Gambar tidak bisa dibaca. Coba file lain.');
  }
  const scale = Math.min(1, maxWidth / bitmap.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d');
  context.fillStyle = '#ffffff'; // PNG transparan jadi latar putih, bukan hitam
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  return canvas.toDataURL('image/jpeg', quality);
}

export const saveMenuImage = (menuId, dataUrl) =>
  api(`/menu-images/${menuId}`, { method: 'PUT', body: { image: dataUrl } });

export const deleteMenuImage = (menuId) => api(`/menu-images/${menuId}`, { method: 'DELETE' });

// change: { dataUrl } untuk mengganti, atau { remove: true } untuk menghapus
export async function applyImageChange(menuId, change) {
  if (!change) return;
  if (change.dataUrl) await saveMenuImage(menuId, change.dataUrl);
  else if (change.remove) {
    try {
      await deleteMenuImage(menuId);
    } catch (err) {
      if (err.status !== 404) throw err; // sudah tidak ada: tidak masalah
    }
  }
}
