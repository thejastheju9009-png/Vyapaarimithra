import {
  AlertTriangle,
  ArrowUpRight,
  Bot,
  Clock,
  Mic,
  Package,
  Plus,
  Users,
  Volume2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { TRANSLATIONS } from '../i18n/translations';
import { formatDateIN, formatINR } from '../utils/format';
import { speakText } from '../utils/speech';

export function DashboardPage() {
  const {
    shop,
    analytics,
    transactions,
    products,
    language,
    setActiveNav,
    isDemoMode,
  } = useApp();
  const t = TRANSLATIONS[language];

  const handleVoiceSummary = () => {
    if (!analytics) return;
    const text =
      language === 'kn'
        ? `${shop?.businessName} ಇಂದಿನ ಮಾರಾಟ ${analytics.todaySales} ರೂಪಾಯಿ. ಇಂದಿನ ಖರ್ಚು ${analytics.todayExpenses} ರೂಪಾಯಿ. ಅಂದಾಜು ಲಾಭ ${analytics.todayProfit} ರೂಪಾಯಿ. ವ್ಯಾಪಾರ ಆರೋಗ್ಯ ಸ್ಕೋರ್ ${analytics.healthScore.overall}.`
        : language === 'hi'
        ? `${shop?.businessName} की आज की बिक्री ${analytics.todaySales} रुपये है। आज का खर्च ${analytics.todayExpenses} रुपये और अनुमानित मुनाफा ${analytics.todayProfit} रुपये है। आपका बिज़नेस हेल्थ स्कोर ${analytics.healthScore.overall} है।`
        : `${shop?.businessName || 'Your shop'} today's sales are ${analytics.todaySales} rupees, expenses are ${analytics.todayExpenses} rupees, and estimated profit is ${analytics.todayProfit} rupees. Your Business Health Score is ${analytics.healthScore.overall} out of 100.`;
    speakText(text, language);
  };

  const kpis = [
    {
      label: t.common.todaySales,
      value: formatINR(analytics?.todaySales ?? 0),
      sub: `${t.common.weeklySales}: ${formatINR(analytics?.weeklySales ?? 0)}`,
      tone: 'text-[#16A36A]',
    },
    {
      label: t.common.todayExpenses,
      value: formatINR(analytics?.todayExpenses ?? 0),
      sub: `Monthly Sales: ${formatINR(analytics?.monthlySales ?? 0)}`,
      tone: 'text-[#102A43] dark:text-slate-100',
    },
    {
      label: t.common.estimatedProfit,
      value: formatINR(analytics?.todayProfit ?? 0),
      sub: `Weekly Profit: ${formatINR(analytics?.weeklyProfit ?? 0)}`,
      tone:
        (analytics?.todayProfit ?? 0) >= 0
          ? 'text-[#16A36A]'
          : 'text-red-600 dark:text-red-400',
    },
    {
      label: t.common.pendingPayments,
      value: formatINR(analytics?.totalPendingPayments ?? 0),
      sub: 'Customer Khata receivable',
      tone: 'text-amber-600 dark:text-amber-400',
    },
  ];

  const score = analytics?.healthScore.overall ?? 0;

  return (
    <div className="space-y-6">
      {/* Decision Summary Header */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
            <span>{isDemoMode ? 'Demo Preview Data' : t.common.realDataBadge}</span>
            <span aria-hidden="true">·</span>
            <span>{shop?.location || 'India'}</span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#102A43] dark:text-white">
            {shop?.businessName || 'Your Business Command Center'}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">{t.philosophy}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleVoiceSummary}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-sm font-semibold flex items-center gap-2 transition-colors"
          >
            <Volume2 className="w-4 h-4 text-[#16A36A]" />
            <span>{t.common.listenSummary}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveNav('transactions')}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#16A36A] hover:bg-emerald-700 text-white text-sm font-semibold flex items-center gap-2 transition-colors"
          >
            <Mic className="w-4 h-4" />
            <span>Record Sale / Expense</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveNav('copilot')}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#102A43] hover:bg-slate-800 text-white text-sm font-semibold flex items-center gap-2 transition-colors"
          >
            <Bot className="w-4 h-4 text-emerald-400" />
            <span>Ask AI Copilot</span>
          </button>
        </div>
      </section>

      {/* Primary KPI Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2"
          >
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {kpi.label}
            </div>
            <div className={`text-2xl sm:text-3xl font-bold font-mono-num ${kpi.tone}`}>
              {kpi.value}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
              {kpi.sub}
            </div>
          </div>
        ))}
      </section>

      {/* Secondary Operational Metrics + Health Score */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 7-Day Sales vs Expenses Chart */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display font-bold text-lg text-[#102A43] dark:text-white">
                7-Day Sales & Expense Cashflow
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Computed directly from verified shop ledger entries
              </p>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
              {t.common.monthlySales}: <strong className="text-[#102A43] dark:text-white">{formatINR(analytics?.monthlySales ?? 0)}</strong>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.dailySeries || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={(v) => String(v).slice(5)}
                  tick={{ fontSize: 12, fill: '#64748B' }}
                />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                <Tooltip
                  formatter={(value) => formatINR(Number(value) || 0)}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="sales" name="Sales" fill="#16A36A" radius={[6, 6, 0, 0]} />
                <Bar dataKey="expenses" name="Expenses/Purchases" fill="#102A43" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Business Health Score Card */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display font-bold text-lg text-[#102A43] dark:text-white">
                {t.common.healthScore}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Transparent 5-pillar score
              </p>
            </div>
            <div className="text-3xl font-bold font-mono-num text-[#16A36A]">
              {score}
              <span className="text-sm font-normal text-slate-400">/100</span>
            </div>
          </div>

          <div className="space-y-2.5 text-xs">
            {[
              {
                label: 'Profitability',
                val: analytics?.healthScore.breakdown.profitability.score ?? 0,
                max: 25,
              },
              {
                label: 'Sales Consistency',
                val: analytics?.healthScore.breakdown.salesConsistency.score ?? 0,
                max: 20,
              },
              {
                label: 'Cash Flow',
                val: analytics?.healthScore.breakdown.cashFlow.score ?? 0,
                max: 20,
              },
              {
                label: 'Inventory Health',
                val: analytics?.healthScore.breakdown.inventoryManagement.score ?? 0,
                max: 20,
              },
              {
                label: 'Repayment Behaviour',
                val: analytics?.healthScore.breakdown.repaymentBehaviour.score ?? 0,
                max: 15,
              },
            ].map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-300">{row.label}</span>
                  <span className="font-mono-num font-semibold">
                    {row.val}/{row.max}
                  </span>
                </div>
                <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#16A36A] rounded-full transition-all"
                    style={{ width: `${Math.round((row.val / row.max) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setActiveNav('credit-passport')}
            className="w-full py-2.5 rounded-xl bg-[#E8F7EF] dark:bg-emerald-950/50 text-[#102A43] dark:text-emerald-300 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-emerald-100 transition-colors"
          >
            <span>Open Vyapaar Credit Passport</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* Inventory Valuation, Low-Stock, Expiring Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setActiveNav('inventory')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[#16A36A] rounded-2xl p-5 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.common.inventoryValue}
            </span>
            <Package className="w-4 h-4 text-[#16A36A]" />
          </div>
          <div className="text-2xl font-bold font-mono-num mt-2">
            {formatINR(analytics?.inventoryValue ?? 0)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {products.length} active SKUs in stock
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveNav('inventory')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-500 rounded-2xl p-5 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.common.lowStock}
            </span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold font-mono-num mt-2 text-amber-600 dark:text-amber-400">
            {analytics?.lowStockCount ?? 0}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
            {analytics?.lowStockProducts?.slice(0, 2).map((p) => p.name).join(', ') ||
              'All products adequately stocked'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveNav('expiry-saver')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-red-500 rounded-2xl p-5 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.common.expiringSoon}
            </span>
            <Clock className="w-4 h-4 text-red-500" />
          </div>
          <div className="text-2xl font-bold font-mono-num mt-2 text-red-600 dark:text-red-400">
            {analytics?.expiringCount ?? 0}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Open Expiry Saver Rescue Mode
          </div>
        </button>
      </section>

      {/* Recent Transactions & Important Alerts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-lg text-[#102A43] dark:text-white">
              {t.common.recentTransactions}
            </h3>
            <button
              type="button"
              onClick={() => setActiveNav('transactions')}
              className="text-xs font-semibold text-[#16A36A] hover:underline flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>View / Add</span>
            </button>
          </div>

          {transactions.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No transactions recorded yet. Add your first product or speak a sale to get started.
              </p>
              <button
                type="button"
                onClick={() => setActiveNav('transactions')}
                className="px-4 py-2 rounded-xl bg-[#16A36A] text-white text-xs font-semibold"
              >
                Record First Transaction
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {transactions.slice(0, 6).map((tx) => (
                <div
                  key={tx.id}
                  className="py-3 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-[#102A43] dark:text-slate-100 truncate">
                      {tx.productName || tx.customerName || tx.notes || tx.type}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                      <span className="capitalize">{tx.type}</span>
                      <span aria-hidden="true">·</span>
                      <span>{tx.paymentMethod.toUpperCase()}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDateIN(tx.transactionDate)}</span>
                    </div>
                  </div>
                  <div
                    className={`font-mono-num font-semibold shrink-0 ${
                      tx.type === 'sale' || tx.type === 'repayment'
                        ? 'text-[#16A36A]'
                        : tx.type === 'credit'
                        ? 'text-amber-600'
                        : 'text-[#102A43] dark:text-slate-200'
                    }`}
                  >
                    {tx.type === 'expense' || tx.type === 'purchase' ? '-' : '+'}
                    {formatINR(tx.totalAmount)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-lg text-[#102A43] dark:text-white">
              {t.common.importantAlerts}
            </h3>
            <button
              type="button"
              onClick={() => setActiveNav('dukan-raksha')}
              className="text-xs font-semibold text-[#16A36A] hover:underline"
            >
              Open Dukan Raksha
            </button>
          </div>

          {!analytics?.risks || analytics.risks.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No urgent business risks detected right now.
              </p>
              <button
                type="button"
                onClick={() => setActiveNav('customers')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#16A36A] hover:underline"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Review Customer Khata</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {analytics.risks.slice(0, 4).map((risk) => (
                <div
                  key={risk.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#102A43] dark:text-white">
                      {risk.title}
                    </span>
                    <span
                      className={`text-xs font-semibold capitalize ${
                        risk.severity === 'high'
                          ? 'text-red-600 dark:text-red-400'
                          : risk.severity === 'medium'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-slate-500'
                      }`}
                    >
                      {risk.severity}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {risk.explanation}
                  </p>
                  <p className="text-xs font-medium text-[#16A36A]">
                    Action: {risk.recommendedAction}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
