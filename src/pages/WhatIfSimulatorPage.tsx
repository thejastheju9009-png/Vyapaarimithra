import { useState } from 'react';
import { Calculator } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatINR } from '../utils/format';

interface SimOutcome {
  isSimulation: boolean;
  label: string;
  baseline: {
    weeklySales: number;
    weeklyExpenses: number;
    weeklyProfit: number;
    inventoryValue: number;
    cashAvailable: number;
  };
  simulated: {
    revenue: number;
    expenses: number;
    grossProfit: number;
    inventoryValue: number;
    cashFlow: number;
  };
  deltas: {
    revenue: number;
    expenses: number;
    grossProfit: number;
    inventoryValue: number;
    cashFlow: number;
  };
}

export function WhatIfSimulatorPage() {
  const { analytics, apiFetch } = useApp();
  const [discountPercent, setDiscountPercent] = useState(10);
  const [expectedVolumeLiftPercent, setExpectedVolumeLiftPercent] = useState(18);
  const [extraPurchaseCost, setExtraPurchaseCost] = useState(0);
  const [priceChangePercent, setPriceChangePercent] = useState(0);
  const [delayedCustomerAmount, setDelayedCustomerAmount] = useState(0);
  const [outcome, setOutcome] = useState<SimOutcome | null>(null);
  const [loading, setLoading] = useState(false);

  const runSimulation = async (
    overrides?: Partial<{
      discountPercent: number;
      expectedVolumeLiftPercent: number;
      extraPurchaseCost: number;
      priceChangePercent: number;
      delayedCustomerAmount: number;
    }>
  ) => {
    const params = {
      discountPercent: overrides?.discountPercent ?? discountPercent,
      expectedVolumeLiftPercent: overrides?.expectedVolumeLiftPercent ?? expectedVolumeLiftPercent,
      extraPurchaseCost: overrides?.extraPurchaseCost ?? extraPurchaseCost,
      priceChangePercent: overrides?.priceChangePercent ?? priceChangePercent,
      delayedCustomerAmount: overrides?.delayedCustomerAmount ?? delayedCustomerAmount,
    };
    setLoading(true);
    try {
      const resp = await apiFetch('/api/simulations/what-if', {
        method: 'POST',
        body: JSON.stringify({
          baseline: {
            weeklySales: analytics?.weeklySales ?? 5000,
            weeklyExpenses: analytics?.weeklyExpenses ?? 2500,
            weeklyProfit: analytics?.weeklyProfit ?? 2500,
            inventoryValue: analytics?.inventoryValue ?? 10000,
            cashAvailable: Math.max(0, (analytics?.weeklySales ?? 5000) - (analytics?.weeklyExpenses ?? 2500)),
          },
          params,
        }),
      });
      if (resp.ok) {
        setOutcome(await resp.json());
      }
    } finally {
      setLoading(false);
    }
  };

  const applyPreset = (preset: 'discount' | 'bulk' | 'price' | 'delay') => {
    if (preset === 'discount') {
      setDiscountPercent(10);
      setExpectedVolumeLiftPercent(20);
      setExtraPurchaseCost(0);
      setPriceChangePercent(0);
      setDelayedCustomerAmount(0);
      runSimulation({
        discountPercent: 10,
        expectedVolumeLiftPercent: 20,
        extraPurchaseCost: 0,
        priceChangePercent: 0,
        delayedCustomerAmount: 0,
      });
    } else if (preset === 'bulk') {
      setDiscountPercent(0);
      setExpectedVolumeLiftPercent(5);
      setExtraPurchaseCost(6500);
      setPriceChangePercent(0);
      setDelayedCustomerAmount(0);
      runSimulation({
        discountPercent: 0,
        expectedVolumeLiftPercent: 5,
        extraPurchaseCost: 6500,
        priceChangePercent: 0,
        delayedCustomerAmount: 0,
      });
    } else if (preset === 'price') {
      setDiscountPercent(0);
      setExpectedVolumeLiftPercent(-5);
      setExtraPurchaseCost(0);
      setPriceChangePercent(8);
      setDelayedCustomerAmount(0);
      runSimulation({
        discountPercent: 0,
        expectedVolumeLiftPercent: -5,
        extraPurchaseCost: 0,
        priceChangePercent: 8,
        delayedCustomerAmount: 0,
      });
    } else {
      setDiscountPercent(0);
      setExpectedVolumeLiftPercent(0);
      setExtraPurchaseCost(0);
      setPriceChangePercent(0);
      setDelayedCustomerAmount(3500);
      runSimulation({
        discountPercent: 0,
        expectedVolumeLiftPercent: 0,
        extraPurchaseCost: 0,
        priceChangePercent: 0,
        delayedCustomerAmount: 3500,
      });
    }
  };

  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Calculator className="w-5 h-5 text-[#16A36A]" />
          <h2 className="font-display font-bold text-xl">What-If Business Simulator</h2>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Test pricing, discounts, extra inventory purchases, or delayed Khata collections safely. Simulations never alter your actual shop records.
        </p>

        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={() => applyPreset('discount')}
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-[#E8F7EF] font-medium"
          >
            10% Discount on Rice
          </button>
          <button
            type="button"
            onClick={() => applyPreset('bulk')}
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-[#E8F7EF] font-medium"
          >
            Purchase 50 Extra Oil Packets (₹6,500)
          </button>
          <button
            type="button"
            onClick={() => applyPreset('price')}
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-[#E8F7EF] font-medium"
          >
            Increase Selling Price 8%
          </button>
          <button
            type="button"
            onClick={() => applyPreset('delay')}
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-[#E8F7EF] font-medium"
          >
            3 Customers Delay ₹3,500 Payment
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-sm pt-2">
          <div>
            <label className="block text-xs text-slate-500 mb-1">Discount (%)</label>
            <input
              type="number"
              min="0"
              max="80"
              value={discountPercent}
              onChange={(e) => setDiscountPercent(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Volume Change (%)</label>
            <input
              type="number"
              min="-50"
              max="200"
              value={expectedVolumeLiftPercent}
              onChange={(e) => setExpectedVolumeLiftPercent(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Price Increase (%)</label>
            <input
              type="number"
              min="-50"
              max="100"
              value={priceChangePercent}
              onChange={(e) => setPriceChangePercent(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Extra Stock Purchase (₹)</label>
            <input
              type="number"
              min="0"
              value={extraPurchaseCost}
              onChange={(e) => setExtraPurchaseCost(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Delayed Payments (₹)</label>
            <input
              type="number"
              min="0"
              value={delayedCustomerAmount}
              onChange={(e) => setDelayedCustomerAmount(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-num"
            />
          </div>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => runSimulation()}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#16A36A] hover:bg-emerald-700 text-white text-sm font-semibold"
        >
          {loading ? 'Running Simulation...' : 'Run Simulation'}
        </button>
      </section>

      {outcome && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="text-xs font-semibold text-amber-700 dark:text-amber-300">
            {outcome.label}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: 'Simulated Revenue', val: outcome.simulated.revenue, delta: outcome.deltas.revenue },
              { label: 'Simulated Expenses', val: outcome.simulated.expenses, delta: outcome.deltas.expenses },
              { label: 'Est. Gross Profit', val: outcome.simulated.grossProfit, delta: outcome.deltas.grossProfit },
              { label: 'Inventory Value', val: outcome.simulated.inventoryValue, delta: outcome.deltas.inventoryValue },
              { label: 'Net Cash Flow', val: outcome.simulated.cashFlow, delta: outcome.deltas.cashFlow },
            ].map((c) => (
              <div key={c.label} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="text-xs text-slate-500">{c.label}</div>
                <div className="text-xl font-bold font-mono-num mt-1">{formatINR(c.val)}</div>
                <div
                  className={`text-xs font-mono-num mt-1 ${
                    c.delta >= 0 ? 'text-[#16A36A]' : 'text-red-600'
                  }`}
                >
                  {c.delta >= 0 ? '+' : ''}
                  {formatINR(c.delta)} vs current
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
