import React, { useEffect, useMemo, useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import BusyHoursForecast from '../../components/BusyHoursForecast';
import DateNavigator from '../../components/DateNavigator';
import PromoRecommendations from '../../components/PromoRecommendations';
import { formatDate, getTodayDate } from '../../utils/dates';
import { api } from '../../utils/api';

const DAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
// Jam buka kafe 10.00-24.00; 00 dan 01 untuk struk sesudah tengah malam
const HOURS = [...Array.from({ length: 14 }, (_, index) => index + 10), 0, 1];
const money = (value) => `Rp${Math.round(Number(value) || 0).toLocaleString('id-ID')}`;
const decimal = (value) => Number(value || 0).toLocaleString('id-ID', { maximumFractionDigits: 1 });
const hourLabel = (hour) => `${String(hour).padStart(2, '0')}.00`;

function compactMoney(value) {
  const amount = Number(value) || 0;
  if (Math.abs(amount) >= 1_000_000) {
    return `Rp${(amount / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`;
  }
  if (Math.abs(amount) >= 1_000) {
    return `Rp${(amount / 1_000).toLocaleString('id-ID', { maximumFractionDigits: 0 })} rb`;
  }
  return money(amount);
}

function getDateRange(date, period) {
  if (period === 'Harian') return { from: date, to: date };
  const [year, month] = date.split('-').map(Number);
  const lastDay = new Date(year, month, 0).getDate();
  return {
    from: `${year}-${String(month).padStart(2, '0')}-01`,
    to: `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`,
  };
}

function downloadReport(report, period) {
  const rows = [
    ['Jenis', 'Tanggal/Menu', 'Transaksi/Porsi', 'Penjualan/Omzet (Rp)', 'HPP (Rp)', 'Laba (Rp)', 'Margin (%)'],
    ...report.days.map((day) => [
      'Harian', day.day, day.transactions, day.sales, day.hpp, day.gross_profit,
      day.sales ? ((day.gross_profit / day.sales) * 100).toFixed(1) : '',
    ]),
    ...report.menu_margins.map((menu) => [
      'Menu', menu.name, menu.quantity, menu.sales,
      menu.hpp === null ? '' : menu.hpp * menu.quantity,
      menu.margin_rp === null ? '' : menu.margin_rp * menu.quantity,
      menu.margin_pct === null ? '' : menu.margin_pct.toFixed(1),
    ]),
  ];
  const csv = rows.map((row) => row.map((value) => {
    const text = value === null || value === undefined ? '' : String(value);
    return `"${text.replaceAll('"', '""')}"`;
  }).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `laporan-analitik-${period.toLowerCase()}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function MetricCard({ title, value, note, dark = false, accent = false }) {
  const colors = dark
    ? 'bg-brand-maroon text-white'
    : accent
      ? 'bg-brand-orange text-brand-maroon'
      : 'bg-white text-brand-maroon';
  return (
    <div className={`${colors} rounded-2xl border-2 border-brand-maroon p-3 shadow-[3px_3px_0px_#3E1A2B] sm:p-5 sm:shadow-[4px_4px_0px_#3E1A2B]`}>
      <p className={`font-bold text-[10px] tracking-wider uppercase mb-1 ${dark ? 'text-gray-300' : 'opacity-75'}`}>{title}</p>
      <h2 className="mb-1 break-words font-display text-lg font-extrabold sm:text-3xl">{value}</h2>
      <p className={`text-[10px] font-bold ${dark ? 'text-brand-orange' : 'opacity-75'}`}>{note}</p>
    </div>
  );
}

// Prediksi 7 hari: punya state dan jadwal pembaruan sendiri (30 detik)
function WeeklyForecast({ refreshKey }) {
  const [forecast, setForecast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    let inFlight = false;

    async function load(initial = false) {
      if (inFlight) return;
      inFlight = true;
      if (initial) {
        setForecast(null);
        setError('');
        setLoading(true);
      }

      try {
        const data = await api('/reports/predictions?days=7');
        if (active) {
          setForecast(data);
          setError('');
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        inFlight = false;
        if (active) setLoading(false);
      }
    }

    load(true);
    const timer = window.setInterval(() => {
      if (!document.hidden) load();
    }, 30000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [refreshKey]);

  return (
    <section className="mb-4 rounded-2xl border-2 border-brand-maroon bg-white p-3 shadow-[3px_3px_0px_#3E1A2B] md:mb-6 md:rounded-3xl md:p-6 md:shadow-[4px_4px_0px_#3E1A2B]">
      <h3 className="font-display text-base font-bold text-brand-maroon md:text-lg">Prediksi 7 hari ke depan</h3>
      <p className="text-xs text-gray-500 mt-1 mb-4">Diperbarui otomatis tiap 30 detik.</p>

      {error && (
        <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {forecast ? `Gagal memperbarui prediksi: ${error}` : error}
        </div>
      )}
      {loading && !forecast && <p className="py-5 text-center text-sm text-gray-500">Mengambil prediksi...</p>}
      {!loading && !error && !forecast && (
        <p className="py-5 text-center text-sm text-gray-500">Belum ada data prediksi.</p>
      )}

      {forecast && (
        <>
          <div className="flex flex-wrap gap-x-5 gap-y-1 mb-4 text-xs text-gray-500">
            <span>Model struk/jam: <b className="text-brand-maroon">{forecast.model?.regression}</b></span>
            <span>Model gelas: <b className="text-brand-maroon">{forecast.model?.daily_cup_forecast}</b></span>
            <span>Sumber data: <b className="text-brand-maroon">{forecast.data_source === 'csv+database' ? 'CSV + database' : 'CSV historis'}</b></span>
            <span>Data terbaru: <b className="text-brand-maroon">{forecast.data_through || 'belum tersedia'}</b></span>
            <span>Model dilatih sampai: <b className="text-brand-maroon">{forecast.trained_through || 'tidak diketahui'}</b></span>
          </div>
          <p className="mb-3 text-sm font-bold text-brand-maroon">
            Total prediksi: {decimal(forecast.total_gelas)} gelas dalam 7 hari
          </p>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-2 xl:grid-cols-4">
            {(forecast.harian || []).map((day) => {
              const busyHours = (forecast.jam_ramai || [])
                .filter((hour) => hour.tanggal === day.tanggal)
                .sort((a, b) => Number(b.prediksi_struk) - Number(a.prediksi_struk))
                .slice(0, 3);
              return (
                <article key={day.tanggal} className="rounded-2xl border border-brand-maroon/30 bg-[#FDF8E8] p-4">
                  <h4 className="font-bold text-brand-maroon">{day.hari} · {day.tanggal}</h4>
                  <p className="mt-2 text-sm text-gray-700">
                    Prediksi <b>{decimal(day.prediksi_gelas)} gelas</b> · {decimal(day.prediksi_struk_harian)} transaksi
                  </p>
                  <p className="mt-1 text-xs text-gray-600">
                    Jam puncak {hourLabel(day.jam_puncak)} · {day.jumlah_jam_ramai} jam ramai
                  </p>
                  <p className="mt-2 text-xs text-gray-600">
                    Jam ramai teratas: {busyHours.map((hour) => hourLabel(hour.jam)).join(', ') || 'belum tersedia'}
                  </p>
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}

export default function AdminLaporan() {
  const [reportDate, setReportDate] = useState(getTodayDate);
  const [period, setPeriod] = useState('Bulanan');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [lastDataDate, setLastDataDate] = useState(null);
  const { from: rangeFrom, to: rangeTo } = getDateRange(reportDate, period);

  // Tanggal terakhir yang punya transaksi, supaya halaman kosong bisa diarahkan ke data yang ada
  useEffect(() => {
    let active = true;
    const query = new URLSearchParams({ from: '2020-01-01', to: getTodayDate() });
    api(`/reports/summary?${query}`)
      .then((data) => {
        const last = data.days.filter((day) => day.transactions > 0).map((day) => day.day).sort().pop();
        if (active && last) setLastDataDate(last);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    let inFlight = false;

    async function load(initial = false) {
      if (inFlight) return;
      inFlight = true;
      if (initial) {
        setLoading(true);
        setReport(null);
        setError('');
        setLastUpdated(null);
      }

      try {
        const query = new URLSearchParams({ from: rangeFrom, to: rangeTo }).toString();
        const data = await api(`/reports/analytics?${query}`);
        // API mengirim margin berupa pecahan (0,856); di layar dipakai persen (85,6)
        const normalized = {
          ...data,
          menu_margins: data.menu_margins.map((menu) => ({
            ...menu,
            margin_pct: menu.margin_pct === null ? null : menu.margin_pct * 100,
          })),
        };
        if (active) {
          setReport(normalized);
          setError('');
          setLastUpdated(new Date());
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        inFlight = false;
        if (active) setLoading(false);
      }
    }

    load(true);
    const timer = window.setInterval(() => {
      if (!document.hidden) load();
    }, 15000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [rangeFrom, rangeTo, refreshKey]);

  const totals = report?.totals;
  const dailyRows = useMemo(
    () => [...(report?.days || [])].sort((a, b) => a.day.localeCompare(b.day)),
    [report]
  );
  // Hanya menu dengan HPP lengkap (margin tidak null)
  const marginRows = useMemo(
    () => (report?.menu_margins || [])
      .filter((menu) => menu.margin_pct !== null)
      .sort((a, b) => b.margin_pct - a.margin_pct)
      .slice(0, 8),
    [report]
  );
  const hourly = report?.hourly || [];
  const peak = hourly.reduce((best, cell) => (
    cell.average_transactions > (best?.average_transactions || 0) ? cell : best
  ), null);
  const peakAverage = peak?.average_transactions || 0;
  const maxDailySales = Math.max(...dailyRows.map((day) => Number(day.sales) || 0), 1);
  const maxMargin = Math.max(...marginRows.map((menu) => Number(menu.margin_pct) || 0), 1);
  const grossMargin = totals?.sales ? ((totals.gross_profit / totals.sales) * 100).toFixed(1) : '0.0';
  const incompleteDays = dailyRows.filter((day) => day.hpp_incomplete).length;
  const periodIsEmpty = !loading && report && (totals?.transactions || 0) === 0;
  const titleRange = period === 'Bulanan'
    ? formatDate(reportDate, { month: 'long', year: 'numeric' })
    : formatDate(reportDate, { day: 'numeric', month: 'short', year: 'numeric' });

  const retryLoad = () => {
    setRefreshKey((value) => value + 1);
  };

  return (
    <div className="mx-auto max-w-7xl p-3 md:p-8">
      <div className="mb-4 flex flex-col justify-between gap-3 md:mb-6 md:gap-4 xl:flex-row xl:items-center">
        <div>
          <h1 className="font-display text-xl font-extrabold text-brand-maroon md:text-3xl">Laporan & analitik</h1>
          <p className="mt-1 text-[13px] font-sans text-gray-500 md:text-base">Penjualan, margin menu, dan pola transaksi dari data operasional.</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center md:gap-3">
          <div className="w-full sm:w-[360px]">
            <DateNavigator value={reportDate} onChange={setReportDate} />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex min-h-10 overflow-hidden rounded-full border-2 border-brand-maroon bg-white">
              {['Bulanan', 'Harian'].map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setPeriod(option)}
                  className={`min-h-10 px-4 text-[13px] font-bold active:opacity-80 md:text-sm ${period === option ? 'bg-brand-maroon text-white' : 'text-brand-maroon hover:bg-gray-50'}`}
                >
                  {option}
                </button>
              ))}
            </div>
            <span className="rounded-full border-2 border-brand-maroon bg-white px-3 py-2 text-[13px] font-bold text-brand-maroon md:px-4 md:text-sm">
              {titleRange}
            </span>
            <button
              type="button"
              onClick={() => report && downloadReport(report, period)}
              disabled={!report}
              className="flex min-h-10 items-center gap-1 px-2 text-sm font-bold text-brand-maroon hover:underline active:opacity-70 disabled:opacity-40"
            >
              <Download size={16} /> CSV
            </button>
            <button
              type="button"
              onClick={retryLoad}
              aria-label="Muat ulang laporan"
              className="flex min-h-10 items-center gap-1 rounded-lg border border-brand-maroon bg-white px-3 py-2 text-sm font-bold text-brand-maroon hover:bg-gray-50 active:bg-gray-50"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Perbarui
            </button>
          </div>
        </div>
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-500 md:mb-4 md:text-xs">
        <span>
          {lastUpdated
            ? `Data diperbarui ${lastUpdated.toLocaleTimeString('id-ID')} · otomatis setiap 15 detik`
            : 'Mengambil data analitik...'}
        </span>
        <span>Hanya transaksi selesai · zona waktu WITA</span>
      </div>

      {error && (
        <div role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <p>{report ? `Gagal memperbarui data: ${error}` : error}</p>
          {!report && <button type="button" onClick={retryLoad} className="mt-2 font-bold underline">Coba lagi</button>}
        </div>
      )}

      {periodIsEmpty && lastDataDate && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
          <span>
            Belum ada transaksi pada periode ini. Transaksi terakhir tercatat pada <span className="font-bold">{formatDate(lastDataDate)}</span>.
          </span>
          <button
            type="button"
            onClick={() => setReportDate(lastDataDate)}
            className="rounded-lg border border-amber-400 bg-white px-3 py-1 text-xs font-bold text-amber-800 hover:bg-amber-100"
          >
            Lihat tanggal itu
          </button>
        </div>
      )}

      {incompleteDays > 0 && (
        <p className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-medium text-amber-800">
          HPP belum lengkap pada {incompleteDays} hari, jadi laba kotor dan laba rugi di bawah masih lebih besar dari yang sebenarnya.
        </p>
      )}

      <div className="mb-4 grid grid-cols-2 gap-3 md:mb-6 md:gap-4 lg:grid-cols-4">
        <MetricCard title="Penjualan bersih" value={loading ? 'Memuat...' : compactMoney(totals?.sales)} note={`${(totals?.transactions || 0).toLocaleString('id-ID')} transaksi`} accent />
        <MetricCard title="Laba kotor" value={loading ? 'Memuat...' : compactMoney(totals?.gross_profit)} note={`Margin ${grossMargin}% · penjualan dikurangi HPP`} />
        <MetricCard title="Pengeluaran" value={loading ? 'Memuat...' : compactMoney(totals?.expenses_deducted)} note="Pengeluaran di luar biaya HPP" />
        <MetricCard title="Laba rugi" value={loading ? 'Memuat...' : compactMoney(totals?.profit_loss)} note={`${(totals?.cups || 0).toLocaleString('id-ID')} cup terjual`} dark />
      </div>

      <div className="mb-4 grid grid-cols-1 gap-3 md:mb-6 md:gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border-2 border-brand-maroon bg-white p-3 shadow-[3px_3px_0px_#3E1A2B] md:rounded-3xl md:p-6 md:shadow-[4px_4px_0px_#3E1A2B]">
          <h3 className="mb-1 font-display text-base font-bold text-brand-maroon md:text-lg">Margin per menu</h3>
          <p className="mb-4 text-[11px] font-medium text-gray-500 md:mb-6 md:text-xs">Menu dengan HPP lengkap, margin per porsi; jumlah terjual mengikuti periode.</p>
          {marginRows.length ? (
            <div className="space-y-4">
              {marginRows.map((menu) => (
                <div key={menu.id} className="grid grid-cols-[minmax(90px,1fr)_2fr_auto] items-center gap-3">
                  <span className="truncate text-sm font-bold text-brand-maroon" title={menu.name}>{menu.name}</span>
                  <div className="h-3 rounded-full border border-brand-maroon bg-[#EBDCA4] overflow-hidden">
                    <div className="h-full bg-brand-maroon" style={{ width: `${Math.max(3, (menu.margin_pct / maxMargin) * 100)}%` }} />
                  </div>
                  <span className="w-16 text-right font-mono text-xs text-brand-maroon">{decimal(menu.margin_pct)}%</span>
                  <span className="col-start-2 col-span-2 -mt-2 text-[10px] text-gray-500">
                    {menu.quantity.toLocaleString('id-ID')} terjual · laba/porsi {money(menu.margin_rp)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-gray-500">{loading ? 'Memuat data menu...' : 'Belum ada menu dengan HPP lengkap.'}</p>
          )}
        </section>

        <section className="rounded-2xl border-2 border-brand-maroon bg-white p-3 shadow-[3px_3px_0px_#3E1A2B] md:rounded-3xl md:p-6 md:shadow-[4px_4px_0px_#3E1A2B]">
          <h3 className="mb-1 font-display text-base font-bold text-brand-maroon md:text-lg">Pola jam ramai</h3>
          <p className="text-xs text-gray-500 font-medium mb-4">Rata-rata transaksi per hari beroperasi menurut hari dan jam.</p>
          <div className="overflow-x-auto custom-scrollbar pb-2">
            <div className="min-w-[590px]">
              <div className="flex ml-9 mb-1">
                {HOURS.map((hour) => (
                  <span key={hour} className="flex-1 text-center text-[9px] font-bold text-gray-400">{String(hour).padStart(2, '0')}</span>
                ))}
              </div>
              {DAYS.map((day, dayIndex) => (
                <div key={day} className="flex items-center mb-1">
                  <span className="w-9 text-[10px] font-bold text-gray-500">{day}</span>
                  <div className="flex flex-1 gap-1">
                    {HOURS.map((hour) => {
                      const cell = hourly.find((value) => value.weekday === dayIndex + 1 && value.hour === hour);
                      const level = cell?.average_transactions || 0;
                      const intensity = peakAverage ? Math.min(level / peakAverage, 1) : 0;
                      const color = intensity > 0.75 ? '#6B263F' : intensity > 0.5 ? '#E07B39' : intensity > 0.2 ? '#EBDCA4' : '#FDF8E8';
                      return (
                        <div
                          key={hour}
                          title={`${day} ${hourLabel(hour)} · ${decimal(level)} transaksi/hari`}
                          className="flex-1 aspect-square rounded-[2px] border border-gray-200"
                          style={{ backgroundColor: color }}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap justify-between items-center gap-2 mt-4 border-t border-gray-100 pt-3">
            <p className="text-xs font-bold text-brand-maroon">
              {peakAverage
                ? `Puncak: ${DAYS[peak.weekday - 1]} ${hourLabel(peak.hour)} · ${decimal(peakAverage)} transaksi/hari`
                : 'Belum ada transaksi pada periode ini'}
            </p>
            <span className="text-[9px] text-gray-500">Rendah <span className="mx-1 text-[#EBDCA4]">■</span><span className="text-[#E07B39]">■</span><span className="text-[#6B263F]">■</span> Tinggi</span>
          </div>
        </section>
      </div>

      <WeeklyForecast refreshKey={refreshKey} />

      <BusyHoursForecast targetDate={reportDate} />

      <section className="mb-4 rounded-2xl border-2 border-brand-maroon bg-white p-3 shadow-[3px_3px_0px_#3E1A2B] md:mb-6 md:rounded-3xl md:p-6 md:shadow-[4px_4px_0px_#3E1A2B]">
        <h3 className="mb-1 font-display text-base font-bold text-brand-maroon md:text-lg">Tren penjualan</h3>
        <p className="text-xs text-gray-500 font-medium mb-6">Omzet harian berdasarkan tanggal transaksi; perbarui otomatis saat ada transaksi baru.</p>
        {dailyRows.length ? (
          <div className="h-56 overflow-x-auto custom-scrollbar">
            <div className="flex h-full min-w-full items-end gap-1 border-b border-l border-gray-200 px-2">
              {dailyRows.map((day) => {
                const sales = Number(day.sales) || 0;
                const barHeight = sales > 0 ? Math.max(3, (sales / maxDailySales) * 175) : 2;
                return (
                  <div key={day.day} className="flex h-full min-w-[12px] flex-1 flex-col items-center justify-end">
                    <div
                      title={`${formatDate(day.day)} · ${money(sales)} · ${day.transactions} transaksi`}
                      className={`w-full max-w-8 rounded-t-sm ${sales ? 'bg-brand-maroon hover:bg-brand-orange' : 'bg-gray-200'}`}
                      style={{ height: `${barHeight}px` }}
                    />
                    <span className="mt-2 text-[9px] text-gray-500">{day.day.slice(-2)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <p className="py-8 text-center text-sm text-gray-500">{loading ? 'Memuat tren...' : 'Belum ada transaksi pada periode ini.'}</p>
        )}
      </section>

      <PromoRecommendations targetDate={reportDate} />
    </div>
  );
}