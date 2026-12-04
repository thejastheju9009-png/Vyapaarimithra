import { TrendingUp } from 'lucide-react';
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

export function DemandForecastPage() {
  const { analytics } = useApp();
  const forecasts = analytics?.forecasts || [];

  const chartData = forecasts
    .filter((f) => f.weeklyEstimate > 0)
    .slice(0, 8)
    .map((f) => ({
      name: f.productName.slice(0, 14),
      weeklyEstimate: f.weeklyEstimate,
      currentStock: f.currentStock,
    }));

  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-2">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-[#16A36A]" />
          <h2 className="font-display font-bold text-xl">AI Demand Forecasting (Estimates)</h2>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Daily and weekly product-wise demand estimates, reorder quantities, low-stock predictions, and overstock warnings computed from your historical sales records.
        </p>
      </section>

      {chartData.length > 0 && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <h3 className="font-display font-bold text-base">
            Estimated Weekly Demand vs Current Stock
          </h3>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Bar dataKey="weeklyEstimate" name="Est. Weekly Demand" fill="#16A36A" radius={[6, 6, 0, 0]} />
                <Bar dataKey="currentStock" name="Current Stock" fill="#102A43" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
        {forecasts.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            Add products and record sales across multiple days to generate product-wise demand estimates.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-2.5 pr-3">Product</th>
                  <th className="py-2.5 pr-3">Stock</th>
                  <th className="py-2.5 pr-3">Daily Est.</th>
                  <th className="py-2.5 pr-3">Weekly Est.</th>
                  <th className="py-2.5 pr-3">Suggested Reorder</th>
                  <th className="py-2.5 pr-3">Confidence</th>
                  <th className="py-2.5">Status & Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {forecasts.map((f) => (
                  <tr key={f.productId}>
                    <td className="py-3 pr-3 font-medium">{f.productName}</td>
                    <td className="py-3 pr-3 font-mono-num">
                      {f.currentStock} {f.unit}
                    </td>
                    <td className="py-3 pr-3 font-mono-num">
                      {f.confidence === 'insufficient_data' ? '—' : `${f.dailyEstimate} ${f.unit}`}
                    </td>
                    <td className="py-3 pr-3 font-mono-num">
                      {f.confidence === 'insufficient_data' ? '—' : `${f.weeklyEstimate} ${f.unit}`}
                    </td>
                    <td className="py-3 pr-3 font-mono-num font-semibold text-[#16A36A]">
                      {f.reorderQuantity > 0 ? `+${f.reorderQuantity} ${f.unit}` : '0'}
                    </td>
                    <td className="py-3 pr-3 text-xs capitalize">
                      {f.confidence === 'insufficient_data' ? 'Insufficient Data' : f.confidence}
                    </td>
                    <td className="py-3 text-xs text-slate-500">
                      <span
                        className={`font-semibold mr-2 ${
                          f.status === 'low_stock_predicted'
                            ? 'text-red-600'
                            : f.status === 'overstock_warning'
                            ? 'text-amber-600'
                            : 'text-[#16A36A]'
                        }`}
                      >
                        {f.status === 'low_stock_predicted'
                          ? 'Low Stock Predicted'
                          : f.status === 'overstock_warning'
                          ? 'Overstock Warning'
                          : 'Normal'}
                      </span>
                      {f.note}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
