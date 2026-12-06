import React, { useState } from 'react';
import { X } from 'lucide-react';
import { apiFetch, formatCurrency } from '../lib/api';
import {
  FeeRecord,
  MemberDirectoryRow,
  SEMESTERS,
  SemesterName,
  computeFeeBalance,
} from '../lib/org-reports';

interface CreateFeeModalProps {
  members: MemberDirectoryRow[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export function CreateFeeModal({ members, onClose, onSaved }: CreateFeeModalProps) {
  const [membershipId, setMembershipId] = useState(
    members[0]?.membershipId ? String(members[0].membershipId) : ''
  );
  const [title, setTitle] = useState('Semester Membership Fee');
  const [feeType, setFeeType] = useState('Semester Due');
  const [academicYear, setAcademicYear] = useState('2024-2025');
  const [semester, setSemester] = useState<SemesterName>('2nd Semester');
  const [amount, setAmount] = useState('300');
  const [amountPaid, setAmountPaid] = useState('0');
  const [issuedDate, setIssuedDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [dueDate, setDueDate] = useState('2025-03-31');
  const [paidDate, setPaidDate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const numAmount = Number(amount);
    const numPaid = Number(amountPaid);
    if (!membershipId || numAmount <= 0) {
      setError('Please select a member and enter a positive fee amount.');
      return;
    }
    if (numPaid > 0 && !paidDate) {
      setError('Please specify a payment date when an initial amount paid is entered.');
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch('/api/fees', {
        method: 'POST',
        body: JSON.stringify({
          membershipId: Number(membershipId),
          title: title.trim(),
          feeType,
          academicYear,
          semester,
          amount: numAmount,
          amountPaid: numPaid,
          issuedDate,
          dueDate,
          paidDate: numPaid > 0 ? paidDate : null,
        }),
      });
      await onSaved();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to create fee.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-fee-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h3 id="create-fee-title" className="text-base font-semibold text-slate-900 font-display">
            Issue Membership Fee or Due
          </h3>
          <button
            type="button"
            aria-label="Close issue fee dialog"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="fee-member" className="block text-xs font-medium text-slate-700 mb-1">
              Member &amp; Organization
            </label>
            <select
              id="fee-member"
              value={membershipId}
              onChange={(e) => setMembershipId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
            >
              {members.map((m) => (
                <option key={m.membershipId} value={m.membershipId}>
                  {m.organizationCode} — {m.lastName}, {m.firstName} ({m.studentNumber})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="fee-title" className="block text-xs font-medium text-slate-700 mb-1">
                Fee Description
              </label>
              <input
                id="fee-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
              />
            </div>

            <div>
              <label htmlFor="fee-type" className="block text-xs font-medium text-slate-700 mb-1">
                Category
              </label>
              <select
                id="fee-type"
                value={feeType}
                onChange={(e) => setFeeType(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
              >
                <option value="Semester Due">Semester Due</option>
                <option value="Membership Fee">Membership Fee</option>
                <option value="Event Assessment">Event Assessment</option>
                <option value="Penalty">Penalty</option>
              </select>
            </div>

            <div>
              <label htmlFor="fee-ay" className="block text-xs font-medium text-slate-700 mb-1">
                Academic Year
              </label>
              <select
                id="fee-ay"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white font-mono focus:outline-none focus:ring-2 focus:ring-blue-900"
              >
                <option value="2024-2025">2024-2025</option>
                <option value="2023-2024">2023-2024</option>
                <option value="2025-2026">2025-2026</option>
              </select>
            </div>

            <div>
              <label htmlFor="fee-semester" className="block text-xs font-medium text-slate-700 mb-1">
                Semester
              </label>
              <select
                id="fee-semester"
                value={semester}
                onChange={(e) => setSemester(e.target.value as SemesterName)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
              >
                {SEMESTERS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="fee-amount" className="block text-xs font-medium text-slate-700 mb-1">
                Amount Assessed (₱)
              </label>
              <input
                id="fee-amount"
                type="number"
                step="0.01"
                min="1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-900"
              />
            </div>

            <div>
              <label htmlFor="fee-paid-init" className="block text-xs font-medium text-slate-700 mb-1">
                Initial Paid (₱)
              </label>
              <input
                id="fee-paid-init"
                type="number"
                step="0.01"
                min="0"
                value={amountPaid}
                onChange={(e) => setAmountPaid(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-900"
              />
            </div>

            <div>
              <label htmlFor="fee-issued" className="block text-xs font-medium text-slate-700 mb-1">
                Issued Date
              </label>
              <input
                id="fee-issued"
                type="date"
                required
                value={issuedDate}
                onChange={(e) => setIssuedDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-900"
              />
            </div>

            <div>
              <label htmlFor="fee-due" className="block text-xs font-medium text-slate-700 mb-1">
                Due Date
              </label>
              <input
                id="fee-due"
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-900"
              />
            </div>
          </div>

          {Number(amountPaid) > 0 && (
            <div>
              <label htmlFor="fee-paid-date" className="block text-xs font-medium text-slate-700 mb-1">
                Payment Date
              </label>
              <input
                id="fee-paid-date"
                type="date"
                required
                value={paidDate}
                onChange={(e) => setPaidDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-900"
              />
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-900 rounded-lg hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Issue Fee'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface RecordPaymentModalProps {
  fee: FeeRecord;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export function RecordPaymentModal({
  fee,
  onClose,
  onSaved,
}: RecordPaymentModalProps) {
  const [amountPaid, setAmountPaid] = useState(String(fee.amount));
  const [paidDate, setPaidDate] = useState(
    fee.paidDate || new Date().toISOString().slice(0, 10)
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await apiFetch(`/api/fees/${fee.feeId}/payment`, {
        method: 'PATCH',
        body: JSON.stringify({
          amountPaid: Number(amountPaid),
          paidDate,
        }),
      });
      await onSaved();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to record payment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="record-payment-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 id="record-payment-title" className="text-base font-semibold text-slate-900 font-display">
              Record Fee Settlement
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {fee.lastName}, {fee.firstName} · {fee.title}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close payment dialog"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 grid grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-slate-500">Assessed Amount</span>
            <p className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
              {formatCurrency(fee.amount)}
            </p>
          </div>
          <div>
            <span className="text-slate-500">Current Balance</span>
            <p className="font-mono tabular-nums font-semibold text-red-700 mt-0.5">
              {formatCurrency(computeFeeBalance(fee.amount, fee.amountPaid))}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="payment-total-paid" className="block text-xs font-medium text-slate-700 mb-1">
              Total Amount Paid (₱)
            </label>
            <input
              id="payment-total-paid"
              type="number"
              step="0.01"
              min="0"
              max={fee.amount}
              required
              value={amountPaid}
              onChange={(e) => setAmountPaid(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-900"
            />
          </div>

          <div>
            <label htmlFor="payment-date" className="block text-xs font-medium text-slate-700 mb-1">
              Payment Date (Due: {fee.dueDate})
            </label>
            <input
              id="payment-date"
              type="date"
              required
              value={paidDate}
              onChange={(e) => setPaidDate(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-900"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-900 rounded-lg hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Save Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
