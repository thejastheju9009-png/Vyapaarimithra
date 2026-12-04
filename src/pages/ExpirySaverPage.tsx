import { useState } from 'react';
import { Check, Clock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { updateProductInFirestore } from '../lib/shopOperations';
import { formatDateIN, formatINR } from '../utils/format';

export function ExpirySaverPage() {
  const { analytics, isDemoMode } = useApp();
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const expiring = analytics?.expiringProducts || [];
  const totalPotentialLoss = expiring.reduce((sum, item) => sum + item.estimatedLoss, 0);

  const handleApproveDiscount = async (
    productId: string,
    currentSellingPrice: number,
    suggestedDiscount: number
  ) => {
    if (isDemoMode) {
      setMessage('Demo Mode is read-only. Exit Demo Mode to apply discounts to your live inventory.');
      return;
    }
    setApplyingId(productId);
    setMessage('');
    try {
      const discountedPrice = Math.max(
        1,
        Math.round(currentSellingPrice * (1 - suggestedDiscount / 100))
      );
      await updateProductInFirestore(productId, {
        discountPercent: suggestedDiscount,
        sellingPrice: discountedPrice,
      });
      setMessage(`Approved ${suggestedDiscount}% rescue discount. Updated selling price to ${formatINR(discountedPrice)}.`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed to apply discount.');
    } finally {
      setApplyingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-red-500" />
            <h2 className="font-display font-bold text-xl">Expiry Saver — Rescue Mode</h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Prioritizes items nearing expiry, calculates potential stock loss, and waits for your approval before applying discounts.
          </p>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-500">Estimated At-Risk Value</div>
          <div className="text-2xl font-bold font-mono-num text-red-600">
            {formatINR(totalPotentialLoss)}
          </div>
        </div>
      </section>

      {message && (
        <div className="p-3 rounded-xl bg-[#E8F7EF] dark:bg-emerald-950/40 text-xs text-emerald-800 dark:text-emerald-200">
          {message}
        </div>
      )}

      {expiring.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-500">
          No expired or soon-to-expire products within the next 14 days.
        </div>
      ) : (
        <div className="space-y-4">
          {expiring.map((item, idx) => (
            <div
              key={item.product.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-bold text-[#102A43] dark:text-white">
                    Priority #{idx + 1}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className={item.daysLeft <= 0 ? 'text-red-600 font-bold' : 'text-amber-600 font-semibold'}>
                    {item.daysLeft <= 0
                      ? `Expired (${Math.abs(item.daysLeft)} days ago)`
                      : `Expires in ${item.daysLeft} days (${formatDateIN(item.product.expiryDate)})`}
                  </span>
                </div>
                <h3 className="font-display font-bold text-lg">{item.product.name}</h3>
                <div className="text-xs text-slate-500">
                  Stock: {item.product.stock} {item.product.unit} · Potential Loss: {formatINR(item.estimatedLoss)} · Current Price: {formatINR(item.product.sellingPrice)}
                </div>
                <div className="text-xs text-[#16A36A] font-medium">
                  Bundle Recommendation: {item.bundleIdea}
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  disabled={applyingId === item.product.id}
                  onClick={() =>
                    handleApproveDiscount(
                      item.product.id,
                      item.product.sellingPrice,
                      item.suggestedDiscount
                    )
                  }
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#16A36A] hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>
                    {applyingId === item.product.id
                      ? 'Applying...'
                      : `Approve ${item.suggestedDiscount}% Rescue Discount`}
                  </span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
