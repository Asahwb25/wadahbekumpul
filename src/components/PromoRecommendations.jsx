import React, { useEffect, useRef, useState } from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';
import { api } from '../utils/api';
import { formatDate } from '../utils/dates';

const PERIODS = [14, 60, 180];

const money = (value) => `Rp${Math.round(Number(value) || 0).toLocaleString('id-ID')}`;
const todayWita = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Makassar' });
const shortDate = (iso) => new Date(iso).toLocaleDateString('id-ID', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Makassar',
});

function discountLabel(discount) {
  return discount.type === 'nominal' ? `Diskon ${money(discount.value)}` : `Diskon ${discount.value}%`;
}

function RecommendationCard({ item }) {
  const margin = item.margin_checked && item.promo_margin_pct !== null
    ? `Margin setelah promo ${(item.promo_margin_pct * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`
    : 'Margin belum bisa diperiksa karena HPP menu ini belum lengkap';
  return (
    <article className="flex flex-col justify-between rounded-2xl border-2 border-brand-maroon bg-white p-3 shadow-[2px_2px_0px_#3E1A2B] md:p-5">
      <div>
        <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-gray-500">
          #{item.rank} paling lambat{item.category ? ` · ${item.category}` : ''}
        </p>
        <h4 className="font-display font-bold text-brand-maroon">{item.name}</h4>
        <p className="mt-3 font-mono text-sm text-brand-maroon">
          <span className="text-gray-400 line-through">{money(item.original_price)}</span>{' '}
          <span className="text-lg font-extrabold">{money(item.promo_price)}</span>
        </p>
        <p className="mt-1 text-xs font-bold text-brand-orange">
          {discountLabel(item.discount)} (≈ {item.discount.effective_percent.toLocaleString('id-ID', { maximumFractionDigits: 1 })}% dari harga)
        </p>
        <p className="mt-3 text-xs leading-relaxed text-gray-600">{item.reason}</p>
        <p className="mt-2 text-[10px] text-gray-500">
          Terjual {item.units_sold.toLocaleString('id-ID')} porsi ({money(item.revenue)})
          {item.last_sold_at ? ` · terakhir ${shortDate(item.last_sold_at)}` : ' · belum ada penjualan'}
        </p>
      </div>
      <p className={`mt-3 text-[10px] font-bold ${item.margin_checked ? 'text-green-700' : 'text-amber-700'}`}>
        {margin}{item.capped ? ' · diskon dipangkas agar tetap aman' : ''}
      </p>
    </article>
  );
}

export default function PromoRecommendations({ targetDate }) {
  const [days, setDays] = useState(60);
  const [state, setState] = useState({ loading: true, error: '', data: null });
  const [reloadKey, setReloadKey] = useState(0);
  const requestId = useRef(0);

  const today = todayWita();
  const asOf = targetDate <= today ? targetDate : today;

  useEffect(() => {
    const current = ++requestId.current;
    setState({ loading: true, error: '', data: null });
    const query = new URLSearchParams({ days: String(days), as_of: asOf, source: 'summary', top_n: '3' });
    api(`/ai/promo/recommendations?${query}`)
      .then((data) => {
        if (current === requestId.current) setState({ loading: false, error: '', data });
      })
      .catch((err) => {
        if (current === requestId.current) {
          setState({ loading: false, error: err.message || 'Rekomendasi promo sedang tidak tersedia.', data: null });
        }
      });
  }, [days, asOf, reloadKey]);

  const { loading, error, data } = state;
  const recommendations = data?.recommendations || [];
  const skipped = data?.skipped || [];
  const warnings = data?.warnings || [];

  return (
    <section className="rounded-2xl border-2 border-brand-maroon bg-[#FDF8E8] p-3 shadow-[3px_3px_0px_#3E1A2B] md:rounded-3xl md:p-8 md:shadow-[4px_4px_0px_#3E1A2B]">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3 md:mb-6">
        <div>
          <h3 className="font-display text-base font-bold text-brand-maroon md:text-xl">Rekomendasi promo</h3>
          <p className="mt-1 text-xs font-medium text-gray-500">
            Menu paling lambat laku dalam {days} hari sampai {formatDate(asOf)}. Ini hanya saran: kamu yang memutuskan, dan aplikasi tidak menerapkan diskon otomatis.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1 rounded-full bg-brand-maroon px-3 py-1 text-[9px] font-bold uppercase tracking-wider text-white">
            <Sparkles size={12} className="text-brand-orange" /> Disarankan AI
          </span>
          <div className="flex overflow-hidden rounded-full border-2 border-brand-maroon bg-white" role="group" aria-label="Rentang data promo">
            {PERIODS.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setDays(value)}
                aria-pressed={days === value}
                className={`min-h-10 px-3 text-[13px] font-bold active:opacity-80 md:text-sm ${days === value ? 'bg-brand-maroon text-white' : 'text-brand-maroon hover:bg-gray-50'}`}
              >
                {value} hari
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setReloadKey((value) => value + 1)}
            aria-label="Muat ulang rekomendasi"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-brand-maroon bg-white text-brand-maroon hover:bg-gray-50 active:bg-gray-50"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {loading && <p className="py-8 text-center text-sm text-gray-500">Menghitung rekomendasi… layanan yang lama tidak dipakai bisa butuh sekitar satu menit untuk bangun.</p>}

      {error && (
        <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
          <p>{error}</p>
          <p className="mt-1 text-xs">Bagian laporan lain tetap bisa dipakai.</p>
          <button type="button" onClick={() => setReloadKey((value) => value + 1)} className="mt-2 font-bold underline">Coba lagi</button>
        </div>
      )}

      {data && (
        <>
          {recommendations.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {recommendations.map((item) => <RecommendationCard key={item.menu_id} item={item} />)}
            </div>
          ) : (
            <p className="rounded-xl border border-brand-maroon/20 bg-white/70 p-4 text-sm text-gray-600">
              Tidak ada rekomendasi pada periode ini.
            </p>
          )}
          {warnings.length > 0 && (
            <ul className="mt-4 space-y-1 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800">
              {warnings.map((warning) => <li key={warning}>{warning}</li>)}
            </ul>
          )}
          {skipped.length > 0 && (
            <details className="mt-4 text-xs text-gray-600">
              <summary className="cursor-pointer font-bold text-brand-maroon">{skipped.length} menu dilewati</summary>
              <ul className="mt-2 space-y-1">
                {skipped.map((menu) => (
                  <li key={menu.menu_id}><span className="font-bold">{menu.name}</span>: {menu.reason}</li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}
    </section>
  );
}
