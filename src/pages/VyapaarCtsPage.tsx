import { Award, Shield } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatINR } from '../utils/format';

export function VyapaarCtsPage() {
  const { analytics } = useApp();
  const scores = analytics?.customerTrustScores || [];

  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-2">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-[#16A36A]" />
          <h2 className="font-display font-bold text-xl">Vyapaar CTS — Customer Trust Score</h2>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Transparent shop-level indicator (0 to 100) calculated from repayment history, payment consistency, overdue days, and outstanding Khata dues.
        </p>
        <div className="p-3 rounded-xl bg-[#F5F8FA] dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2">
          <Shield className="w-4 h-4 text-[#102A43] dark:text-emerald-400 shrink-0 mt-0.5" />
          <span>
            Vyapaar CTS is strictly an internal shopkeeper indicator for managing your store Khata credit limits. It is NOT an official credit bureau score or lending approval.
          </span>
        </div>
      </section>

      {scores.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-500">
          Add customers and Khata entries in Customers & Khata to generate transparent Vyapaar CTS scores.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {scores.map((item) => (
            <div
              key={item.customerId}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display font-bold text-lg">{item.customerName}</h3>
                  <div className="text-xs text-slate-500">{item.historySummary}</div>
                </div>
                <div className="text-right">
                  <div
                    className={`text-3xl font-bold font-mono-num ${
                      item.category === 'Good'
                        ? 'text-[#16A36A]'
                        : item.category === 'Average'
                        ? 'text-amber-600'
                        : 'text-red-600'
                    }`}
                  >
                    {item.score}
                    <span className="text-xs text-slate-400 font-normal">/100</span>
                  </div>
                  <div className="text-xs font-semibold">{item.category}</div>
                </div>
              </div>

              <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    item.category === 'Good'
                      ? 'bg-[#16A36A]'
                      : item.category === 'Average'
                      ? 'bg-amber-500'
                      : 'bg-red-500'
                  }`}
                  style={{ width: `${item.score}%` }}
                />
              </div>

              <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                <div className="font-semibold text-[#102A43] dark:text-white">Score Calculation Reasons:</div>
                <ul className="list-disc pl-4 space-y-1">
                  {item.reasons.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-500">Suggested Shop Credit Limit:</span>
                <span className="font-mono-num font-bold text-[#102A43] dark:text-white">
                  {formatINR(item.suggestedLimit)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
