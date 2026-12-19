import React, { useEffect, useMemo, useState } from 'react';
import { Plus, CheckCircle2, Check, Trash2, Search, CalendarDays } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../utils/api';
import CurrentDate from '../../components/CurrentDate';
import MenuImageField from '../../components/MenuImageField';
import { applyImageChange } from '../../utils/menuImages';
import MoneyInput from '../../components/MoneyInput';
import MobileDataCard from '../../components/MobileDataCard';
import { checkPrice, checkText, stripEmoji } from '../../utils/validation';

const formatRupiah = (value) => `Rp${Math.round(value || 0).toLocaleString('id-ID')}`;

const getCost = (item) => {
  const price = Number(item.ingredient.unit_price);
  const usage = Number(item.usage);
  if (!Number.isFinite(price) || price <= 0 || !usage) return 0;
  return price * usage;
};

export default function AdminTambahMenu() {
  const [activeCategory, setActiveCategory] = useState('Kopi');
  const [menuCategory, setMenuCategory] = useState('');
  const [menuCategories, setMenuCategories] = useState([]);
  const [newCategory, setNewCategory] = useState('');
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [itemType, setItemType] = useState('menu');
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const menuId = searchParams.get('menuId');
  const addonId = searchParams.get('addonId');
  const [menuName, setMenuName] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [resepData, setResepData] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [search, setSearch] = useState('');
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmLoss, setConfirmLoss] = useState(false);
  const [imageChange, setImageChange] = useState(null);
  const [imageResetKey, setImageResetKey] = useState(0);
  const categories = useMemo(() => [...new Set(menuCategories)], [menuCategories]);
  const totalHpp = useMemo(() => resepData.reduce((total, item) => total + getCost(item), 0), [resepData]);
  const price = Number(sellingPrice) || 0;
  const validPrice = sellingPrice !== '' && Number.isFinite(Number(sellingPrice))
    && (itemType === 'addon' ? price >= 0 : price > 0);
  const grossProfit = price - totalHpp;
  const margin = price > 0 ? (grossProfit / price) * 100 : 0;
  const isLoss = price > 0 && totalHpp > price;
  const isThin = !isLoss && price > 0 && totalHpp > 0 && margin < 30;
  const completeName = menuName.trim().length >= 2;
  const selectedMenuCategory = newCategory.trim() || activeCategory;
  const completeRecipe = resepData.length > 0 && resepData.every((item) =>
    item.ingredient.unit_price != null && Number(item.usage) > 0
  );

  useEffect(() => {
    let active = true;
    const itemPath = menuId ? `/menus/${menuId}` : addonId ? `/addons/${addonId}` : null;

    Promise.all([
      api('/ingredients'),
      api('/menus'),
      itemPath ? api(itemPath) : Promise.resolve(null),
    ])
      .then(([loadedIngredients, menus, existingItem]) => {
        if (!active) return;
        const loadedCategories = [...new Set(menus.map((menu) => menu.category).filter(Boolean))];
        setIngredients(loadedIngredients);
        setMenuCategories(loadedCategories);

        if (existingItem) {
          setItemType(addonId ? 'addon' : 'menu');
          setMenuName(existingItem.name);
          setSellingPrice(String(existingItem.price));
          if (addonId) {
            setMenuCategory(existingItem.menu_category || '');
          } else {
            setActiveCategory(existingItem.category);
          }
          const ingredientById = new Map(loadedIngredients.map((ingredient) => [ingredient.id, ingredient]));
          setResepData(existingItem.recipe.map((recipe) => {
            const ingredient = ingredientById.get(recipe.ingredient_id);
            if (!ingredient) throw new Error(`Bahan resep ${recipe.name} tidak lagi tersedia.`);
            return {
              id: ingredient.id,
              ingredient_id: ingredient.id,
              ingredient,
              usage: String(recipe.qty),
            };
          }));
        } else {
          setItemType(searchParams.get('type') === 'addon' ? 'addon' : 'menu');
          setActiveCategory(loadedCategories[0] || 'Kopi');
          setMenuCategory(loadedCategories[0] || '');
        }
      })
      .catch((error) => {
        if (active) setLoadError(error.message);
      });

    return () => {
      active = false;
    };
  }, [addonId, menuId, searchParams]);

  const removeRecipe = (id) => {
    setResepData((items) => items.filter((item) => item.id !== id));
  };

  const addRecipe = (ingredient) => {
    if (resepData.some((item) => item.ingredient_id === ingredient.id)) return;
    setResepData((items) => [...items, {
      id: ingredient.id,
      ingredient_id: ingredient.id,
      ingredient,
      usage: '',
    }]);
    setSearch('');
  };

  const availableIngredients = ingredients.filter((ingredient) =>
    !resepData.some((item) => item.ingredient_id === ingredient.id)
      && ingredient.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  const resetForm = () => {
    setMenuName('');
    setSellingPrice('');
    setActiveCategory(categories[0] || '');
    setMenuCategory(categories[0] || '');
    setNewCategory('');
    setShowNewCategory(false);
    setResepData([]);
    setSearch('');
    setImageChange(null);
    setImageResetKey((key) => key + 1);
  };

  const saveMenu = async () => {
    if (!completeName || !validPrice || !completeRecipe || saving) return;
    if (itemType === 'menu' && !selectedMenuCategory.trim()) return;
    if (itemType === 'addon' && !menuCategory) return;
    const problem = checkText(menuName, { label: 'Nama', min: 2, max: 100 })
      || checkPrice(sellingPrice, {
        label: itemType === 'addon' ? 'Harga add-on' : 'Harga jual',
        min: itemType === 'addon' ? 0 : 500,
      })
      || (itemType === 'menu' ? checkText(selectedMenuCategory, { label: 'Kategori', min: 2, max: 50 }) : '');
    if (problem) {
      setSaveError(problem);
      return;
    }
    if (isLoss && !confirmLoss) {
      setConfirmLoss(true);
      return;
    }
    setConfirmLoss(false);
    setSaving(true);
    setSaveError('');
    try {
      const body = itemType === 'addon'
        ? {
          name: menuName.trim(),
          price,
          menu_category: menuCategory,
          recipe: resepData.map(({ ingredient_id, usage }) => ({
            ingredient_id,
            qty: Number(usage),
          })),
        }
        : {
          name: menuName.trim(),
          price,
          category: selectedMenuCategory.trim(),
          is_cup: true,
          recipe: resepData.map(({ ingredient_id, usage }) => ({
            ingredient_id,
            qty: Number(usage),
            role: 'utama',
          })),
        };
      let savedId = menuId;
      if (addonId) {
        await api(`/addons/${addonId}`, { method: 'PUT', body });
      } else if (menuId) {
        await api(`/menus/${menuId}`, { method: 'PATCH', body });
      } else {
        const created = await api(itemType === 'addon' ? '/addons' : '/menus', {
          method: 'POST',
          body,
        });
        savedId = created?.id;
      }
      if (itemType === 'menu' && imageChange && savedId) {
        try {
          await applyImageChange(savedId, imageChange);
        } catch (imageError) {
          setSaveError(`Menu tersimpan, tetapi foto belum terunggah: ${imageError.message}`);
          if (!menuId) navigate(`/admin/tambah-menu?menuId=${savedId}`, { replace: true });
          return;
        }
      }
      navigate('/admin/daftar-menu');
    } catch (error) {
      setSaveError(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl p-3 md:p-8">
      <div className="mb-4 flex flex-col justify-between gap-3 md:mb-8 md:flex-row md:items-center md:gap-4">
        <div>
          <h1 className="font-display text-xl font-extrabold text-brand-maroon md:text-3xl">
            {menuId || addonId ? 'Lengkapi resep & HPP' : 'Tambah menu & hitung HPP'}
          </h1>
          <p className="mt-1 text-[13px] font-sans text-gray-500 md:text-base">
            Pilih bahan baku, atur takarannya, lalu HPP dan margin dihitung otomatis.
          </p>
        </div>
        <div className="flex w-fit shrink-0 items-center gap-2 rounded-xl border-2 border-brand-maroon bg-white px-3 py-1.5 md:py-2">
          <CalendarDays size={16} className="text-brand-maroon" />
          <CurrentDate className="text-[13px] font-bold text-brand-maroon md:text-sm" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:gap-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2 md:space-y-6">
          <div className="rounded-2xl border-2 border-brand-maroon bg-white p-3 shadow-[3px_3px_0px_#3E1A2B] md:rounded-3xl md:p-8 md:shadow-[4px_4px_0px_#3E1A2B]">
            <h2 className="mb-4 font-display text-base font-bold text-brand-maroon md:mb-6 md:text-xl">
              Info {itemType === 'addon' ? 'Add-on' : 'menu'}
            </h2>

            <div className="mb-5 grid grid-cols-1 gap-3 md:mb-6 md:grid-cols-2 md:gap-5">
              <div>
                <label className="mb-2 block text-[10px] font-bold uppercase tracking-wide text-gray-500">
                  Nama {itemType === 'addon' ? 'Add-on' : 'menu'}
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={menuName}
                  onChange={(event) => setMenuName(stripEmoji(event.target.value))}
                  className="w-full rounded-xl border-2 border-brand-maroon px-3 py-2.5 font-sans text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange md:px-4"
                />
              </div>
              <div>
                <label className="mb-2 block text-[10px] font-bold uppercase tracking-wide text-gray-500">
                  {itemType === 'addon' ? 'Harga Add-on (Rp)' : 'Harga jual (Rp)'}
                </label>
                <MoneyInput
                  value={sellingPrice}
                  onChange={(value) => setSellingPrice(value === '' ? '' : String(value))}
                  placeholder="Contoh: 19.000"
                  className="w-full rounded-xl border-2 border-brand-maroon px-3 py-2.5 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange md:px-4"
                />
              </div>
            </div>

            {itemType === 'menu' && (
              <div className="mb-6">
                <MenuImageField key={imageResetKey} menuId={menuId} onChange={setImageChange} />
              </div>
            )}

            <div>
              <label className="mb-2 block text-[10px] font-bold uppercase tracking-wide text-gray-500">
                Jenis item
              </label>
              <div className="mb-4 flex gap-2">
                {[
                  { value: 'menu', label: 'Menu' },
                  { value: 'addon', label: 'Add-on' },
                ].map((type) => (
                  <button
                    key={type.value}
                    type="button"
                    disabled={Boolean(menuId || addonId)}
                    onClick={() => setItemType(type.value)}
                    className={`min-h-10 rounded-full border-2 border-brand-maroon px-4 py-2 text-[13px] font-bold transition-colors active:scale-[0.98] disabled:cursor-not-allowed md:text-sm ${
                      itemType === type.value ? 'bg-brand-maroon text-white' : 'bg-white text-brand-maroon hover:bg-gray-50'
                    }`}
                  >
                    {type.label}
                  </button>
                ))}
              </div>
              {itemType === 'menu' ? (
                <>
                  <label className="mb-2 block text-[10px] font-bold uppercase tracking-wide text-gray-500">
                    Kategori menu
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => { setActiveCategory(cat); setNewCategory(''); setShowNewCategory(false); }}
                        className={`min-h-10 rounded-full border-2 border-brand-maroon px-4 py-2 text-[13px] font-bold transition-colors active:scale-[0.98] md:px-5 md:text-sm ${
                          !newCategory && activeCategory === cat ? 'bg-brand-maroon text-white' : 'bg-white text-brand-maroon hover:bg-gray-50'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => { setShowNewCategory((shown) => !shown); setNewCategory(''); }}
                      className={`min-h-10 rounded-full border-2 border-brand-maroon px-4 py-2 text-[13px] font-bold transition-colors active:scale-[0.98] md:px-5 md:text-sm ${
                        showNewCategory ? 'bg-brand-maroon text-white' : 'bg-white text-brand-maroon hover:bg-gray-50'
                      }`}
                    >
                      + Kategori baru
                    </button>
                  </div>
                  {showNewCategory && (
                    <input
                      value={newCategory}
                      maxLength={50}
                      onChange={(event) => setNewCategory(stripEmoji(event.target.value))}
                      placeholder="Nama kategori baru"
                      className="mt-3 min-h-11 w-full rounded-xl border-2 border-brand-maroon px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange md:px-4"
                    />
                  )}
                </>
              ) : (
                <>
                  <label className="block text-[10px] font-bold uppercase tracking-wide text-gray-500">
                    Kategori menu yang memakai Add-on
                  </label>
                  <select
                    value={menuCategory}
                    onChange={(event) => setMenuCategory(event.target.value)}
                    disabled={!categories.length}
                    className="mt-2 min-h-11 w-full rounded-xl border-2 border-brand-maroon bg-white px-3 py-2.5 text-sm text-brand-maroon disabled:bg-gray-100 md:px-4"
                  >
                    <option value="">Pilih kategori menu</option>
                    {[...new Set([...categories, menuCategory].filter(Boolean))].map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                  <p className="mt-2 text-xs text-gray-500">
                    {categories.length
                      ? 'Add-on hanya ditampilkan pada menu dengan kategori ini.'
                      : 'Tambahkan menu terlebih dahulu agar kategori tersedia untuk Add-on.'}
                  </p>
                </>
              )}
            </div>
          </div>

          <div className="rounded-2xl border-2 border-brand-maroon bg-white p-3 shadow-[3px_3px_0px_#3E1A2B] md:rounded-3xl md:p-8 md:shadow-[4px_4px_0px_#3E1A2B]">
            <div className="mb-4 flex items-center justify-between gap-2 md:mb-6">
              <h2 className="font-display text-base font-bold text-brand-maroon md:text-xl">
                {itemType === 'addon' ? 'Komposisi Add-on' : 'Resep per porsi'}
              </h2>
              {itemType === 'menu' && (
                <span className="rounded-full border border-brand-maroon bg-[#EBDCA4] px-3 py-1 text-[10px] font-bold text-brand-maroon">
                  1 MENU = 1 PORSI
                </span>
              )}
            </div>

            <label className="mb-2 flex items-center gap-2 rounded-xl border-2 border-brand-maroon px-3 py-2.5">
              <Search size={17} className="shrink-0 text-gray-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari bahan untuk resep..."
                className="w-full text-sm outline-none"
              />
            </label>
            {search.trim() && (
              <div className="mb-4 max-h-48 overflow-y-auto rounded-xl border border-gray-200">
                {availableIngredients.map((ingredient) => (
                  <button
                    type="button"
                    key={ingredient.id}
                    onClick={() => addRecipe(ingredient)}
                    className="flex w-full items-center justify-between border-b border-gray-100 px-4 py-3 text-left last:border-0 hover:bg-[#FDF8E8]"
                  >
                    <span>
                      <span className="block text-sm font-bold text-brand-maroon">{ingredient.name}</span>
                      <span className="text-xs text-gray-500">
                        {ingredient.pack_size ? `${Number(ingredient.pack_size).toLocaleString('id-ID')} ${ingredient.unit} / kemasan` : 'Isi kemasan belum diatur'}
                      </span>
                    </span>
                    <span className="text-right font-mono text-xs text-brand-maroon">
                      {ingredient.unit_price == null ? 'Harga belum lengkap' : `${formatRupiah(ingredient.unit_price)} / ${ingredient.unit}`}
                    </span>
                  </button>
                ))}
                {!availableIngredients.length && (
                  <p className="px-4 py-3 text-sm text-gray-500">Bahan tidak ditemukan atau sudah ditambahkan.</p>
                )}
              </div>
            )}
            {loadError && (
              <p role="alert" className="mb-4 text-sm text-red-700">
                {loadError} <Link to="/admin/daftar-bahan" className="font-bold underline">Kelola bahan</Link>
              </p>
            )}
            {!loadError && ingredients.length === 0 && (
              <p className="mb-4 rounded-xl bg-[#FDF8E8] p-3 text-sm text-gray-600">
                Belum ada bahan. Tambahkan di{' '}
                <Link to="/admin/daftar-bahan" className="font-bold text-brand-maroon underline">Daftar Bahan</Link>{' '}
                atau catat pembelian melalui Pengeluaran.
              </p>
            )}

            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[500px] text-left">
                <thead>
                  <tr className="border-b border-gray-200 text-[9px] font-bold uppercase tracking-wider text-gray-400">
                    <th className="w-[35%] pb-3">Bahan</th>
                    <th className="w-[20%] pb-3">Harga / Kemasan</th>
                    <th className="w-[20%] pb-3">Takaran</th>
                    <th className="pb-3 text-right">Biaya</th>
                  </tr>
                </thead>
                <tbody>
                  {resepData.map((item) => (
                    <tr key={item.id} className="border-b border-gray-100 last:border-0">
                      <td className="py-3 pr-2">
                        <p className="text-xs font-bold text-brand-maroon">{item.ingredient.name}</p>
                        <p className="text-[10px] text-gray-500">
                          {Number(item.ingredient.pack_size || 0).toLocaleString('id-ID')} {item.ingredient.unit} / kemasan
                        </p>
                      </td>
                      <td className="py-3 pr-2 font-mono text-xs text-brand-maroon">
                        {item.ingredient.purchase_price == null ? 'Belum diisi' : formatRupiah(item.ingredient.purchase_price)}
                      </td>
                      <td className="py-3 pr-2">
                        <input
                          type="number"
                          min="0.001"
                          step="any"
                          value={item.usage}
                          onChange={(event) => setResepData((items) => items.map((recipe) => recipe.id === item.id ? { ...recipe, usage: event.target.value } : recipe))}
                          placeholder={`Takaran ${item.ingredient.unit}`}
                          className="w-full rounded-lg border-2 border-brand-maroon bg-[#FDF8E8] px-2 py-1.5 text-center font-mono text-xs"
                        />
                        <span className="mt-1 block text-center text-[10px] text-gray-500">{item.ingredient.unit}</span>
                      </td>
                      <td className="py-3 text-right font-mono text-sm font-medium text-brand-maroon">
                        <div className="flex items-center justify-end gap-2">
                          <span>{formatRupiah(getCost(item))}</span>
                          <button
                            type="button"
                            onClick={() => removeRecipe(item.id)}
                            title="Hapus bahan"
                            aria-label={`Hapus ${item.ingredient.name}`}
                            className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {resepData.length === 0 && (
                    <tr>
                      <td colSpan="4" className="py-8 text-center text-sm text-gray-400">
                        Cari bahan di atas untuk menambahkannya ke resep.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="space-y-3 lg:hidden">
              {resepData.map((item) => (
                <MobileDataCard key={item.id}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="break-words text-[13px] font-bold text-brand-maroon">{item.ingredient.name}</p>
                      <p className="text-[11px] text-gray-500">
                        {Number(item.ingredient.pack_size || 0).toLocaleString('id-ID')} {item.ingredient.unit} / kemasan
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeRecipe(item.id)}
                      title="Hapus bahan"
                      aria-label={`Hapus ${item.ingredient.name}`}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-gray-400 active:bg-red-50"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                    <p>
                      <span className="block text-[10px] text-gray-500">Harga / kemasan</span>
                      <strong>{item.ingredient.purchase_price == null ? 'Belum diisi' : formatRupiah(item.ingredient.purchase_price)}</strong>
                    </p>
                    <p>
                      <span className="block text-[10px] text-gray-500">Biaya resep</span>
                      <strong className="font-mono">{formatRupiah(getCost(item))}</strong>
                    </p>
                    <label className="col-span-2">
                      <span className="mb-1 block text-[10px] font-bold text-gray-500">Takaran ({item.ingredient.unit})</span>
                      <input
                        type="number"
                        min="0.001"
                        step="any"
                        value={item.usage}
                        onChange={(event) => setResepData((items) => items.map((recipe) => recipe.id === item.id ? { ...recipe, usage: event.target.value } : recipe))}
                        placeholder={`Takaran ${item.ingredient.unit}`}
                        className="w-full rounded-lg border-2 border-brand-maroon bg-[#FDF8E8] px-3 py-2 text-center font-mono text-sm"
                      />
                    </label>
                  </div>
                </MobileDataCard>
              ))}
              {resepData.length === 0 && (
                <p className="rounded-xl bg-[#FDF8E8] py-6 text-center text-sm text-gray-500">
                  Cari bahan di atas untuk menambahkannya ke resep.
                </p>
              )}
            </div>

            <div className="mt-4 flex flex-col items-start justify-between gap-3 md:mt-6 md:flex-row md:items-center">
              <Link
                to="/admin/daftar-bahan"
                className="flex min-h-10 items-center gap-1 text-[13px] font-bold text-brand-maroon hover:underline md:text-sm"
              >
                <Plus size={16} /> Kelola daftar bahan
              </Link>
              <div className="text-right">
                <span className="mr-2 text-[10px] font-bold uppercase tracking-wide text-gray-500">TOTAL HPP</span>
                <span className="font-display text-lg font-extrabold text-brand-maroon md:text-xl">
                  {formatRupiah(totalHpp)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-3 md:space-y-6 lg:col-span-1">
          <div className="rounded-2xl bg-brand-maroon p-3 text-white shadow-[3px_3px_0px_#3E1A2B] md:rounded-3xl md:p-6 md:shadow-[4px_4px_0px_#3E1A2B]">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-gray-300">
              HPP PER {itemType === 'addon' ? 'ADD-ON' : 'MENU'}
            </p>
            <h2 className="mb-4 break-words font-display text-2xl font-extrabold md:mb-6 md:text-4xl">
              {formatRupiah(totalHpp)}
            </h2>

            <div className="mb-6 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-white/20 bg-white/10 p-3">
                <p className="mb-1 text-[10px] text-gray-300">Harga jual</p>
                <p className="font-mono text-sm">{formatRupiah(price)}</p>
              </div>
              <div className="rounded-xl border border-white/20 bg-white/10 p-3">
                <p className="mb-1 text-[10px] text-gray-300">Laba kotor / {itemType === 'addon' ? 'Add-on' : 'menu'}</p>
                <p className="font-mono text-sm text-brand-orange">{formatRupiah(grossProfit)}</p>
              </div>
            </div>

            <div className="mb-2 flex justify-between text-sm font-bold">
              <span>Margin</span>
              <span>{margin.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%</span>
            </div>
            <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-gray-600">
              <div className="h-full bg-brand-orange" style={{ width: `${Math.min(100, Math.max(0, margin))}%` }} />
            </div>

            {isLoss && (
              <p role="alert" className="mb-3 rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-white">
                Harga jual lebih rendah dari HPP: rugi {formatRupiah(totalHpp - price)} tiap porsi.
              </p>
            )}
            {isThin && (
              <p className="mb-3 rounded-lg bg-amber-100 px-3 py-2 text-xs font-bold text-amber-800">
                Margin tipis (di bawah 30%). Periksa lagi harga jual atau takaran.
              </p>
            )}

            <span className={`w-fit rounded-full px-3 py-1 text-[10px] font-bold ${completeRecipe ? 'bg-[#EBDCA4] text-brand-maroon' : 'bg-white text-brand-orange'}`}>
              {completeRecipe ? 'RESEP LENGKAP' : 'RESEP BELUM LENGKAP'}
            </span>
          </div>

          <div className="rounded-2xl border-2 border-brand-maroon bg-white p-3 shadow-[3px_3px_0px_#3E1A2B] md:rounded-3xl md:p-6 md:shadow-[4px_4px_0px_#3E1A2B]">
            <h3 className="mb-3 font-display text-base font-bold text-brand-maroon md:mb-4 md:text-lg">
              Sebelum disimpan
            </h3>
            <div className="mb-6 space-y-3">
              <div className="flex items-center gap-2 text-xs font-medium text-gray-600">
                <Check size={14} className={completeName && validPrice ? 'text-green-600' : 'text-gray-300'} />
                Nama dan harga {itemType === 'addon' ? 'Add-on' : 'jual'} terisi
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-gray-600">
                <Check size={14} className={resepData.length > 0 ? 'text-green-600' : 'text-gray-300'} />
                {resepData.length} bahan sudah masuk resep
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-gray-600">
                <Check size={14} className={completeRecipe ? 'text-green-600' : 'text-gray-300'} />
                Takaran dan isi kemasan terisi
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {confirmLoss && (
              <div role="alertdialog" className="rounded-xl border-2 border-red-600 bg-red-50 p-3 text-sm text-red-800">
                <p className="font-bold">Harga jual {formatRupiah(price)} lebih rendah dari HPP {formatRupiah(totalHpp)}.</p>
                <p className="mt-1 text-xs">Setiap porsi terjual rugi {formatRupiah(totalHpp - price)}. Tetap simpan?</p>
                <div className="mt-3 flex gap-2">
                  <button type="button" onClick={() => setConfirmLoss(false)} className="rounded-lg border-2 border-brand-maroon bg-white px-3 py-1.5 text-xs font-bold text-brand-maroon">Perbaiki harga</button>
                  <button type="button" onClick={saveMenu} className="rounded-lg border-2 border-red-700 bg-red-600 px-3 py-1.5 text-xs font-bold text-white">Tetap simpan</button>
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={saveMenu}
              disabled={!completeName || !validPrice || !completeRecipe || saving
                || (itemType === 'menu' && !selectedMenuCategory.trim())
                || (itemType === 'addon' && !menuCategory)}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border-2 border-brand-maroon bg-brand-orange py-2.5 text-base font-bold text-white shadow-[2px_2px_0px_#3E1A2B] hover:bg-opacity-90 active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 md:py-3.5 md:text-lg"
            >
              <CheckCircle2 size={20} /> {saving ? 'Menyimpan...' : `Simpan ${itemType === 'addon' ? 'Add-on' : 'menu'}`}
            </button>
            {saveError && <p role="alert" className="text-center text-sm text-red-700">{saveError}</p>}
            <button
              type="button"
              onClick={resetForm}
              className="w-full text-sm font-bold text-gray-500 transition-colors hover:text-brand-maroon"
            >
              Batal
            </button>
            <p className="text-center text-[10px] text-gray-400">
              {itemType === 'addon'
                ? 'Add-on dengan resep tercatat untuk HPP dan pemakaian bahan.'
                : 'Menu yang disimpan langsung muncul di Kasir.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}