import React, { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import DateNavigator from '../../components/DateNavigator';
import MobileDataCard from '../../components/MobileDataCard';
import Pagination from '../../components/Pagination';
import PageHeader from '../../components/PageHeader';
import usePagination from '../../hooks/usePagination';
import { api } from '../../utils/api';
import { formatDate, getTodayDate } from '../../utils/dates';

const money = (value) => (value === null || value === undefined
  ? '–'
  : `${value < 0 ? '-' : ''}Rp${Math.abs(value).toLocaleString('id-ID')}`);
const shortDate = (value) => formatDate(value, { day: 'numeric', month: 'short', year: 'numeric' });
const timeOf = (iso) => new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

// API mengirim satu baris per tanggal dan metode; tabel ini satu baris per tanggal
function groupByDate(rows) {
  const byDate = new Map();
  rows.forEach((row) => {
    const group = byDate.get(row.date) || { date: row.date, Tunai: null, QRIS: null, closedAt: row.closed_at, closedBy: row.closed_by_name };
    group[row.method] = row;
    if (new Date(row.closed_at) > new Date(group.closedAt)) {
      group.closedAt = row.closed_at;
      group.closedBy = row.closed_by_name;
    }
    byDate.set(row.date, group);
  });
  return [...byDate.values()].map((group) => ({
    ...group,
    difference: (group.Tunai?.diff_amount ?? 0) + (group.QRIS?.diff_amount ?? 0),
    flagged: Boolean(group.Tunai?.is_flagged || group.QRIS?.is_flagged),
  }));
}

export default function AdminRiwayatKasirAkhir() {
  const [rows, setRows] = useState([]);
  const [date, setDate] = useState(''); // '' = 30 hari terakhir
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const query = date ? `?from=${encodeURIComponent(date)}&to=${encodeURIComponent(date)}` : '';
    api(`/cash-closings/history${query}`)
      .then((data) => {
        if (cancelled) return;
        setRows(data);
        setLoadError('');
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [date, reloadKey]);

  const changeDate = (next) => {
    const value = next > getTodayDate() ? getTodayDate() : next;
    setDate(value);
    setLoading(true);
    setLoadError('');
    pagination.reset();
  };

  const showAll = () => {
    if (date === '') return;
    setDate('');
    setLoading(true);
    setLoadError('');
    pagination.reset();
  };

  const retryLoad = () => {
    setLoading(true);
    setLoadError('');
    setReloadKey((key) => key + 1);
  };

  const closings = useMemo(() => groupByDate(rows), [rows]);
  const filteredClosings = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return closings;
    return closings.filter((closing) => {
      const searchable = [
        closing.date, shortDate(closing.date), closing.closedBy, closing.difference,
        closing.Tunai?.system_amount, closing.Tunai?.counted_amount,
        closing.QRIS?.system_amount, closing.QRIS?.counted_amount,
      ].join(' ');
      return searchable.toLowerCase().includes(keyword);
    });
  }, [closings, search]);
  const pagination = usePagination(filteredClosings);
  const pageClosings = pagination.items;

  const totalDifference = closings.reduce((sum, closing) => sum + closing.difference, 0);
  const latestClosing = closings.reduce((latest, closing) => (
    !latest || new Date(closing.closedAt) > new Date(latest.closedAt) ? closing : latest
  ), null);
  const flaggedCount = closings.filter((closing) => closing.flagged).length;

  return (
    <div className="mx-auto max-w-7xl p-3 md:p-8">
      <PageHeader title="Riwayat kasir akhir" subtitle="Lihat kembali rekap penutupan kas berdasarkan tanggal." />
      <div className="mb-4 grid grid-cols-2 gap-3 md:mb-6 md:grid-cols-3 md:gap-4">
        <div className="rounded-2xl border-2 border-brand-maroon bg-brand-orange p-3 text-brand-maroon shadow-[3px_3px_0px_#3E1A2B] md:p-5 md:shadow-[4px_4px_0px_#3E1A2B]">
          <p className="text-xs font-bold uppercase tracking-wide">Jumlah rekap</p>
          <p className="mt-1 font-display text-lg font-extrabold md:text-2xl">{closings.length}</p>
          {flaggedCount > 0 && <p className="mt-1 text-xs font-bold">{flaggedCount} ditandai lebih dari batas</p>}
        </div>
        <div className="rounded-2xl border-2 border-brand-maroon bg-white p-3 text-brand-maroon shadow-[3px_3px_0px_#3E1A2B] md:p-5 md:shadow-[4px_4px_0px_#3E1A2B]">
          <p className="text-xs font-bold uppercase tracking-wide text-gray-500">Akumulasi selisih</p>
          <p className="mt-1 break-words font-display text-lg font-extrabold md:text-2xl">{money(totalDifference)}</p>
        </div>
        <div className="col-span-2 rounded-2xl border-2 border-brand-maroon bg-white p-3 text-brand-maroon shadow-[3px_3px_0px_#3E1A2B] md:col-span-1 md:p-5 md:shadow-[4px_4px_0px_#3E1A2B]">
          <p className="text-xs font-bold uppercase tracking-wide text-gray-500">Rekap terakhir</p>
          <p className="mt-2 text-sm font-bold">{latestClosing ? `${shortDate(latestClosing.date)}, ${timeOf(latestClosing.closedAt)}` : 'Belum ada rekap'}</p>
        </div>
      </div>

      <section className="rounded-2xl border-2 border-brand-maroon bg-white p-3 shadow-[3px_3px_0px_#3E1A2B] md:rounded-3xl md:p-6 md:shadow-[4px_4px_0px_#3E1A2B]">
        <div className="mb-5 flex flex-col gap-4">
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
            <div>
              <h2 className="font-display text-base font-bold text-brand-maroon md:text-xl">Rekap · {date ? formatDate(date) : '30 hari terakhir'}</h2>
              <p className="mt-1 text-xs text-gray-500">{loading ? 'Memuat rekap…' : `${closings.length} rekap ${date ? 'pada tanggal ini' : 'dalam 30 hari terakhir'}`}</p>
            </div>
            <div className="flex w-full items-center gap-2 md:w-auto">
              <div className="min-w-0 flex-1 md:w-[360px]">
                <DateNavigator value={date || getTodayDate()} onChange={(nextDate) => { changeDate(nextDate); pagination.reset(); }} />
              </div>
              <button
                type="button"
                onClick={() => { showAll(); pagination.reset(); }}
                disabled={date === ''}
                className="min-h-10 shrink-0 rounded-xl border-2 border-brand-maroon px-3 py-2 text-xs font-bold text-brand-maroon hover:bg-gray-50 active:bg-gray-50 disabled:bg-brand-maroon disabled:text-white"
              >
                30 hari
              </button>
            </div>
          </div>
          <label className="flex items-center gap-2 rounded-xl border-2 border-brand-maroon px-3 py-2 md:max-w-sm">
            <Search size={16} className="text-gray-400" />
            <input value={search} onChange={(event) => { setSearch(event.target.value); pagination.reset(); }} placeholder="Cari tanggal, nama, nominal..." className="w-full text-sm outline-none" />
          </label>
        </div>
        <div className="hidden overflow-x-auto lg:block">
          <table className="w-full min-w-[700px] text-left">
            <thead><tr className="border-b-2 border-gray-100 text-[10px] uppercase tracking-wider text-gray-500">
              <th className="p-3">Tanggal / Waktu</th><th className="p-3 text-right">Kas sistem</th><th className="p-3 text-right">Kas dihitung</th><th className="p-3 text-right">QRIS sistem</th><th className="p-3 text-right">QRIS dihitung</th><th className="p-3 text-right">Selisih total</th>
            </tr></thead>
            <tbody>{pageClosings.map((closing) => (
              <tr key={closing.date} className="border-b border-gray-100 last:border-0 hover:bg-gray-50">
                <td className="p-3">
                  <p className="text-sm font-bold text-brand-maroon">{shortDate(closing.date)}</p>
                  <p className="text-[10px] text-gray-500">Disimpan {timeOf(closing.closedAt)} oleh {closing.closedBy}</p>
                </td>
                <td className="p-3 text-right font-mono text-sm text-brand-maroon">{money(closing.Tunai?.system_amount)}</td>
                <td className="p-3 text-right font-mono text-sm text-brand-maroon">{money(closing.Tunai?.counted_amount)}</td>
                <td className="p-3 text-right font-mono text-sm text-brand-maroon">{money(closing.QRIS?.system_amount)}</td>
                <td className="p-3 text-right font-mono text-sm text-brand-maroon">{money(closing.QRIS?.counted_amount)}</td>
                <td className="p-3 text-right">
                  <span className={`font-mono text-sm font-bold ${closing.difference < 0 ? 'text-brand-orange' : 'text-green-700'}`}>{money(closing.difference)}</span>
                  {closing.flagged && <span className="mt-1 block text-[9px] font-bold uppercase tracking-wide text-brand-orange">Ditandai</span>}
                </td>
              </tr>
            ))}</tbody>
          </table>
          {loadError && (
            <div role="alert" className="py-8 text-center">
              <p className="text-sm font-bold text-red-600">{loadError}</p>
              <button type="button" onClick={retryLoad} className="mt-3 rounded-xl border-2 border-brand-maroon bg-white px-4 py-2 text-xs font-bold text-brand-maroon hover:bg-gray-50">Coba lagi</button>
            </div>
          )}
          {loading && <p className="py-8 text-center text-sm text-gray-500">Memuat rekap…</p>}
          {!loading && !loadError && !filteredClosings.length && (
            <p className="py-8 text-center text-sm text-gray-500">{closings.length ? 'Tidak ada rekap yang cocok dengan pencarian.' : (date ? 'Belum ada riwayat pada tanggal ini.' : 'Belum ada rekap dalam 30 hari terakhir.')}</p>
          )}
        </div>
        <div className="space-y-3 lg:hidden">
          {pageClosings.map((closing) => (
            <MobileDataCard key={closing.date}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-brand-maroon">{shortDate(closing.date)}</p>
                  <p className="text-[11px] text-gray-500">{timeOf(closing.closedAt)} · {closing.closedBy}</p>
                </div>
                {closing.flagged && <span className="rounded-full bg-[#FCEAE8] px-2 py-1 text-[9px] font-bold text-brand-orange">DITANDAI</span>}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                <p><span className="block text-[10px] text-gray-500">Kas sistem</span><strong className="font-mono">{money(closing.Tunai?.system_amount)}</strong></p>
                <p><span className="block text-[10px] text-gray-500">Kas dihitung</span><strong className="font-mono">{money(closing.Tunai?.counted_amount)}</strong></p>
                <p><span className="block text-[10px] text-gray-500">QRIS sistem</span><strong className="font-mono">{money(closing.QRIS?.system_amount)}</strong></p>
                <p><span className="block text-[10px] text-gray-500">QRIS dihitung</span><strong className="font-mono">{money(closing.QRIS?.counted_amount)}</strong></p>
                <p className="col-span-2 border-t border-gray-100 pt-2"><span className="block text-[10px] text-gray-500">Selisih total</span><strong className={`font-mono ${closing.difference < 0 ? 'text-brand-orange' : 'text-green-700'}`}>{money(closing.difference)}</strong></p>
              </div>
            </MobileDataCard>
          ))}
          {loading && <p className="py-6 text-center text-sm text-gray-500">Memuat rekap…</p>}
          {loadError && <p role="alert" className="py-6 text-center text-sm text-red-600">{loadError}</p>}
          {!loading && !loadError && !filteredClosings.length && <p className="py-6 text-center text-sm text-gray-500">{closings.length ? 'Tidak ada rekap yang cocok dengan pencarian.' : (date ? 'Belum ada riwayat pada tanggal ini.' : 'Belum ada rekap dalam 30 hari terakhir.')}</p>}
        </div>
        <Pagination {...pagination} itemLabel="rekap" />
      </section>
    </div>
  );
}