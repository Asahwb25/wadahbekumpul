import React, { useEffect, useState } from 'react';
import PageHeader from '../../components/PageHeader';
import { Receipt, Gamepad2, Wallet, Lock, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api, getUser } from '../../utils/api';

const money = (value) => `Rp${Number(value).toLocaleString('id-ID')}`;

const formatTime = (value) => new Date(value).toLocaleTimeString('id-ID', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Makassar',
});

export default function StaffBeranda() {
  const staffName = getUser()?.name || sessionStorage.getItem('wadah.staffName') || 'Staff';
  const [transactions, setTransactions] = useState([]);
  const [currentShift, setCurrentShift] = useState(null);
  const [playboxRate, setPlayboxRate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([
      api('/transactions'),
      api('/shifts/current'),
      api('/settings/playbox-rate'),
    ])
      .then(([rows, shift, rate]) => {
        if (!active) return;
        setTransactions(rows);
        setCurrentShift(shift);
        setPlayboxRate(rate.rate_per_hour);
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
    setRefreshKey((current) => current + 1);
  };
  const successfulTransactions = transactions.filter((transaction) => transaction.status === 'SELESAI');
  const sales = successfulTransactions.reduce((sum, transaction) => sum + Number(transaction.total_amount), 0);
  const cups = successfulTransactions.reduce((sum, transaction) => sum + Number(transaction.cups), 0);
  const recentTransactions = transactions.slice(0, 4);
  const displayValue = (value) => (loading ? 'Memuat...' : error ? '—' : value);

  return (
    <div className="mx-auto max-w-6xl p-3 md:p-8">
      <PageHeader 
        title="Beranda" 
        subtitle={`Halo, ${staffName}. Semangat jaga kasirnya.`}
      />

      {error && (
        <div role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <p>{error}</p>
          <button type="button" onClick={retryLoad} className="mt-2 font-bold underline">Coba lagi</button>
        </div>
      )}

      {/* 3 KARTU STATISTIK ATAS */}
      <div className="mb-4 grid grid-cols-2 gap-3 md:mb-6 md:gap-6 md:grid-cols-3">
        <div className="rounded-2xl border-2 border-brand-maroon bg-brand-orange p-3 text-brand-maroon shadow-[3px_3px_0px_#3E1A2B] md:rounded-3xl md:p-6 md:shadow-[4px_4px_0px_#3E1A2B]">
          <p className="font-bold text-xs tracking-wider uppercase mb-1">Penjualanmu Hari Ini</p>
          <h2 className="mb-1 break-words font-display text-xl font-extrabold md:text-4xl">{displayValue(money(sales))}</h2>
          <p className="text-xs opacity-80 font-medium">{displayValue(`Dari ${successfulTransactions.length} transaksi berhasil`)}</p>
        </div>

        <div className="rounded-2xl border-2 border-brand-maroon bg-white p-3 text-brand-maroon shadow-[3px_3px_0px_#3E1A2B] md:rounded-3xl md:p-6 md:shadow-[4px_4px_0px_#3E1A2B]">
          <p className="font-bold text-xs tracking-wider uppercase mb-1 text-gray-500">Cup Terjual</p>
          <h2 className="mb-1 font-display text-xl font-extrabold md:text-4xl">{displayValue(cups.toLocaleString('id-ID'))}</h2>
          <p className="text-xs font-medium text-gray-500">{displayValue(`${successfulTransactions.length} transaksi berhasil`)}</p>
        </div>

        <div className="col-span-2 rounded-2xl border-2 border-brand-maroon bg-brand-maroon p-3 text-white shadow-[3px_3px_0px_#3E1A2B] md:col-span-1 md:rounded-3xl md:p-6 md:shadow-[4px_4px_0px_#3E1A2B]">
          <p className="font-bold text-xs tracking-wider uppercase mb-1 text-gray-300">Shift Kamu</p>
          <h2 className="mb-1 mt-1 text-base font-extrabold font-display md:mt-2 md:text-2xl">
            {loading ? 'Memuat...' : error ? '—' : currentShift ? currentShift.shift_label || 'Shift aktif' : 'Tidak ada shift aktif'}
          </h2>
          <p className="text-xs font-medium text-gray-300 mt-2">
            {loading ? 'Memuat status shift...' : error ? 'Status shift tidak tersedia.' : currentShift ? `Dimulai ${formatTime(currentShift.started_at)} WITA` : 'Shift belum berjalan.'}
          </p>
        </div>
      </div>

      {/* 3 TOMBOL AKSI CEPAT */}
      <div className="mb-5 grid grid-cols-2 gap-3 md:mb-8 md:grid-cols-3 md:gap-6">
        <Link to="/staff/kasir" className="flex items-center gap-2 rounded-2xl border-2 border-brand-maroon bg-white p-3 shadow-[2px_2px_0px_#3E1A2B] transition-colors hover:bg-gray-50 active:bg-gray-50 md:gap-4 md:p-5">
          <div className="rounded-xl border-2 border-brand-maroon bg-brand-orange p-2 text-white md:p-3">
            <Receipt size={20} />
          </div>
          <div>
            <h3 className="text-[13px] font-bold text-brand-maroon md:text-base">Buka Kasir</h3>
            <p className="text-[11px] text-gray-500 md:text-xs">Catat pesanan baru</p>
          </div>
        </Link>

        <Link to="/staff/sewa" className="flex items-center gap-2 rounded-2xl border-2 border-brand-maroon bg-white p-3 shadow-[2px_2px_0px_#3E1A2B] transition-colors hover:bg-gray-50 active:bg-gray-50 md:gap-4 md:p-5">
          <div className="rounded-xl border-2 border-brand-maroon bg-[#EBDCA4] p-2 text-brand-maroon md:p-3">
            <Gamepad2 size={20} />
          </div>
          <div>
            <h3 className="text-[13px] font-bold text-brand-maroon md:text-base">Sewa PlayBox</h3>
            <p className="text-[11px] text-gray-500 md:text-xs">{playboxRate === null ? (loading ? 'Memuat tarif...' : 'Tarif tidak tersedia') : `${money(playboxRate)} per jam`}</p>
          </div>
        </Link>

        <Link to="/staff/pengeluaran" className="col-span-2 flex items-center gap-2 rounded-2xl border-2 border-brand-maroon bg-white p-3 shadow-[2px_2px_0px_#3E1A2B] transition-colors hover:bg-gray-50 active:bg-gray-50 md:col-span-1 md:gap-4 md:p-5">
          <div className="rounded-xl border-2 border-brand-maroon bg-[#EBDCA4] p-2 text-brand-maroon md:p-3">
            <Wallet size={20} />
          </div>
          <div>
            <h3 className="text-[13px] font-bold text-brand-maroon md:text-base">Catat Pengeluaran</h3>
            <p className="text-[11px] text-gray-500 md:text-xs">Belanja, listrik, dll.</p>
          </div>
        </Link>
      </div>

      {/* DAFTAR TRANSAKSI TERAKHIR */}
      <div className="mb-4 rounded-2xl border-2 border-brand-maroon bg-white p-3 shadow-[3px_3px_0px_#3E1A2B] md:mb-6 md:rounded-3xl md:p-8 md:shadow-[4px_4px_0px_#3E1A2B]">
        <div className="mb-3 flex items-center justify-between gap-2 md:mb-6">
          <h3 className="font-display text-base font-bold text-brand-maroon md:text-xl">Transaksi terakhirmu</h3>
          
          <Link to="/staff/riwayat" className="text-sm font-bold text-brand-maroon flex items-center gap-1 hover:underline">
            Lihat semua <ArrowRight size={16} />
          </Link>
        </div>

        <div className="flex flex-col gap-2">
          {recentTransactions.map((trx) => (
            <div key={trx.id} className="flex flex-col justify-between rounded-lg border-b border-gray-100 px-2 py-3 transition-colors hover:bg-gray-50 active:bg-gray-50 md:flex-row md:items-center md:border-0">
              
              <div className="flex flex-1 items-start gap-2 md:items-center md:gap-4">
                <span className="font-mono text-sm text-gray-500 w-12 pt-1 md:pt-0">{formatTime(trx.occurred_at)}</span>
                <div className="flex-1">
                  <p className="text-sm font-medium text-brand-maroon">{trx.items_summary || 'Tidak ada rincian menu'}</p>
                  {trx.status === 'BATAL' && <p className="mt-1 text-xs font-bold text-brand-orange">Dibatalkan</p>}
                </div>
              </div>

              <div className="ml-12 mt-2 flex items-center gap-3 md:ml-0 md:mt-0 md:gap-4">
                <span className={`text-[10px] font-bold px-3 py-1 rounded-full border ${
                  trx.payment_method === 'QRIS'
                    ? 'bg-brand-maroon text-white border-brand-maroon' 
                    : 'bg-transparent text-brand-maroon border-brand-maroon'
                }`}>
                  {trx.payment_method}
                </span>
                <span className="font-mono font-medium text-brand-maroon w-24 text-right">
                  {money(trx.total_amount)}
                </span>
              </div>
            </div>
          ))}
          {loading && <p className="py-6 text-center text-sm text-gray-500">Memuat transaksi...</p>}
          {!loading && !error && !recentTransactions.length && <p className="py-6 text-center text-sm text-gray-500">Belum ada transaksi hari ini.</p>}
        </div>
      </div>

      {/* FOOTER INFO (HPP DISEMBUNYIKAN) */}
      <div className="flex w-full items-center gap-2 rounded-2xl border-2 border-brand-maroon bg-[#EBDCA4] p-3 text-brand-maroon md:gap-3 md:p-4">
        <Lock size={18} />
        <p className="text-[13px] font-medium md:text-sm">HPP, margin, dan laba cuma keliatan di akun Admin.</p>
      </div>

    </div>
  );
}