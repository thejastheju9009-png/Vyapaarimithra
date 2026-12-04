import { useState } from 'react';
import { Download, FileText, Loader2, Sparkles, Volume2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { saveWeeklyReportInFirestore } from '../lib/shopOperations';
import { formatINR } from '../utils/format';
import { exportWeeklyReportPDF } from '../utils/pdf';
import { speakText } from '../utils/speech';
import type { BusinessReportRecord, LanguageCode } from '../types';

export function ReportsPage() {
  const {
    user,
    shop,
    products,
    transactions,
    customers,
    customerPayments,
    reports,
    language,
    apiFetch,
    isDemoMode,
  } = useApp();

  const [reportLang, setReportLang] = useState<LanguageCode>(language);
  const [activeReport, setActiveReport] = useState<BusinessReportRecord | null>(reports[0] || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGenerate = async () => {
    setLoading(true);
    setError('');
    try {
      const resp = await apiFetch('/api/ai/weekly-report', {
        method: 'POST',
        body: JSON.stringify({
          language: reportLang,
          shopName: shop?.businessName || 'My Shop',
          products,
          transactions,
          customers,
          customerPayments,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Report generation failed');

      const generated: BusinessReportRecord = {
        id: `local_${Date.now()}`,
        shopId: shop?.shopId || 'demo',
        userId: user?.uid || 'demo',
        ...data,
      };
      setActiveReport(generated);

      if (!isDemoMode && user && shop) {
        await saveWeeklyReportInFirestore(user.uid, shop.shopId, data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate weekly report.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadText = (rep: BusinessReportRecord) => {
    const content = [
      `VYAAPAARMITRA AI - WEEKLY BUSINESS STORY`,
      `Shop: ${shop?.businessName}`,
      `Period: ${rep.periodLabel}`,
      `Total Sales: ${formatINR(rep.totalSales)}`,
      `Total Expenses: ${formatINR(rep.totalExpenses)}`,
      `Estimated Profit: ${formatINR(rep.estimatedProfit)}`,
      `Pending Payments: ${formatINR(rep.pendingPayments)}`,
      `Best-Selling: ${rep.bestSelling}`,
      `Slow-Moving: ${rep.slowMoving}`,
      ``,
      rep.narrativeText,
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Weekly_Business_Story_${rep.language}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#16A36A]" />
              <h2 className="font-display font-bold text-xl">Business Story — Weekly Report</h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              Generate a plain-language weekly story in English, Kannada, or Hindi with PDF download and voice playback.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={reportLang}
              onChange={(e) => setReportLang(e.target.value as LanguageCode)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
            >
              <option value="en">English Report</option>
              <option value="kn">ಕನ್ನಡ ವರದಿ (Kannada)</option>
              <option value="hi">हिन्दी रिपोर्ट (Hindi)</option>
            </select>
            <button
              type="button"
              disabled={loading}
              onClick={handleGenerate}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#16A36A] hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{loading ? 'Generating...' : 'Generate Weekly Report'}</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 text-xs text-red-700">{error}</div>
        )}
      </section>

      {activeReport && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <div className="text-xs text-slate-500">{activeReport.periodLabel}</div>
              <h3 className="font-display font-bold text-lg">{shop?.businessName}</h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => speakText(activeReport.narrativeText, activeReport.language)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5"
              >
                <Volume2 className="w-4 h-4 text-[#16A36A]" />
                <span>Voice Summary</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadText(activeReport)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                <span>Text Report</span>
              </button>
              {shop && (
                <button
                  type="button"
                  onClick={() => exportWeeklyReportPDF(shop, activeReport)}
                  className="px-3 py-2 rounded-xl bg-[#102A43] text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  <span>PDF Download</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-[#F5F8FA] dark:bg-slate-800">
              <div className="text-xs text-slate-500">Total Sales</div>
              <div className="text-lg font-bold font-mono-num text-[#16A36A]">
                {formatINR(activeReport.totalSales)}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F5F8FA] dark:bg-slate-800">
              <div className="text-xs text-slate-500">Total Expenses</div>
              <div className="text-lg font-bold font-mono-num">
                {formatINR(activeReport.totalExpenses)}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F5F8FA] dark:bg-slate-800">
              <div className="text-xs text-slate-500">Estimated Profit</div>
              <div className="text-lg font-bold font-mono-num">
                {formatINR(activeReport.estimatedProfit)}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F5F8FA] dark:bg-slate-800">
              <div className="text-xs text-slate-500">Pending Dues</div>
              <div className="text-lg font-bold font-mono-num text-amber-600">
                {formatINR(activeReport.pendingPayments)}
              </div>
            </div>
          </div>

          <div className="text-sm leading-relaxed whitespace-pre-wrap text-slate-700 dark:text-slate-200">
            {activeReport.narrativeText}
          </div>
        </section>
      )}
    </div>
  );
}
