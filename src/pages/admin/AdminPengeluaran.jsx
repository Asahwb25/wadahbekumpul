import React, { useCallback, useEffect, useMemo, useState } from 'react';
import PageHeader from '../../components/PageHeader';
import Pagination from '../../components/Pagination';
import usePagination from '../../hooks/usePagination';
import { AlertTriangle, Banknote, CheckCircle2, QrCode, Sparkles } from 'lucide-react';
import IngredientPurchaseFields from '../../components/IngredientPurchaseFields';
import ExpenseAiSuggest from '../../components/ExpenseAiSuggest';
import { toBaseUnit } from '../../utils/expenseAi';
import { api } from '../../utils/api';
import { formatDate } from '../../utils/dates';
import { checkPrice, checkText, stripEmoji } from '../../utils/validation';

const todayWita = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Makassar' });
const rupiah = (value) => `Rp${Math.round(Number(value) || 0).toLocaleString('id-ID')}`;

const MIN_AMOUNT = 500;
const MAX_AMOUNT = 999_999_999;
const MIN_DATE = '2020-01-01';
const MAX_PACKAGE_COUNT = 999;
const MAX_PACK_SIZE = 10_000_000;

// Tanggal harus berbentuk YYYY-MM-DD, tidak di masa depan, dan tidak terlalu lampau
const checkDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return 'Tanggal tidak valid.';
  if (value > todayWita()) return 'Tanggal pengeluaran tidak boleh di masa depan.';
  if (value < MIN_DATE) return 'Tanggal pengeluaran terlalu lampau.';
  return '';
};

const METHODS = [
  { value: 'Tunai', label: 'Tunai', icon: <Banknote size={14} /> },
  { value: 'QRIS', label: 'QRIS', icon: <QrCode size={14} /> },
  { value: null, label: 'Tidak dicatat', icon: null },
];

const fetchExpenseData = (date) => Promise.all([
  api('/expenses/categories'),
  api(`/expenses?date=${date}`),
]);

export default function AdminPengeluaran() {
  const [categories, setCategories] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const pagination = usePagination(expenses);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [description, setDescription] = useState('');
  const [amountText, setAmountText] = useState('');
  const [date, setDate] = useState(todayWita);
  const [categoryId, setCategoryId] = useState(null);
  const [method, setMethod] = useState(null);
  const [purchaseName, setPurchaseName] = useState('');
  const [selectedIngredient, setSelectedIngredient] = useState(null);
  const [packageCount, setPackageCount] = useState('1');
  const [packSize, setPackSize] = useState('');
  const [unit, setUnit] = useState('gram');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [pendingPurchase, setPendingPurchase] = useState(null);
  const [aiLogId, setAiLogId] = useState(null);
  const [suggestedCategoryId, setSuggestedCategoryId] = useState(null);

  const loadData = useCallback(async () => {
    setLoadError('');
    try {
      const [expenseCategories, rows] = await Promise.all([
        api('/expenses/categories'),
        api(`/expenses?date=${date}`),
      ]);
      setCategories(expenseCategories);
      setExpenses(rows);
      setCategoryId((current) => current ?? expenseCategories[0]?.id ?? null);
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    let active = true;
    fetchExpenseData(date)
      .then(([expenseCategories, rows]) => {
        if (!active) return;
        setCategories(expenseCategories);
        setExpenses(rows);
        setCategoryId((current) => current ?? expenseCategories[0]?.id ?? null);
      })
      .catch((err) => {
        if (active) setLoadError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [date]);

  const activeCategory = categories.find((category) => category.id === categoryId);
  const activeExpenses = expenses.filter((expense) => expense.status !== 'BATAL');
  const total = useMemo(
    () => activeExpenses.reduce((sum, expense) => sum + Number(expense.amount || 0), 0),
    [activeExpenses]
  );

  const handleAmountChange = (event) => {
    const digits = event.target.value.replace(/\D/g, '').slice(0, 9);
    setAmountText(digits ? `Rp${Number(digits).toLocaleString('id-ID')}` : '');
  };

  const handleDateChange = (event) => {
    const next = event.target.value;
    // Tanggal dikosongkan atau belum lengkap: pertahankan tanggal sebelumnya
    if (!next) return;
    setDate(next);
    setSaveError('');
    pagination.reset();
  };

  // Mengembalikan pesan masalah pertama, atau '' kalau semua isian valid
  const validateExpense = (cleanDescription, amountDigits) => {
    const problem = checkText(cleanDescription, { label: 'Deskripsi', min: 3, max: 200, requireAlnum: true })
      || checkPrice(amountDigits, { label: 'Nominal', min: MIN_AMOUNT })
      || (Number(amountDigits) > MAX_AMOUNT ? 'Nominal terlalu besar.' : '')
      || (!categories.some((category) => category.id === categoryId) ? 'Pilih kategori dulu.' : '')
      || checkDate(date);
    if (problem) return problem;

    if (activeCategory?.in_hpp) {
      const nameProblem = checkText(purchaseName.trim(), { label: 'Nama bahan', min: 2, max: 100, requireAlnum: true });
      if (nameProblem) return nameProblem;
      const count = Number(packageCount);
      if (!Number.isInteger(count) || count < 1 || count > MAX_PACKAGE_COUNT) {
        return `Jumlah kemasan harus bilangan bulat 1 sampai ${MAX_PACKAGE_COUNT}.`;
      }
      const size = Number(packSize);
      if (packSize === '' || !Number.isFinite(size) || size <= 0) return 'Isi per kemasan harus lebih dari 0.';
      if (size > MAX_PACK_SIZE) return `Isi per kemasan maksimal ${MAX_PACK_SIZE.toLocaleString('id-ID')}.`;
      if (unit === 'pcs' && !Number.isInteger(size)) return 'Satuan pcs harus berupa bilangan bulat.';
    }
    return '';
  };

  const saveExpense = async () => {
    if (saving || pendingPurchase) return;
    const cleanDescription = description.trim();
    const amountDigits = amountText.replace(/\D/g, '');
    const amount = Number(amountDigits);
    setSaved(false);
    setSaveError('');

    const problem = validateExpense(cleanDescription, amountDigits);
    if (problem) return setSaveError(problem);

    setSaving(true);
    let expenseSaved = false;
    try {
      const body = {
        description: cleanDescription,
        amount,
        category_id: categoryId,
        payment_method: method,
      };
      if (date && date !== todayWita()) body.spent_at = `${date}T12:00:00+08:00`;
      if (aiLogId) {
        body.ai_log_id = aiLogId;
        body.suggested_category_id = suggestedCategoryId;
      }
      const expense = await api('/expenses', { method: 'POST', body });
      expenseSaved = true;

      setDescription('');
      setAmountText('');
      setAiLogId(null);
      setSuggestedCategoryId(null);

      if (activeCategory?.in_hpp) {
        const purchaseBody = {
          ...(selectedIngredient ? { ingredient_id: selectedIngredient.id } : { name: purchaseName.trim() }),
          unit,
          package_count: Number(packageCount),
          pack_size: Number(packSize),
        };
        const pending = { expenseId: expense.id, body: purchaseBody };
        try {
          await api(`/expenses/${expense.id}/purchase`, { method: 'POST', body: purchaseBody });
          setPurchaseName('');
          setSelectedIngredient(null);
          setPackageCount('1');
          setPackSize('');
        } catch (err) {
          setPendingPurchase(pending);
          setSaveError(`Pengeluaran sudah tercatat, tetapi detail bahan belum tersimpan: ${err.message}. Coba simpan detail bahan lagi tanpa mengirim ulang pengeluaran.`);
          await loadData();
          return;
        }
      }

      setSaved(true);
      await loadData();
    } catch (err) {
      setSaveError(expenseSaved
        ? `Pengeluaran sudah tercatat, tetapi terjadi kesalahan: ${err.message}. Jangan kirim ulang pengeluaran.`
        : err.message);
    } finally {
      setSaving(false);
    }
  };

  const retryPendingPurchase = async () => {
    if (!pendingPurchase || saving) return;
    setSaving(true);
    setSaveError('');
    try {
      await api(`/expenses/${pendingPurchase.expenseId}/purchase`, {
        method: 'POST',
        body: pendingPurchase.body,
      });
      setPendingPurchase(null);
      setPurchaseName('');
      setSelectedIngredient(null);
      setPackageCount('1');
      setPackSize('');
      setSaved(true);
      await loadData();
    } catch (err) {
      setSaveError(`Detail bahan masih belum tersimpan: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  // Menerapkan saran AI ke form. Kategori selalu diisi; isian lain hanya bila masih kosong.
  // Nilai dari AI tetap diperiksa dulu supaya tidak mengisi form dengan data yang mustahil.
  const applyAiSuggestion = (suggestion) => {
    setAiLogId(suggestion.ai_log_id ?? null);
    setSuggestedCategoryId(suggestion.category_id ?? null);
    if (suggestion.category_id) setCategoryId(suggestion.category_id);
    if (suggestion.amount && !amountText) {
      const suggested = Math.round(Number(suggestion.amount));
      if (suggested >= MIN_AMOUNT && suggested <= MAX_AMOUNT) setAmountText(`Rp${suggested.toLocaleString('id-ID')}`);
    }
    if (suggestion.payment_method && method === null) setMethod(suggestion.payment_method);
    if (suggestion.date && !checkDate(suggestion.date)) setDate(suggestion.date);
    if (suggestion.material_name && !purchaseName) {
      setPurchaseName(stripEmoji(String(suggestion.material_name)).slice(0, 100));
      setSelectedIngredient(null);
      const base = toBaseUnit(suggestion.unit, suggestion.content_per_package);
      if (base) {
        setUnit(base.unit);
        setPackSize(String(base.packSize));
      }
      if (suggestion.package_count > 0) {
        setPackageCount(String(Math.min(MAX_PACKAGE_COUNT, Math.max(1, Math.round(suggestion.package_count)))));
      }
    }
  };

  const changePurchaseName = (value) => {
    setPurchaseName(stripEmoji(value));
    setSelectedIngredient(null);
  };

  const selectIngredient = (ingredient) => {
    setSelectedIngredient(ingredient);
    if (ingredient) {
      setPurchaseName(ingredient.name);
      setUnit(ingredient.unit);
      setPackSize(ingredient.pack_size == null ? '' : String(ingredient.pack_size));
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl overflow-hidden p-3 md:p-8">
      <PageHeader
        title="Pengeluaran"
        subtitle="Catat belanja dan biaya harian. Kategori bisa disarankan AI, dan kamu yang memutuskan. Belanja bahan baku juga memperbarui daftar bahan."
      />

      {loadError && (
        <div role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <p>{loadError}</p>
          <button type="button" onClick={loadData} className="mt-2 font-bold underline">Coba lagi</button>
        </div>
      )}

      <div className="grid w-full grid-cols-1 gap-3 md:gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 min-w-0">
          <div className="rounded-2xl border-2 border-brand-maroon bg-white p-3 shadow-[3px_3px_0px_#3E1A2B] md:rounded-3xl md:p-8 md:shadow-[4px_4px_0px_#3E1A2B]">
            <h2 className="mb-4 font-display text-base font-bold text-brand-maroon md:mb-6 md:text-2xl">Catat pengeluaran</h2>

            <div className="mb-5">
              <label htmlFor="admin-exp-desc" className="block text-[10px] md:text-xs font-bold text-gray-500 mb-2 uppercase tracking-wide">Deskripsi</label>
              <textarea
                id="admin-exp-desc"
                rows={2}
                maxLength={200}
                value={description}
                onChange={(event) => { setDescription(stripEmoji(event.target.value)); setSaveError(''); }}
                placeholder="Beli susu UHT 12 liter"
                className="block min-h-[3.25rem] w-full max-h-48 resize-y rounded-xl border-2 border-brand-maroon bg-white px-3 py-2.5 font-sans text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-brand-orange md:px-4"
              />
              <p className="mt-1 text-right text-[10px] font-medium text-gray-400">{description.length}/200</p>
              <ExpenseAiSuggest description={description} onApply={applyAiSuggestion} />
            </div>

            <div className="mb-5 grid grid-cols-1 gap-3 md:mb-6 md:grid-cols-2 md:gap-5">
              <div>
                <label htmlFor="admin-exp-amount" className="block text-[10px] md:text-xs font-bold text-gray-500 mb-2 uppercase tracking-wide">Nominal</label>
                <input
                  id="admin-exp-amount"
                  type="text"
                  inputMode="numeric"
                  value={amountText}
                  onChange={(event) => { handleAmountChange(event); setSaveError(''); }}
                  placeholder="Rp216.000"
                  className="w-full rounded-xl border-2 border-brand-maroon bg-white px-3 py-2.5 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange md:px-4"
                />
              </div>
              <div>
                <label htmlFor="admin-exp-date" className="block text-[10px] md:text-xs font-bold text-gray-500 mb-2 uppercase tracking-wide">Tanggal</label>
                <input
                  id="admin-exp-date"
                  type="date"
                  value={date}
                  min={MIN_DATE}
                  max={todayWita()}
                  onChange={handleDateChange}
                  className="w-full rounded-xl border-2 border-brand-maroon bg-white px-3 py-2.5 font-sans text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange md:px-4"
                />
              </div>
            </div>

            <div className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                <span className="block text-[10px] md:text-xs font-bold text-gray-500 uppercase tracking-wide">Kategori</span>
                {aiLogId && (
                  <span className="flex items-center gap-1 bg-[#EBDCA4] text-brand-maroon text-[9px] md:text-[10px] font-bold px-2 py-0.5 rounded-full border border-brand-maroon">
                    <Sparkles size={10} /> Disarankan AI
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {loading && <p className="text-sm text-gray-500">Memuat kategori…</p>}
                {categories.map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => { setCategoryId(category.id); setSaveError(''); }}
                    className={`min-h-10 rounded-full border-2 border-brand-maroon px-3 py-1.5 text-xs font-bold transition-colors active:scale-[0.98] md:px-4 md:py-2 md:text-sm ${
                      categoryId === category.id ? 'bg-brand-maroon text-white' : 'bg-white text-brand-maroon hover:bg-gray-50'
                    }`}
                  >
                    {category.name}
                  </button>
                ))}
              </div>
            </div>

            {activeCategory?.in_hpp && (
              <IngredientPurchaseFields
                name={purchaseName}
                onNameChange={changePurchaseName}
                onSelectIngredient={selectIngredient}
                selectedIngredient={selectedIngredient}
                packageCount={packageCount}
                onPackageCountChange={setPackageCount}
                packSize={packSize}
                onPackSizeChange={setPackSize}
                unit={unit}
                onUnitChange={setUnit}
              />
            )}

            <div className="mb-6">
              <label className="block text-[10px] md:text-xs font-bold text-gray-500 mb-2 uppercase tracking-wide">Dibayar dengan</label>
              <div className="flex border-2 border-brand-maroon rounded-xl overflow-hidden">
                {METHODS.map((item, index) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setMethod(item.value)}
                    className={`min-h-10 flex-1 py-2.5 flex items-center justify-center gap-2 text-xs md:text-sm font-bold transition-colors active:opacity-80 ${
                      index < METHODS.length - 1 ? 'border-r-2 border-brand-maroon' : ''
                    } ${method === item.value ? 'bg-brand-maroon text-white' : 'bg-white text-brand-maroon hover:bg-gray-50'}`}
                  >
                    {item.icon} {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-[#FCEAE8] border-2 border-brand-maroon rounded-xl p-3 md:p-4 flex items-start gap-3 mb-8">
              <AlertTriangle size={18} className="text-brand-orange flex-shrink-0 mt-0.5" />
              <p className="text-xs md:text-sm font-medium text-brand-maroon leading-relaxed">
                {activeCategory?.in_hpp
                  ? 'Kategori ini sudah masuk ke HPP lewat resep, jadi tidak dipotong dua kali di laba rugi.'
                  : 'Pengeluaran kategori ini akan mengurangi laba di laporan.'}
              </p>
            </div>

            <button
              type="button"
              onClick={saveExpense}
              disabled={saving || loading || Boolean(pendingPurchase)}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border-2 border-brand-maroon bg-brand-orange py-2.5 text-base font-bold text-white shadow-[2px_2px_0px_#3E1A2B] hover:bg-opacity-90 active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 md:py-4 md:text-lg"
            >
              <CheckCircle2 size={20} /> {saving ? 'Menyimpan…' : 'Simpan pengeluaran'}
            </button>
            {saveError && <p role="alert" className="mt-3 text-center text-sm font-bold text-red-600">{saveError}</p>}
            {pendingPurchase && (
              <button type="button" onClick={retryPendingPurchase} disabled={saving} className="mt-3 w-full rounded-xl border-2 border-brand-maroon bg-white py-2.5 text-sm font-bold text-brand-maroon disabled:opacity-50">
                {saving ? 'Menyimpan detail…' : 'Coba simpan detail bahan'}
              </button>
            )}
            {saved && !saveError && <p role="status" className="mt-3 text-center text-sm font-bold text-green-700">Pengeluaran berhasil dicatat.</p>}
          </div>
        </div>

        <div className="min-w-0 space-y-3 md:space-y-6 lg:col-span-1">
          <div className="rounded-2xl border-2 border-brand-maroon bg-white p-3 shadow-[3px_3px_0px_#3E1A2B] md:rounded-3xl md:p-6 md:shadow-[4px_4px_0px_#3E1A2B]">
            <p className="font-bold text-[10px] md:text-xs tracking-wider uppercase mb-2 text-gray-500">
              Total pengeluaran {date === todayWita() ? 'hari ini' : `tanggal ${formatDate(date, { day: 'numeric', month: 'long', year: 'numeric' })}`}
            </p>
            <h2 className="mb-1 break-words font-display text-xl font-extrabold text-brand-maroon md:text-4xl">{rupiah(total)}</h2>
            <p className="text-[10px] md:text-xs font-medium text-gray-500">{activeExpenses.length} catatan · dari semua staff</p>
          </div>

          <div className="rounded-2xl border-2 border-brand-maroon bg-white p-3 shadow-[3px_3px_0px_#3E1A2B] md:rounded-3xl md:p-6 md:shadow-[4px_4px_0px_#3E1A2B]">
            <h3 className="mb-3 font-display text-base font-bold text-brand-maroon md:mb-4 md:text-lg">Sudah tercatat</h3>
            <div className="flex flex-col gap-4">
              {loading && <p className="text-sm text-gray-500 text-center py-4">Memuat…</p>}
              {pagination.items.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-center justify-between border-b border-gray-100 pb-3 last:border-0 last:pb-0 gap-2 md:pb-4 ${
                    item.status === 'BATAL' ? 'opacity-50 line-through' : ''
                  }`}
                >
                  <div className="flex flex-col gap-1 min-w-0 flex-1">
                    <span className="text-xs md:text-sm font-bold text-brand-maroon break-words whitespace-pre-line">{item.description}</span>
                    <span className="text-[8px] md:text-[9px] font-bold text-brand-maroon bg-[#FDF8E8] border border-brand-maroon px-2 py-0.5 rounded-full w-fit">
                      {item.category?.toUpperCase()}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 md:gap-3 shrink-0">
                    <span className="font-mono text-xs md:text-sm font-medium text-brand-maroon">{rupiah(item.amount)}</span>
                    <div className="w-6 h-6 md:w-7 md:h-7 rounded-full border border-brand-maroon flex items-center justify-center text-[9px] md:text-[10px] font-bold text-brand-maroon bg-white">
                      {item.staff_name?.charAt(0) || '?'}
                    </div>
                  </div>
                </div>
              ))}
              {!loading && !expenses.length && <p className="text-sm text-gray-500 text-center py-4">Belum ada pengeluaran pada tanggal ini.</p>}
            </div>
            <Pagination {...pagination} itemLabel="catatan" />
          </div>
        </div>
      </div>
    </div>
  );
}