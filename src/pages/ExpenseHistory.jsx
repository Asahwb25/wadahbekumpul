import React, { useEffect, useMemo, useState } from 'react';
import { Ban, Search } from 'lucide-react';
import Modal from '../components/Modal';
import Pagination from '../components/Pagination';
import MobileDataCard from '../components/MobileDataCard';
import PageHeader from '../components/PageHeader';
import { api, getUser } from '../utils/api';
import { getTodayDate } from '../utils/dates';
import { checkText, stripEmoji } from '../utils/validation';
import usePagination from '../hooks/usePagination';

const SEARCH_MAX = 100;
const REASON_MAX = 200;
const money = (value) => `Rp${Math.round(Number(value) || 0).toLocaleString('id-ID')}`;
const dateTime = (value) => new Date(value).toLocaleString('id-ID', {
  timeZone: 'Asia/Makassar',
  dateStyle: 'medium',
  timeStyle: 'short',
});

export default function ExpenseHistory() {
  const isAdmin = getUser()?.role === 'admin';
  const today = getTodayDate();
  const [categories, setCategories] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [filters, setFilters] = useState({ from: '', to: '', category_id: '' });
  const [appliedFilters, setAppliedFilters] = useState(filters);
  const [filterError, setFilterError] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  // Pembatalan pengeluaran
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelError, setCancelError] = useState('');
  const [cancelSaving, setCancelSaving] = useState(false);

  const filteredExpenses = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return expenses;
    return expenses.filter((expense) => [
      expense.description,
      expense.category,
      expense.code,
      expense.staff_name,
      expense.ingredient_name_snapshot,
      expense.status,
    ].filter(Boolean).join(' ').toLowerCase().includes(query));
  }, [expenses, search]);
  const pagination = usePagination(filteredExpenses);

  useEffect(() => {
    let active = true;
    const query = new URLSearchParams();
    Object.entries(appliedFilters).forEach(([key, value]) => {
      if (value) query.set(key, value);
    });
    const queryString = query.toString();

    Promise.all([
      api(`/expenses/history${queryString ? `?${queryString}` : ''}`),
      api('/expenses/categories'),
    ])
      .then(([rows, expenseCategories]) => {
        if (active) {
          setExpenses(rows);
          setCategories(expenseCategories);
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
  }, [appliedFilters, reloadKey]);

  const updateFilter = (key, value) => {
    setFilters((current) => ({ ...current, [key]: value }));
    setFilterError('');
    pagination.reset();
  };

  const applyFilters = (event) => {
    event.preventDefault();
    if (filters.from && filters.to && filters.from > filters.to) {
      setFilterError('Tanggal awal tidak boleh setelah tanggal akhir.');
      return;
    }
    if (filters.from > today || filters.to > today) {
      setFilterError('Tanggal filter tidak boleh di masa depan.');
      return;
    }
    setFilterError('');
    setLoading(true);
    setError('');
    setMessage('');
    setAppliedFilters({ ...filters });
    pagination.reset();
  };

  const openCancel = (expense) => {
    setCancelTarget(expense);
    setCancelReason('');
    setCancelError('');
    setMessage('');
  };

  const closeCancel = () => {
    if (cancelSaving) return;
    setCancelTarget(null);
    setCancelError('');
  };

  const submitCancel = async (event) => {
    event.preventDefault();
    if (!cancelTarget || cancelSaving) return;
    if (cancelTarget.status === 'BATAL') {
      setCancelError('Pengeluaran ini sudah dibatalkan.');
      return;
    }
    const reason = stripEmoji(cancelReason).replace(/\s+/g, ' ').trim();
    const problem = checkText(reason, { label: 'Alasan pembatalan', min: 3, max: REASON_MAX, requireAlnum: true });
    if (problem) {
      setCancelError(problem);
      return;
    }
    setCancelSaving(true);
    setCancelError('');
    try {
      await api(`/expenses/${cancelTarget.id}/cancel`, { method: 'POST', body: { reason } });
      setCancelTarget(null);
      setMessage('Pengeluaran berhasil dibatalkan.');
      setLoading(true);
      setReloadKey((key) => key + 1);
    } catch (err) {
      setCancelError(err.message);
    } finally {
      setCancelSaving(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl p-3 md:p-8">
      <PageHeader
        title="Riwayat pengeluaran"
        subtitle={isAdmin
          ? 'Riwayat seluruh pengeluaran yang dicatat admin dan staff.'
          : 'Riwayat pengeluaran yang kamu catat.'}
      />

      <form
        onSubmit={applyFilters}
        className="mb-4 grid grid-cols-1 gap-3 rounded-2xl border-2 border-brand-maroon bg-white p-3 shadow-[3px_3px_0px_#3E1A2B] sm:grid-cols-2 md:mb-6 md:gap-4 md:rounded-3xl md:p-4 md:shadow-[4px_4px_0px_#3E1A2B] lg:grid-cols-4"
      >
        <label className="text-xs font-bold uppercase tracking-wide text-gray-500">
          Dari tanggal
          <input
            type="date"
            value={filters.from}
            max={filters.to || today}
            onChange={(event) => updateFilter('from', event.target.value)}
            className="mt-2 w-full rounded-xl border-2 border-brand-maroon px-3 py-2 text-sm text-gray-900"
          />
        </label>
        <label className="text-xs font-bold uppercase tracking-wide text-gray-500">
          Sampai tanggal
          <input
            type="date"
            value={filters.to}
            min={filters.from || undefined}
            max={today}
            onChange={(event) => updateFilter('to', event.target.value)}
            className="mt-2 w-full rounded-xl border-2 border-brand-maroon px-3 py-2 text-sm text-gray-900"
          />
        </label>
        <label className="text-xs font-bold uppercase tracking-wide text-gray-500">
          Kategori
          <select
            value={filters.category_id}
            onChange={(event) => updateFilter('category_id', event.target.value)}
            className="mt-2 w-full rounded-xl border-2 border-brand-maroon bg-white px-3 py-2 text-sm text-gray-900"
          >
            <option value="">Semua kategori</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          disabled={loading}
          className="min-h-11 w-full self-end rounded-xl border-2 border-brand-maroon bg-brand-orange px-4 py-2.5 font-bold text-white active:translate-y-0.5 disabled:opacity-50 sm:w-auto"
        >
          Terapkan filter
        </button>
        {filterError && <p role="alert" className="text-xs font-bold text-red-600 sm:col-span-2 lg:col-span-4">{filterError}</p>}
      </form>

      {error && (
        <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <p>{error}</p>
          <button type="button" onClick={() => { setLoading(true); setError(''); setReloadKey((key) => key + 1); }} className="mt-2 font-bold underline">Coba lagi</button>
        </div>
      )}
      {message && <p role="status" className="mb-5 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">{message}</p>}

      <section className="overflow-hidden rounded-2xl border-2 border-brand-maroon bg-white p-3 shadow-[3px_3px_0px_#3E1A2B] md:rounded-3xl md:p-6 md:shadow-[4px_4px_0px_#3E1A2B]">
        <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-base font-bold text-brand-maroon md:text-xl">Catatan pengeluaran</h2>
            <span className="text-[11px] text-gray-500 md:text-sm">{filteredExpenses.length} catatan</span>
          </div>
          <label className="relative block w-full md:max-w-sm">
            <span className="sr-only">Cari riwayat pengeluaran</span>
            <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              maxLength={SEARCH_MAX}
              value={search}
              onChange={(event) => {
                setSearch(stripEmoji(event.target.value));
                pagination.reset();
              }}
              placeholder="Cari deskripsi, kategori, kode..."
              className="min-h-11 w-full rounded-xl border-2 border-brand-maroon bg-white py-2 pl-10 pr-3 text-sm text-brand-maroon outline-none placeholder:text-gray-400 focus:ring-2 focus:ring-brand-orange"
            />
          </label>
        </div>
        {loading ? (
          <p className="py-10 text-center text-sm text-gray-500">Memuat riwayat…</p>
        ) : filteredExpenses.length === 0 ? (
          <p className="py-10 text-center text-sm text-gray-500">
            {search.trim() ? 'Tidak ditemukan pengeluaran yang cocok dengan pencarian.' : 'Tidak ada pengeluaran pada filter ini.'}
          </p>
        ) : (
          <div className="space-y-3">
            {pagination.items.map((expense) => (
              <MobileDataCard key={expense.id} className={`md:p-4 ${expense.status === 'BATAL' ? 'bg-gray-50 opacity-70' : ''}`}>
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="break-words font-bold text-brand-maroon">{expense.description}</h3>
                      <span className="rounded-full border border-brand-maroon bg-[#FDF8E8] px-2 py-0.5 text-[10px] font-bold text-brand-maroon">
                        {expense.category}
                      </span>
                      {expense.status === 'BATAL' && (
                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700">DIBATALKAN</span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-gray-500">
                      {dateTime(expense.spent_at)} · {expense.code}
                      {isAdmin && expense.staff_name ? ` · Diinput ${expense.staff_name}` : ''}
                    </p>
                    {expense.ingredient_name_snapshot && (
                      <p className="mt-2 text-xs text-gray-700">
                        Bahan: <strong>{expense.ingredient_name_snapshot}</strong>
                        {' · '}{expense.package_count} kemasan × {Number(expense.pack_size).toLocaleString('id-ID')} {expense.unit}
                        {' · '}{money(expense.purchase_price)} / kemasan
                      </p>
                    )}
                    {expense.cancel_reason && (
                      <p className="mt-1 text-xs text-red-700">Alasan pembatalan: {expense.cancel_reason}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
                    <p className="font-mono font-bold text-brand-maroon">{money(expense.amount)}</p>
                    {expense.status !== 'BATAL' && (
                      <button
                        type="button"
                        onClick={() => openCancel(expense)}
                        aria-label={`Batalkan pengeluaran ${expense.description}`}
                        title="Batalkan pengeluaran"
                        className="flex min-h-10 items-center gap-1 rounded-lg border border-brand-maroon px-3 text-xs font-bold text-brand-maroon hover:bg-[#FCEAE8] active:bg-[#FCEAE8]"
                      >
                        <Ban size={15} />Batalkan
                      </button>
                    )}
                  </div>
                </div>
              </MobileDataCard>
            ))}
          </div>
        )}
        {!loading && <Pagination {...pagination} itemLabel="catatan" />}
      </section>

      {cancelTarget && (
        <Modal
          title="Batalkan pengeluaran"
          description="Catatan tidak dihapus. Status, alasan, dan waktu pembatalan tersimpan di riwayat."
          onClose={closeCancel}
        >
          <form onSubmit={submitCancel} className="space-y-4">
            <div className="rounded-2xl border-2 border-[#EBDCA4] bg-[#F7EDCF] p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="break-words text-sm font-bold text-brand-maroon">{cancelTarget.description}</p>
                  <p className="mt-1 text-xs text-gray-600">
                    {cancelTarget.code} · {cancelTarget.category} · {dateTime(cancelTarget.spent_at)}
                  </p>
                </div>
                <p className="shrink-0 font-mono text-sm font-bold text-brand-maroon">{money(cancelTarget.amount)}</p>
              </div>
            </div>

            <div>
              <label htmlFor="expense-cancel-reason" className="block text-xs font-bold uppercase tracking-wide text-gray-500">
                Alasan pembatalan (wajib)
              </label>
              <textarea
                id="expense-cancel-reason"
                rows={3}
                maxLength={REASON_MAX}
                value={cancelReason}
                onChange={(event) => { setCancelReason(stripEmoji(event.target.value)); setCancelError(''); }}
                className="mt-2 w-full resize-y rounded-xl border-2 border-brand-maroon bg-white px-3 py-2.5 text-sm text-brand-maroon outline-none focus:ring-2 focus:ring-brand-orange"
              />
              <p className="mt-1 text-right text-[10px] font-medium text-gray-400">{cancelReason.length}/{REASON_MAX}</p>
            </div>

            {cancelError && <p role="alert" className="text-xs font-bold text-red-600">{cancelError}</p>}

            <div className="flex justify-end gap-3 pt-1">
              <button type="button" onClick={closeCancel} disabled={cancelSaving} className="rounded-xl px-4 py-2.5 text-sm font-bold text-brand-maroon disabled:opacity-50">Kembali</button>
              <button type="submit" disabled={cancelSaving} className="rounded-xl border-2 border-brand-maroon bg-brand-orange px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">
                {cancelSaving ? 'Memproses…' : 'Batalkan pengeluaran'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}