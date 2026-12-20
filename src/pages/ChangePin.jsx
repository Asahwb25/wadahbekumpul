import React, { useState } from 'react';
import { Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import { api, getUser } from '../utils/api';

function PinInput({ id, label, value, onChange, show, onToggleShow }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-xs font-bold uppercase tracking-wide text-gray-500">{label}</label>
      <div className="flex items-center gap-3 rounded-xl border-2 border-brand-maroon bg-white px-4 focus-within:ring-2 focus-within:ring-brand-orange">
        <KeyRound size={18} className="shrink-0 text-brand-maroon" />
        <input
          id={id}
          type={show ? 'text' : 'password'}
          inputMode="numeric"
          autoComplete="off"
          maxLength={12}
          value={value}
          onChange={(event) => onChange(event.target.value.replace(/\D/g, '').slice(0, 12))}
          placeholder="Minimal 4 digit"
          className="min-w-0 flex-1 bg-transparent py-3 font-mono text-lg tracking-[0.35em] text-brand-maroon outline-none"
        />
        <button type="button" onClick={onToggleShow} aria-label={show ? `Sembunyikan ${label}` : `Tampilkan ${label}`} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-brand-maroon/60 hover:bg-brand-maroon/10">
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );
}

export default function ChangePin() {
  const user = getUser();
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    if (oldPin.length < 4 || newPin.length < 4 || confirmPin.length < 4) {
      setError('Semua PIN harus terdiri minimal 4 digit.');
      return;
    }
    if (newPin !== confirmPin) {
      setError('PIN baru dan konfirmasi PIN tidak sama.');
      return;
    }
    if (oldPin === newPin) {
      setError('PIN baru harus berbeda dari PIN lama.');
      return;
    }

    setSubmitting(true);
    try {
      await api('/auth/change-pin', {
        method: 'POST',
        body: { old_pin: oldPin, new_pin: newPin, confirm_pin: confirmPin },
      });
      setOldPin('');
      setNewPin('');
      setConfirmPin('');
      setSuccess('PIN berhasil diperbarui. Gunakan PIN baru saat login berikutnya.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl p-3 md:p-8">
      <PageHeader title="Ganti PIN" subtitle={`PIN akun ${user?.name || 'Anda'}`} />

      <section className="rounded-2xl border-2 border-brand-maroon bg-white p-4 shadow-[3px_3px_0px_#3E1A2B] md:p-6 md:shadow-[4px_4px_0px_#3E1A2B]">
        <div className="mb-5 flex items-center gap-3 rounded-xl bg-brand-maroon px-4 py-3 text-white">
          <ShieldCheck size={22} className="shrink-0 text-brand-orange" />
          <p className="text-xs leading-relaxed md:text-sm">Gunakan PIN yang mudah diingat, tetapi tidak diketahui orang lain.</p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <PinInput id="old-pin" label="PIN lama" value={oldPin} onChange={setOldPin} show={showOld} onToggleShow={() => setShowOld((value) => !value)} />
          <PinInput id="new-pin" label="PIN baru" value={newPin} onChange={setNewPin} show={showNew} onToggleShow={() => setShowNew((value) => !value)} />
          <PinInput id="confirm-pin" label="Konfirmasi PIN baru" value={confirmPin} onChange={setConfirmPin} show={showConfirm} onToggleShow={() => setShowConfirm((value) => !value)} />

          {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p>}
          {success && <p role="status" className="rounded-xl bg-green-50 px-4 py-3 text-sm font-semibold text-green-700">{success}</p>}

          <button type="submit" disabled={submitting} className="flex min-h-11 w-full items-center justify-center rounded-xl border-2 border-brand-maroon bg-brand-orange px-5 font-bold text-white shadow-[2px_2px_0px_#3E1A2B] disabled:cursor-not-allowed disabled:opacity-60 md:w-auto">
            {submitting ? 'Memperbarui...' : 'Simpan PIN Baru'}
          </button>
        </form>
      </section>
    </div>
  );
}
