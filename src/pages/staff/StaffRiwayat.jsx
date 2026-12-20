import React, { useEffect, useMemo, useState } from 'react';
import { Ban, FileText, Search, Trash2 } from 'lucide-react';
import CancellationDialog from '../../components/CancellationDialog';
import DateNavigator from '../../components/DateNavigator';
import MobileDataCard from '../../components/MobileDataCard';
import Pagination from '../../components/Pagination';
import PageHeader from '../../components/PageHeader';
import TransactionReceipt from '../../components/TransactionReceipt';
import { formatDate, getTodayDate } from '../../utils/dates';
import { api } from '../../utils/api';
import { mapTransactionReceipt } from '../../utils/transactionReceipt';
import usePagination from '../../hooks/usePagination';
import { checkText, stripEmoji } from '../../utils/validation';

const money = (value) => `Rp${value.toLocaleString('id-ID')}`;
const SEARCH_MAX = 100;

// Tanggal dari navigator harus berbentuk YYYY-MM-DD dan bukan di masa depan
const isValidHistoryDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value || '') && value <= getTodayDate();

const mapTransaction = (transaction) => ({
  id: transaction.id,
  code: transaction.code,
  date: transaction.occurred_at.slice(0, 10),
  time: new Date(transaction.occurred_at).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Makassar',
  }),
  staff: transaction.staff_name,
  items: transaction.items_summary || 'Tidak ada rincian menu',
  method: transaction.payment_method,
  total: Number(transaction.total_amount),
  status: transaction.status === 'BATAL' ? 'Dibatalkan' : 'Berhasil',
  cancelReason: transaction.cancel_reason,
  cancelledBy: transaction.canceled_by_name,
  cancelledAt: transaction.canceled_at,
  isBackdated: transaction.is_backdated,
});

export default function AdminRiwayat() {
  const [transactions, setTransactions] = useState([]);
  const [date, setDate] = useState(getTodayDate);
  const [filter, setFilter] = useState('Semua');
  const [search, setSearch] = useState('');
  const [pendingAction, setPendingAction] = useState(null);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [receiptLoadingId, setReceiptLoadingId] = useState(null);
  const [receiptError, setReceiptError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [cancelError, setCancelError] = useState('');
  const [savingCancellation, setSavingCancellation] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const dateTransactions = transactions;

  useEffect(() => {
    let active = true;
    api(`/transactions?date=${encodeURIComponent(date)}`)
      .then((rows) => {
        if (active) setTransactions(rows.map(mapTransaction));
      })
      .catch((err) => {
        if (active) setLoadError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [date, refreshKey]);

  const retryLoad = () => {
    setLoading(true);
    setLoadError('');
    setRefreshKey((value) => value + 1);
  };

  const changeDate = (value) => {
    // Abaikan tanggal kosong, rusak, atau di masa depan
    if (!isValidHistoryDate(value)) return;
    setLoading(true);
    setLoadError('');
    setDate(value);
    pagination.reset();
  };

  const showReceipt = async (transaction) => {
    setReceiptError(null);
    setReceiptLoadingId(transaction.id);
    try {
      const detail = await api(`/transactions/${transaction.id}`);
      setSelectedReceipt(mapTransactionReceipt(detail));
    } catch (err) {
      setReceiptError({ message: err.message, transaction });
    } finally {
      setReceiptLoadingId(null);
    }
  };

  const filteredTransactions = useMemo(() => dateTransactions.filter((item) => {
    const matchesStatus = filter === 'Semua' || item.status === filter;
    const query = search.trim().toLowerCase();
    const matchesSearch = `${item.code} ${item.staff} ${item.items} ${item.method} ${item.status} ${item.cancelReason || ''} ${item.cancelledBy || ''}`.toLowerCase().includes(query);
    return matchesStatus && matchesSearch;
  }), [dateTransactions, filter, search]);
  const pagination = usePagination(filteredTransactions);
  const pageTransactions = pagination.items;
  const successfulTransactions = dateTransactions.filter((item) => item.status === 'Berhasil');
  const successfulTotal = successfulTransactions.reduce((sum, item) => sum + item.total, 0);

  const cancelTransaction = async (reason) => {
    if (!pendingAction?.transaction || savingCancellation) return;
    if (pendingAction.transaction.status === 'Dibatalkan') {
      setCancelError('Transaksi ini sudah dibatalkan.');
      return;
    }
    const cleanReason = stripEmoji(String(reason ?? '')).replace(/\s+/g, ' ').trim();
    const problem = checkText(cleanReason, { label: 'Alasan pembatalan', min: 3, max: 200, requireAlnum: true });
    if (problem) {
      setCancelError(problem);
      return;
    }
    setSavingCancellation(true);
    setCancelError('');
    try {
      await api(`/transactions/${pendingAction.transaction.id}/cancel`, {
        method: 'POST',
        body: { reason: cleanReason },
      });
      setPendingAction(null);
      setLoading(true);
      setRefreshKey((value) => value + 1);
    } catch (err) {
      setCancelError(err.message);
    } finally {
      setSavingCancellation(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl p-3 md:p-8">
      <PageHeader title="Riwayat transaksi" subtitle="Cari transaksi berdasarkan tanggal, staff, menu, atau metode pembayaran." />
      {loadError && (
        <div role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <p>{loadError}</p>
          <button type="button" onClick={retryLoad} className="mt-2 font-bold underline">Coba lagi</button>
        </div>
      )}
      {receiptError && (
        <div role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <p>Nota tidak dapat dimuat: {receiptError.message}</p>
          <button type="button" onClick={() => showReceipt(receiptError.transaction)} className="mt-2 font-bold underline">Coba lagi</button>
        </div>
      )}

      <div className="mb-4 grid grid-cols-2 gap-3 md:mb-6 md:grid-cols-3 md:gap-4">
        <div className="flex flex-col rounded-2xl border-2 border-brand-maroon bg-brand-orange p-3 text-brand-maroon shadow-[3px_3px_0px_#3E1A2B] md:p-5 md:shadow-[4px_4px_0px_#3E1A2B]">
          <p className="min-h-8 text-xs font-bold uppercase leading-tight tracking-wide">Penjualan berhasil</p><p className="mt-auto pt-1 font-display text-lg font-extrabold md:pt-0 md:text-2xl">{money(successfulTotal)}</p>
        </div>
        <div className="flex flex-col rounded-2xl border-2 border-brand-maroon bg-white p-3 text-brand-maroon shadow-[3px_3px_0px_#3E1A2B] md:p-5 md:shadow-[4px_4px_0px_#3E1A2B]">
          <p className="min-h-8 text-xs font-bold uppercase leading-tight tracking-wide text-gray-500">Transaksi berhasil</p><p className="mt-auto pt-1 font-display text-lg font-extrabold md:pt-0 md:text-2xl">{successfulTransactions.length}</p>
        </div>
        <div className="col-span-2 flex flex-col rounded-2xl border-2 border-brand-maroon bg-white p-3 text-brand-maroon shadow-[3px_3px_0px_#3E1A2B] md:col-span-1 md:p-5 md:shadow-[4px_4px_0px_#3E1A2B]">
          <p className="min-h-8 text-xs font-bold uppercase leading-tight tracking-wide text-gray-500">Dibatalkan</p><p className="mt-auto pt-1 font-display text-lg font-extrabold md:pt-0 md:text-2xl">{dateTransactions.filter((item) => item.status === 'Dibatalkan').length}</p>
        </div>
      </div>

      <section className="rounded-2xl border-2 border-brand-maroon bg-white p-3 shadow-[3px_3px_0px_#3E1A2B] md:rounded-3xl md:p-6 md:shadow-[4px_4px_0px_#3E1A2B]">
        <div className="mb-5 flex flex-col gap-4">
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
            <div>
              <h2 className="font-display text-base font-bold text-brand-maroon md:text-xl">Transaksi · {formatDate(date)}</h2>
              <p className="mt-1 text-xs text-gray-500">{dateTransactions.length} transaksi pada tanggal ini</p>
            </div>
            <div className="w-full md:w-[360px]"><DateNavigator value={date} onChange={changeDate} /></div>
          </div>
          <label className="flex items-center gap-2 rounded-xl border-2 border-brand-maroon px-3 py-2 md:max-w-sm">
            <Search size={16} className="text-gray-400" />
            <input maxLength={SEARCH_MAX} value={search} onChange={(event) => { setSearch(stripEmoji(event.target.value)); pagination.reset(); }} placeholder="Cari ID, staff, menu..." className="w-full outline-none text-sm" />
          </label>
        </div>

        <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
          {['Semua', 'Berhasil', 'Dibatalkan'].map((status) => (
            <button key={status} type="button" onClick={() => { setFilter(status); pagination.reset(); }} className={`min-h-10 whitespace-nowrap rounded-full border-2 border-brand-maroon px-4 py-1.5 text-xs font-bold transition-colors active:opacity-80 ${filter === status ? 'bg-brand-maroon text-white' : 'bg-white text-brand-maroon hover:bg-gray-50'}`}>{status}</button>
          ))}
        </div>

        <div className="hidden overflow-x-auto lg:block">
          <table className="w-full min-w-[980px] text-left">
            <thead><tr className="border-b-2 border-gray-100 text-[10px] uppercase tracking-wider text-gray-500">
              <th className="p-3">ID / Waktu</th><th className="p-3">Menu</th><th className="p-3">Staff</th><th className="p-3">Pembayaran</th><th className="p-3 text-right">Total</th><th className="p-3 text-center">Status</th><th className="p-3 text-center">Aksi</th>
            </tr></thead>
            <tbody>{pageTransactions.map((item) => (
              <tr key={item.id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50">
                <td className="p-3"><p className="text-sm font-bold text-brand-maroon">{item.code}</p><p className="font-mono text-xs text-gray-500">{item.time}</p></td>
                <td className="max-w-sm p-3 text-sm text-brand-maroon">{item.items}</td>
                <td className="p-3 text-sm font-bold text-brand-maroon">{item.staff}</td>
                <td className="p-3 text-xs font-bold text-brand-maroon">{item.method}</td>
                <td className="p-3 text-right font-mono text-sm text-brand-maroon">{money(item.total)}</td>
                <td className="p-3 text-center">
                  <span className={`whitespace-nowrap rounded-full border px-3 py-1 text-[10px] font-bold ${item.status === 'Berhasil' ? 'border-brand-maroon text-brand-maroon' : 'border-brand-orange bg-[#FCEAE8] text-brand-orange'}`}>{item.status}</span>
                  {item.isBackdated && <p className="mt-1 text-[10px] font-bold text-brand-orange">INPUT SUSULAN</p>}
                  {item.cancelReason && <p title={item.cancelReason} className="mt-1 max-w-40 text-[10px] text-gray-500">{item.cancelledBy} · {item.cancelReason}</p>}
                  {item.cancelledAt && <p className="mt-1 text-[10px] text-gray-400">{new Date(item.cancelledAt).toLocaleString('id-ID')}</p>}
                </td>
                <td className="p-3">
                  <div className="flex justify-center gap-2">
                    <button type="button" disabled={receiptLoadingId !== null} onClick={() => showReceipt(item)} aria-label={`Lihat nota ${item.code}`} title={receiptLoadingId === item.id ? 'Memuat nota...' : 'Lihat nota'} className="flex items-center gap-1 rounded-lg border border-brand-maroon px-2 py-2 text-brand-maroon hover:bg-gray-100 disabled:opacity-50"><FileText size={15} /><span className="text-xs font-bold">Nota</span></button>
                    <button type="button" disabled={item.status === 'Dibatalkan'} onClick={() => { setCancelError(''); setPendingAction({ type: 'cancel', transaction: item }); }} aria-label={`Batalkan ${item.code}`} title="Batalkan transaksi" className="rounded-lg border border-brand-maroon p-2 text-brand-maroon hover:bg-[#FCEAE8] disabled:cursor-not-allowed disabled:opacity-40"><Ban size={15} /></button>
                    <button type="button" disabled={item.status === 'Dibatalkan'} onClick={() => { setCancelError(''); setPendingAction({ type: 'delete', transaction: item }); }} aria-label={`Hapus ${item.code}`} title="Hapus transaksi" className="rounded-lg border border-red-300 p-2 text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"><Trash2 size={15} /></button>
                  </div>
                </td>
              </tr>
            ))}</tbody>
          </table>
          {loading && <p className="py-8 text-center text-sm text-gray-500">Memuat transaksi...</p>}
          {!loading && !loadError && !filteredTransactions.length && <p className="py-8 text-center text-sm text-gray-500">Tidak ada transaksi yang cocok dengan tanggal dan pencarian.</p>}
        </div>
        <div className="space-y-3 lg:hidden">
          {pageTransactions.map((item) => (
            <MobileDataCard key={item.id} className={item.status === 'Dibatalkan' ? 'bg-gray-50' : ''}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="break-all text-sm font-bold text-brand-maroon">{item.code}</p>
                  <p className="text-xs text-gray-500">{item.time} · {item.staff}</p>
                </div>
                <span className={`shrink-0 rounded-full border px-2 py-1 text-[10px] font-bold ${item.status === 'Berhasil' ? 'border-brand-maroon text-brand-maroon' : 'border-brand-orange bg-[#FCEAE8] text-brand-orange'}`}>{item.status}</span>
              </div>
              {item.isBackdated && (
                <p className="mt-2 inline-flex rounded-full border border-brand-orange bg-[#FFF3E8] px-2 py-1 text-[10px] font-bold text-brand-orange">
                  INPUT SUSULAN
                </p>
              )}
              <p className="mt-2 text-[13px] leading-snug text-brand-maroon">{item.items}</p>
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                <p><span className="block text-[10px] text-gray-500">Pembayaran</span><strong>{item.method}</strong></p>
                <p><span className="block text-[10px] text-gray-500">Total</span><strong className="font-mono">{money(item.total)}</strong></p>
              </div>
              {item.cancelReason && <p className="mt-2 text-xs text-gray-500">{item.cancelledBy} · {item.cancelReason}</p>}
              <div className="mt-3 flex flex-wrap gap-2 border-t border-gray-100 pt-2">
                <button type="button" disabled={receiptLoadingId !== null} onClick={() => showReceipt(item)} className="flex min-h-10 items-center gap-1 rounded-lg border border-brand-maroon px-3 text-xs font-bold text-brand-maroon disabled:opacity-50"><FileText size={15} />Nota</button>
                <button type="button" disabled={item.status === 'Dibatalkan'} onClick={() => { setCancelError(''); setPendingAction({ type: 'cancel', transaction: item }); }} aria-label={`Batalkan ${item.code}`} className="flex min-h-10 items-center gap-1 rounded-lg border border-brand-maroon px-3 text-xs font-bold text-brand-maroon disabled:opacity-40"><Ban size={15} />Batalkan</button>
                <button type="button" disabled={item.status === 'Dibatalkan'} onClick={() => { setCancelError(''); setPendingAction({ type: 'delete', transaction: item }); }} aria-label={`Hapus ${item.code}`} className="flex min-h-10 items-center gap-1 rounded-lg border border-red-300 px-3 text-xs font-bold text-red-600 disabled:opacity-40"><Trash2 size={15} />Hapus</button>
              </div>
            </MobileDataCard>
          ))}
          {loading && <p className="py-6 text-center text-sm text-gray-500">Memuat transaksi...</p>}
          {!loading && !loadError && !filteredTransactions.length && <p className="py-6 text-center text-sm text-gray-500">Tidak ada transaksi yang cocok dengan tanggal dan pencarian.</p>}
        </div>
        <Pagination {...pagination} itemLabel="transaksi" />
      </section>

      {(pendingAction?.type === 'cancel' || pendingAction?.type === 'delete') && (
        <CancellationDialog
          transaction={pendingAction.transaction}
          cancelledBy="Owner"
          onClose={() => { if (!savingCancellation) setPendingAction(null); }}
          onConfirm={cancelTransaction}
          saving={savingCancellation}
          error={cancelError}
        />
      )}
      {selectedReceipt && (
        <TransactionReceipt receipt={selectedReceipt} onClose={() => setSelectedReceipt(null)} />
      )}
    </div>
  );
}