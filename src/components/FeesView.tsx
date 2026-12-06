import { useMemo, useState } from 'react';
import { CreditCard, Plus, Trash2 } from 'lucide-react';
import { OrganizationDto, apiFetch, formatCurrency } from '../lib/api';
import {
  FeeRecord,
  MemberDirectoryRow,
  computeDaysLate,
  computeFeeBalance,
} from '../lib/org-reports';
import { CreateFeeModal, RecordPaymentModal } from './FeeModals';

interface FeesViewProps {
  organizations: OrganizationDto[];
  members: MemberDirectoryRow[];
  fees: FeeRecord[];
  onRefresh: () => Promise<void>;
}

export function FeesView({
  organizations,
  members,
  fees,
  onRefresh,
}: FeesViewProps) {
  const [orgFilter, setOrgFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [semesterFilter, setSemesterFilter] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [payingFee, setPayingFee] = useState<FeeRecord | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return fees.filter((f) => {
      if (orgFilter && f.organizationId !== Number(orgFilter)) return false;
      if (statusFilter && f.status !== statusFilter) return false;
      if (semesterFilter && f.semester !== semesterFilter) return false;
      return true;
    });
  }, [fees, orgFilter, statusFilter, semesterFilter]);

  const totalAssessed = filtered.reduce((s, f) => s + f.amount, 0);
  const totalCollected = filtered.reduce((s, f) => s + f.amountPaid, 0);
  const totalOutstanding = filtered.reduce(
    (s, f) => s + computeFeeBalance(f.amount, f.amountPaid),
    0
  );
  const lateCount = filtered.filter(
    (f) => f.amountPaid > 0 && computeDaysLate(f.dueDate, f.paidDate) > 0
  ).length;

  const handleDelete = async (fee: FeeRecord) => {
    setError(null);
    setDeletingId(fee.feeId);
    try {
      await apiFetch(`/api/fees/${fee.feeId}`, { method: 'DELETE' });
      await onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to delete fee.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Assessed Total</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {formatCurrency(totalAssessed)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Collected</p>
          <p className="mt-2 text-2xl font-bold text-emerald-700 font-mono tabular-nums">
            {formatCurrency(totalCollected)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Outstanding Unpaid</p>
          <p className="mt-2 text-2xl font-bold text-red-700 font-mono tabular-nums">
            {formatCurrency(totalOutstanding)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Late Settlements</p>
          <p className="mt-2 text-2xl font-bold text-amber-700 font-mono tabular-nums">
            {lateCount}
          </p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="fees-org-filter" className="block text-xs font-medium text-slate-600 mb-1">
              Organization
            </label>
            <select
              id="fees-org-filter"
              value={orgFilter}
              onChange={(e) => setOrgFilter(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
            >
              <option value="">All Organizations</option>
              {organizations.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.code}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="fees-status-filter" className="block text-xs font-medium text-slate-600 mb-1">
              Payment Status
            </label>
            <select
              id="fees-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
            >
              <option value="">All Statuses</option>
              <option value="unpaid">Unpaid</option>
              <option value="partial">Partial</option>
              <option value="paid">Paid</option>
            </select>
          </div>

          <div>
            <label htmlFor="fees-sem-filter" className="block text-xs font-medium text-slate-600 mb-1">
              Semester
            </label>
            <select
              id="fees-sem-filter"
              value={semesterFilter}
              onChange={(e) => setSemesterFilter(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
            >
              <option value="">All Semesters</option>
              <option value="1st Semester">1st Semester</option>
              <option value="2nd Semester">2nd Semester</option>
              <option value="Midyear">Midyear</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Issue New Fee</span>
        </button>
      </div>

      {error && (
        <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <th className="py-3 px-4">Member</th>
                <th className="py-3 px-4">Organization</th>
                <th className="py-3 px-4">Fee &amp; Term</th>
                <th className="py-3 px-4">Due / Paid Date</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-right">Balance</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((fee) => {
                const balance = computeFeeBalance(fee.amount, fee.amountPaid);
                const daysLate = computeDaysLate(fee.dueDate, fee.paidDate);

                return (
                  <tr key={fee.feeId} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">
                        {fee.lastName}, {fee.firstName}
                      </div>
                      <div className="text-xs text-slate-500 font-mono tabular-nums">
                        {fee.studentNumber}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                      {fee.organizationCode}
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-xs font-medium text-slate-900">{fee.title}</div>
                      <div className="text-xs text-slate-500">
                        {fee.feeType} · {fee.academicYear} {fee.semester}
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-xs font-mono tabular-nums">
                      <div className="text-slate-700">Due {fee.dueDate}</div>
                      <div className="text-slate-500">
                        {fee.paidDate ? (
                          <>
                            Paid {fee.paidDate}
                            {daysLate > 0 && (
                              <span className="text-amber-700 font-medium">
                                {' '}
                                ({daysLate}d late)
                              </span>
                            )}
                          </>
                        ) : (
                          'Not yet paid'
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-900 whitespace-nowrap">
                      <div>{formatCurrency(fee.amount)}</div>
                      <div className="text-slate-500">
                        Paid {formatCurrency(fee.amountPaid)}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs font-semibold whitespace-nowrap">
                      <span className={balance > 0 ? 'text-red-700' : 'text-slate-400'}>
                        {formatCurrency(balance)}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-xs capitalize">
                      <span
                        className={
                          fee.status === 'paid'
                            ? 'text-emerald-700 font-medium'
                            : fee.status === 'partial'
                            ? 'text-amber-700 font-medium'
                            : 'text-red-700 font-medium'
                        }
                      >
                        {fee.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          aria-label={`Record payment for ${fee.firstName} ${fee.lastName} - ${fee.title}`}
                          onClick={() => setPayingFee(fee)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-900 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer"
                        >
                          <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Pay</span>
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === fee.feeId}
                          aria-label={`Delete fee ${fee.title} for ${fee.firstName} ${fee.lastName}`}
                          onClick={() => handleDelete(fee)}
                          className="p-2 text-slate-500 hover:text-red-700 rounded-lg hover:bg-red-50 disabled:opacity-40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showCreateModal && (
        <CreateFeeModal
          members={members}
          onClose={() => setShowCreateModal(false)}
          onSaved={onRefresh}
        />
      )}

      {payingFee && (
        <RecordPaymentModal
          fee={payingFee}
          onClose={() => setPayingFee(null)}
          onSaved={onRefresh}
        />
      )}
    </div>
  );
}
