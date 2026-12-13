import React, { useCallback, useEffect, useState } from 'react';
import PageHeader from '../../components/PageHeader';
import { Banknote, CheckCircle2, Gamepad2, QrCode } from 'lucide-react';
import { api } from '../../utils/api';

const money = (value) => `Rp${Number(value).toLocaleString('id-ID')}`;
const formatTime = (iso) =>
  new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' });

export default function AdminSewa() {
  const [duration, setDuration] = useState(2);
  const [payment, setPayment] = useState('Tunai');
  const [rate, setRate] = useState(null);
  const [rentals, setRentals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');

  const loadData = useCallback(async () => {
    setLoadError('');
    try {
      const [rateData, rows] = await Promise.all([api('/settings/playbox-rate'), api('/playbox')]);
      setRate(rateData.rate_per_hour);
      setRentals(rows);
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const pricePerHour = rate ?? 0;
  // Admin melihat sewa semua staff; sewa yang dibatalkan tidak dihitung
  const activeRentals = rentals.filter((item) => item.status === 'SELESAI');
  const totalHours = activeRentals.reduce((sum, item) => sum + item.duration_hours, 0);
  const revenue = activeRentals.reduce((sum, item) => sum + item.amount, 0);

  const addRental = async (event) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setSaved(false);
    setSaveError('');
    try {
      await api('/playbox', {
        method: 'POST',
        body: { duration_hours: duration, payment_method: payment },
      });
      setSaved(true);
      await loadData();
    } catch (err) {
      setSaveError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl p-3 md:p-8">
      <PageHeader title="Sewa PlayBox" subtitle="Catat durasi sewa dan metode pembayaran." />

      {loadError && (
        <div role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <p>{loadError}</p>
          <button type="button" onClick={loadData} className="mt-2 font-bold underline">Coba lagi</button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 md:gap-6 lg:grid-cols-3">
        <form onSubmit={addRental} className="rounded-2xl border-2 border-brand-maroon bg-white p-3 shadow-[3px_3px_0px_#3E1A2B] md:rounded-3xl md:p-8 md:shadow-[4px_4px_0px_#3E1A2B] lg:col-span-2">
          <div className="mb-4 flex items-center gap-3 md:mb-6">
            <div className="p-2 rounded-xl bg-[#EBDCA4] border-2 border-brand-maroon text-brand-maroon"><Gamepad2 size={22} /></div>
            <div>
              <h2 className="font-display text-base font-bold text-brand-maroon md:text-xl">Sewa baru</h2>
              <p className="text-[11px] text-gray-500 md:text-xs">{rate === null ? 'Memuat tarif…' : `Tarif ${money(pricePerHour)} per jam.`}</p>
            </div>
          </div>
          <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Durasi sewa</p>
          <div className="grid grid-cols-4 gap-2 mb-6">
            {[1, 2, 3, 4].map((hours) => (
              <button
                type="button"
                key={hours}
                onClick={() => setDuration(hours)}
                className={`min-h-11 rounded-xl border-2 border-brand-maroon py-2.5 font-bold active:scale-[0.98] ${duration === hours ? 'bg-brand-maroon text-white' : 'bg-white text-brand-maroon'}`}
              >
                {hours} jam
              </button>
            ))}
          </div>
          <label htmlFor="sewa-durasi" className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Atur durasi (jam)</label>
          <input
            id="sewa-durasi"
            type="number"
            min="1"
            max="24"
            value={duration}
            onChange={(event) => setDuration(Math.min(24, Math.max(1, Number(event.target.value) || 1)))}
            className="mb-5 w-full rounded-xl border-2 border-brand-maroon px-3 py-2.5 font-mono text-brand-maroon md:mb-6 md:w-40 md:px-4"
          />
          <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Metode pembayaran</p>
          <div className="flex border-2 border-brand-maroon rounded-xl overflow-hidden mb-6">
            {['QRIS', 'Tunai'].map((method) => (
              <button
                type="button"
                key={method}
                onClick={() => setPayment(method)}
                className={`min-h-11 flex-1 py-2.5 flex items-center justify-center gap-2 text-sm font-bold active:opacity-80 ${payment === method ? 'bg-brand-maroon text-white' : 'text-brand-maroon'}`}
              >
                {method === 'QRIS' ? <QrCode size={17} /> : <Banknote size={17} />}{method}
              </button>
            ))}
          </div>
          <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl border-2 border-brand-maroon bg-[#FCEAE8] p-3 md:mb-6 md:p-5">
            <div>
              <p className="text-xs font-bold text-gray-500 uppercase">Total sewa</p>
              <p className="text-sm text-brand-maroon mt-1">{duration} jam × {money(pricePerHour)}</p>
            </div>
            <p className="text-2xl md:text-3xl font-extrabold font-display text-brand-maroon">{money(duration * pricePerHour)}</p>
          </div>
          <button
            type="submit"
            disabled={saving || rate === null}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border-2 border-brand-maroon bg-brand-orange py-2.5 font-bold text-white shadow-[2px_2px_0px_#3E1A2B] active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <CheckCircle2 size={18} /> {saving ? 'Menyimpan…' : 'Simpan sewa'}
          </button>
          {saveError && <p role="alert" className="mt-3 text-center text-sm font-bold text-red-600">{saveError}</p>}
          {saved && !saveError && <p role="status" className="mt-3 text-center text-sm font-bold text-green-700">Sewa berhasil dicatat.</p>}
        </form>

        <aside className="space-y-3 md:space-y-6">
          <div className="rounded-2xl bg-brand-maroon p-3 text-white shadow-[3px_3px_0px_#3E1A2B] md:rounded-3xl md:p-6 md:shadow-[4px_4px_0px_#3E1A2B]">
            <p className="text-xs font-bold text-gray-300 uppercase tracking-wide">Pendapatan sewa hari ini</p>
            <p className="mt-2 break-words text-xl font-extrabold font-display md:text-3xl">{money(revenue)}</p>
            <p className="text-xs text-gray-300 mt-2">{totalHours} jam disewa · {activeRentals.length} sesi</p>
          </div>
          <div className="rounded-2xl border-2 border-brand-maroon bg-white p-3 shadow-[3px_3px_0px_#3E1A2B] md:rounded-3xl md:p-5 md:shadow-[4px_4px_0px_#3E1A2B]">
            <h3 className="mb-3 font-display text-base font-bold text-brand-maroon md:mb-4 md:text-lg">Sesi terbaru</h3>
            <div className="space-y-4">
              {loading && <p className="text-sm text-gray-500 text-center py-2">Memuat…</p>}
              {rentals.slice(0, 6).map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-2 border-b border-gray-100 pb-3 last:border-0">
                  <div>
                    <p className="text-sm font-bold text-brand-maroon">{item.code} · {item.duration_hours} jam</p>
                    <p className="text-xs text-gray-500">{formatTime(item.occurred_at)} · {item.staff_name} · {item.payment_method}</p>
                  </div>
                  <span className={`text-[10px] font-bold ${item.status === 'BATAL' ? 'text-red-600' : 'text-gray-500'}`}>
                    {item.status === 'BATAL' ? 'Dibatalkan' : 'Selesai'}
                  </span>
                </div>
              ))}
              {!loading && !rentals.length && <p className="text-sm text-gray-500 text-center py-2">Belum ada sewa hari ini.</p>}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
