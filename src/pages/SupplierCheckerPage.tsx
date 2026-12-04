import React, { useState } from 'react';
import { Plus, Scale } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { addSupplierToFirestore } from '../lib/shopOperations';
import { formatINR } from '../utils/format';

interface ComparisonResult {
  evaluated: Array<{
    name: string;
    productName: string;
    unitPrice: number;
    deliveryCharge: number;
    creditTerms: string;
    deliveryDays: number;
    totalLandedCost: number;
    landedPerUnit: number;
  }>;
  recommended: {
    name: string;
    totalLandedCost: number;
    landedPerUnit: number;
  } | null;
  maxSavings: number;
  note: string;
}

export function SupplierCheckerPage() {
  const { user, shop, suppliers, apiFetch, isDemoMode } = useApp();
  const [name, setName] = useState('');
  const [productName, setProductName] = useState('');
  const [unitPrice, setUnitPrice] = useState('');
  const [deliveryCharge, setDeliveryCharge] = useState('0');
  const [creditTerms, setCreditTerms] = useState('7 days credit');
  const [deliveryDays, setDeliveryDays] = useState('1');
  const [orderQty, setOrderQty] = useState('25');

  const [comparison, setComparison] = useState<ComparisonResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleAddSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDemoMode) {
      setError('Exit Demo Mode to save new supplier quotes.');
      return;
    }
    if (!user || !shop) return;
    setSaving(true);
    setError('');
    try {
      await addSupplierToFirestore(user.uid, shop.shopId, {
        name,
        productName,
        unitPrice: Number(unitPrice) || 0,
        deliveryCharge: Number(deliveryCharge) || 0,
        creditTerms,
        deliveryDays: Number(deliveryDays) || 1,
      });
      setName('');
      setProductName('');
      setUnitPrice('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save supplier.');
    } finally {
      setSaving(false);
    }
  };

  const handleCompare = async () => {
    if (suppliers.length === 0) return;
    const resp = await apiFetch('/api/suppliers/compare', {
      method: 'POST',
      body: JSON.stringify({
        suppliers,
        orderQuantity: Number(orderQty) || 25,
      }),
    });
    if (resp.ok) {
      setComparison(await resp.json());
    }
  };

  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Scale className="w-5 h-5 text-[#16A36A]" />
          <h2 className="font-display font-bold text-xl">Supplier Fairness Checker</h2>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Enter quotes from wholesalers to compare unit price, delivery charges, credit terms, and true landed cost.
        </p>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 text-xs text-red-700">{error}</div>
        )}

        <form onSubmit={handleAddSupplier} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-sm">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Supplier Name"
            className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
          />
          <input
            type="text"
            required
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            placeholder="Product (e.g. Rice)"
            className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
          />
          <input
            type="number"
            required
            min="0"
            value={unitPrice}
            onChange={(e) => setUnitPrice(e.target.value)}
            placeholder="Unit Price (₹)"
            className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-num"
          />
          <input
            type="number"
            min="0"
            value={deliveryCharge}
            onChange={(e) => setDeliveryCharge(e.target.value)}
            placeholder="Delivery (₹)"
            className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-num"
          />
          <input
            type="text"
            required
            value={creditTerms}
            onChange={(e) => setCreditTerms(e.target.value)}
            placeholder="Credit Terms"
            className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
          />
          <button
            type="submit"
            disabled={saving}
            className="min-h-[44px] rounded-xl bg-[#16A36A] text-white font-semibold flex items-center justify-center gap-1"
          >
            <Plus className="w-4 h-4" />
            <span>Add Quote</span>
          </button>
        </form>
      </section>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display font-bold text-lg">
            Recorded Supplier Quotes ({suppliers.length})
          </h3>
          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-500">Order Qty:</label>
            <input
              type="number"
              min="1"
              value={orderQty}
              onChange={(e) => setOrderQty(e.target.value)}
              className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono-num"
            />
            <button
              type="button"
              onClick={handleCompare}
              className="px-4 py-2 rounded-xl bg-[#102A43] text-white text-xs font-semibold"
            >
              Calculate Landed Cost
            </button>
          </div>
        </div>

        {comparison?.recommended && (
          <div className="p-4 rounded-xl bg-[#E8F7EF] dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-sm">
            <strong>Best Landed Value:</strong> {comparison.recommended.name} at{' '}
            <span className="font-mono-num font-bold">
              {formatINR(comparison.recommended.totalLandedCost)}
            </span>{' '}
            ({formatINR(comparison.recommended.landedPerUnit)}/unit)
            {comparison.maxSavings > 0 && ` · Saves up to ${formatINR(comparison.maxSavings)}`}
            <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">{comparison.note}</div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2.5 pr-3">Supplier</th>
                <th className="py-2.5 pr-3">Product</th>
                <th className="py-2.5 pr-3">Unit Price</th>
                <th className="py-2.5 pr-3">Delivery</th>
                <th className="py-2.5 pr-3">Credit Terms</th>
                <th className="py-2.5 text-right">Landed Total ({orderQty} units)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(comparison?.evaluated || suppliers).map((s, idx) => {
                const qty = Number(orderQty) || 25;
                const landed = 'totalLandedCost' in s ? s.totalLandedCost : s.unitPrice * qty + s.deliveryCharge;
                return (
                  <tr key={idx}>
                    <td className="py-3 pr-3 font-medium">{s.name}</td>
                    <td className="py-3 pr-3">{s.productName}</td>
                    <td className="py-3 pr-3 font-mono-num">{formatINR(s.unitPrice)}</td>
                    <td className="py-3 pr-3 font-mono-num">{formatINR(s.deliveryCharge)}</td>
                    <td className="py-3 pr-3 text-xs">{s.creditTerms} · {s.deliveryDays}d</td>
                    <td className="py-3 text-right font-mono-num font-bold">{formatINR(landed)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
