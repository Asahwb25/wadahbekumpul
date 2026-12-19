import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Search } from 'lucide-react';
import Modal from '../components/Modal';
import MoneyInput from '../components/MoneyInput';
import NumberInput from '../components/NumberInput';
import Pagination from '../components/Pagination';
import PageHeader from '../components/PageHeader';
import { api, getUser } from '../utils/api';
import { stripEmoji } from '../utils/validation';
import usePagination from '../hooks/usePagination';

const SEARCH_MAX = 100;
const MAX_PACKAGES = 100000;
const MAX_QUANTITY = 10_000_000;

const quantity = (value) => Number(value || 0).toLocaleString('id-ID', { maximumFractionDigits: 3 });
const trackedDate = (value) => new Date(value).toLocaleString('id-ID', {
  timeZone: 'Asia/Makassar',
  dateStyle: 'medium',
  timeStyle: 'short',
});

// Angka dari server (bisa berbentuk "1000.000") dirapikan jadi teks angka bersih untuk input
const numText = (value) => (value === null || value === undefined || value === '' ? '' : String(Number(value)));

// Mengembalikan pesan masalah pertama, atau '' kalau saldo awal valid
const validateOpening = ({ fullPackages, openPackRemaining, packSize, unit }) => {
  const full = Number(fullPackages);
  const remaining = Number(openPackRemaining);
  const size = Number(packSize);

  if (fullPackages === '' || !Number.isInteger(full) || full < 0) return 'Kemasan utuh harus bilangan bulat, minimal 0.';
  if (full > MAX_PACKAGES) return `Kemasan utuh maksimal ${MAX_PACKAGES.toLocaleString('id-ID')}.`;
  if (packSize === '' || !Number.isFinite(size) || size <= 0) return 'Isi per kemasan harus lebih dari 0.';
  if (size > MAX_QUANTITY) return `Isi per kemasan maksimal ${MAX_QUANTITY.toLocaleString('id-ID')}.`;
  if (openPackRemaining === '' || !Number.isFinite(remaining) || remaining < 0) return 'Isi sisa kemasan terbuka (boleh 0), tidak boleh negatif.';
  if (remaining >= size) return 'Sisa kemasan terbuka harus kurang dari isi satu kemasan.';
  if (unit === 'pcs' && (!Number.isInteger(size) || !Number.isInteger(remaining))) return 'Satuan pcs harus berupa bilangan bulat.';
  return '';
};

export default function Inventory() {
  const isAdmin = getUser()?.role === 'admin';
  const [items, setItems] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [fullPackages, setFullPackages] = useState('0');
  const [openPackRemaining, setOpenPackRemaining] = useState('0');
  const [packSize, setPackSize] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [message, setMessage] = useState('');
  const [resetError, setResetError] = useState('');
  const [pendingReset, setPendingReset] = useState(null);
  const [search, setSearch] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [ingredientSearch, setIngredientSearch] = useState('');
  const [ingredientOpen, setIngredientOpen] = useState(false);

  useEffect(() => {
    let active = true;
    api('/inventory')
      .then((rows) => {
        if (active) {
          setItems(rows);
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [reloadKey]);

  useEffect(() => {
    const refresh = () => setReloadKey((key) => key + 1);
    const interval = window.setInterval(refresh, 15000);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  const selectedItem = useMemo(
    () => items.find((item) => String(item.ingredient_id) === selectedId),
    [items, selectedId]
  );
  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items.filter((item) => item.name.toLowerCase().includes(query));
  }, [items, search]);
  const pagination = usePagination(filteredItems);
  const pageItems = pagination.items;
  const filteredIngredientOptions = useMemo(() => {
    const query = ingredientSearch.trim().toLowerCase();
    return query ? items.filter((item) => item.name.toLowerCase().includes(query)) : items;
  }, [items, ingredientSearch]);
  // pcs tidak boleh berdesimal; gram dan ml boleh
  const quantityDecimals = selectedItem?.unit === 'pcs' ? 0 : 3;

  const changeField = (setter, value) => {
    setter(value);
    setFormError('');
    setMessage('');
  };

  const selectIngredient = (id) => {
    setSelectedId(id);
    setIngredientSearch('');
    setIngredientOpen(false);
    const item = items.find((row) => String(row.ingredient_id) === id);
    if (!item) return;
    setFullPackages(numText(item.opening_stock?.full_packages ?? 0));
    setOpenPackRemaining(numText(item.opening_stock?.open_pack_remaining ?? 0));
    setPackSize(numText(item.opening_stock?.pack_size ?? item.current_pack_size ?? ''));
    setFormError('');
    setMessage('');
  };

  const persistOpeningStock = async (reset) => {
    setSaving(true);
    setError('');
    setMessage('');
    setResetError('');
    try {
      await api(`/inventory/${reset.ingredientId}/opening`, { method: 'PUT', body: reset.body });
      setPendingReset(null);
      setMessage(`Saldo awal ${reset.name} berhasil disimpan.`);
      setLoading(true);
      setReloadKey((key) => key + 1);
    } catch (err) {
      if (pendingReset) setResetError(err.message);
      else setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const saveOpeningStock = async (event) => {
    event.preventDefault();
    if (!selectedItem || saving) return;
    const problem = validateOpening({
      fullPackages,
      openPackRemaining,
      packSize,
      unit: selectedItem.unit,
    });
    if (problem) {
      setFormError(problem);
      return;
    }
    const reset = {
      ingredientId: selectedItem.ingredient_id,
      name: selectedItem.name,
      body: {
        full_packages: Number(fullPackages),
        open_pack_remaining: Number(openPackRemaining),
        pack_size: Number(packSize),
        unit: selectedItem.unit,
      },
    };
    setFormError('');
    setError('');
    setMessage('');
    if (selectedItem.tracked_from) {
      setResetError('');
      setPendingReset(reset);
      return;
    }
    await persistOpeningStock(reset);
  };

  const confirmOpeningStockReset = () => {
    if (!pendingReset || saving) return;
    persistOpeningStock(pendingReset);
  };

  return (
    <div className="mx-auto w-full max-w-7xl p-3 md:p-8">
      <PageHeader
        title="Stok bahan"
        subtitle="Pembelian bahan mulai dilacak otomatis. Catat saldo awal fisik jika ingin memasukkan stok yang sudah tersedia."
      />

      {error && (
        <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <p>{error}</p>
            <button type="button" onClick={() => { setLoading(true); setReloadKey((key) => key + 1); }} className="mt-2 font-bold underline">Coba muat ulang</button>
        </div>
      )}
      {message && <p role="status" className="mb-5 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">{message}</p>}

      {isAdmin && (
        <form onSubmit={saveOpeningStock} className="mb-4 rounded-2xl border-2 border-brand-maroon bg-white p-3 shadow-[3px_3px_0px_#3E1A2B] transition-shadow md:mb-6 md:rounded-3xl md:p-5 md:shadow-[4px_4px_0px_#3E1A2B]">
          <h2 className="mb-1 font-display text-base font-bold text-brand-maroon md:text-lg">Saldo awal fisik</h2>
          <p className="mb-3 text-[13px] leading-relaxed text-gray-600 md:mb-4 md:text-sm">Masukkan jumlah kemasan utuh dan sisa isi dari satu kemasan yang sedang terbuka. Ini menjadi dasar tracking untuk stok yang sudah tersedia.</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="relative md:col-span-1">
              <label htmlFor="inventory-ingredient" className="block text-xs font-bold uppercase tracking-wide text-gray-500">
                Bahan
              </label>
              <input
                id="inventory-ingredient"
                type="text"
                role="combobox"
                aria-expanded={ingredientOpen}
                aria-controls="inventory-ingredient-list"
                autoComplete="off"
                maxLength={SEARCH_MAX}
                value={ingredientOpen ? ingredientSearch : selectedItem?.name || ''}
                placeholder="Cari & pilih bahan..."
                onFocus={() => { setIngredientSearch(''); setIngredientOpen(true); }}
                onBlur={() => setIngredientOpen(false)}
                onChange={(event) => { setIngredientSearch(stripEmoji(event.target.value)); setIngredientOpen(true); }}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') setIngredientOpen(false);
                  if (event.key === 'Enter' && ingredientOpen) {
                    // Enter memilih hasil pertama dan tidak ikut mengirim form
                    event.preventDefault();
                    if (filteredIngredientOptions[0]) selectIngredient(String(filteredIngredientOptions[0].ingredient_id));
                  }
                }}
                className="mt-2 min-h-11 w-full rounded-xl border-2 border-brand-maroon bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-brand-orange"
              />
              {ingredientOpen && (
                <div
                  id="inventory-ingredient-list"
                  role="listbox"
                  className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border-2 border-brand-maroon bg-white shadow-[3px_3px_0px_#3E1A2B]"
                >
                  {filteredIngredientOptions.length > 0 ? (
                    filteredIngredientOptions.map((item) => {
                      const selected = String(item.ingredient_id) === selectedId;
                      return (
                        <button
                          key={item.ingredient_id}
                          type="button"
                          role="option"
                          aria-selected={selected}
                          onMouseDown={(event) => {
                            event.preventDefault();
                            selectIngredient(String(item.ingredient_id));
                          }}
                          className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm normal-case text-brand-maroon hover:bg-[#FDF8E8] ${selected ? 'bg-[#EBDCA4]/60 font-bold' : ''}`}
                        >
                          <span className="min-w-0 break-words">{item.name}</span>
                          <span className="shrink-0 text-[11px] font-medium text-gray-400">{item.unit}</span>
                        </button>
                      );
                    })
                  ) : (
                    <p className="px-3 py-2.5 text-xs normal-case text-gray-500">
                      {items.length ? 'Bahan tidak ditemukan.' : 'Belum ada bahan aktif.'}
                    </p>
                  )}
                </div>
              )}
            </div>
            <label className="text-xs font-bold uppercase tracking-wide text-gray-500">
              Kemasan utuh
              <MoneyInput
                required
                maxDigits={6}
                value={fullPackages}
                onChange={(value) => changeField(setFullPackages, value === '' ? '' : String(value))}
                className="mt-2 min-h-11 w-full rounded-xl border-2 border-brand-maroon px-3 py-2.5 text-sm text-gray-900"
              />
            </label>
            <label className="text-xs font-bold uppercase tracking-wide text-gray-500">
              Sisa isi kemasan terbuka
              <NumberInput
                required
                decimals={quantityDecimals}
                maxIntDigits={8}
                value={openPackRemaining}
                onChange={(value) => changeField(setOpenPackRemaining, value)}
                className="mt-2 min-h-11 w-full rounded-xl border-2 border-brand-maroon px-3 py-2.5 text-sm text-gray-900"
              />
            </label>
            <label className="text-xs font-bold uppercase tracking-wide text-gray-500">
              Isi per kemasan ({selectedItem?.unit || 'satuan'})
              <NumberInput
                required
                decimals={quantityDecimals}
                maxIntDigits={8}
                value={packSize}
                onChange={(value) => changeField(setPackSize, value)}
                className="mt-2 min-h-11 w-full rounded-xl border-2 border-brand-maroon px-3 py-2.5 text-sm text-gray-900"
              />
            </label>
          </div>
          {formError && <p role="alert" className="mt-3 text-sm font-bold text-red-700">{formError}</p>}
          <button
            type="submit"
            disabled={saving || loading || !selectedItem}
            className="mt-4 min-h-11 w-full rounded-xl border-2 border-brand-maroon bg-brand-orange px-5 py-2.5 font-bold text-white transition-colors hover:bg-brand-maroon active:translate-y-0.5 disabled:opacity-50 sm:w-auto"
          >
            {saving ? 'Menyimpan…' : 'Simpan saldo awal'}
          </button>
        </form>
      )}

      <section className="rounded-2xl border-2 border-brand-maroon bg-white p-3 shadow-[3px_3px_0px_#3E1A2B] md:rounded-3xl md:p-6 md:shadow-[4px_4px_0px_#3E1A2B]">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-display text-lg font-bold text-brand-maroon">Ringkasan stok</h2>
          <label className="flex w-full items-center gap-2 rounded-xl border-2 border-brand-maroon px-3 py-2 sm:max-w-xs">
            <Search size={16} className="shrink-0 text-gray-400" />
            <input
              maxLength={SEARCH_MAX}
              value={search}
              onChange={(event) => {
                setSearch(stripEmoji(event.target.value));
                pagination.reset();
              }}
              placeholder="Cari nama bahan..."
              aria-label="Cari nama bahan"
              className="w-full bg-transparent text-sm outline-none"
            />
          </label>
        </div>
        {loading ? (
          <p className="py-10 text-center text-sm text-gray-500">Memuat stok…</p>
        ) : items.length === 0 ? (
          <p className="py-10 text-center text-sm text-gray-500">Belum ada bahan aktif di daftar bahan.</p>
        ) : filteredItems.length === 0 ? (
          <p className="py-10 text-center text-sm text-gray-500">Bahan tidak ditemukan.</p>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {pageItems.map((item) => (
              <article key={item.ingredient_id} className="rounded-xl border border-gray-200 p-3 transition-colors hover:border-brand-maroon/40 hover:bg-[#FFFEFA] active:bg-[#FFFEFA]">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-brand-maroon">{item.name}</h3>
                    <p className="text-xs text-gray-500">
                      {item.tracking_status === 'TERCATAT'
                        ? `Tracking sejak ${trackedDate(item.tracked_from)}`
                        : 'Tracking belum dimulai'}
                    </p>
                  </div>
                  {item.stock_deficit > 0 && (
                    <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-700">
                      Stok kurang {quantity(item.stock_deficit)} {item.unit}
                    </span>
                  )}
                  {item.tracking_status !== 'TERCATAT' && (
                    <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800">Belum dilacak</span>
                  )}
                </div>
                {item.tracking_status === 'TERCATAT' ? (
                  <>
                    <p className="mt-3 text-lg font-extrabold text-brand-maroon md:text-xl">
                      {quantity(Math.max(0, Number(item.stock_quantity)))} <span className="text-sm font-bold">{item.unit} tersisa</span>
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
                      <p><span className="block text-[11px] text-gray-500">Kemasan utuh tersisa</span><strong>{quantity(item.unopened_packages)}</strong></p>
                      <p><span className="block text-[11px] text-gray-500">Kemasan habis</span><strong>{quantity(item.empty_packages)}</strong></p>
                      <p className="col-span-2">
                        <span className="block text-[11px] text-gray-500">Kemasan terbuka</span>
                        <strong>
                          {item.open_package_remaining == null
                            ? 'Tidak ada kemasan terbuka'
                            : `${quantity(item.open_package_remaining)} / ${quantity(item.open_package_size)} ${item.unit} tersisa · ${quantity(item.open_package_used)} ${item.unit} terpakai`}
                        </strong>
                      </p>
                    </div>
                  </>
                ) : (
                  <p className="mt-4 rounded-xl bg-[#FDF8E8] p-3 text-sm text-gray-700">
                    {isAdmin
                      ? 'Catat pembelian bahan lewat Pengeluaran agar tracking dimulai otomatis, atau tetapkan saldo awal fisik di atas.'
                      : 'Catat pembelian bahan lewat Pengeluaran untuk mulai tracking. Stok yang tersedia sebelum pembelian pertama tidak ikut dihitung.'}
                  </p>
                )}
              </article>
            ))}
            </div>
            <Pagination {...pagination} itemLabel="bahan" />
          </>
        )}
      </section>

      {pendingReset && (
        <Modal
          title="Reset tracking stok?"
          onClose={() => {
            if (!saving) {
              setPendingReset(null);
              setResetError('');
            }
          }}
        >
          <div className="mb-5 flex gap-3 rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 text-amber-950">
            <AlertTriangle size={22} className="mt-0.5 shrink-0 text-amber-600" />
            <p className="text-sm leading-relaxed">
              Menyimpan saldo baru untuk <strong>{pendingReset.name}</strong> akan mereset tracking mulai sekarang.
              Nilai yang Anda masukkan akan menjadi saldo awal baru. Pembelian dan pemakaian sebelum waktu penyimpanan
              tidak lagi dihitung dalam ringkasan stok.
            </p>
          </div>
          {resetError && <p role="alert" className="mb-4 text-sm font-bold text-red-700">{resetError}</p>}
          <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                setPendingReset(null);
                setResetError('');
              }}
              className="rounded-xl border-2 border-brand-maroon bg-white px-4 py-2.5 text-sm font-bold text-brand-maroon disabled:opacity-50"
            >
              Kembali
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={confirmOpeningStockReset}
              className="rounded-xl border-2 border-brand-maroon bg-brand-orange px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"
            >
              {saving ? 'Menyimpan...' : 'Reset tracking & simpan'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}