import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, ShieldAlert, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatINR } from '../utils/format';

interface VerificationResult {
  extractedAmount: number;
  extractedDate?: string;
  referenceId?: string;
  senderInfo?: string;
  recipientInfo?: string;
  verificationState: 'evidence_checked' | 'mismatch_detected' | 'confirmation_required';
  findings: string[];
  summary: string;
  disclaimer: string;
}

export function PaymentShieldPage() {
  const { transactions, apiFetch } = useApp();
  const [expectedAmount, setExpectedAmount] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<VerificationResult | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setResult(null);
    setPreviewUrl(URL.createObjectURL(file));
    setLoading(true);

    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const str = String(reader.result || '');
          const idx = str.indexOf(',');
          resolve(idx >= 0 ? str.slice(idx + 1) : str);
        };
        reader.onerror = () => reject(new Error('Unable to read image file'));
        reader.readAsDataURL(file);
      });

      const resp = await apiFetch('/api/ai/verify-payment', {
        method: 'POST',
        body: JSON.stringify({
          imageBase64: base64,
          mimeType: file.type || 'image/jpeg',
          expectedAmount: expectedAmount ? Number(expectedAmount) : undefined,
          recentTransactions: transactions.slice(0, 25),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Screenshot analysis failed');
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment evidence check failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-[#16A36A]" />
          <h2 className="font-display font-bold text-xl">Fake Payment Shield</h2>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Upload a customer UPI or bank transfer screenshot to extract transaction details and cross-check against your shop records for duplicate references or amount mismatches.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-xs text-slate-500 mb-1">
              Expected Bill Amount (₹, Optional)
            </label>
            <input
              type="number"
              min="0"
              value={expectedAmount}
              onChange={(e) => setExpectedAmount(e.target.value)}
              placeholder="e.g. 540"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono-num"
            />
          </div>
          <label className="sm:col-span-2 min-h-[48px] px-4 py-3 rounded-xl bg-[#102A43] hover:bg-slate-800 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer">
            <Upload className="w-4 h-4 text-emerald-400" />
            <span>Upload Payment Screenshot (PNG / JPEG / WebP)</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}
      </section>

      {(previewUrl || loading || result) && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {previewUrl && (
            <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <div className="text-xs font-semibold text-slate-500 mb-2">Uploaded Screenshot</div>
              <img
                src={previewUrl}
                alt="Uploaded payment evidence"
                className="w-full max-h-96 object-contain rounded-xl bg-slate-100 dark:bg-slate-800"
              />
            </div>
          )}

          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
            {loading ? (
              <div className="py-12 flex items-center justify-center gap-2 text-sm text-slate-500">
                <Loader2 className="w-5 h-5 animate-spin text-[#16A36A]" />
                <span>Checking screenshot details against shop ledger...</span>
              </div>
            ) : result ? (
              <>
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    {result.verificationState === 'evidence_checked' ? (
                      <CheckCircle2 className="w-5 h-5 text-[#16A36A]" />
                    ) : (
                      <AlertTriangle className="w-5 h-5 text-amber-600" />
                    )}
                    <span className="font-display font-bold text-lg">
                      {result.verificationState === 'evidence_checked'
                        ? 'Evidence Checked'
                        : result.verificationState === 'mismatch_detected'
                        ? 'Mismatch Detected'
                        : 'Payment Confirmation Required'}
                    </span>
                  </div>
                  <span className="text-2xl font-bold font-mono-num">
                    {formatINR(result.extractedAmount)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500">Date:</span>{' '}
                    <span className="font-medium">{result.extractedDate || 'Not visible'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Reference ID:</span>{' '}
                    <span className="font-mono-num font-medium">{result.referenceId || 'Not visible'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Sender:</span>{' '}
                    <span className="font-medium">{result.senderInfo || 'Not visible'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Recipient:</span>{' '}
                    <span className="font-medium">{result.recipientInfo || 'Not visible'}</span>
                  </div>
                </div>

                <p className="text-sm text-slate-700 dark:text-slate-200">{result.summary}</p>

                {result.findings.length > 0 && (
                  <ul className="list-disc pl-4 text-xs space-y-1 text-amber-700 dark:text-amber-300">
                    {result.findings.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                )}

                <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-200">
                  {result.disclaimer}
                </div>
              </>
            ) : null}
          </div>
        </section>
      )}
    </div>
  );
}
