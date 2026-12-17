import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Coffee, Eye, EyeOff, Heart, KeyRound, ShieldCheck, Sparkles, Users, X } from 'lucide-react';
import { api, setSession } from '../utils/api';

export default function Login() {
  const navigate = useNavigate();
  const [people, setPeople] = useState([]);
  const [loadingStaff, setLoadingStaff] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [loginRole, setLoginRole] = useState(null);
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const staffList = people
    .filter((p) => p.role === 'staff')
    .map((p) => ({
      ...p,
      initial: p.name.charAt(0).toUpperCase(),
      shiftLabel: p.shift_label || 'Shift belum diatur',
    }));
  const admin = people.find((p) => p.role === 'admin');
  const selectedStaff = staffList.find((p) => p.id === selectedId);

  const loadStaff = useCallback(async () => {
    setLoadingStaff(true);
    setLoadError('');
    try {
      const data = await api('/staff', { auth: false });
      setPeople(data);
      const first = data.find((p) => p.role === 'staff');
      setSelectedId((current) => current ?? first?.id ?? null);
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoadingStaff(false);
    }
  }, []);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  useEffect(() => {
    if (!loginRole) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setLoginRole(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [loginRole]);

  const openPinDialog = (role) => {
    setPin('');
    setLoginError('');
    setLoginRole(role);
  };

  const continueLogin = async (event, roleOverride) => {
    event.preventDefault();
    const activeRole = roleOverride ?? loginRole;
    if (!activeRole || submitting) return;
    const target = activeRole === 'admin' ? admin : selectedStaff;
    if (!target) return;
    if (pin.length < 4) {
      setLoginError('PIN minimal 4 angka.');
      return;
    }

    setSubmitting(true);
    setLoginError('');
    try {
      const result = await api('/auth/login', {
        method: 'POST',
        auth: false,
        body: { staff_id: target.id, pin },
      });
      setSession(result);

      if (activeRole === 'staff') {
        // Login = mulai shift. Kalau shift masih terbuka (mis. tab sempat ditutup), lanjutkan saja.
        const current = await api('/shifts/current');
        if (!current) {
          await api('/shifts/start', {
            method: 'POST',
            body: target.shift_label ? { shift_label: target.shift_label } : {},
          });
        }
        sessionStorage.setItem('wadah.staffName', target.name); // sementara, sampai halaman lain disambung
      }
      setLoginRole(null);
      navigate(activeRole === 'admin' ? '/admin' : '/staff');
    } catch (err) {
      setLoginError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-[#FFF8EF] px-4 py-6 sm:px-8 lg:px-10">
      <div className="pointer-events-none absolute -left-24 top-[-10rem] h-[34rem] w-[34rem] rounded-full bg-brand-orange/10" />
      <div className="pointer-events-none absolute -bottom-64 right-[-8rem] h-[40rem] w-[40rem] rounded-full bg-[#F6E8D5]" />

      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-[2rem] border-2 border-brand-maroon bg-brand-maroon shadow-[0_28px_80px_rgba(62,26,43,0.2)] lg:min-h-[600px] lg:grid-cols-[44%_56%]">
        <section className="relative flex min-h-[190px] flex-col items-center justify-center overflow-hidden bg-white px-6 py-7 text-center sm:min-h-[230px] lg:min-h-0 lg:px-10 lg:py-12">
          <div className="pointer-events-none absolute -left-28 -top-24 h-72 w-72 rounded-full bg-[#FCE9D6]" />
          <div className="pointer-events-none absolute -bottom-40 -right-24 h-80 w-80 rounded-full border-[18px] border-[#FCE9D6]" />
          <div className="relative flex h-28 w-40 items-center justify-center text-brand-maroon sm:h-36 sm:w-48 lg:h-52 lg:w-56">
            <div className="absolute inset-2 rounded-full bg-[#FDF8E8]" />
            <Sparkles className="absolute left-1 top-1/2 text-brand-maroon" size={22} />
            <Sparkles className="absolute right-0 top-2/3 text-brand-orange" size={18} />
            <div className="relative flex h-24 w-24 items-center justify-center rounded-[2rem] border-2 border-brand-maroon bg-[#FDF8E8] text-brand-maroon shadow-[5px_5px_0px_#EBDCA4] sm:h-28 sm:w-28 lg:h-32 lg:w-32">
              <Coffee size={58} strokeWidth={1.5} />
              <span className="absolute -right-3 top-2 flex h-9 w-9 items-center justify-center rounded-full border-2 border-brand-maroon bg-white text-brand-orange">
                <Heart size={17} fill="currentColor" />
              </span>
            </div>
          </div>
          <div className="relative mt-3 lg:mt-7">
            <h1 className="font-display text-2xl font-extrabold text-brand-maroon sm:text-3xl">Wadah Berkumpul</h1>
            <p className="mt-1.5 text-sm text-brand-maroon/70">Kopi, cerita, dan kebersamaan.</p>
          </div>
        </section>

        <section className="relative flex min-w-0 flex-col justify-center overflow-hidden bg-brand-maroon px-5 py-7 text-white sm:px-10 sm:py-9 lg:px-12 lg:py-10">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-14 -top-14 h-52 w-52 rounded-full border border-white/10" />

          <div className="relative mx-auto w-full max-w-md">
            <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-orange text-white shadow-[0_4px_12px_rgba(238,88,54,0.25)]">
              <Coffee size={22} />
            </div>
            <header className="mb-5">
              <h2 className="font-display text-2xl font-extrabold leading-tight sm:text-[28px]">
                Selamat Datang<span className="text-brand-orange">,</span>
                <span className="font-medium text-white/60"> Silakan pilih akun staff</span>
              </h2>
            </header>

            <div className="mb-3 max-h-52 space-y-2 overflow-y-auto pr-1">
              {loadingStaff && <p className="rounded-xl border border-white/10 px-4 py-5 text-sm text-white/60">Memuat daftar staff…</p>}
              {loadError && (
                <div className="rounded-xl border border-brand-orange/50 bg-white/5 p-3 text-sm text-white">
                  <p>{loadError}</p>
                  <button type="button" onClick={loadStaff} className="mt-2 font-bold text-brand-orange underline">Coba lagi</button>
                </div>
              )}
              {!loadingStaff && !loadError && staffList.length === 0 && (
                <div className="rounded-xl border border-dashed border-white/20 px-4 py-5 text-center">
                  <Users size={20} className="mx-auto mb-2 text-white/50" />
                  <p className="text-sm font-semibold">Belum ada staff</p>
                  <p className="mt-1 text-xs text-white/60">Minta admin menambahkan akun staff untuk memulai shift.</p>
                </div>
              )}
              {staffList.map((staff) => {
                const isSelected = selectedId === staff.id;
                return (
                  <button
                    key={staff.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setSelectedId(staff.id);
                      setLoginError('');
                    }}
                    className={`flex min-h-[56px] w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange ${
                      isSelected
                        ? 'border-brand-orange bg-white/[0.04]'
                        : 'border-white/10 bg-white/[0.02] hover:border-white/25'
                    }`}
                  >
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                      isSelected ? 'bg-brand-orange text-white' : 'bg-white/10 text-white/75'
                    }`}>
                      {staff.initial}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-bold">{staff.name}</span>
                      <span className="mt-0.5 block truncate text-[11px] text-white/50">{staff.shiftLabel}</span>
                    </span>
                    {isSelected && <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-orange text-white"><Check size={13} strokeWidth={3} /></span>}
                  </button>
                );
              })}
            </div>

            <form onSubmit={(event) => continueLogin(event, 'staff')}>
              <label htmlFor="staff-login-pin" className="sr-only">PIN staff</label>
              <div className="flex h-11 items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 focus-within:border-brand-orange/70 focus-within:ring-1 focus-within:ring-brand-orange/50">
                <KeyRound size={16} className="shrink-0 text-white/40" />
                <input
                  id="staff-login-pin"
                  type={showPin ? 'text' : 'password'}
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={12}
                  disabled={!selectedId || loadingStaff || Boolean(loadError)}
                  value={pin}
                  onChange={(event) => {
                    setPin(event.target.value.replace(/\D/g, '').slice(0, 12));
                    setLoginError('');
                  }}
                  placeholder={`Masukkan PIN${selectedStaff ? ` ${selectedStaff.name}` : ''}`}
                  className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/40 disabled:cursor-not-allowed"
                />
                <button
                  type="button"
                  aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                  onClick={() => setShowPin((visible) => !visible)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/45 transition-colors hover:text-white"
                >
                  {showPin ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {loginError && <p role="alert" className="mt-2 text-xs font-semibold text-[#FF9A7F]">{loginError}</p>}
              <div className="mt-3 flex items-center justify-between text-[11px] text-white/50">
                <span className="flex items-center gap-1.5"><ShieldCheck size={13} /> PIN staff</span>
                <span>Shift dimulai setelah masuk</span>
              </div>
              <button
                type="submit"
                disabled={!selectedId || loadingStaff || Boolean(loadError) || submitting}
                className="mx-auto mt-4 flex min-h-11 w-32 items-center justify-center gap-2 rounded-full bg-brand-orange px-5 text-sm font-bold text-white transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-maroon active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? 'Memeriksa…' : 'Sign in'}
                {!submitting && <ArrowRight size={15} />}
              </button>
            </form>

            {!admin && !loadingStaff && !loadError && <p className="mt-3 text-center text-[11px] text-white/45">Akun admin belum tersedia.</p>}
            <div className="mt-5 border-t border-white/10 pt-4">
              <button
                type="button"
                disabled={!admin || loadingStaff || Boolean(loadError) || submitting}
                onClick={() => openPinDialog('admin')}
                className="mx-auto flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold text-white/80 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ShieldCheck size={15} className="text-brand-orange" />
                Login sebagai Admin
              </button>
            </div>
          </div>
        </section>
      </div>

      {loginRole && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-brand-maroon/60 backdrop-blur-sm md:items-center md:p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setLoginRole(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="pin-dialog-title"
            className="max-h-[90dvh] w-full max-w-sm overflow-y-auto rounded-t-3xl border-2 border-b-0 border-brand-maroon bg-brand-cream p-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] shadow-[4px_0px_0px_#3E1A2B] md:max-h-[90vh] md:rounded-3xl md:border-b-2 md:p-6 md:shadow-[6px_6px_0px_#3E1A2B]"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-brand-orange">
                  {loginRole === 'admin' ? 'Admin / Owner' : `Staff · ${selectedStaff?.name}`}
                </p>
                <h2 id="pin-dialog-title" className="mt-1 font-display text-2xl font-extrabold text-brand-maroon">Masukkan PIN</h2>
              </div>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setLoginRole(null)}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-brand-maroon hover:bg-brand-maroon/10 active:bg-brand-maroon/10"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={continueLogin}>
              <label htmlFor="login-pin" className="mb-2 block text-xs font-bold uppercase tracking-wide text-gray-500">PIN</label>
              <div className="flex items-center gap-3 rounded-xl border-2 border-brand-maroon bg-white px-4 focus-within:ring-2 focus-within:ring-brand-orange">
                <KeyRound size={18} className="shrink-0 text-brand-maroon" />
                <input
                  id="login-pin"
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={12}
                  autoFocus
                  value={pin}
                  onChange={(event) => setPin(event.target.value.replace(/\D/g, '').slice(0, 12))}
                  placeholder="••••"
                  className="w-full bg-transparent py-3 font-mono text-lg tracking-[0.4em] text-brand-maroon outline-none"
                />
              </div>
              {loginError ? (
                <p role="alert" className="mt-2 text-xs font-semibold text-red-600">{loginError}</p>
              ) : (
                <p className="mt-2 text-xs leading-relaxed text-gray-500">Masukkan PIN dari admin.</p>
              )}
              <div className="mt-6 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setLoginRole(null)}
                  className="rounded-xl border-2 border-brand-maroon bg-white py-3 font-bold text-brand-maroon"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl border-2 border-brand-maroon bg-brand-orange py-3 font-bold text-white shadow-[2px_2px_0px_#3E1A2B] disabled:opacity-60"
                >
                  {submitting ? 'Memeriksa…' : 'Lanjutkan'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}