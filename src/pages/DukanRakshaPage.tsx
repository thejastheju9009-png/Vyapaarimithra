import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function DukanRakshaPage() {
  const { analytics, setActiveNav } = useApp();
  const risks = analytics?.risks || [];

  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-amber-500" />
          <h2 className="font-display font-bold text-xl">Dukan Raksha — Business Risk Monitoring</h2>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Continuously scans your real sales, expenses, customer overdue dues, cash availability, stock levels, and product expiry dates.
        </p>
      </section>

      {risks.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-[#16A36A] mx-auto" />
          <div className="font-semibold">All Risk Checks Clear</div>
          <p className="text-sm text-slate-500">
            No rising expense spikes, overdue dues, or critical stock risks detected from your current records.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {risks.map((risk) => (
            <div
              key={risk.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="uppercase font-semibold text-slate-500">{risk.category}</span>
                <span
                  className={`font-bold uppercase ${
                    risk.severity === 'high'
                      ? 'text-red-600'
                      : risk.severity === 'medium'
                      ? 'text-amber-600'
                      : 'text-slate-500'
                  }`}
                >
                  {risk.severity} severity
                </span>
              </div>
              <h3 className="font-display font-bold text-base">{risk.title}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300">{risk.explanation}</p>
              <div className="p-3 rounded-xl bg-[#E8F7EF] dark:bg-emerald-950/40 text-xs text-[#102A43] dark:text-emerald-200">
                <strong>Recommended Action:</strong> {risk.recommendedAction}
              </div>
              {risk.category === 'expiry' && (
                <button
                  type="button"
                  onClick={() => setActiveNav('expiry-saver')}
                  className="text-xs font-semibold text-[#16A36A] hover:underline"
                >
                  Open Expiry Saver Rescue Mode →
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
