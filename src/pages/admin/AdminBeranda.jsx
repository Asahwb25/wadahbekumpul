import React, { useEffect, useState } from 'react';
import PageHeader from '../../components/PageHeader';
import { AlertTriangle, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../../utils/api';

const money = (value) => `Rp${Math.round(Number(value) || 0).toLocaleString('id-ID')}`;
const MAX_INCOMPLETE_SHOWN = 5;

export default function AdminBeranda() {
  const [today, setToday] = useState(null);
  const [hourly, setHourly] = useState([]);
  const [report, setReport] = useState(null);
  const [ingredientUsage, setIngredientUsage] = useState([]);
  const [expenseRows, setExpenseRows] = useState([]);
  const [incompleteMenus, setIncompleteMenus] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    Promise.all([
      api('/dashboard/today'),
      api('/dashboard/hourly'),
      api('/reports/summary'),
      api('/reports/ingredient-usage'),
      api('/menus'),
      api('/expenses'),
    ])
      .then(([todayData, hourlyData, reportData, usageData, menus, expenses]) => {
        if (!active) return;
        setToday(todayData);
        setHourly(hourlyData.hours);
        setReport(reportData.days?.find((day) => day.day === todayData.date) || null);
        setIngredientUsage(usageData);
        setIncompleteMenus(menus.filter((menu) => menu.hpp === null));
        setExpenseRows(expenses);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshKey]);

  const retryLoad = () => {
    setLoading(true);
    setError('');
    setRefreshKey((value) => value + 1);
  };

  const sales = report?.sales ?? today?.sales ?? 0;
  const hpp = report?.hpp ?? 0;
  const grossProfit = report?.gross_profit ?? 0;
  const transactions = report?.transactions ?? today?.transactions ?? 0;
  const cups = report?.cups ?? today?.cups ?? 0;
  const profitLoss = report?.profit_loss ?? 0;
  const playbox = report?.playbox ?? today?.playbox ?? 0;
  const playboxHours = report?.playbox_hours ?? today?.playbox_hours ?? 0;
  const activeExpenseRows = expenseRows.filter((expense) => expense.status !== 'BATAL');
  const allExpensesTotal = activeExpenseRows.reduce((sum, expense) => sum + Number(expense.amount || 0), 0);
  const averageCups = transactions ? (cups / transactions).toFixed(1) : '0';
  const margin = sales ? ((grossProfit / sales) * 100).toFixed(1) : '0';
  const chartHours = hourly.filter((item) => item.hour >= 8 && item.hour <= 21);
  const maxSales = Math.max(...chartHours.map((item) => item.sales), 1);
  const peakHour = hourly.reduce((peak, item) => (
    !peak || item.sales > peak.sales ? item : peak
  ), null);
  const maxUsage = Math.max(...ingredientUsage.map((item) => Number(item.qty_used)), 1);
  const shownIncomplete = incompleteMenus.slice(0, MAX_INCOMPLETE_SHOWN);
  const hiddenIncompleteCount = incompleteMenus.length - shownIncomplete.length;

  return (
    <div className="mx-auto max-w-7xl p-3 md:p-8">
      <PageHeader title="Beranda" subtitle="Ringkasan penjualan, modal, dan laba." />

      {error && (
        <div role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <p>{error}</p>
          <button type="button" onClick={retryLoad} className="mt-2 font-bold underline">Coba lagi</button>
        </div>
      )}

      <div className="mb-4 grid grid-cols-2 gap-3 md:mb-6 md:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border-2 border-brand-maroon bg-brand-orange p-3 text-brand-maroon shadow-[3px_3px_0px_#3E1A2B] md:p-5 md:shadow-[4px_4px_0px_#3E1A2B]">
          <p className="font-bold text-[10px] tracking-wider uppercase mb-1">Penjualan</p>
          <h2 className="mb-1 break-words font-display text-lg font-extrabold md:text-3xl">{loading ? 'Memuat...' : money(sales)}</h2>
          <p className="text-[10px] opacity-80 font-bold">{loading ? 'Memuat data...' : `${transactions} transaksi hari ini`}</p>
        </div>
        <div className="rounded-2xl border-2 border-brand-maroon bg-white p-3 text-brand-maroon shadow-[3px_3px_0px_#3E1A2B] md:p-5 md:shadow-[4px_4px_0px_#3E1A2B]">
          <p className="font-bold text-[10px] tracking-wider uppercase mb-1 text-gray-500">HPP</p>
          <h2 className="mb-1 break-words font-display text-lg font-extrabold md:text-3xl">{loading ? 'Memuat...' : money(hpp)}</h2>
          <p className="text-[10px] font-bold text-gray-500">Dari resep menu terjual</p>
        </div>
        <div className="rounded-2xl border-2 border-brand-maroon bg-brand-maroon p-3 text-white shadow-[3px_3px_0px_#3E1A2B] md:p-5 md:shadow-[4px_4px_0px_#3E1A2B]">
          <p className="font-bold text-[10px] tracking-wider uppercase mb-1 text-gray-300">Laba Kotor</p>
          <h2 className="mb-1 break-words font-display text-lg font-extrabold md:text-3xl">{loading ? 'Memuat...' : money(grossProfit)}</h2>
          <p className="text-[10px] font-bold text-brand-orange">Margin {margin}%</p>
        </div>
        <div className="rounded-2xl border-2 border-brand-maroon bg-white p-3 text-brand-maroon shadow-[3px_3px_0px_#3E1A2B] md:p-5 md:shadow-[4px_4px_0px_#3E1A2B]">
          <p className="font-bold text-[10px] tracking-wider uppercase mb-1 text-gray-500">Jumlah Cup</p>
          <h2 className="mb-1 font-display text-lg font-extrabold md:text-3xl">{loading ? 'Memuat...' : cups.toLocaleString('id-ID')}</h2>
          <p className="text-[10px] font-bold text-gray-500">Rata-rata {averageCups} cup per transaksi</p>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-1 gap-3 md:mb-6 md:gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border-2 border-brand-maroon bg-white p-3 shadow-[3px_3px_0px_#3E1A2B] md:rounded-3xl md:p-6 md:shadow-[4px_4px_0px_#3E1A2B] lg:col-span-2">
          <div className="mb-3 flex items-center justify-between md:mb-6">
            <div>
              <h3 className="text-lg font-bold text-brand-maroon font-display">Penjualan per jam</h3>
              <p className="text-xs text-gray-500 font-medium">
                {peakHour?.sales > 0 ? `Jam ${String(peakHour.hour).padStart(2, '0')}.00 paling ramai hari ini.` : 'Belum ada penjualan hari ini.'}
              </p>
            </div>
            <span className="text-[9px] font-bold text-brand-maroon bg-[#FDF8E8] border border-brand-maroon px-2 py-1 rounded-full">
              DALAM RIBU RUPIAH
            </span>
          </div>
          <div className="mt-5 flex h-36 items-end justify-between gap-1 md:mt-8 md:h-48">
            {chartHours.map((item) => (
              <div key={item.hour} className="flex flex-col items-center flex-1 group">
                <span className="text-[9px] font-bold text-brand-maroon mb-1">
                  {item.sales > 0 ? Math.round(item.sales / 1000) : ''}
                </span>
                <div
                  className={`w-full max-w-[24px] rounded-t-sm border-2 border-brand-maroon ${
                    peakHour?.hour === item.hour && item.sales > 0 ? 'bg-brand-orange' : item.sales > 0 ? 'bg-brand-maroon' : 'bg-[#EBDCA4]'
                  }`}
                  style={{ height: `${item.sales > 0 ? Math.max(8, (item.sales / maxSales) * 150) : 8}px` }}
                ></div>
                <span className={`text-[10px] font-bold mt-2 ${peakHour?.hour === item.hour ? 'text-brand-orange' : 'text-gray-400'}`}>
                  {String(item.hour).padStart(2, '0')}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col rounded-2xl border-2 border-brand-maroon bg-[#FBE5A6] p-3 text-brand-maroon shadow-[3px_3px_0px_#3E1A2B] md:rounded-3xl md:p-6 md:shadow-[4px_4px_0px_#3E1A2B] lg:col-span-1">
          <div className="mb-3 flex items-center gap-2">
            {!loading && incompleteMenus.length === 0
              ? <CheckCircle2 size={20} className="shrink-0" />
              : <AlertTriangle size={20} className="shrink-0" />}
            <h3 className="font-display text-lg font-bold md:text-xl">
              {!loading && incompleteMenus.length === 0 ? 'Data Sudah Lengkap' : 'Data Tidak Lengkap'}
            </h3>
          </div>

          <p className="mb-4 text-xs font-medium leading-relaxed md:text-sm">
            {loading
              ? 'Memuat data...'
              : incompleteMenus.length
                ? `${incompleteMenus.length} menu belum punya resep, jadi HPP-nya belum terhitung. Laba kotor bisa terlihat lebih besar dari aslinya.`
                : 'Semua menu sudah punya resep lengkap, jadi HPP dan laba kotor sudah akurat.'}
          </p>

          {shownIncomplete.length > 0 && (
            <div className="mb-4 space-y-2">
              {shownIncomplete.map((menu) => (
                <div key={menu.id} className="flex items-center justify-between gap-2 rounded-xl border-2 border-brand-maroon bg-[#FDF8E8] px-3 py-2">
                  <span className="min-w-0 truncate text-xs font-bold md:text-sm">{menu.name}</span>
                  <span className="flex shrink-0 items-center gap-1.5 rounded-full border-2 border-brand-maroon bg-[#FBE5A6] px-2.5 py-0.5 text-[9px] font-bold tracking-wide">
                    <span className="h-1.5 w-1.5 rounded-full bg-brand-orange" />
                    BELUM LENGKAP
                  </span>
                </div>
              ))}
              {hiddenIncompleteCount > 0 && (
                <p className="pt-1 text-center text-[11px] font-bold">+{hiddenIncompleteCount} menu lainnya</p>
              )}
            </div>
          )}

          {incompleteMenus.length > 0 && (
            <Link
              to="/admin/daftar-menu"
              className="mt-auto flex w-full items-center justify-center gap-2 rounded-xl border-2 border-brand-maroon bg-brand-orange py-2.5 text-sm font-bold text-brand-maroon shadow-[2px_2px_0px_#3E1A2B] transition-transform active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
            >
              <ArrowUpRight size={16} /> Lengkapi resep
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border-2 border-brand-maroon bg-white p-3 shadow-[3px_3px_0px_#3E1A2B] md:rounded-3xl md:p-6 md:shadow-[4px_4px_0px_#3E1A2B] lg:col-span-2">
          <div className="mb-3 flex items-center justify-between md:mb-6">
            <div>
              <h3 className="text-lg font-bold text-brand-maroon font-display">Pemakaian bahan</h3>
              <p className="text-xs text-gray-500 font-medium">Dihitung dari resep × menu terjual, bukan stok fisik.</p>
            </div>
            <span className="text-[9px] font-bold text-brand-maroon bg-[#EBDCA4] border border-brand-maroon px-2 py-1 rounded-full">TEORETIS</span>
          </div>
          <div className="space-y-4">
            {ingredientUsage.map((item) => (
              <div key={item.ingredient_id} className="flex items-center gap-2 md:gap-4">
                <span className="w-24 text-[11px] font-bold text-brand-maroon md:w-36 md:text-sm">{item.name}</span>
                <div className="flex-1 h-3 bg-[#EBDCA4] rounded-full overflow-hidden border border-brand-maroon">
                  <div
                    className="h-full bg-brand-maroon"
                    style={{ width: `${Math.max(4, (Number(item.qty_used) / maxUsage) * 100)}%` }}
                  ></div>
                </div>
                <span className="w-16 text-right font-mono text-[10px] font-medium text-brand-maroon md:w-20 md:text-xs">
                  {Number(item.qty_used).toLocaleString('id-ID')} {item.unit}
                </span>
              </div>
            ))}
            {!loading && ingredientUsage.length === 0 && (
              <p className="text-sm text-gray-500 text-center py-6">Belum ada pemakaian bahan hari ini.</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 md:gap-4 lg:col-span-1 lg:grid-cols-1">
          <div className="col-span-2 rounded-2xl border-2 border-brand-maroon bg-brand-orange p-3 text-brand-maroon shadow-[3px_3px_0px_#3E1A2B] md:rounded-3xl md:p-6 md:shadow-[4px_4px_0px_#3E1A2B] lg:col-span-1">
            <p className="text-[10px] font-bold tracking-wider uppercase mb-1">Laba Rugi Hari Ini</p>
            <h2 className="mb-2 break-words font-display text-xl font-extrabold md:text-4xl">{loading ? 'Memuat...' : money(profitLoss)}</h2>
            <p className="text-xs font-medium opacity-80">Laba kotor + PlayBox - pengeluaran</p>
          </div>
          <div className="col-span-2 grid grid-cols-2 gap-3 md:col-span-2 md:gap-4 lg:col-span-1">
            <div className="rounded-2xl border-2 border-brand-maroon bg-white p-3 shadow-[2px_2px_0px_#3E1A2B] md:p-4">
              <p className="text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-1">PLAYBOX</p>
              <h3 className="text-xl font-extrabold font-display text-brand-maroon">{money(playbox)}</h3>
              <p className="text-[10px] font-medium text-gray-500 mt-1">{playboxHours} jam sewa</p>
            </div>
            <div className="rounded-2xl border-2 border-brand-maroon bg-white p-3 shadow-[2px_2px_0px_#3E1A2B] md:p-4">
              <p className="text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-1">PENGELUARAN</p>
              <h3 className="text-xl font-extrabold font-display text-brand-maroon">{loading ? 'Memuat...' : money(allExpensesTotal)}</h3>
              <p className="text-[10px] font-medium text-gray-500 mt-1">
                {loading ? 'Memuat data...' : `${activeExpenseRows.length} catatan aktif · semua kategori`}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}