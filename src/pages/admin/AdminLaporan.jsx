import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Download, FileSpreadsheet, RefreshCw } from 'lucide-react';
import BusyHoursForecast from '../../components/BusyHoursForecast';
import PromoRecommendations from '../../components/PromoRecommendations';
import { addDays, formatDate, getTodayDate } from '../../utils/dates';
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

/* ---------- Export Excel (.xlsx) ---------- */

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const COLOR_MAROON = 'FF3E1A2B';
const COLOR_AMBER = 'FFFFF4D6';
const FMT_RP = '"Rp"#,##0';
const FMT_PCT = '0.0%';
const FMT_INT = '#,##0';

// Hari tanpa HPP lengkap: margin 100% itu menyesatkan, jadi ditandai dan margin dikosongkan
const isHppIncomplete = (day) => Boolean(day.hpp_incomplete) || (Number(day.sales) > 0 && !Number(day.hpp));

// Pakai UTC supaya tanggal tidak mundur sehari saat dibuka di Excel
const toExcelDate = (isoDay) => {
  const [year, month, day] = isoDay.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
};

function styleHeader(row) {
  row.height = 24;
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR_MAROON } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  });
}

function buildTable(sheet, columns, rows) {
  sheet.columns = columns.map(({ key, header, width }) => ({ key, header, width }));
  styleHeader(sheet.getRow(1));
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
  return rows.map((data) => {
    const row = sheet.addRow(data);
    columns.forEach((column) => {
      const cell = row.getCell(column.key);
      if (column.fmt) cell.numFmt = column.fmt;
      if (column.align) cell.alignment = { horizontal: column.align };
    });
    return row;
  });
}

async function downloadReport(report, { period, from, to }) {
  // Dimuat hanya saat tombol diklik, supaya halaman tidak berat di awal
  const ExcelJS = (await import('exceljs')).default;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Wadah Berkumpul';
  workbook.created = new Date();

  const days = [...(report.days || [])].sort((a, b) => a.day.localeCompare(b.day));
  const totals = report.totals || {};
  const incompleteDays = days.filter(isHppIncomplete).length;
  const totalSales = Number(totals.sales) || 0;
  const totalGross = Number(totals.gross_profit) || 0;
  const totalHpp = totals.hpp ?? days.reduce((sum, day) => sum + (Number(day.hpp) || 0), 0);

  /* --- Sheet 1: Ringkasan --- */
  const summary = workbook.addWorksheet('Ringkasan');
  summary.columns = [{ width: 26 }, { width: 22 }, { width: 58 }];
  summary.mergeCells('A1:C1');
  summary.getCell('A1').value = 'Laporan Analitik · Wadah Berkumpul';
  summary.getCell('A1').font = { bold: true, size: 16, color: { argb: COLOR_MAROON } };
  summary.getRow(1).height = 28;
  summary.getCell('A2').value = 'Periode';
  summary.getCell('B2').value = from === to ? formatDate(from) : `${formatDate(from)} s/d ${formatDate(to)}`;
  summary.getCell('A3').value = 'Jenis laporan';
  summary.getCell('B3').value = period;
  summary.getCell('A4').value = 'Dibuat pada';
  summary.getCell('B4').value = `${new Date().toLocaleString('id-ID')} (waktu perangkat)`;
  ['A2', 'A3', 'A4'].forEach((ref) => { summary.getCell(ref).font = { bold: true }; });

  const summaryHeader = summary.getRow(6);
  summaryHeader.values = ['Ukuran', 'Nilai', 'Keterangan'];
  styleHeader(summaryHeader);
  const metrics = [
    ['Penjualan bersih', totalSales, FMT_RP, 'Hanya transaksi selesai'],
    ['HPP', Number(totalHpp) || 0, FMT_RP, incompleteDays ? `Belum lengkap pada ${incompleteDays} hari, jadi laba terlihat lebih besar dari aslinya` : 'Dari resep menu terjual'],
    ['Laba kotor', totalGross, FMT_RP, 'Penjualan dikurangi HPP'],
    ['Margin kotor', totalSales ? totalGross / totalSales : null, FMT_PCT, incompleteDays ? 'Kurang akurat karena HPP belum lengkap' : 'Laba kotor dibagi penjualan'],
    ['PlayBox', Number(totals.playbox) || 0, FMT_RP, `${days.reduce((sum, day) => sum + (Number(day.playbox_hours) || 0), 0)} jam sewa`],
    ['Pengeluaran', Number(totals.expenses_deducted) || 0, FMT_RP, 'Pengeluaran di luar biaya HPP'],
    ['Laba rugi', Number(totals.profit_loss) || 0, FMT_RP, 'Laba kotor + PlayBox - pengeluaran'],
    ['Jumlah transaksi', Number(totals.transactions) || 0, FMT_INT, ''],
    ['Cup terjual', Number(totals.cups) || 0, FMT_INT, ''],
  ];
  metrics.forEach(([label, value, fmt, note]) => {
    const row = summary.addRow([label, value, note]);
    row.getCell(1).font = { bold: true };
    row.getCell(2).numFmt = fmt;
    row.getCell(2).alignment = { horizontal: 'right' };
    row.getCell(3).font = { color: { argb: 'FF6B7280' } };
  });

  /* --- Sheet 2: Harian --- */
  const daily = workbook.addWorksheet('Harian');
  const has = (key) => days.some((day) => day[key] !== undefined && day[key] !== null);
  const dayColumns = [
    { key: 'date', header: 'Tanggal', width: 14, fmt: 'dd/mm/yyyy', align: 'left' },
    { key: 'transactions', header: 'Transaksi', width: 12, fmt: FMT_INT, sum: true },
    ...(has('cups') ? [{ key: 'cups', header: 'Cup', width: 10, fmt: FMT_INT, sum: true }] : []),
    { key: 'sales', header: 'Penjualan', width: 16, fmt: FMT_RP, sum: true },
    { key: 'hpp', header: 'HPP', width: 16, fmt: FMT_RP, sum: true },
    { key: 'gross_profit', header: 'Laba kotor', width: 16, fmt: FMT_RP, sum: true },
    { key: 'margin', header: 'Margin kotor', width: 14, fmt: FMT_PCT },
    ...(has('playbox') ? [{ key: 'playbox', header: 'PlayBox', width: 16, fmt: FMT_RP, sum: true }] : []),
    ...(has('playbox_hours') ? [{ key: 'playbox_hours', header: 'Jam sewa', width: 11, fmt: FMT_INT, sum: true }] : []),
    ...(has('expenses_deducted') ? [{ key: 'expenses_deducted', header: 'Pengeluaran', width: 16, fmt: FMT_RP, sum: true }] : []),
    ...(has('profit_loss') ? [{ key: 'profit_loss', header: 'Laba rugi', width: 16, fmt: FMT_RP, sum: true }] : []),
    { key: 'status', header: 'Status HPP', width: 16, align: 'center' },
  ];
  const dayData = days.map((day) => {
    const incomplete = isHppIncomplete(day);
    const sales = Number(day.sales) || 0;
    const gross = Number(day.gross_profit) || 0;
    return {
      date: toExcelDate(day.day),
      transactions: Number(day.transactions) || 0,
      cups: day.cups,
      sales,
      hpp: Number(day.hpp) || 0,
      gross_profit: gross,
      margin: incomplete || !sales ? null : gross / sales,
      playbox: day.playbox,
      playbox_hours: day.playbox_hours,
      expenses_deducted: day.expenses_deducted,
      profit_loss: day.profit_loss,
      status: incomplete ? 'Belum lengkap' : 'Lengkap',
      _incomplete: incomplete,
    };
  });
  const dayRows = buildTable(daily, dayColumns, dayData);
  dayRows.forEach((row, index) => {
    if (!dayData[index]._incomplete) return;
    row.eachCell({ includeEmpty: true }, (cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR_AMBER } };
    });
  });
  if (dayData.length) {
    const lastDataRow = daily.rowCount;
    const totalRow = daily.addRow({});
    totalRow.getCell('date').value = 'Total';
    const sums = {};
    dayColumns.filter((column) => column.sum).forEach((column) => {
      const letter = daily.getColumn(column.key).letter;
      const result = dayData.reduce((sum, row) => sum + (Number(row[column.key]) || 0), 0);
      sums[column.key] = result;
      totalRow.getCell(column.key).value = { formula: `SUM(${letter}2:${letter}${lastDataRow})`, result };
      totalRow.getCell(column.key).numFmt = column.fmt;
    });
    const salesLetter = daily.getColumn('sales').letter;
    const grossLetter = daily.getColumn('gross_profit').letter;
    totalRow.getCell('margin').value = {
      formula: `IF(${salesLetter}${totalRow.number}=0,"",${grossLetter}${totalRow.number}/${salesLetter}${totalRow.number})`,
      result: sums.sales ? sums.gross_profit / sums.sales : '',
    };
    totalRow.getCell('margin').numFmt = FMT_PCT;
    totalRow.eachCell({ includeEmpty: true }, (cell) => {
      cell.font = { bold: true };
      cell.border = { top: { style: 'medium', color: { argb: COLOR_MAROON } } };
    });
  }
  if (incompleteDays) {
    daily.addRow({});
    const note = daily.addRow({ date: `Baris kuning: HPP belum lengkap, margin sengaja dikosongkan (${incompleteDays} hari).` });
    note.getCell('date').font = { italic: true, color: { argb: 'FF92400E' } };
  }

  /* --- Sheet 3: Margin Menu --- */
  const menuSheet = workbook.addWorksheet('Margin Menu');
  const menuColumns = [
    { key: 'name', header: 'Menu', width: 28 },
    { key: 'quantity', header: 'Terjual (porsi)', width: 15, fmt: FMT_INT },
    { key: 'sales', header: 'Penjualan', width: 16, fmt: FMT_RP },
    { key: 'hpp', header: 'HPP / porsi', width: 15, fmt: FMT_RP },
    { key: 'margin_rp', header: 'Laba / porsi', width: 15, fmt: FMT_RP },
    { key: 'margin_pct', header: 'Margin', width: 11, fmt: FMT_PCT },
    { key: 'total_hpp', header: 'Total HPP', width: 16, fmt: FMT_RP },
    { key: 'total_profit', header: 'Total laba', width: 16, fmt: FMT_RP },
    { key: 'status', header: 'Status resep', width: 16, align: 'center' },
  ];
  const menuData = [...(report.menu_margins || [])]
    .sort((a, b) => (Number(b.sales) || 0) - (Number(a.sales) || 0))
    .map((menu) => {
      const complete = menu.hpp !== null && menu.hpp !== undefined;
      const quantity = Number(menu.quantity) || 0;
      return {
        name: menu.name,
        quantity,
        sales: Number(menu.sales) || 0,
        hpp: complete ? Number(menu.hpp) : null,
        margin_rp: complete ? Number(menu.margin_rp) : null,
        // margin_pct di layar sudah berbentuk persen (85,6); Excel butuh pecahan (0,856)
        margin_pct: complete && menu.margin_pct !== null ? menu.margin_pct / 100 : null,
        total_hpp: complete ? Number(menu.hpp) * quantity : null,
        total_profit: complete ? Number(menu.margin_rp) * quantity : null,
        status: complete ? 'Lengkap' : 'Belum lengkap',
        _incomplete: !complete,
      };
    });
  const menuRows = buildTable(menuSheet, menuColumns, menuData);
  if (!menuData.length) {
    menuSheet.addRow({ name: 'Belum ada data margin menu pada periode ini. Biasanya karena resep/HPP menu belum lengkap.' })
      .getCell('name').font = { italic: true, color: { argb: 'FF6B7280' } };
  }
  menuRows.forEach((row, index) => {
    if (!menuData[index]._incomplete) return;
    row.eachCell({ includeEmpty: true }, (cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR_AMBER } };
    });
  });
  if (menuData.length) {
    menuSheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: menuColumns.length } };
  }

  /* --- Sheet 4: Jam Ramai --- */
  const busy = workbook.addWorksheet('Jam Ramai');
  busy.columns = [{ width: 10 }, ...HOURS.map(() => ({ width: 7.5 }))];
  const busyHeader = busy.getRow(1);
  busyHeader.values = ['Hari', ...HOURS.map(hourLabel)];
  styleHeader(busyHeader);
  busy.views = [{ state: 'frozen', xSplit: 1, ySplit: 1 }];
  DAYS.forEach((day, dayIndex) => {
    const row = busy.addRow([
      day,
      ...HOURS.map((hour) => {
        const cell = (report.hourly || []).find((value) => value.weekday === dayIndex + 1 && value.hour === hour);
        return cell ? Number(Number(cell.average_transactions).toFixed(2)) : 0;
      }),
    ]);
    row.getCell(1).font = { bold: true };
    row.eachCell((cell, column) => {
      if (column > 1) {
        cell.numFmt = '0.0';
        cell.alignment = { horizontal: 'center' };
      }
    });
  });
  const lastColumnLetter = busy.getColumn(HOURS.length + 1).letter;
  busy.addConditionalFormatting({
    ref: `B2:${lastColumnLetter}${DAYS.length + 1}`,
    rules: [{
      type: 'colorScale',
      cfvo: [{ type: 'min' }, { type: 'max' }],
      color: [{ argb: 'FFFDF8E8' }, { argb: 'FF6B263F' }],
    }],
  });
  busy.addRow([]);
  busy.addRow(['Angka = rata-rata transaksi per hari beroperasi. Makin gelap makin ramai.']).getCell(1).font = { italic: true, color: { argb: 'FF6B7280' } };

  /* --- Simpan --- */
  const buffer = await workbook.xlsx.writeBuffer();
  const url = URL.createObjectURL(new Blob([buffer], { type: XLSX_MIME }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `laporan-${period.toLowerCase()}-${period === 'Bulanan' ? from.slice(0, 7) : from}.xlsx`;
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
  const datePickerRef = useRef(null);
  const [period, setPeriod] = useState('Bulanan');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [lastDataDate, setLastDataDate] = useState(null);
  const [exporting, setExporting] = useState(false);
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
  const retryLoad = () => {
    setRefreshKey((value) => value + 1);
  };

  const openDatePicker = () => {
    const datePicker = datePickerRef.current;
    if (!datePicker) return;
    if (typeof datePicker.showPicker === 'function') {
      datePicker.showPicker();
    } else {
      datePicker.click();
    }
  };

  const exportExcel = async () => {
    if (!report || exporting) return;
    setExporting(true);
    try {
      await downloadReport(report, { period, from: rangeFrom, to: rangeTo });
    } catch (err) {
      setError(`Gagal membuat file Excel: ${err.message}`);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl p-3 md:p-8">
      <header className="mb-4 md:mb-6">
        <div>
          <h1 className="font-display text-xl font-extrabold text-brand-maroon md:text-3xl">Laporan & analitik</h1>
          <p className="mt-1 text-[13px] font-sans text-gray-500 md:text-base">Penjualan, margin menu, dan pola transaksi dari data operasional.</p>
        </div>
      </header>

      <section
        aria-label="Filter laporan"
        className="mb-3 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 md:mb-4 md:flex md:gap-3"
      >
        <div className="col-span-2 row-start-1 flex h-[52px] w-full items-center gap-1 rounded-2xl border-2 border-brand-maroon bg-white p-1 md:order-2 md:col-span-1 md:row-auto md:flex-1">
          <button
            type="button"
            aria-label="Tanggal sebelumnya"
            onClick={() => setReportDate(addDays(reportDate, -1))}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-brand-maroon transition-colors hover:bg-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange"
          >
            <ChevronLeft size={19} />
          </button>
          <button
            type="button"
            onClick={openDatePicker}
            aria-label={`Pilih tanggal laporan: ${formatDate(reportDate, { day: 'numeric', month: 'long', year: 'numeric' })}`}
            className="flex h-full min-w-0 flex-1 items-center justify-center gap-2 rounded-lg px-1 text-sm font-bold text-brand-maroon focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/50"
          >
            <CalendarDays size={17} className="shrink-0" />
            <span className="truncate">{formatDate(reportDate, { day: 'numeric', month: 'long', year: 'numeric' })}</span>
          </button>
          <input
            ref={datePickerRef}
            type="date"
            aria-label="Pilih tanggal laporan"
            value={reportDate}
            onChange={(event) => event.target.value && setReportDate(event.target.value)}
            className="sr-only"
          />
          <button
            type="button"
            aria-label="Tanggal berikutnya"
            onClick={() => setReportDate(addDays(reportDate, 1))}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-brand-maroon transition-colors hover:bg-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange"
          >
            <ChevronRight size={19} />
          </button>
        </div>

        <div className="col-start-1 row-start-2 w-fit md:order-1 md:col-auto md:row-auto">
          <div className="flex min-h-10 overflow-hidden rounded-full border-2 border-brand-maroon bg-white">
            {['Bulanan', 'Harian'].map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setPeriod(option)}
                className={`min-h-9 px-3 text-xs font-bold active:opacity-80 sm:px-4 sm:text-[13px] ${period === option ? 'bg-brand-maroon text-white' : 'text-brand-maroon hover:bg-gray-50'}`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        <div className="col-start-2 row-start-2 ml-auto flex items-center gap-2 md:order-3 md:col-auto md:row-auto md:ml-auto">
          <button
            type="button"
            onClick={retryLoad}
            aria-label="Muat ulang laporan"
            title="Perbarui laporan"
            className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-brand-maroon bg-white text-brand-maroon hover:bg-gray-50 active:bg-gray-50"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            type="button"
            onClick={exportExcel}
            aria-label={exporting ? 'Membuat file Excel' : 'Unduh laporan Excel'}
            title={exporting ? 'Membuat file Excel' : 'Unduh laporan Excel'}
            disabled={!report || exporting}
            className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-brand-maroon bg-white text-brand-maroon hover:bg-gray-50 active:bg-gray-50 disabled:opacity-40"
          >
            {exporting ? <FileSpreadsheet size={16} /> : <Download size={16} />}
          </button>
        </div>
      </section>

      <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-gray-500 md:mb-4 md:text-xs">
        <span title="Data diperbarui otomatis tiap 15 detik">
          {lastUpdated
            ? `Diperbarui ${lastUpdated.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`
            : 'Mengambil data analitik...'}
        </span>
        <span aria-hidden="true">·</span>
        <span>Transaksi selesai</span>
        <span aria-hidden="true">·</span>
        <span>WITA</span>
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