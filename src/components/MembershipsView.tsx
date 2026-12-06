import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { OrganizationDto, StudentDto, apiFetch } from '../lib/api';
import {
  MEMBERSHIP_STATUSES,
  MemberDirectoryRow,
  MembershipStatus,
  generateMembersFilterReport,
} from '../lib/org-reports';
import { MemberFormModal } from './MemberFormModal';

interface MembershipsViewProps {
  organizations: OrganizationDto[];
  students: StudentDto[];
  members: MemberDirectoryRow[];
  onRefresh: () => Promise<void>;
}

const STATUS_TEXT_CLASS: Record<MembershipStatus, string> = {
  active: 'text-emerald-700 font-medium',
  inactive: 'text-amber-700 font-medium',
  suspended: 'text-red-700 font-medium',
  expelled: 'text-red-800 font-semibold',
  alumni: 'text-blue-900 font-medium',
};

export function MembershipsView({
  organizations,
  students,
  members,
  onRefresh,
}: MembershipsViewProps) {
  const [search, setSearch] = useState('');
  const [orgFilter, setOrgFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [committeeFilter, setCommitteeFilter] = useState('');
  const [batchFilter, setBatchFilter] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingMember, setEditingMember] = useState<MemberDirectoryRow | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const uniqueRoles = useMemo(
    () => Array.from(new Set(members.map((m) => m.role || 'Member'))).sort(),
    [members]
  );
  const uniqueCommittees = useMemo(
    () => Array.from(new Set(members.map((m) => m.committee || 'Unassigned'))).sort(),
    [members]
  );
  const uniqueBatches = useMemo(
    () => Array.from(new Set(members.map((m) => m.batchYear))).sort((a, b) => b - a),
    [members]
  );

  // Count how many orgs each student belongs to so multi-org members are visibly noted cleanly
  const orgCountByStudent = useMemo(() => {
    const map = new Map<number, number>();
    for (const m of members) {
      map.set(m.studentId, (map.get(m.studentId) ?? 0) + 1);
    }
    return map;
  }, [members]);

  const filtered = useMemo(() => {
    return generateMembersFilterReport(members, {
      organizationId: orgFilter ? Number(orgFilter) : undefined,
      status: statusFilter || undefined,
      role: roleFilter || undefined,
      committee: committeeFilter || undefined,
      batchYear: batchFilter ? Number(batchFilter) : undefined,
      search,
    });
  }, [members, orgFilter, statusFilter, roleFilter, committeeFilter, batchFilter, search]);

  const handleDelete = async (row: MemberDirectoryRow) => {
    setActionError(null);
    setDeletingId(row.membershipId);
    try {
      await apiFetch(`/api/members/${row.membershipId}`, { method: 'DELETE' });
      await onRefresh();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Unable to delete membership.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="member-search" className="sr-only">
              Search members by name, student number, email, or degree program
            </label>
            <input
              id="member-search"
              type="search"
              placeholder="Search name, student number, email, or degree..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingMember(null);
              setShowModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add / Enroll Member</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div>
            <label htmlFor="filter-org" className="block text-xs font-medium text-slate-600 mb-1">
              Organization
            </label>
            <select
              id="filter-org"
              value={orgFilter}
              onChange={(e) => setOrgFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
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
            <label htmlFor="filter-status" className="block text-xs font-medium text-slate-600 mb-1">
              Status
            </label>
            <select
              id="filter-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white capitalize focus:outline-none focus:ring-2 focus:ring-blue-900"
            >
              <option value="">All Statuses</option>
              {MEMBERSHIP_STATUSES.map((s) => (
                <option key={s} value={s} className="capitalize">
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-role" className="block text-xs font-medium text-slate-600 mb-1">
              Role
            </label>
            <select
              id="filter-role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
            >
              <option value="">All Roles</option>
              {uniqueRoles.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-committee" className="block text-xs font-medium text-slate-600 mb-1">
              Committee
            </label>
            <select
              id="filter-committee"
              value={committeeFilter}
              onChange={(e) => setCommitteeFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
            >
              <option value="">All Committees</option>
              {uniqueCommittees.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-batch" className="block text-xs font-medium text-slate-600 mb-1">
              Batch Year
            </label>
            <select
              id="filter-batch"
              value={batchFilter}
              onChange={(e) => setBatchFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white font-mono focus:outline-none focus:ring-2 focus:ring-blue-900"
            >
              <option value="">All Batches</option>
              {uniqueBatches.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {actionError && (
        <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {actionError}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-3.5 border-b border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <span>
            Showing <strong className="font-mono tabular-nums text-slate-900">{filtered.length}</strong> of{' '}
            <span className="font-mono tabular-nums">{members.length}</span> membership records
          </span>
          {(search || orgFilter || statusFilter || roleFilter || committeeFilter || batchFilter) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setOrgFilter('');
                setStatusFilter('');
                setRoleFilter('');
                setCommitteeFilter('');
                setBatchFilter('');
              }}
              className="text-blue-900 font-medium hover:underline cursor-pointer"
            >
              Clear Filters
            </button>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-medium text-slate-900">No matching members found</p>
            <p className="text-xs text-slate-500">
              Adjust your filters or add a new student organization membership.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                  <th className="py-3 px-4">Student No.</th>
                  <th className="py-3 px-4">Member Name</th>
                  <th className="py-3 px-4">Organization</th>
                  <th className="py-3 px-4">Degree &amp; Batch</th>
                  <th className="py-3 px-4">Role &amp; Committee</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((row) => {
                  const orgCount = orgCountByStudent.get(row.studentId) ?? 1;
                  return (
                    <tr key={row.membershipId} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                        {row.studentNumber}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">
                          {row.lastName}, {row.firstName}
                        </div>
                        <div className="text-xs text-slate-500">
                          {row.gender} · {row.email}
                          {orgCount > 1 ? ` · ${orgCount} orgs` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-mono text-xs font-medium text-slate-800">
                          {row.organizationCode}
                        </div>
                        <div className="text-xs text-slate-500 truncate max-w-[180px]">
                          {row.organizationName}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-xs text-slate-800">{row.degreeProgram}</div>
                        <div className="text-xs text-slate-500 font-mono tabular-nums">
                          Batch {row.batchYear}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="text-xs font-medium text-slate-900">
                          {row.role || 'Member'}
                          {row.isExecom ? ' · ExeCom' : ''}
                        </div>
                        <div className="text-xs text-slate-500">
                          {row.committee || 'Unassigned'} Committee
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`text-xs capitalize ${STATUS_TEXT_CLASS[row.status]}`}>
                          {row.status}
                        </span>
                        <div className="text-xs text-slate-400 font-mono tabular-nums">
                          {row.statusEffectiveDate}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={`Edit ${row.firstName} ${row.lastName} in ${row.organizationCode}`}
                            onClick={() => {
                              setEditingMember(row);
                              setShowModal(true);
                            }}
                            className="p-2 text-slate-500 hover:text-blue-900 rounded-lg hover:bg-slate-100 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === row.membershipId}
                            aria-label={`Delete ${row.firstName} ${row.lastName} from ${row.organizationCode}`}
                            onClick={() => handleDelete(row)}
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
        )}
      </div>

      {showModal && (
        <MemberFormModal
          organizations={organizations}
          students={students}
          editingMember={editingMember}
          onClose={() => {
            setShowModal(false);
            setEditingMember(null);
          }}
          onSaved={onRefresh}
        />
      )}
    </div>
  );
}
