import React, { useMemo, useState } from 'react';
import { BellRing, CheckCircle2, Download, PackagePlus, Plus, Search, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  addProductIfMissing,
  addProductToFirestore,
  deleteProductFromFirestore,
  updateProductInFirestore,
} from '../lib/shopOperations';
import { downloadCSV, formatDateIN, formatINR } from '../utils/format';

const SAMPLE_TEST_PRODUCTS = [
  {
    name: 'RICE',
    category: 'Grocery',
    unit: 'kg',
    costPrice: 40,
    sellingPrice: 50,
    stock: 50,
    minStock: 10,
  },
  {
    name: 'SUGAR',
    category: 'Grocery',
    unit: 'kg',
    costPrice: 38,
    sellingPrice: 45,
    stock: 30,
    minStock: 10,
  },
  {
    name: 'COOKING OIL',
    category: 'Grocery',
    unit: 'L',
    costPrice: 110,
    sellingPrice: 130,
    stock: 20,
    minStock: 5,
  },
  {
    name: 'MAGGI',
    category: 'Grocery',
    unit: 'packets',
    costPrice: 10,
    sellingPrice: 14,
    stock: 100,
    minStock: 20,
  },
  {
    name: 'BISCUITS',
    category: 'Grocery',
    unit: 'packets',
    costPrice: 5,
    sellingPrice: 10,
    stock: 60,
    minStock: 10,
  },
] as const;

export function InventoryPage() {
  const { user, shop, products, analytics, isDemoMode, refreshAnalytics } = useApp();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'low'>('all');

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Grocery');
  const [unit, setUnit] = useState('packets');
  const [costPrice, setCostPrice] = useState('40');
  const [sellingPrice, setSellingPrice] = useState('50');
  const [stock, setStock] = useState('25');
  const [minStock, setMinStock] = useState('5');
  const [expiryDate, setExpiryDate] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [confirmations, setConfirmations] = useState<string[]>([]);
  const [bulkSaving, setBulkSaving] = useState(false);

  const liveInventoryValue = useMemo(
    () =>
      products.reduce(
        (sum, p) => sum + Math.max(0, Number(p.stock) || 0) * Math.max(0, Number(p.costPrice) || 0),
        0
      ),
    [products]
  );

  const liveLowStockCount = useMemo(
    () => products.filter((p) => Number(p.stock) <= Number(p.minStock)).length,
    [products]
  );

  const existingNamesSet = useMemo(
    () => new Set(products.map((p) => p.name.trim().toLowerCase())),
    [products]
  );

  const samplePackPendingCount = useMemo(
    () => SAMPLE_TEST_PRODUCTS.filter((item) => !existingNamesSet.has(item.name.toLowerCase())).length,
    [existingNamesSet]
  );

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDemoMode) {
      setError('Exit Demo Mode and sign in to add real products to your inventory.');
      return;
    }
    if (!user || !shop) return;
    setError('');
    setSaving(true);
    try {
      const trimmedName = name.trim();
      await addProductToFirestore(user.uid, shop.shopId, {
        name: trimmedName,
        category,
        unit,
        costPrice: Number(costPrice) || 0,
        sellingPrice: Number(sellingPrice) || 0,
        stock: Number(stock) || 0,
        minStock: Number(minStock) || 0,
        expiryDate: expiryDate || undefined,
      });
      setConfirmations((prev) => [
        `Saved ${trimmedName} (${Number(stock) || 0} ${unit}, Low-stock alert <= ${Number(minStock) || 0} ${unit})`,
        ...prev.slice(0, 9),
      ]);
      setName('');
      setExpiryDate('');
      await refreshAnalytics();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add product.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddSampleProducts = async () => {
    if (isDemoMode) {
      setError('Exit Demo Mode and sign in with your shop account to save sample products to Firestore.');
      return;
    }
    if (!user || !shop) return;
    setError('');
    setBulkSaving(true);
    setConfirmations([]);

    const knownNames = new Set(existingNamesSet);
    try {
      for (const item of SAMPLE_TEST_PRODUCTS) {
        const res = await addProductIfMissing(
          user.uid,
          shop.shopId,
          { ...item },
          knownNames
        );
        if (res.status === 'saved') {
          setConfirmations((prev) => [
            `Saved ${item.name} — ${item.stock} ${item.unit} (Cost ₹${item.costPrice}, Sell ₹${item.sellingPrice}, Min Alert ${item.minStock} ${item.unit})`,
            ...prev,
          ]);
        } else {
          setConfirmations((prev) => [
            `Skipped ${item.name} — already exists in your inventory (duplicate prevented)`,
            ...prev,
          ]);
        }
      }
      await refreshAnalytics();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed while saving sample products.');
    } finally {
      setBulkSaving(false);
    }
  };

  const handleRestock = async (productId: string, currentStock: number, delta: number) => {
    if (isDemoMode) return;
    await updateProductInFirestore(productId, { stock: Math.max(0, currentStock + delta) });
  };

  const filtered = products.filter((p) => {
    if (filter === 'low' && p.stock > p.minStock) return false;
    if (!search.trim()) return true;
    return (
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase())
    );
  });

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="text-xs text-slate-500">Total Inventory Value (Cost)</div>
          <div className="text-2xl font-bold font-mono-num text-[#16A36A] mt-1">
            {formatINR(liveInventoryValue)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Live valuation across {products.length} products
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="text-xs text-slate-500">Total Products</div>
          <div className="text-2xl font-bold font-mono-num mt-1">{products.length}</div>
          <div className="text-[11px] text-slate-400 mt-1">
            {analytics?.healthScore ? 'Synced with Health Score' : 'Duplicate-protected catalog'}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="text-xs text-slate-500">Low-Stock Monitoring</div>
          <div className="text-2xl font-bold font-mono-num text-amber-600 mt-1">
            {liveLowStockCount}
          </div>
          <div className="text-[11px] text-[#16A36A] font-medium mt-1 flex items-center gap-1">
            <BellRing className="w-3 h-3" />
            <span>Active on all {products.length} products</span>
          </div>
        </div>
      </section>

      {/* Sample Test Products Quick Import */}
      {!isDemoMode && user && shop && (
        <section className="bg-[#E8F7EF]/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900 rounded-2xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <PackagePlus className="w-4 h-4 text-[#16A36A]" />
                <h2 className="font-display font-bold text-base text-[#102A43] dark:text-white">
                  Sample Grocery Test Pack (Fictional Testing Records)
                </h2>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                Save RICE, SUGAR, COOKING OIL, MAGGI, and BISCUITS directly into your Firestore shop inventory ({shop.businessName}) with duplicate protection and low-stock thresholds enabled.
              </p>
            </div>
            <button
              type="button"
              disabled={bulkSaving || samplePackPendingCount === 0}
              onClick={handleAddSampleProducts}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#16A36A] hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-2 disabled:opacity-60 transition-colors"
            >
              <PackagePlus className="w-4 h-4" />
              <span>
                {bulkSaving
                  ? 'Saving Products...'
                  : samplePackPendingCount === 0
                  ? 'All 5 Sample Products Saved'
                  : `Save ${samplePackPendingCount} Sample Product${samplePackPendingCount > 1 ? 's' : ''} to Firestore`}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 text-xs">
            {SAMPLE_TEST_PRODUCTS.map((item) => {
              const exists = existingNamesSet.has(item.name.toLowerCase());
              return (
                <div
                  key={item.name}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-1 font-semibold">
                    <span>{item.name}</span>
                    {exists && <CheckCircle2 className="w-3.5 h-3.5 text-[#16A36A] shrink-0" />}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {item.stock} {item.unit} · Min {item.minStock}
                  </div>
                  <div className="text-[11px] font-mono-num text-slate-600 dark:text-slate-300">
                    Cost ₹{item.costPrice} · Sell ₹{item.sellingPrice}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {confirmations.length > 0 && (
        <section className="bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-900 rounded-2xl p-4 space-y-1.5">
          <div className="text-xs font-semibold text-[#16A36A]">Save Confirmations</div>
          <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-200">
            {confirmations.map((msg, idx) => (
              <li key={idx} className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#16A36A] shrink-0" />
                <span>{msg}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <h2 className="font-display font-bold text-lg">Add Inventory Product</h2>
        {error && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}
        <form onSubmit={handleAddProduct} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
          <div>
            <label className="block text-xs text-slate-500 mb-1">Product Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rice"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Category</label>
            <input
              type="text"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Unit</label>
            <input
              type="text"
              required
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="packets, kg, L"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Cost Price (₹)</label>
            <input
              type="number"
              required
              min="0"
              value={costPrice}
              onChange={(e) => setCostPrice(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Selling Price (₹)</label>
            <input
              type="number"
              required
              min="0"
              value={sellingPrice}
              onChange={(e) => setSellingPrice(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Opening Stock</label>
            <input
              type="number"
              required
              min="0"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Min Alert Stock</label>
            <input
              type="number"
              required
              min="0"
              value={minStock}
              onChange={(e) => setMinStock(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Expiry Date (Optional)</label>
            <input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#16A36A] hover:bg-emerald-700 text-white font-semibold flex items-center gap-2 disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              <span>{saving ? 'Adding...' : 'Add Product'}</span>
            </button>
          </div>
        </form>
      </section>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                filter === 'all' ? 'bg-[#102A43] text-white' : 'bg-slate-100 dark:bg-slate-800'
              }`}
            >
              All ({products.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('low')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                filter === 'low' ? 'bg-amber-600 text-white' : 'bg-slate-100 dark:bg-slate-800'
              }`}
            >
              Low Stock ({liveLowStockCount})
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products..."
                className="pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={() =>
                downloadCSV(
                  'vyaapaarmitra_inventory.csv',
                  ['Name', 'Category', 'Unit', 'Cost', 'Selling', 'Stock', 'MinStock', 'Expiry'],
                  filtered.map((p) => [
                    p.name,
                    p.category,
                    p.unit,
                    p.costPrice,
                    p.sellingPrice,
                    p.stock,
                    p.minStock,
                    p.expiryDate || '',
                  ])
                )
              }
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2.5 pr-3">Product</th>
                <th className="py-2.5 pr-3">Cost</th>
                <th className="py-2.5 pr-3">Selling</th>
                <th className="py-2.5 pr-3">Stock &amp; Alert</th>
                <th className="py-2.5 pr-3">Stock Value</th>
                <th className="py-2.5 pr-3">Expiry</th>
                <th className="py-2.5 text-right">Quick Adjust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((p) => {
                const isLow = p.stock <= p.minStock;
                const itemValue = Math.max(0, Number(p.stock) || 0) * Math.max(0, Number(p.costPrice) || 0);
                return (
                  <tr key={p.id}>
                    <td className="py-3 pr-3">
                      <div className="font-medium">{p.name}</div>
                      <div className="text-xs text-slate-500">{p.category}</div>
                    </td>
                    <td className="py-3 pr-3 font-mono-num">{formatINR(p.costPrice)}</td>
                    <td className="py-3 pr-3 font-mono-num font-semibold">{formatINR(p.sellingPrice)}</td>
                    <td className="py-3 pr-3">
                      <div className="font-mono-num">
                        <span className={isLow ? 'text-amber-600 font-bold' : ''}>
                          {p.stock} {p.unit}
                        </span>
                        {isLow && <span className="ml-2 text-xs text-amber-600">(Low)</span>}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Alert &le; {p.minStock} {p.unit}
                      </div>
                    </td>
                    <td className="py-3 pr-3 font-mono-num text-xs font-medium">
                      {formatINR(itemValue)}
                    </td>
                    <td className="py-3 pr-3 text-xs text-slate-500">
                      {formatDateIN(p.expiryDate)}
                    </td>
                    <td className="py-3 text-right space-x-1 whitespace-nowrap">
                      {!isDemoMode && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleRestock(p.id, p.stock, 5)}
                            className="px-2.5 py-1 rounded-lg bg-[#E8F7EF] dark:bg-emerald-950 text-[#16A36A] text-xs font-semibold"
                          >
                            +5
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRestock(p.id, p.stock, -1)}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
                          >
                            -1
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteProductFromFirestore(p.id)}
                            aria-label="Delete product"
                            className="p-1.5 text-slate-400 hover:text-red-600"
                          >
                            <Trash2 className="w-4 h-4 inline" />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    No products added yet. Use the Sample Grocery Test Pack or add your first item above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
