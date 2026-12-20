import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import Modal from '../../components/Modal';
import MobileDataCard from '../../components/MobileDataCard';
import PageHeader from '../../components/PageHeader';
import Pagination from '../../components/Pagination';
import MoneyInput from '../../components/MoneyInput';
import NumberInput from '../../components/NumberInput';
import { api } from '../../utils/api';
import usePagination from '../../hooks/usePagination';
import { checkPrice, checkText, stripEmoji } from '../../utils/validation';

const units = [
  { value: 'gram', label: 'gram (g)' },
  { value: 'ml', label: 'mililiter (ml)' },
  { value: 'pcs', label: 'pcs' },
];
const emptyForm = { name: '', unit: 'gram', purchase_price: '', pack_size: '' };
const PRICE_MIN = 100;
const PACK_MAX = 10_000_000;
const SEARCH_MAX = 100;
const money = (value) => `Rp${Math.round(Number(value) || 0).toLocaleString('id-ID')}`;
// Rapikan spasi ganda/berlebih sebelum divalidasi dan dikirim
const normalizeName = (value) => value.replace(/\s+/g, ' ').trim();

export default function AdminDaftarBahan() {
  const [ingredients, setIngredients] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingIngredient, setDeletingIngredient] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [modalError, setModalError] = useState('');

  const loadIngredients = async () => {
    try {
      setIngredients(await api('/ingredients'));
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api('/ingredients')
      .then(setIngredients)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const visibleIngredients = ingredients.filter((item) =>
    item.name.toLowerCase().includes(search.trim().toLowerCase())
  );
  const pagination = usePagination(visibleIngredients);
  const pageIngredients = pagination.items;

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFormError('');
  };

  const startEdit = (item) => {
    setEditing(item.id);
    setForm({
      name: item.name,
      unit: item.unit,
      purchase_price: item.purchase_price == null ? '' : String(Number(item.purchase_price)),
      pack_size: item.pack_size == null ? '' : String(Number(item.pack_size)),
    });
    setMessage('');
    setError('');
    setFormError('');
  };

  const resetForm = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormError('');
  };

  // Mengembalikan pesan masalah pertama, atau '' kalau semua isian valid
  const validateForm = () => {
    const name = normalizeName(form.name);
    const nameProblem = checkText(name, { label: 'Nama bahan', min: 2, max: 100, requireAlnum: true });
    if (nameProblem) return nameProblem;

    const duplicate = ingredients.some((item) =>
      item.id !== editing && normalizeName(item.name).toLowerCase() === name.toLowerCase());
    if (duplicate) return 'Nama bahan sudah terdaftar.';

    if (!units.some((unit) => unit.value === form.unit)) return 'Pilih satuan yang tersedia.';

    const priceProblem = checkPrice(form.purchase_price, { label: 'Harga per kemasan', min: PRICE_MIN });
    if (priceProblem) return priceProblem;

    const pack = Number(form.pack_size);
    if (form.pack_size === '' || !Number.isFinite(pack) || pack <= 0) return 'Total isi per kemasan harus lebih dari 0.';
    if (pack > PACK_MAX) return `Total isi per kemasan maksimal ${PACK_MAX.toLocaleString('id-ID')}.`;
    if (form.unit === 'pcs' && !Number.isInteger(pack)) return 'Satuan pcs harus berupa bilangan bulat.';
    return '';
  };

  const saveIngredient = async (event) => {
    event.preventDefault();
    if (saving) return;
    setError('');
    setMessage('');
    const problem = validateForm();
    if (problem) {
      setFormError(problem);
      return;
    }
    setFormError('');
    const body = {
      name: normalizeName(form.name),
      purchase_price: Number(form.purchase_price),
      pack_size: Number(form.pack_size),
    };
    if (!editing) body.unit = form.unit;
    setSaving(true);
    try {
      await api(editing ? `/ingredients/${editing}` : '/ingredients', {
        method: editing ? 'PATCH' : 'POST',
        body,
      });
      if (!await loadIngredients()) return;
      resetForm();
      setMessage(editing ? 'Bahan berhasil diperbarui.' : 'Bahan berhasil ditambahkan.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const askRemove = (item) => {
    setModalError('');
    setDeletingIngredient(item);
  };

  const closeRemove = () => {
    if (deleting) return;
    setDeletingIngredient(null);
    setModalError('');
  };

  const confirmRemove = async () => {
    if (!deletingIngredient || deleting) return;
    const item = deletingIngredient;
    setDeleting(true);
    setModalError('');
    setError('');
    setMessage('');
    try {
      await api(`/ingredients/${item.id}`, { method: 'PATCH', body: { is_active: false } });
      setDeletingIngredient(null);
      if (!await loadIngredients()) return;
      if (editing === item.id) resetForm();
      setMessage(`${item.name} berhasil dinonaktifkan.`);
    } catch (err) {
      setModalError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl p-3 md:p-8">
      <PageHeader title="Daftar bahan" subtitle="Kelola bahan baku dan kemasan beserta harga dan isi per kemasan." />

      <div className="grid grid-cols-1 gap-3 md:gap-6 lg:grid-cols-3">
        <form onSubmit={saveIngredient} className="h-fit rounded-2xl border-2 border-brand-maroon bg-white p-3 shadow-[3px_3px_0px_#3E1A2B] md:rounded-3xl md:p-6 md:shadow-[4px_4px_0px_#3E1A2B] lg:col-span-1">
          <h2 className="mb-4 font-display text-base font-bold text-brand-maroon md:mb-5 md:text-xl">{editing ? 'Edit bahan' : 'Tambah bahan'}</h2>
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Nama bahan</label>
          <input required minLength="2" maxLength="100" value={form.name} onChange={(event) => updateField('name', stripEmoji(event.target.value))} placeholder="Contoh: Susu UHT" className="mb-4 min-h-11 w-full rounded-xl border-2 border-brand-maroon px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange md:px-4 md:py-3" />

          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Satuan isi kemasan</label>
          <select required disabled={Boolean(editing)} value={form.unit} onChange={(event) => updateField('unit', event.target.value)} className="mb-4 min-h-11 w-full rounded-xl border-2 border-brand-maroon px-3 py-2.5 text-sm disabled:bg-gray-100 md:px-4 md:py-3">
            {units.map((unit) => <option key={unit.value} value={unit.value}>{unit.label}</option>)}
          </select>

          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Harga per kemasan (Rp)</label>
          <MoneyInput required maxDigits={9} value={form.purchase_price} onChange={(value) => updateField('purchase_price', value === '' ? '' : String(value))} placeholder="Contoh: 19.000" className="mb-4 min-h-11 w-full rounded-xl border-2 border-brand-maroon px-3 py-2.5 font-mono text-sm md:px-4 md:py-3" />

          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Total isi per kemasan</label>
          <NumberInput required decimals={form.unit === 'pcs' ? 0 : 3} maxIntDigits={8} value={form.pack_size} onChange={(value) => updateField('pack_size', value)} placeholder="Contoh: 1.000" className="mb-5 min-h-11 w-full rounded-xl border-2 border-brand-maroon px-3 py-2.5 font-mono text-sm md:px-4 md:py-3" />

          {formError && <p role="alert" className="mb-3 text-sm font-bold text-red-700">{formError}</p>}
          {error && <p role="alert" className="mb-3 text-sm text-red-700">{error}</p>}
          {message && <p role="status" className="mb-3 text-sm text-green-700">{message}</p>}
          <div className="flex gap-2">
            {editing && <button type="button" onClick={resetForm} className="flex-1 border-2 border-brand-maroon rounded-xl py-3 font-bold text-brand-maroon">Batal</button>}
            <button
              type="submit"
              disabled={saving}
              className={`${editing ? 'flex-[1.4] text-sm' : 'flex-1'} min-h-11 min-w-0 rounded-xl border-2 border-brand-maroon bg-brand-orange px-2 py-2.5 font-bold text-white shadow-[2px_2px_0px_#3E1A2B] flex items-center justify-center gap-2 whitespace-nowrap active:translate-y-0.5 disabled:opacity-50`}
            >
              {!editing && <Plus size={18} />} {saving ? 'Menyimpan...' : editing ? 'Simpan perubahan' : 'Tambah bahan'}
            </button>
          </div>
        </form>

        <section className="rounded-2xl border-2 border-brand-maroon bg-white p-3 shadow-[3px_3px_0px_#3E1A2B] md:rounded-3xl md:p-6 md:shadow-[4px_4px_0px_#3E1A2B] lg:col-span-2">
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div><h2 className="font-display text-base font-bold text-brand-maroon md:text-xl">Bahan terdaftar</h2><p className="mt-1 text-xs text-gray-500">{ingredients.length} bahan aktif</p></div>
            <label className="flex items-center gap-2 border-2 border-brand-maroon rounded-xl px-3 py-1.5"><Search size={16} className="text-gray-400" /><input maxLength={SEARCH_MAX} value={search} onChange={(event) => { setSearch(stripEmoji(event.target.value)); pagination.reset(); }} placeholder="Cari bahan..." className="w-full text-sm outline-none sm:w-44" /></label>
          </div>
            <div className="hidden overflow-x-auto lg:block">
            <table className="w-full min-w-[650px] text-left">
              <thead><tr className="border-b border-gray-200 text-[10px] uppercase tracking-wide text-gray-500"><th className="pb-3">Nama bahan</th><th className="pb-3">Harga / kemasan</th><th className="pb-3">Isi kemasan</th><th className="pb-3">Biaya / satuan</th><th className="pb-3 text-right">Aksi</th></tr></thead>
              <tbody>
                {pageIngredients.map((item) => (
                  <tr key={item.id} className="border-b border-gray-100 last:border-0">
                    <td className="py-4 pr-3"><p className="font-bold text-sm text-brand-maroon">{item.name}</p><p className="text-xs text-gray-500">{item.unit}</p></td>
                    <td className="py-4 font-mono text-sm text-brand-maroon">{item.purchase_price == null ? 'Belum diisi' : money(item.purchase_price)}</td>
                    <td className="py-4 font-mono text-sm text-brand-maroon">{item.pack_size == null ? 'Belum diisi' : `${Number(item.pack_size).toLocaleString('id-ID')} ${item.unit}`}</td>
                    <td className="py-4 font-mono text-sm text-brand-maroon">{item.unit_price == null ? '-' : `${money(item.unit_price)} / ${item.unit}`}</td>
                    <td className="py-4"><div className="flex justify-end gap-1">
                      <button type="button" onClick={() => startEdit(item)} aria-label={`Edit ${item.name}`} className="rounded-lg p-2 text-gray-500 hover:bg-[#FCEAE8] hover:text-brand-orange"><Pencil size={16} /></button>
                      <button type="button" onClick={() => askRemove(item)} aria-label={`Hapus ${item.name}`} className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!loading && !visibleIngredients.length && <p className="py-8 text-center text-sm text-gray-500">{search ? 'Bahan tidak ditemukan.' : 'Belum ada bahan. Tambahkan bahan atau catat pembelian melalui Pengeluaran.'}</p>}
            {loading && <p className="py-8 text-center text-sm text-gray-500">Memuat daftar bahan...</p>}
            {error && !ingredients.length && <p role="alert" className="py-3 text-center text-sm text-red-700">{error}</p>}
          </div>
          <div className="space-y-3 lg:hidden">
            {pageIngredients.map((item) => (
              <MobileDataCard key={item.id}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="break-words text-[13px] font-bold text-brand-maroon">{item.name}</h3>
                    <p className="text-[11px] text-gray-500">{item.unit}</p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button type="button" onClick={() => startEdit(item)} aria-label={`Edit ${item.name}`} className="flex h-10 w-10 items-center justify-center rounded-lg text-gray-500 active:bg-[#FCEAE8]"><Pencil size={16} /></button>
                    <button type="button" onClick={() => askRemove(item)} aria-label={`Hapus ${item.name}`} className="flex h-10 w-10 items-center justify-center rounded-lg text-gray-500 active:bg-red-50"><Trash2 size={16} /></button>
                  </div>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                  <p><span className="block text-[10px] text-gray-500">Harga / kemasan</span><strong>{item.purchase_price == null ? 'Belum diisi' : money(item.purchase_price)}</strong></p>
                  <p><span className="block text-[10px] text-gray-500">Isi kemasan</span><strong>{item.pack_size == null ? 'Belum diisi' : `${Number(item.pack_size).toLocaleString('id-ID')} ${item.unit}`}</strong></p>
                  <p className="col-span-2"><span className="block text-[10px] text-gray-500">Biaya / satuan</span><strong>{item.unit_price == null ? '-' : `${money(item.unit_price)} / ${item.unit}`}</strong></p>
                </div>
              </MobileDataCard>
            ))}
            {!loading && !visibleIngredients.length && <p className="py-6 text-center text-sm text-gray-500">{search ? 'Bahan tidak ditemukan.' : 'Belum ada bahan. Tambahkan bahan atau catat pembelian melalui Pengeluaran.'}</p>}
            {loading && <p className="py-6 text-center text-sm text-gray-500">Memuat daftar bahan...</p>}
            {error && !ingredients.length && <p role="alert" className="py-3 text-center text-sm text-red-700">{error}</p>}
          </div>
          <Pagination {...pagination} itemLabel="bahan" />
        </section>
      </div>

      {deletingIngredient && (
        <Modal
          title="Nonaktifkan bahan?"
          description={`${deletingIngredient.name} tidak akan muncul lagi saat membuat resep.`}
          onClose={closeRemove}
        >
          {modalError && <p role="alert" className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">{modalError}</p>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={closeRemove} disabled={deleting} className="rounded-xl border-2 border-brand-maroon bg-white px-4 py-2.5 text-sm font-bold text-brand-maroon disabled:opacity-50">Batal</button>
            <button type="button" disabled={deleting} onClick={confirmRemove} className="rounded-xl border-2 border-red-700 bg-red-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{deleting ? 'Menonaktifkan...' : 'Nonaktifkan bahan'}</button>
          </div>
        </Modal>
      )}
    </div>
  );
}