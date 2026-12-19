import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Pencil, Search, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import Modal from '../../components/Modal';
import CurrentDate from '../../components/CurrentDate';
import MobileDataCard from '../../components/MobileDataCard';
import Pagination from '../../components/Pagination';
import MenuImage from '../../components/MenuImage';
import MenuImageField from '../../components/MenuImageField';
import MoneyInput from '../../components/MoneyInput';
import { api } from '../../utils/api';
import { applyImageChange, useMenuImages } from '../../utils/menuImages';
import usePagination from '../../hooks/usePagination';
import { checkPrice, checkText, stripEmoji } from '../../utils/validation';

const money = (value) => `Rp${Number(value).toLocaleString('id-ID')}`;

export default function AdminDaftarMenu() {
  const [activeFilter, setActiveFilter] = useState('Semua menu');
  const [search, setSearch] = useState('');
  const [menuData, setMenuData] = useState([]);
  const [addonData, setAddonData] = useState([]);
  const [editingMenu, setEditingMenu] = useState(null);
  const [deletingMenu, setDeletingMenu] = useState(null);
  const [form, setForm] = useState({ name: '', price: '', hpp: '', category: 'Kopi' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [modalError, setModalError] = useState('');
  const [imageChange, setImageChange] = useState(null);
  const [categorySearch, setCategorySearch] = useState('');
  const [categoryOpen, setCategoryOpen] = useState(false);
  const { imageUrl, reload: reloadImages } = useMenuImages();

  const categoryOptions = useMemo(
    () => [...new Set(menuData.map((menu) => menu.category).filter(Boolean))],
    [menuData]
  );

  const filteredCategoryOptions = useMemo(() => {
    const query = categorySearch.trim().toLowerCase();
    if (!query) return categoryOptions;
    return categoryOptions.filter((cat) => cat.toLowerCase().includes(query));
  }, [categoryOptions, categorySearch]);

  useEffect(() => {
    Promise.all([api('/menus'), api('/addons')])
      .then(([menus, addons]) => {
        setMenuData(menus);
        setAddonData(addons);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const items = useMemo(() => [
    ...menuData.map((item) => ({ ...item, itemType: 'menu' })),
    ...addonData.map((item) => ({ ...item, itemType: 'addon' })),
  ], [addonData, menuData]);
  const filters = useMemo(() => [
    'Semua menu',
    ...new Set(menuData.map((menu) => menu.category).filter(Boolean)),
    'Add-on',
    'Belum lengkap',
    'Rugi',
  ], [menuData]);
  const filteredMenu = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items.filter((item) => {
      const matchesSearch = !query || `${item.name || ''} ${item.category || ''} ${item.menu_category || ''}`
        .toLowerCase()
        .includes(query);
      if (!matchesSearch) return false;
      if (activeFilter === 'Semua menu') return true;
      if (activeFilter === 'Belum lengkap') return item.hpp === null;
      if (activeFilter === 'Rugi') return item.hpp !== null && item.hpp > item.price;
      if (activeFilter === 'Add-on') return item.itemType === 'addon';
      return item.itemType === 'menu' && item.category === activeFilter;
    });
  }, [activeFilter, items, search]);
  const pagination = usePagination(filteredMenu);
  const pageMenu = pagination.items;

  const editMenu = (menu) => {
    setEditingMenu(menu);
    setModalError('');
    setImageChange(null);
    setCategorySearch('');
    setCategoryOpen(false);
    setForm({ name: menu.name, price: String(Number(menu.price)), hpp: menu.hpp === null ? '' : String(menu.hpp), category: menu.category });
  };

  const closeEdit = () => {
    setEditingMenu(null);
    setCategorySearch('');
    setCategoryOpen(false);
  };

  const saveEdit = async (event) => {
    event.preventDefault();
    const name = form.name.trim();
    const category = form.category.trim();
    if (!categoryOptions.includes(category)) {
      setModalError('Pilih kategori yang tersedia dari daftar.');
      return;
    }
    const problem = checkText(name, { label: 'Nama menu', min: 2, max: 100 })
      || checkPrice(form.price, { label: 'Harga jual', min: 500 })
      || checkText(category, { label: 'Kategori', min: 2, max: 50, requireAlnum: true });
    if (problem) {
      setModalError(problem);
      return;
    }
    const updatedMenu = { ...editingMenu, name, price: Number(form.price), category };
    setSaving(true);
    setModalError('');
    try {
      await api(`/menus/${editingMenu.id}`, {
        method: 'PATCH',
        body: { name: updatedMenu.name, price: updatedMenu.price, category: updatedMenu.category },
      });
      if (imageChange) {
        await applyImageChange(editingMenu.id, imageChange);
        reloadImages();
      }
      setMenuData((menus) => menus.map((menu) => menu.id === editingMenu.id ? updatedMenu : menu));
      closeEdit();
    } catch (err) {
      setModalError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteMenu = async () => {
    setSaving(true);
    setModalError('');
    try {
      await api(`/menus/${deletingMenu.id}`, { method: 'PATCH', body: { is_active: false } });
      setMenuData((menus) => menus.filter((menu) => menu.id !== deletingMenu.id));
      setDeletingMenu(null);
    } catch (err) {
      setModalError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl p-3 md:p-8">
      <header className="mb-4 flex flex-col justify-between gap-3 md:mb-6 md:flex-row md:items-center md:gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-xl font-extrabold text-brand-maroon md:text-3xl">Daftar menu</h1>
          <p className="mt-1 text-[13px] text-gray-500 md:text-base">Harga jual, HPP, dan margin tiap menu. Hanya Admin yang bisa melihat dan mengubah.</p>
        </div>
        <div className="flex w-fit shrink-0 items-center gap-2 self-start rounded-xl border-2 border-brand-maroon bg-white px-3 py-1.5 md:self-auto md:px-4 md:py-2.5">
          <Calendar size={16} className="shrink-0 text-brand-maroon" />
          <CurrentDate className="whitespace-nowrap text-[13px] font-bold text-brand-maroon md:text-sm" />
        </div>
      </header>

      {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <label className="relative mb-3 block">
        <span className="sr-only">Cari menu atau kategori</span>
        <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            pagination.reset();
          }}
          placeholder="Cari menu atau kategori..."
          className="min-h-11 w-full rounded-xl border-2 border-brand-maroon bg-white py-2 pl-10 pr-3 text-sm text-brand-maroon outline-none placeholder:text-gray-400 focus:ring-2 focus:ring-brand-orange"
        />
      </label>

      <div className="mb-3 flex gap-2 overflow-x-auto pb-3">
        {filters.map((filter) => (
          <button key={filter} type="button" onClick={() => { setActiveFilter(filter); pagination.reset(); }} className={`min-h-10 whitespace-nowrap rounded-full border-2 border-brand-maroon px-4 py-2 text-[13px] font-bold transition-colors active:scale-[0.98] ${activeFilter === filter ? 'bg-brand-maroon text-white' : 'bg-white text-brand-maroon hover:bg-gray-50'}`}>
            {filter}
          </button>
        ))}
      </div>

      <section className="rounded-2xl border-2 border-brand-maroon bg-white p-2 shadow-[3px_3px_0px_#3E1A2B] md:rounded-3xl md:p-6 md:shadow-[4px_4px_0px_#3E1A2B]">
        <div className="hidden overflow-x-auto lg:block">
          <table className="w-full min-w-[800px] border-collapse text-left">
            <thead>
              <tr className="border-b-2 border-gray-100 text-[10px] font-bold uppercase tracking-wider text-gray-500">
                <th className="w-[30%] p-4 pl-6">Menu</th><th className="w-[15%] p-4">Harga jual</th><th className="w-[15%] p-4">HPP</th><th className="w-[25%] p-4">Margin</th><th className="w-[10%] p-4 text-center">Resep</th><th className="w-[5%] p-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {pageMenu.map((menu) => {
                const margin = menu.hpp === null || !menu.price ? null : ((menu.price - menu.hpp) / menu.price) * 100;
                const recipeUrl = menu.itemType === 'addon'
                  ? `/admin/tambah-menu?addonId=${menu.id}`
                  : `/admin/tambah-menu?menuId=${menu.id}`;
                return (
                  <tr key={`${menu.itemType}-${menu.id}`} className={`border-b border-gray-100 last:border-0 ${margin === null ? 'bg-[#FDF8E8]' : 'hover:bg-gray-50'}`}>
                    <td className="p-4 pl-6">
                      <div className="flex items-center gap-4">
                        <MenuImage src={menu.itemType === 'menu' ? imageUrl(menu.id) : null} name={menu.name} className="w-[4.5rem] shrink-0" />
                        <div>
                          <p className="text-sm font-bold text-brand-maroon">{menu.name}</p>
                          <p className="text-[10px] font-medium text-gray-500">
                            {menu.itemType === 'addon' ? `Add-on · ${menu.menu_category || 'Kategori belum dipilih'}` : menu.category}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4 font-mono text-sm text-brand-maroon">{money(menu.price)}</td>
                    <td className="p-4 font-mono text-sm text-brand-maroon">{menu.hpp === null ? '-' : money(menu.hpp)}</td>
                    <td className="p-4">
                      {margin === null ? <span className="text-[10px] italic text-gray-400">Belum bisa dihitung</span> : (
                        <div className="flex items-center gap-3">
                          <div className="relative h-2 w-24 overflow-hidden rounded-full border border-brand-maroon bg-[#EBDCA4]">
                            <div className={`h-full ${margin < 60 ? 'bg-brand-orange' : 'bg-brand-maroon'}`} style={{ width: `${Math.min(100, Math.max(0, margin))}%` }} />
                          </div>
                          <span className={`w-12 font-mono text-[11px] font-medium ${margin < 0 ? 'text-red-600' : 'text-brand-maroon'}`}>{margin.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%</span>
                          {margin < 0 && <span className="rounded-full bg-red-600 px-2 py-0.5 text-[9px] font-bold text-white">RUGI</span>}
                        </div>
                      )}
                    </td>
                    <td className="p-4 text-center">
                      <Link
                        to={recipeUrl}
                        aria-label={`Lengkapi resep ${menu.name}`}
                        title="Buka resep dan HPP"
                        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border-2 px-3 py-1.5 text-[9px] font-bold hover:shadow-[2px_2px_0px_#3E1A2B] ${menu.hpp !== null ? 'border-brand-maroon bg-white text-brand-maroon' : 'border-brand-orange bg-white text-brand-orange'}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${menu.hpp !== null ? 'bg-brand-maroon' : 'bg-brand-orange'}`} />{menu.hpp !== null ? 'LENGKAP' : 'BELUM LENGKAP'}
                      </Link>
                    </td>
                    <td className="p-4 pr-6">
                      <div className="flex justify-end gap-2">
                        {menu.itemType === 'addon' ? (
                          <Link to={recipeUrl} aria-label={`Edit ${menu.name}`} title="Edit Add-on" className="rounded-lg p-2 text-gray-500 hover:bg-[#FCEAE8] hover:text-brand-orange"><Pencil size={16} /></Link>
                        ) : (
                          <>
                            <button type="button" onClick={() => editMenu(menu)} aria-label={`Edit ${menu.name}`} title="Edit menu" className="rounded-lg p-2 text-gray-500 hover:bg-[#FCEAE8] hover:text-brand-orange"><Pencil size={16} /></button>
                            <button type="button" onClick={() => { setModalError(''); setDeletingMenu(menu); }} aria-label={`Hapus ${menu.name}`} title="Hapus menu" className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {loading && <p className="py-8 text-center text-sm text-gray-500">Memuat daftar menu...</p>}
          {!loading && !filteredMenu.length && <p className="py-8 text-center text-sm text-gray-500">Tidak ada menu pada filter ini.</p>}
        </div>
        <div className="space-y-3 lg:hidden">
          {pageMenu.map((menu) => {
            const margin = menu.hpp === null || !menu.price ? null : ((menu.price - menu.hpp) / menu.price) * 100;
            const recipeUrl = menu.itemType === 'addon'
              ? `/admin/tambah-menu?addonId=${menu.id}`
              : `/admin/tambah-menu?menuId=${menu.id}`;
            return (
              <MobileDataCard key={`${menu.itemType}-${menu.id}`} className={margin === null ? 'bg-[#FDF8E8]' : ''}>
                <div className="flex items-start gap-2">
                  <MenuImage src={menu.itemType === 'menu' ? imageUrl(menu.id) : null} name={menu.name} className="w-[4.5rem] shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-[13px] font-bold text-brand-maroon">{menu.name}</p>
                    <p className="text-[11px] text-gray-500">{menu.itemType === 'addon' ? `Add-on · ${menu.menu_category || 'Kategori belum dipilih'}` : menu.category}</p>
                  </div>
                  <div className="flex gap-1">
                    {menu.itemType === 'addon' ? (
                      <Link to={recipeUrl} aria-label={`Edit ${menu.name}`} className="flex h-10 w-10 items-center justify-center rounded-lg text-gray-500 active:bg-[#FCEAE8]"><Pencil size={16} /></Link>
                    ) : (
                      <>
                        <button type="button" onClick={() => editMenu(menu)} aria-label={`Edit ${menu.name}`} className="flex h-10 w-10 items-center justify-center rounded-lg text-gray-500 active:bg-[#FCEAE8]"><Pencil size={16} /></button>
                        <button type="button" onClick={() => { setModalError(''); setDeletingMenu(menu); }} aria-label={`Hapus ${menu.name}`} className="flex h-10 w-10 items-center justify-center rounded-lg text-gray-500 active:bg-red-50"><Trash2 size={16} /></button>
                      </>
                    )}
                  </div>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                  <p><span className="block text-[10px] text-gray-500">Harga jual</span><strong className="font-mono">{money(menu.price)}</strong></p>
                  <p><span className="block text-[10px] text-gray-500">HPP</span><strong className="font-mono">{menu.hpp === null ? '-' : money(menu.hpp)}</strong></p>
                  <p><span className="block text-[10px] text-gray-500">Margin</span><strong>{margin === null ? 'Belum bisa dihitung' : `${margin.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`}</strong></p>
                  <Link to={recipeUrl} className={`flex min-h-10 items-center justify-center rounded-full border px-2 text-[10px] font-bold ${menu.hpp !== null ? 'border-brand-maroon text-brand-maroon' : 'border-brand-orange text-brand-orange'}`}>
                    {menu.hpp !== null ? 'LENGKAP' : 'BELUM LENGKAP'}
                  </Link>
                </div>
              </MobileDataCard>
            );
          })}
          {loading && <p className="py-6 text-center text-sm text-gray-500">Memuat daftar menu...</p>}
          {!loading && !filteredMenu.length && <p className="py-6 text-center text-sm text-gray-500">Tidak ada menu pada filter ini.</p>}
        </div>
        <Pagination {...pagination} itemLabel="menu" />
      </section>

      {editingMenu && (
        <Modal title="Edit menu" description="Perubahan harga dan nama juga dipakai di kasir." onClose={closeEdit}>
          <form onSubmit={saveEdit} className="space-y-4">
            <label className="block text-xs font-bold uppercase tracking-wide text-gray-500">Nama menu
              <input required value={form.name} maxLength={100} onChange={(event) => setForm({ ...form, name: stripEmoji(event.target.value) })} className="mt-2 w-full rounded-xl border-2 border-brand-maroon bg-white px-3 py-2.5 text-sm font-medium normal-case text-brand-maroon outline-none focus:ring-2 focus:ring-brand-orange" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-bold uppercase tracking-wide text-gray-500">Harga jual
                <MoneyInput required maxDigits={9} value={form.price} onChange={(value) => setForm({ ...form, price: value === '' ? '' : String(value) })} className="mt-2 w-full rounded-xl border-2 border-brand-maroon bg-white px-3 py-2.5 font-mono text-sm text-brand-maroon outline-none focus:ring-2 focus:ring-brand-orange" />
              </label>
              <label className="block text-xs font-bold uppercase tracking-wide text-gray-500">HPP otomatis
                <input readOnly value={form.hpp} placeholder="Belum ada" className="mt-2 w-full rounded-xl border-2 border-brand-maroon bg-gray-100 px-3 py-2.5 font-mono text-sm text-brand-maroon" />
              </label>
            </div>

            <div className="relative">
              <label htmlFor="edit-menu-category" className="block text-xs font-bold uppercase tracking-wide text-gray-500">
                Kategori
              </label>
              <input
                id="edit-menu-category"
                type="text"
                role="combobox"
                aria-expanded={categoryOpen}
                aria-controls="edit-menu-category-list"
                autoComplete="off"
                value={categoryOpen ? categorySearch : form.category}
                placeholder={form.category || 'Cari & pilih kategori...'}
                onFocus={() => { setCategorySearch(''); setCategoryOpen(true); }}
                onBlur={() => setCategoryOpen(false)}
                onChange={(event) => { setCategorySearch(stripEmoji(event.target.value)); setCategoryOpen(true); }}
                className="mt-2 w-full rounded-xl border-2 border-brand-maroon bg-white px-3 py-2.5 text-sm text-brand-maroon outline-none focus:ring-2 focus:ring-brand-orange"
              />
              {categoryOpen && (
                <div
                  id="edit-menu-category-list"
                  role="listbox"
                  className="absolute z-20 mt-1 max-h-44 w-full overflow-y-auto rounded-xl border-2 border-brand-maroon bg-white shadow-[3px_3px_0px_#3E1A2B]"
                >
                  {filteredCategoryOptions.length > 0 ? (
                    filteredCategoryOptions.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        role="option"
                        aria-selected={form.category === cat}
                        onMouseDown={(event) => {
                          event.preventDefault();
                          setForm((prev) => ({ ...prev, category: cat }));
                          setCategorySearch('');
                          setCategoryOpen(false);
                          setModalError('');
                        }}
                        className={`flex w-full items-center px-3 py-2 text-left text-sm hover:bg-[#FDF8E8] ${
                          form.category === cat ? 'bg-[#EBDCA4]/60 font-bold' : ''
                        } text-brand-maroon`}
                      >
                        {cat}
                      </button>
                    ))
                  ) : (
                    <p className="px-3 py-2.5 text-xs text-gray-500">Kategori tidak ditemukan.</p>
                  )}
                </div>
              )}
            </div>

            <MenuImageField key={editingMenu.id} menuId={editingMenu.id} onChange={setImageChange} />
            {modalError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">{modalError}</p>}
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={closeEdit} className="rounded-xl border-2 border-brand-maroon bg-white px-4 py-2.5 text-sm font-bold text-brand-maroon">Batal</button>
              <button type="submit" disabled={saving} className="rounded-xl border-2 border-brand-maroon bg-brand-orange px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{saving ? 'Menyimpan...' : 'Simpan perubahan'}</button>
            </div>
          </form>
        </Modal>
      )}

      {deletingMenu && (
        <Modal title="Hapus menu?" description={`${deletingMenu.name} akan dihapus dari daftar dan kasir.`} onClose={() => setDeletingMenu(null)}>
          {modalError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">{modalError}</p>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setDeletingMenu(null)} className="rounded-xl border-2 border-brand-maroon bg-white px-4 py-2.5 text-sm font-bold text-brand-maroon">Batal</button>
            <button type="button" disabled={saving} onClick={deleteMenu} className="rounded-xl border-2 border-red-700 bg-red-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">Hapus menu</button>
          </div>
        </Modal>
      )}
    </div>
  );
}