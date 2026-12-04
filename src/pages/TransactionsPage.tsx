import React, { useRef, useState } from 'react';
import {
  Camera,
  Check,
  Download,
  Loader2,
  Mic,
  MicOff,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TRANSLATIONS } from '../i18n/translations';
import { deleteTransactionSafely, recordAtomicTransaction } from '../lib/shopOperations';
import { downloadCSV, formatDateIN, formatINR, todayISO } from '../utils/format';
import { startVoiceRecognition } from '../utils/speech';
import type { TransactionRecord } from '../types';

interface DraftTransaction {
  type: 'sale' | 'purchase' | 'expense' | 'credit' | 'repayment';
  productName: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  customerName: string;
  paymentMethod: 'cash' | 'upi' | 'credit' | 'bank';
  transactionDate: string;
  notes: string;
  paymentReference: string;
}

export function TransactionsPage() {
  const {
    user,
    shop,
    products,
    customers,
    transactions,
    language,
    apiFetch,
    isDemoMode,
  } = useApp();
  const t = TRANSLATIONS[language];

  const [tab, setTab] = useState<'voice' | 'photo' | 'manual'>('voice');
  const [commandText, setCommandText] = useState('');
  const [listening, setListening] = useState(false);
  const stopMicRef = useRef<(() => void) | null>(null);

  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [draft, setDraft] = useState<DraftTransaction | null>(null);
  const [receiptItems, setReceiptItems] = useState<DraftTransaction[]>([]);

  const [manual, setManual] = useState<DraftTransaction>({
    type: 'sale',
    productName: '',
    quantity: 1,
    unitPrice: 0,
    totalAmount: 0,
    customerName: '',
    paymentMethod: 'cash',
    transactionDate: todayISO(),
    notes: '',
    paymentReference: '',
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  const toggleMic = () => {
    setError('');
    if (listening) {
      stopMicRef.current?.();
      setListening(false);
      return;
    }
    setListening(true);
    stopMicRef.current = startVoiceRecognition(
      language,
      (transcript) => {
        setCommandText(transcript);
        setListening(false);
      },
      (msg) => {
        setError(msg);
        setListening(false);
      },
      () => setListening(false)
    );
  };

  const handleExtractCommand = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!commandText.trim()) return;
    setError('');
    setSuccessMsg('');
    setExtracting(true);
    try {
      const resp = await apiFetch('/api/ai/extract-transaction', {
        method: 'POST',
        body: JSON.stringify({
          text: commandText.trim(),
          language,
          knownProducts: products.map((p) => p.name),
          knownCustomers: customers.map((c) => c.name),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Extraction failed');

      setDraft({
        type: ['sale', 'purchase', 'expense', 'credit', 'repayment'].includes(data.type)
          ? data.type
          : 'sale',
        productName: data.productName || '',
        quantity: Number(data.quantity) || 1,
        unitPrice: Number(data.unitPrice) || 0,
        totalAmount: Number(data.totalAmount) || 0,
        customerName: data.customerName || '',
        paymentMethod: ['cash', 'upi', 'credit', 'bank'].includes(data.paymentMethod)
          ? data.paymentMethod
          : 'cash',
        transactionDate: data.transactionDate || todayISO(),
        notes: data.notes || commandText.trim(),
        paymentReference: '',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to extract transaction.');
    } finally {
      setExtracting(false);
    }
  };

  const handleReceiptUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setSuccessMsg('');
    setExtracting(true);

    try {
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve, reject) => {
        reader.onload = () => {
          const res = String(reader.result || '');
          const idx = res.indexOf(',');
          resolve(idx >= 0 ? res.slice(idx + 1) : res);
        };
        reader.onerror = () => reject(new Error('Could not read file'));
        reader.readAsDataURL(file);
      });

      const resp = await apiFetch('/api/ai/receipt-to-transaction', {
        method: 'POST',
        body: JSON.stringify({
          imageBase64: base64,
          mimeType: file.type || 'image/jpeg',
          language,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Could not read receipt');

      const docType = ['sale', 'purchase', 'expense', 'credit'].includes(data.documentType)
        ? data.documentType
        : 'purchase';
      const items: DraftTransaction[] = Array.isArray(data.items)
        ? data.items.map((item: Record<string, unknown>) => ({
            type: docType,
            productName: String(item.productName || 'Receipt Item'),
            quantity: Number(item.quantity) || 1,
            unitPrice: Number(item.unitPrice) || 0,
            totalAmount: Number(item.totalAmount) || 0,
            customerName: '',
            paymentMethod: docType === 'credit' ? 'credit' : 'cash',
            transactionDate: data.transactionDate || todayISO(),
            notes: data.notes || 'Extracted from uploaded receipt/bill',
            paymentReference: '',
          }))
        : [];
      setReceiptItems(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Photo extraction failed.');
    } finally {
      setExtracting(false);
    }
  };

  const saveDraftTransaction = async (entry: DraftTransaction) => {
    if (isDemoMode) {
      setError('Demo Mode is read-only for Firestore. Exit Demo Mode and sign in to save real transactions.');
      return;
    }
    if (!user || !shop) return;

    setSaving(true);
    setError('');
    setSuccessMsg('');
    try {
      const matchedProduct = products.find(
        (p) =>
          entry.productName &&
          (p.name.toLowerCase() === entry.productName.trim().toLowerCase() ||
            p.name.toLowerCase().includes(entry.productName.trim().toLowerCase()) ||
            entry.productName.trim().toLowerCase().includes(p.name.toLowerCase()))
      );
      const matchedCustomer = customers.find(
        (c) =>
          entry.customerName &&
          (c.name.toLowerCase() === entry.customerName.trim().toLowerCase() ||
            c.name.toLowerCase().includes(entry.customerName.trim().toLowerCase()))
      );

      await recordAtomicTransaction({
        uid: user.uid,
        shopId: shop.shopId,
        tx: {
          type: entry.type,
          productName: entry.productName,
          quantity: entry.quantity,
          unitPrice: entry.unitPrice,
          totalAmount: entry.totalAmount,
          customerName: entry.customerName,
          paymentMethod: entry.paymentMethod,
          paymentReference: entry.paymentReference,
          notes: entry.notes,
          transactionDate: entry.transactionDate || todayISO(),
        },
        matchedProduct,
        matchedCustomer,
      });

      setSuccessMsg(
        `Saved ${entry.type} of ${formatINR(entry.totalAmount)}${
          matchedProduct ? ` and updated ${matchedProduct.name} stock` : ''
        }${matchedCustomer ? ` and updated ${matchedCustomer.name} Khata` : ''}.`
      );
      setDraft(null);
      setCommandText('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save transaction.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAllReceiptItems = async () => {
    for (const item of receiptItems) {
      await saveDraftTransaction(item);
    }
    setReceiptItems([]);
  };

  const handleDelete = async (tx: TransactionRecord) => {
    if (isDemoMode) return;
    const matchedProduct = products.find((p) => p.id === tx.productId);
    try {
      await deleteTransactionSafely(tx, matchedProduct);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete transaction.');
    }
  };

  const filteredTransactions = transactions.filter((tx) => {
    if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (tx.productName || '').toLowerCase().includes(q) ||
      (tx.customerName || '').toLowerCase().includes(q) ||
      (tx.notes || '').toLowerCase().includes(q) ||
      tx.type.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Input Mode Selector */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#102A43] dark:text-white">
              Voice, Photo & Manual Transactions
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Always review and confirm extracted details before saving to your shop ledger.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => setTab('voice')}
              className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
                tab === 'voice'
                  ? 'bg-white dark:bg-slate-900 text-[#102A43] dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Mic className="w-3.5 h-3.5 text-[#16A36A]" />
              <span>Voice / Text AI</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('photo')}
              className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
                tab === 'photo'
                  ? 'bg-white dark:bg-slate-900 text-[#102A43] dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Camera className="w-3.5 h-3.5 text-[#16A36A]" />
              <span>Photo-to-Tx</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('manual')}
              className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
                tab === 'manual'
                  ? 'bg-white dark:bg-slate-900 text-[#102A43] dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Plus className="w-3.5 h-3.5 text-[#16A36A]" />
              <span>Manual Form</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}
        {successMsg && (
          <div className="p-3 rounded-xl bg-[#E8F7EF] dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300">
            {successMsg}
          </div>
        )}

        {tab === 'voice' && (
          <div className="space-y-4">
            <form onSubmit={handleExtractCommand} className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={toggleMic}
                className={`min-h-[48px] px-4 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 shrink-0 transition-colors ${
                  listening
                    ? 'bg-red-600 text-white'
                    : 'bg-[#102A43] text-white hover:bg-slate-800'
                }`}
              >
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                <span>{listening ? t.common.listening : t.common.speakNow}</span>
              </button>
              <input
                type="text"
                value={commandText}
                onChange={(e) => setCommandText(e.target.value)}
                placeholder='Try: "Sold 5 rice packets for 250 rupees" or "Ramesh paid 300 rupees"'
                className="flex-1 min-h-[48px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#16A36A]"
              />
              <button
                type="submit"
                disabled={extracting || !commandText.trim()}
                className="min-h-[48px] px-5 rounded-xl bg-[#16A36A] hover:bg-emerald-700 text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50 shrink-0"
              >
                {extracting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>Extract Details</span>
              </button>
            </form>

            <div className="flex flex-wrap gap-2 text-xs">
              {[
                'Sold 5 rice packets for 250 rupees',
                'Purchased cooking oil for 2000 rupees',
                'Ramesh paid 300 rupees',
              ].map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => setCommandText(example)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300"
                >
                  {example}
                </button>
              ))}
            </div>

            {draft && (
              <div className="p-4 sm:p-5 rounded-2xl border border-[#16A36A] bg-[#E8F7EF]/40 dark:bg-emerald-950/20 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-base text-[#102A43] dark:text-white">
                    Confirm Extracted Transaction
                  </h3>
                  <button
                    type="button"
                    onClick={() => setDraft(null)}
                    className="text-xs text-slate-500 hover:text-slate-800"
                  >
                    {t.common.cancel}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Type</label>
                    <select
                      value={draft.type}
                      onChange={(e) =>
                        setDraft({ ...draft, type: e.target.value as DraftTransaction['type'] })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value="sale">Sale</option>
                      <option value="purchase">Purchase</option>
                      <option value="expense">Expense</option>
                      <option value="credit">Credit (Udhaar)</option>
                      <option value="repayment">Customer Repayment</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Product</label>
                    <input
                      type="text"
                      value={draft.productName}
                      onChange={(e) => setDraft({ ...draft, productName: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Quantity</label>
                    <input
                      type="number"
                      min="0"
                      value={draft.quantity}
                      onChange={(e) => setDraft({ ...draft, quantity: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Unit Price (₹)</label>
                    <input
                      type="number"
                      min="0"
                      value={draft.unitPrice}
                      onChange={(e) => setDraft({ ...draft, unitPrice: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Total Amount (₹)</label>
                    <input
                      type="number"
                      min="0"
                      value={draft.totalAmount}
                      onChange={(e) => setDraft({ ...draft, totalAmount: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono-num font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Customer</label>
                    <input
                      type="text"
                      value={draft.customerName}
                      onChange={(e) => setDraft({ ...draft, customerName: e.target.value })}
                      placeholder="Optional"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Payment Method</label>
                    <select
                      value={draft.paymentMethod}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          paymentMethod: e.target.value as DraftTransaction['paymentMethod'],
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value="cash">Cash</option>
                      <option value="upi">UPI</option>
                      <option value="credit">Credit</option>
                      <option value="bank">Bank</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Date</label>
                    <input
                      type="date"
                      value={draft.transactionDate}
                      onChange={(e) => setDraft({ ...draft, transactionDate: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => saveDraftTransaction(draft)}
                    className="min-h-[44px] px-5 py-2 rounded-xl bg-[#16A36A] hover:bg-emerald-700 text-white text-sm font-semibold flex items-center gap-2"
                  >
                    <Check className="w-4 h-4" />
                    <span>{saving ? 'Saving...' : t.common.confirmSave}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'photo' && (
          <div className="space-y-4">
            <label className="block border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-6 text-center cursor-pointer hover:border-[#16A36A] transition-colors">
              <Camera className="w-8 h-8 mx-auto text-[#16A36A] mb-2" />
              <div className="text-sm font-semibold text-[#102A43] dark:text-white">
                Upload Handwritten Khata, Purchase Bill, or Expense Receipt
              </div>
              <div className="text-xs text-slate-500 mt-1">
                PNG, JPEG, or WebP up to 5 MB · Extracted using Gemini Vision
              </div>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleReceiptUpload}
                className="hidden"
              />
            </label>

            {extracting && (
              <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                <Loader2 className="w-4 h-4 animate-spin text-[#16A36A]" />
                <span>Reading bill items with Gemini Vision...</span>
              </div>
            )}

            {receiptItems.length > 0 && (
              <div className="space-y-3 border border-slate-200 dark:border-slate-700 rounded-2xl p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-sm">
                    Extracted Bill Items ({receiptItems.length}) — Confirm Before Saving
                  </h3>
                  <button
                    type="button"
                    onClick={handleSaveAllReceiptItems}
                    disabled={saving}
                    className="px-4 py-2 rounded-xl bg-[#16A36A] text-white text-xs font-semibold"
                  >
                    {saving ? 'Saving...' : 'Confirm & Save All'}
                  </button>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {receiptItems.map((item, idx) => (
                    <div key={idx} className="py-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span>
                        {item.productName} × {item.quantity} ({item.type})
                      </span>
                      <span className="font-mono-num font-semibold">{formatINR(item.totalAmount)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'manual' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveDraftTransaction(manual);
            }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm"
          >
            <div>
              <label className="block text-xs text-slate-500 mb-1">Type</label>
              <select
                value={manual.type}
                onChange={(e) =>
                  setManual({ ...manual, type: e.target.value as DraftTransaction['type'] })
                }
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                <option value="sale">Sale</option>
                <option value="purchase">Purchase</option>
                <option value="expense">Expense</option>
                <option value="credit">Credit (Udhaar)</option>
                <option value="repayment">Repayment</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Product / Item</label>
              <input
                type="text"
                list="shop-products-list"
                value={manual.productName}
                onChange={(e) => {
                  const p = products.find(
                    (prod) => prod.name.toLowerCase() === e.target.value.toLowerCase()
                  );
                  const unitP = p ? (manual.type === 'purchase' ? p.costPrice : p.sellingPrice) : manual.unitPrice;
                  setManual({
                    ...manual,
                    productName: e.target.value,
                    unitPrice: unitP,
                    totalAmount: unitP * manual.quantity,
                  });
                }}
                placeholder="Select or type item"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
              <datalist id="shop-products-list">
                {products.map((p) => (
                  <option key={p.id} value={p.name} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Quantity</label>
              <input
                type="number"
                min="0"
                value={manual.quantity}
                onChange={(e) => {
                  const q = Number(e.target.value);
                  setManual({
                    ...manual,
                    quantity: q,
                    totalAmount: manual.unitPrice > 0 ? q * manual.unitPrice : manual.totalAmount,
                  });
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Total Amount (₹)</label>
              <input
                type="number"
                required
                min="0"
                value={manual.totalAmount}
                onChange={(e) => setManual({ ...manual, totalAmount: Number(e.target.value) })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Customer (for Credit/Repayment)</label>
              <input
                type="text"
                list="shop-customers-list"
                value={manual.customerName}
                onChange={(e) => setManual({ ...manual, customerName: e.target.value })}
                placeholder="Optional"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
              <datalist id="shop-customers-list">
                {customers.map((c) => (
                  <option key={c.id} value={c.name} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Payment Method</label>
              <select
                value={manual.paymentMethod}
                onChange={(e) =>
                  setManual({
                    ...manual,
                    paymentMethod: e.target.value as DraftTransaction['paymentMethod'],
                  })
                }
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                <option value="cash">Cash</option>
                <option value="upi">UPI</option>
                <option value="credit">Credit</option>
                <option value="bank">Bank</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Date</label>
              <input
                type="date"
                value={manual.transactionDate}
                onChange={(e) => setManual({ ...manual, transactionDate: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={saving}
                className="w-full min-h-[44px] rounded-xl bg-[#16A36A] hover:bg-emerald-700 text-white font-semibold"
              >
                {saving ? 'Saving...' : t.common.confirmSave}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Ledger Table */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display font-bold text-lg">Transaction Ledger ({filteredTransactions.length})</h3>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search item, customer..."
                className="pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            >
              <option value="all">All Types</option>
              <option value="sale">Sales</option>
              <option value="purchase">Purchases</option>
              <option value="expense">Expenses</option>
              <option value="credit">Credit</option>
              <option value="repayment">Repayments</option>
            </select>
            <button
              type="button"
              onClick={() =>
                downloadCSV(
                  'vyaapaarmitra_transactions.csv',
                  ['Date', 'Type', 'Product', 'Qty', 'Customer', 'Method', 'Amount'],
                  filteredTransactions.map((tx) => [
                    tx.transactionDate,
                    tx.type,
                    tx.productName || '',
                    tx.quantity || '',
                    tx.customerName || '',
                    tx.paymentMethod,
                    tx.totalAmount,
                  ])
                )
              }
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t.common.exportCsv}</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2.5 pr-3">Date</th>
                <th className="py-2.5 pr-3">Type</th>
                <th className="py-2.5 pr-3">Item / Customer</th>
                <th className="py-2.5 pr-3">Qty</th>
                <th className="py-2.5 pr-3">Method</th>
                <th className="py-2.5 pr-3 text-right">Amount</th>
                <th className="py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredTransactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 pr-3 whitespace-nowrap text-xs text-slate-500">
                    {formatDateIN(tx.transactionDate)}
                  </td>
                  <td className="py-3 pr-3 capitalize font-medium">{tx.type}</td>
                  <td className="py-3 pr-3">
                    <div>{tx.productName || tx.customerName || tx.notes || 'Entry'}</div>
                    {tx.customerName && tx.productName && (
                      <div className="text-xs text-slate-500">{tx.customerName}</div>
                    )}
                  </td>
                  <td className="py-3 pr-3 font-mono-num">{tx.quantity ?? '—'}</td>
                  <td className="py-3 pr-3 uppercase text-xs">{tx.paymentMethod}</td>
                  <td className="py-3 pr-3 text-right font-mono-num font-semibold">
                    {formatINR(tx.totalAmount)}
                  </td>
                  <td className="py-3 text-right">
                    {!isDemoMode && (
                      <button
                        type="button"
                        onClick={() => handleDelete(tx)}
                        aria-label="Delete transaction"
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {filteredTransactions.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500 text-sm">
                    No matching transactions found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
