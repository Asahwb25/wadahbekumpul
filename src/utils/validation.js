const EMOJI = /[\p{Extended_Pictographic}\uFE0F\u200D\u20E3]/u;
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const HAS_ALNUM = /[\p{L}\p{N}]/u;

export const stripEmoji = (text) =>
  String(text ?? '').replace(/[\p{Extended_Pictographic}\uFE0F\u200D\u20E3]/gu, '');

export function checkText(
  value,
  { label, min = 2, max = 100, multiline = false, requireAlnum = true } = {}
) {
  const text = String(value ?? '').trim();
  if (!text) return `${label} wajib diisi.`;
  if (text.length < min) return `${label} minimal ${min} karakter.`;
  if (text.length > max) return `${label} maksimal ${max} karakter.`;
  if (requireAlnum && !HAS_ALNUM.test(text)) return `${label} tidak valid.`;
  if (EMOJI.test(text)) return `${label} tidak boleh berisi emoji atau simbol gambar.`;
  if (CONTROL.test(multiline ? text.replace(/[\n\r\t]/g, '') : text)) {
    return `${label} mengandung karakter yang tidak diizinkan.`;
  }
  return '';
}

export function checkPrice(value, { label = 'Harga jual', min = 500, max = 1000000 } = {}) {
  const number = Number(value);
  if (value === '' || value === null || value === undefined || !Number.isFinite(number)) {
    return `${label} harus berupa angka.`;
  }
  if (!Number.isInteger(number)) return `${label} harus bilangan bulat tanpa koma.`;
  if (number < min) return `${label} minimal Rp${min.toLocaleString('id-ID')}.`;
  if (number > max) return `${label} maksimal Rp${max.toLocaleString('id-ID')}.`;
  return '';
}