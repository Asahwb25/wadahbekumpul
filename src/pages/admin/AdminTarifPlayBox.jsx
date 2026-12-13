import React, { useCallback, useEffect, useState } from 'react';
import PageHeader from '../../components/PageHeader';
import MoneyInput from '../../components/MoneyInput';
import { CheckCircle2, Gamepad2 } from 'lucide-react';
import { api } from '../../utils/api';

const money = (value) => `Rp${Number(value).toLocaleString('id-ID')}`;

export default function AdminTarifPlayBox() {
  const [currentRate, setCurrentRate] = useState(null);
  const [price, setPrice] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');

  const loadRate = useCallback(async () => {
    setLoadError('');
    try {
      const data = await api('/settings/playbox-rate');
      setCurrentRate(data.rate_per_hour);
      setPrice((current) => (current === '' && data.rate_per_hour ? Number(data.rate_per_hour) : current));
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    loadRate();
  }, [loadRate]);

  const savePrice = async (event) => {
    event.preventDefault();
    if (saving) return;
    const value = Number(price);
    setSaved(false);
    if (price === '' || !Number.isSafeInteger(value) || value <= 0) {
      setSaveError('Isi harga berupa angka bulat lebih dari 0.');
      return;
    }
    if (value > 1000000) {
      setSaveError('Harga maksimal Rp1.000.000 per jam.');
      return;
    }

    setSaving(true);
    setSaveError('');
    try {
      const data = await api('/settings/playbox-rate', {
        method: 'PUT',
        body: { rate_per_hour: value },
      });
      setCurrentRate(data.rate_per_hour);
      setSaved(true);
    } catch (err) {
      setSaveError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl p-3 md:p-8">
      <PageHeader title="Tarif PlayBox" subtitle="Atur harga sewa per jam. Perubahan berlaku untuk sewa baru." />

      {loadError && (
        <div role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <p>{loadError}</p>
          <button type="button" onClick={loadRate} className="mt-2 font-bold underline">Coba lagi</button>
        </div>
      )}

      <form onSubmit={savePrice} className="rounded-2xl border-2 border-brand-maroon bg-white p-3 shadow-[3px_3px_0px_#3E1A2B] md:rounded-3xl md:p-8 md:shadow-[4px_4px_0px_#3E1A2B]">
        <div className="mb-4 flex items-center gap-3 md:mb-6">
          <div className="p-2 rounded-xl bg-[#EBDCA4] border-2 border-brand-maroon text-brand-maroon"><Gamepad2 size={22} /></div>
          <div>
            <h2 className="text-base font-bold text-brand-maroon font-display md:text-xl">Harga sewa per jam</h2>
            <p className="text-[13px] text-gray-500 md:text-sm">
              Tarif saat ini: {!loaded ? 'memuat…' : currentRate === null ? 'belum diatur' : `${money(currentRate)} per jam`}
            </p>
          </div>
        </div>
        <label htmlFor="playbox-price" className="mb-2 block text-[11px] font-bold uppercase tracking-wide text-gray-500 md:text-xs">Harga (rupiah)</label>
        <MoneyInput
          id="playbox-price"
          maxDigits={7}
          required
          value={price}
          onChange={(nextValue) => {
            setPrice(nextValue);
            setSaved(false);
            setSaveError('');
          }}
          className="w-full rounded-xl border-2 border-brand-maroon px-3 py-2.5 font-mono text-brand-maroon md:w-64 md:px-4 md:py-3"
        />
        <p className="mt-2 text-[11px] text-gray-500 md:text-xs">Contoh: Rp10.000 per jam. Sewa yang sudah tercatat tidak ikut berubah.</p>
        <button
          type="submit"
          disabled={saving || !loaded}
          className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border-2 border-brand-maroon bg-brand-orange px-6 py-2.5 font-bold text-white shadow-[2px_2px_0px_#3E1A2B] active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 md:mt-6 md:w-auto md:py-3"
        >
          <CheckCircle2 size={18} /> {saving ? 'Menyimpan…' : 'Simpan tarif'}
        </button>
        {saveError && <p role="alert" className="mt-3 text-sm font-bold text-red-600">{saveError}</p>}
        {saved && !saveError && <p role="status" className="mt-3 text-sm font-bold text-green-700">Tarif PlayBox berhasil disimpan.</p>}
      </form>
    </div>
  );
}