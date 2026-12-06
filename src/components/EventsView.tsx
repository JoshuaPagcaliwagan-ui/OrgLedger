import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { EventDto, OrganizationDto, apiFetch, formatCurrency } from '../lib/api';
import { SEMESTERS, SemesterName } from '../lib/org-reports';

interface EventsViewProps {
  organizations: OrganizationDto[];
  events: EventDto[];
  onRefresh: () => Promise<void>;
}

export function EventsView({ organizations, events, onRefresh }: EventsViewProps) {
  const [orgFilter, setOrgFilter] = useState('');
  const [showModal, setShowModal] = useState(false);

  const [organizationId, setOrganizationId] = useState(
    organizations[0]?.id ? String(organizations[0].id) : ''
  );
  const [title, setTitle] = useState('');
  const [eventDate, setEventDate] = useState('2025-04-15');
  const [venue, setVenue] = useState('');
  const [academicYear, setAcademicYear] = useState('2024-2025');
  const [semester, setSemester] = useState<SemesterName>('2nd Semester');
  const [budget, setBudget] = useState('5000');
  const [status, setStatus] = useState('upcoming');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = orgFilter
    ? events.filter((e) => e.organizationId === Number(orgFilter))
    : events;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await apiFetch('/api/events', {
        method: 'POST',
        body: JSON.stringify({
          organizationId: Number(organizationId),
          title: title.trim(),
          eventDate,
          venue: venue.trim(),
          academicYear,
          semester,
          budget: Number(budget),
          status,
          description: description.trim(),
        }),
      });
      setTitle('');
      setVenue('');
      setDescription('');
      setShowModal(false);
      await onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to create event.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (ev: EventDto) => {
    try {
      await apiFetch(`/api/events/${ev.id}`, { method: 'DELETE' });
      await onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <label htmlFor="events-org-filter" className="text-xs font-medium text-slate-600">
            Organization
          </label>
          <select
            id="events-org-filter"
            value={orgFilter}
            onChange={(e) => setOrgFilter(e.target.value)}
            className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
          >
            <option value="">All Organizations</option>
            {organizations.map((org) => (
              <option key={org.id} value={org.id}>
                {org.code} — {org.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Schedule Event</span>
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No events recorded for this filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                  <th className="py-3 px-6">Date</th>
                  <th className="py-3 px-4">Event Title</th>
                  <th className="py-3 px-4">Organization</th>
                  <th className="py-3 px-4">Venue &amp; Term</th>
                  <th className="py-3 px-4 text-right">Budget</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-6 font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                      {ev.eventDate}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{ev.title}</div>
                      {ev.description && (
                        <div className="text-xs text-slate-500 max-w-md truncate">
                          {ev.description}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                      {ev.organizationCode}
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-xs text-slate-800">{ev.venue}</div>
                      <div className="text-xs text-slate-500">
                        {ev.academicYear} · {ev.semester}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-900 whitespace-nowrap">
                      {formatCurrency(ev.budget)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-xs capitalize">
                      <span
                        className={
                          ev.status === 'upcoming'
                            ? 'text-blue-900 font-medium'
                            : ev.status === 'completed'
                            ? 'text-emerald-700 font-medium'
                            : 'text-slate-500 font-medium'
                        }
                      >
                        {ev.status}
                      </span>
                    </td>
                    <td className="py-3 px-6 text-right whitespace-nowrap">
                      <button
                        type="button"
                        aria-label={`Delete event ${ev.title}`}
                        onClick={() => handleDelete(ev)}
                        className="p-2 text-slate-500 hover:text-red-700 rounded-lg hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="schedule-event-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 id="schedule-event-title" className="text-base font-semibold text-slate-900 font-display">
                Schedule Organization Event
              </h3>
              <button
                type="button"
                aria-label="Close event dialog"
                onClick={() => setShowModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              {error && (
                <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="event-org" className="block text-xs font-medium text-slate-700 mb-1">
                  Organization
                </label>
                <select
                  id="event-org"
                  value={organizationId}
                  onChange={(e) => setOrganizationId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
                >
                  {organizations.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.code} — {org.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="event-title" className="block text-xs font-medium text-slate-700 mb-1">
                  Event Title
                </label>
                <input
                  id="event-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="event-date" className="block text-xs font-medium text-slate-700 mb-1">
                    Event Date
                  </label>
                  <input
                    id="event-date"
                    type="date"
                    required
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-900"
                  />
                </div>
                <div>
                  <label htmlFor="event-venue" className="block text-xs font-medium text-slate-700 mb-1">
                    Venue
                  </label>
                  <input
                    id="event-venue"
                    type="text"
                    required
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                  />
                </div>
                <div>
                  <label htmlFor="event-ay" className="block text-xs font-medium text-slate-700 mb-1">
                    Academic Year
                  </label>
                  <select
                    id="event-ay"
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
                  <label htmlFor="event-sem" className="block text-xs font-medium text-slate-700 mb-1">
                    Semester
                  </label>
                  <select
                    id="event-sem"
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
                  <label htmlFor="event-budget" className="block text-xs font-medium text-slate-700 mb-1">
                    Budget (₱)
                  </label>
                  <input
                    id="event-budget"
                    type="number"
                    min="0"
                    step="0.01"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-900"
                  />
                </div>
                <div>
                  <label htmlFor="event-status" className="block text-xs font-medium text-slate-700 mb-1">
                    Status
                  </label>
                  <select
                    id="event-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
                  >
                    <option value="upcoming">Upcoming</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="event-desc" className="block text-xs font-medium text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  id="event-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-900 rounded-lg hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Saving...' : 'Save Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
