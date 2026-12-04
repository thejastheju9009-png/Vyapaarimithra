import { useState } from 'react';
import { Download, Share2, ShieldCheck } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useApp } from '../context/AppContext';
import { saveCreditPassportInFirestore } from '../lib/shopOperations';
import { formatINR } from '../utils/format';
import { exportCreditPassportPDF } from '../utils/pdf';

export function CreditPassportPage() {
  const { user, shop, analytics, isDemoMode } = useApp();
  const [shareEnabled, setShareEnabled] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  if (!shop || !analytics) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-500">
        Complete your shop profile to generate your Vyapaar Credit Passport.
      </div>
    );
  }

  const sharePayload = shareEnabled
    ? JSON.stringify({
        businessName: shop.businessName,
        owner: shop.ownerName,
        location: shop.location,
        healthScore: analytics.healthScore.overall,
        monthlyVerifiedSalesINR: analytics.monthlySales,
        salesConsistencyPct: analytics.passportMetrics.salesConsistency,
        repaymentRatePct: analytics.passportMetrics.repaymentRate,
      })
    : `Vyaapaar Credit Passport (${shop.businessName}) - Sharing disabled by owner`;

  const handleToggleShare = async () => {
    const next = !shareEnabled;
    setShareEnabled(next);
    if (!isDemoMode && user) {
      setSaving(true);
      try {
        await saveCreditPassportInFirestore(user.uid, shop, {
          healthScore: analytics.healthScore.overall,
          totalVerifiedSales: analytics.passportMetrics.totalVerifiedSales,
          salesConsistency: analytics.passportMetrics.salesConsistency,
          repaymentRate: analytics.passportMetrics.repaymentRate,
          shareEnabled: next,
          shareToken: next ? `vm_${shop.shopId}_${Date.now()}` : '',
        });
        setStatusMsg(next ? 'Sharing consent enabled and saved.' : 'Sharing disabled.');
      } catch (err) {
        setStatusMsg(err instanceof Error ? err.message : 'Could not update consent.');
      } finally {
        setSaving(false);
      }
    }
  };

  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#16A36A]" />
              <h2 className="font-display font-bold text-xl">Vyapaar Credit Passport</h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              A structured digital business credibility profile built from your verified shop activity.
            </p>
          </div>
          <button
            type="button"
            onClick={() => exportCreditPassportPDF(shop, analytics)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#102A43] hover:bg-slate-800 text-white text-sm font-semibold flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>Download Passport PDF</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Business & Owner (Actual Profile)</div>
              <div className="font-bold text-base mt-1">{shop.businessName}</div>
              <div className="text-xs text-slate-500 mt-0.5">
                {shop.ownerName} · {shop.category} · {shop.location}
              </div>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Business Health Score (Computed Indicator)</div>
              <div className="text-2xl font-bold font-mono-num text-[#16A36A] mt-1">
                {analytics.healthScore.overall} / 100
              </div>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Verified Monthly Sales (Actual Records)</div>
              <div className="text-2xl font-bold font-mono-num mt-1">
                {formatINR(analytics.monthlySales)}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {analytics.passportMetrics.transactionCount} recorded transactions
              </div>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Sales Consistency & Repayment Rate</div>
              <div className="text-xl font-bold font-mono-num mt-1">
                {analytics.passportMetrics.salesConsistency}% · {analytics.passportMetrics.repaymentRate}%
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                Active week consistency · Khata collection rate
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F5F8FA] dark:bg-slate-800/60 flex flex-col items-center text-center space-y-4">
            <div className="bg-white p-3 rounded-xl border border-slate-200">
              <QRCodeSVG value={sharePayload} size={140} />
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-300">
              {shareEnabled
                ? 'Sharing active: QR contains summarized credibility profile.'
                : 'Sharing is OFF by default. Enable consent below to share.'}
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={handleToggleShare}
              className={`w-full min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 ${
                shareEnabled
                  ? 'bg-[#16A36A] text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700'
              }`}
            >
              <Share2 className="w-4 h-4" />
              <span>{shareEnabled ? 'Revoke Sharing Consent' : 'Allow Sharing with Consent'}</span>
            </button>
            {statusMsg && <div className="text-xs text-[#16A36A]">{statusMsg}</div>}
          </div>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-4">
          Disclaimer: Actual ledger records are distinguished from calculated estimates. This Credit Passport summarizes shopkeeper-recorded data for transparency and does NOT guarantee loan approval by any bank or lender.
        </p>
      </section>
    </div>
  );
}
