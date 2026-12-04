import React, { useState } from 'react';
import { Plus, UsersRound } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  createBuyingGroupInFirestore,
  joinBuyingGroupInFirestore,
  updateBuyingGroupStatus,
} from '../lib/shopOperations';
import { formatINR } from '../utils/format';

export function BuyingCirclePage() {
  const { user, shop, buyingGroups, isDemoMode } = useApp();
  const [productName, setProductName] = useState('');
  const [unit, setUnit] = useState('packets');
  const [targetQuantity, setTargetQuantity] = useState('100');
  const [myQuantity, setMyQuantity] = useState('25');
  const [individualPrice, setIndividualPrice] = useState('140');
  const [groupPrice, setGroupPrice] = useState('126');
  const [joinQty, setJoinQty] = useState('20');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDemoMode || !user || !shop) {
      setError('Exit Demo Mode and sign in to publish a buying group.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await createBuyingGroupInFirestore(user.uid, shop, {
        productName,
        unit,
        targetQuantity: Number(targetQuantity) || 100,
        myQuantity: Number(myQuantity) || 20,
        individualPrice: Number(individualPrice) || 0,
        groupPrice: Number(groupPrice) || 0,
      });
      setProductName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create buying group.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2">
          <UsersRound className="w-5 h-5 text-[#16A36A]" />
          <h2 className="font-display font-bold text-xl">Neighbourhood Buying Circle</h2>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Combine bulk orders with nearby Kirana stores to unlock wholesale discounts. Only your shop name, city/area, and requested product quantity are shared—private sales and financial records stay completely hidden.
        </p>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 text-xs text-red-700">{error}</div>
        )}

        <form onSubmit={handleCreateGroup} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-sm pt-2">
          <input
            type="text"
            required
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            placeholder="Product Name"
            className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
          />
          <input
            type="text"
            required
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder="Unit"
            className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
          />
          <input
            type="number"
            required
            min="1"
            value={targetQuantity}
            onChange={(e) => setTargetQuantity(e.target.value)}
            placeholder="Target Qty"
            className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-num"
          />
          <input
            type="number"
            required
            min="1"
            value={myQuantity}
            onChange={(e) => setMyQuantity(e.target.value)}
            placeholder="My Qty"
            className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-num"
          />
          <input
            type="number"
            required
            min="1"
            value={groupPrice}
            onChange={(e) => setGroupPrice(e.target.value)}
            placeholder="Bulk Price (₹)"
            className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-num"
          />
          <button
            type="submit"
            disabled={saving}
            className="min-h-[44px] rounded-xl bg-[#16A36A] text-white font-semibold flex items-center justify-center gap-1"
          >
            <Plus className="w-4 h-4" />
            <span>Start Group</span>
          </button>
        </form>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {buyingGroups.map((g) => {
          const pct = Math.min(100, Math.round((g.currentQuantity / Math.max(1, g.targetQuantity)) * 100));
          const discountPct =
            g.individualPrice > 0
              ? Math.max(0, Math.round(((g.individualPrice - g.groupPrice) / g.individualPrice) * 100))
              : 0;
          const isCreator = user?.uid === g.creatorUserId;
          return (
            <div
              key={g.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs text-slate-500">
                    {g.creatorShopName} · {g.location}
                  </div>
                  <h3 className="font-display font-bold text-lg mt-0.5">{g.productName}</h3>
                </div>
                <span className="text-xs font-semibold capitalize text-[#16A36A]">
                  {g.status}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs">
                <div>
                  <div className="text-slate-500">Individual</div>
                  <div className="font-mono-num font-semibold">{formatINR(g.individualPrice)}</div>
                </div>
                <div>
                  <div className="text-slate-500">Group Price</div>
                  <div className="font-mono-num font-bold text-[#16A36A]">{formatINR(g.groupPrice)}</div>
                </div>
                <div>
                  <div className="text-slate-500">Savings</div>
                  <div className="font-mono-num font-bold">{discountPct}%</div>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span>Pool Progress</span>
                  <span className="font-mono-num font-semibold">
                    {g.currentQuantity} / {g.targetQuantity} {g.unit} ({pct}%)
                  </span>
                </div>
                <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-[#16A36A] rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </div>

              <div className="text-xs text-slate-500">
                Participants: {g.participantLabels.join(' · ')}
              </div>

              {!isDemoMode && user && shop && g.status === 'open' && (
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <input
                    type="number"
                    min="1"
                    value={joinQty}
                    onChange={(e) => setJoinQty(e.target.value)}
                    className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-mono-num"
                  />
                  <button
                    type="button"
                    onClick={() => joinBuyingGroupInFirestore(user.uid, shop, g, Number(joinQty) || 10)}
                    className="px-3.5 py-2 rounded-xl bg-[#102A43] text-white text-xs font-semibold"
                  >
                    Add My Quantity
                  </button>
                  {isCreator && (
                    <button
                      type="button"
                      onClick={() => updateBuyingGroupStatus(g.id, 'ordered')}
                      className="px-3.5 py-2 rounded-xl bg-[#16A36A] text-white text-xs font-semibold"
                    >
                      Mark Ordered
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
        {buyingGroups.length === 0 && (
          <div className="md:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-500">
            No active neighbourhood buying groups yet. Create the first one above!
          </div>
        )}
      </section>
    </div>
  );
}
