import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import {
  EventDto,
  OrganizationDto,
  apiFetch,
  formatCurrency,
} from '../lib/api';
import { FeeRecord, MemberDirectoryRow, computeFeeBalance } from '../lib/org-reports';

interface OverviewViewProps {
  organizations: OrganizationDto[];
  members: MemberDirectoryRow[];
  fees: FeeRecord[];
  events: EventDto[];
  onRefresh: () => Promise<void>;
  onNavigate: (tab: 'overview' | 'memberships' | 'fees' | 'events' | 'reports') => void;
}

export function OverviewView({
  organizations,
  members,
  fees,
  events,
  onRefresh,
  onNavigate,
}: OverviewViewProps) {
  const [showOrgModal, setShowOrgModal] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Academic');
  const [foundedYear, setFoundedYear] = useState(String(new Date().getFullYear()));
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const activeCount = members.filter((m) => m.status === 'active').length;
  const uniqueStudentsCount = new Set(members.map((m) => m.studentId)).size;
  const totalUnpaid = fees.reduce(
    (sum, f) => sum + computeFeeBalance(f.amount, f.amountPaid),
    0
  );
  const upcomingEventsCount = events.filter((e) => e.status === 'upcoming').length;

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!code.trim() || !name.trim()) {
      setFormError('Organization code and name are required.');
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch('/api/organizations', {
        method: 'POST',
        body: JSON.stringify({
          code: code.trim(),
          name: name.trim(),
          category,
          foundedYear: Number(foundedYear),
          description: description.trim(),
        }),
      });
      setCode('');
      setName('');
      setDescription('');
      setShowOrgModal(false);
      await onRefresh();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to create organization.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Registered Organizations</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {organizations.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Active student chapters</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Active Memberships</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {activeCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            Across {uniqueStudentsCount} unique students
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Outstanding Dues</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {formatCurrency(totalUnpaid)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Uncollected semester assessments</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Upcoming Events</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {upcomingEventsCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">Scheduled activities this year</p>
        </div>
      </div>

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 font-display">
              Student Organizations
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Roster counts, active standing, and uncollected dues per organization
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowOrgModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Organization</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <th className="py-3 px-6">Code</th>
                <th className="py-3 px-4">Organization Name</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">Founded</th>
                <th className="py-3 px-4 text-right">Members</th>
                <th className="py-3 px-4 text-right">Active</th>
                <th className="py-3 px-6 text-right">Unpaid Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {organizations.map((org) => {
                const orgMembers = members.filter((m) => m.organizationId === org.id);
                const orgActive = orgMembers.filter((m) => m.status === 'active').length;
                const orgUnpaid = fees
                  .filter((f) => f.organizationId === org.id)
                  .reduce((sum, f) => sum + computeFeeBalance(f.amount, f.amountPaid), 0);

                return (
                  <tr key={org.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-6 font-mono text-xs font-medium text-slate-700 whitespace-nowrap">
                      {org.code}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{org.name}</div>
                      {org.description && (
                        <div className="text-xs text-slate-500 truncate max-w-md">
                          {org.description}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      {org.category}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                      {org.foundedYear}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                      {orgMembers.length}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 font-medium">
                      {orgActive}
                    </td>
                    <td className="py-3 px-6 text-right font-mono tabular-nums text-slate-900">
                      {formatCurrency(orgUnpaid)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-slate-900 font-display">
              Recent Events
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('events')}
              className="text-xs font-medium text-blue-900 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Manage Events
            </button>
          </div>
          {events.length === 0 ? (
            <p className="text-sm text-slate-500">No events scheduled yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {events.slice(0, 4).map((ev) => (
                <li key={ev.id} className="py-3 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{ev.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {ev.organizationCode} · {ev.venue} ·{' '}
                      <span className="font-mono tabular-nums">{ev.eventDate}</span>
                    </p>
                  </div>
                  <span
                    className={`text-xs font-medium capitalize shrink-0 ${
                      ev.status === 'upcoming'
                        ? 'text-blue-900'
                        : ev.status === 'completed'
                        ? 'text-emerald-700'
                        : 'text-slate-500'
                    }`}
                  >
                    {ev.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-slate-900 font-display">
              Quick Audit Actions
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-medium text-blue-900 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open All 10 Reports
            </button>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Run relational audits across memberships, executive committees, late fee settlements, alumni cutoffs, and semester debt rankings.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('memberships')}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Search Member Roster
            </button>
            <button
              type="button"
              onClick={() => onNavigate('fees')}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Record Fee Payment
            </button>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Generate Reports
            </button>
          </div>
        </div>
      </section>

      {showOrgModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-org-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 id="add-org-title" className="text-base font-semibold text-slate-900 font-display">
                Register Student Organization
              </h3>
              <button
                type="button"
                aria-label="Close add organization dialog"
                onClick={() => setShowOrgModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateOrg} className="space-y-4">
              {formError && (
                <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {formError}
                </div>
              )}

              <div>
                <label htmlFor="org-code" className="block text-xs font-medium text-slate-700 mb-1">
                  Organization Code
                </label>
                <input
                  id="org-code"
                  type="text"
                  required
                  placeholder="e.g. UPLB-STATS"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                />
              </div>

              <div>
                <label htmlFor="org-name" className="block text-xs font-medium text-slate-700 mb-1">
                  Organization Name
                </label>
                <input
                  id="org-name"
                  type="text"
                  required
                  placeholder="e.g. UPLB Statistical Society"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="org-category" className="block text-xs font-medium text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    id="org-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
                  >
                    <option value="Academic">Academic</option>
                    <option value="Socio-Civic">Socio-Civic</option>
                    <option value="Varsity & Athletics">Varsity &amp; Athletics</option>
                    <option value="Cultural">Cultural</option>
                    <option value="Fraternity / Sorority">Fraternity / Sorority</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="org-founded" className="block text-xs font-medium text-slate-700 mb-1">
                    Founded Year
                  </label>
                  <input
                    id="org-founded"
                    type="number"
                    min={1908}
                    max={2030}
                    required
                    value={foundedYear}
                    onChange={(e) => setFoundedYear(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-900"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="org-desc" className="block text-xs font-medium text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  id="org-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowOrgModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-900 rounded-lg hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Saving...' : 'Save Organization'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
