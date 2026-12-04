import React, { useState } from 'react';
import { Bell, Plus, UserPlus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { addCustomerToFirestore, recordAtomicTransaction } from '../lib/shopOperations';
import { formatDateIN, formatINR, todayISO } from '../utils/format';

export function CustomersKhataPage() {
  const { user, shop, customers, customerPayments, isDemoMode } = useApp();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [consentGiven, setConsentGiven] = useState(true);

  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [entryType, setEntryType] = useState<'credit' | 'repayment'>('repayment');
  const [entryAmount, setEntryAmount] = useState('');
  const [entryMethod, setEntryMethod] = useState<'cash' | 'upi' | 'credit' | 'bank'>('cash');
  const [entryNote, setEntryNote] = useState('');

  const [reminderPreview, setReminderPreview] = useState<string>('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId) || customers[0];

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDemoMode) {
      setError('Exit Demo Mode and sign in to add real customers.');
      return;
    }
    if (!user || !shop) return;
    setError('');
    setSaving(true);
    try {
      const id = await addCustomerToFirestore(user.uid, shop.shopId, {
        name,
        phone,
        address,
        dueDate: dueDate || undefined,
        consentGiven,
      });
      setSelectedCustomerId(id);
      setName('');
      setPhone('');
      setAddress('');
      setDueDate('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add customer.');
    } finally {
      setSaving(false);
    }
  };

  const handleRecordKhata = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer || isDemoMode || !user || !shop) return;
    const amt = Number(entryAmount);
    if (!amt || amt <= 0) return;

    setSaving(true);
    setError('');
    try {
      await recordAtomicTransaction({
        uid: user.uid,
        shopId: shop.shopId,
        tx: {
          type: entryType,
          totalAmount: amt,
          customerName: selectedCustomer.name,
          paymentMethod: entryType === 'credit' ? 'credit' : entryMethod,
          notes: entryNote || `Khata ${entryType}`,
          transactionDate: todayISO(),
        },
        matchedCustomer: selectedCustomer,
      });
      setEntryAmount('');
      setEntryNote('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update Khata.');
    } finally {
      setSaving(false);
    }
  };

  const totalOutstanding = customers.reduce((s, c) => s + c.outstandingBalance, 0);
  const selectedPayments = customerPayments.filter((p) => p.customerId === selectedCustomer?.id);

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="text-xs text-slate-500">Total Khata Customers</div>
          <div className="text-2xl font-bold font-mono-num mt-1">{customers.length}</div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="text-xs text-slate-500">Total Outstanding Dues</div>
          <div className="text-2xl font-bold font-mono-num text-amber-600 mt-1">
            {formatINR(totalOutstanding)}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="text-xs text-slate-500">Overdue Accounts</div>
          <div className="text-2xl font-bold font-mono-num text-red-600 mt-1">
            {
              customers.filter(
                (c) => c.outstandingBalance > 0 && c.dueDate && new Date(c.dueDate) < new Date()
              ).length
            }
          </div>
        </div>
      </section>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Add Customer */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <h2 className="font-display font-bold text-lg flex items-center gap-2">
          <UserPlus className="w-5 h-5 text-[#16A36A]" />
          <span>Add Khata Customer</span>
        </h2>
        <form onSubmit={handleAddCustomer} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Customer Name (e.g. Ramesh)"
            className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
          />
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Mobile Number"
            className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
          />
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Address / Street (Optional)"
            className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
          />
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            title="Agreed due date"
            className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
          />
          <label className="sm:col-span-2 lg:col-span-3 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={consentGiven}
              onChange={(e) => setConsentGiven(e.target.checked)}
              className="rounded"
            />
            <span>Customer consented to receive payment reminders and digital Khata statements</span>
          </label>
          <button
            type="submit"
            disabled={saving}
            className="min-h-[44px] rounded-xl bg-[#16A36A] hover:bg-emerald-700 text-white font-semibold"
          >
            Add Customer
          </button>
        </form>
      </section>

      {/* Customer List & Selected Customer Statement */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <h3 className="font-display font-bold text-base">Customer Balances</h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {customers.map((c) => {
              const active = selectedCustomer?.id === c.id;
              const isOverdue =
                c.outstandingBalance > 0 && c.dueDate && new Date(c.dueDate) < new Date();
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedCustomerId(c.id);
                    setReminderPreview('');
                  }}
                  className={`w-full py-3 px-3 rounded-xl text-left flex items-center justify-between gap-2 transition-colors ${
                    active ? 'bg-[#E8F7EF] dark:bg-emerald-950/50' : 'hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-sm truncate">{c.name}</div>
                    <div className="text-xs text-slate-500">
                      {c.phone} {isOverdue ? '· Overdue' : ''}
                    </div>
                  </div>
                  <div className="font-mono-num font-bold text-sm text-amber-600 shrink-0">
                    {formatINR(c.outstandingBalance)}
                  </div>
                </button>
              );
            })}
            {customers.length === 0 && (
              <p className="py-6 text-center text-sm text-slate-500">
                No customers in Khata yet.
              </p>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5">
          {selectedCustomer ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h3 className="font-display font-bold text-lg">{selectedCustomer.name}</h3>
                  <div className="text-xs text-slate-500 space-x-2">
                    <span>{selectedCustomer.phone}</span>
                    {selectedCustomer.dueDate && <span>· Due: {formatDateIN(selectedCustomer.dueDate)}</span>}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500">Outstanding Balance</div>
                  <div className="text-2xl font-bold font-mono-num text-amber-600">
                    {formatINR(selectedCustomer.outstandingBalance)}
                  </div>
                </div>
              </div>

              {!isDemoMode && (
                <form onSubmit={handleRecordKhata} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-sm">
                  <select
                    value={entryType}
                    onChange={(e) => setEntryType(e.target.value as 'credit' | 'repayment')}
                    className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="repayment">Record Repayment</option>
                    <option value="credit">Add Credit (Udhaar)</option>
                  </select>
                  <input
                    type="number"
                    required
                    min="1"
                    value={entryAmount}
                    onChange={(e) => setEntryAmount(e.target.value)}
                    placeholder="Amount (₹)"
                    className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-num"
                  />
                  <select
                    value={entryMethod}
                    onChange={(e) => setEntryMethod(e.target.value as 'cash' | 'upi' | 'bank')}
                    disabled={entryType === 'credit'}
                    className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="cash">Cash</option>
                    <option value="upi">UPI</option>
                    <option value="bank">Bank</option>
                  </select>
                  <button
                    type="submit"
                    disabled={saving}
                    className="min-h-[42px] rounded-xl bg-[#16A36A] text-white font-semibold flex items-center justify-center gap-1"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Save Entry</span>
                  </button>
                </form>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-slate-500">
                  Total Credit: {formatINR(selectedCustomer.totalCredit)} · Total Paid: {formatINR(selectedCustomer.totalPaid)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (!selectedCustomer.consentGiven) {
                      setReminderPreview(
                        'Customer reminder consent is turned off. Please obtain customer permission before sending reminders.'
                      );
                      return;
                    }
                    setReminderPreview(
                      `Namaste ${selectedCustomer.name}, gentle reminder from ${shop?.businessName}: Your current Khata balance is ${formatINR(
                        selectedCustomer.outstandingBalance
                      )}. Thank you!`
                    );
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5"
                >
                  <Bell className="w-3.5 h-3.5 text-[#16A36A]" />
                  <span>Prepare Reminder</span>
                </button>
              </div>

              {reminderPreview && (
                <div className="p-3 rounded-xl bg-[#E8F7EF] dark:bg-emerald-950/40 text-xs text-[#102A43] dark:text-emerald-200">
                  {reminderPreview}
                </div>
              )}

              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-slate-500">Verified Payment History</h4>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {selectedPayments.map((p) => (
                    <div key={p.id} className="py-2.5 flex items-center justify-between">
                      <div>
                        <span className="capitalize font-medium">{p.type}</span>
                        <span className="text-xs text-slate-500 ml-2">
                          {formatDateIN(p.paymentDate)} · {p.paymentMethod.toUpperCase()}
                        </span>
                      </div>
                      <span
                        className={`font-mono-num font-semibold ${
                          p.type === 'repayment' ? 'text-[#16A36A]' : 'text-amber-600'
                        }`}
                      >
                        {p.type === 'repayment' ? '+' : '-'}
                        {formatINR(p.amount)}
                      </span>
                    </div>
                  ))}
                  {selectedPayments.length === 0 && (
                    <p className="py-4 text-xs text-slate-500">No entries recorded for this customer yet.</p>
                  )}
                </div>
              </div>
            </>
          ) : (
            <p className="py-8 text-center text-sm text-slate-500">
              Select or add a customer to view their Khata statement.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
