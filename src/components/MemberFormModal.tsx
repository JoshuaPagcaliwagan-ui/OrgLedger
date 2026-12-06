import React, { useState } from 'react';
import { X } from 'lucide-react';
import { OrganizationDto, StudentDto, apiFetch } from '../lib/api';
import {
  MEMBERSHIP_STATUSES,
  MemberDirectoryRow,
  MembershipStatus,
  SEMESTERS,
  SemesterName,
} from '../lib/org-reports';

interface MemberFormModalProps {
  organizations: OrganizationDto[];
  students: StudentDto[];
  editingMember: MemberDirectoryRow | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

const ROLES = [
  'President',
  'Vice President',
  'Secretary',
  'Treasurer',
  'Auditor',
  'Committee Head',
  'Team Captain',
  'Member',
];

const COMMITTEES = [
  'Executive',
  'Finance',
  'Membership',
  'Academics',
  'Publicity',
  'Events',
  'Logistics',
];

export function MemberFormModal({
  organizations,
  students,
  editingMember,
  onClose,
  onSaved,
}: MemberFormModalProps) {
  const isEditing = Boolean(editingMember);
  const [enrollMode, setEnrollMode] = useState<'new' | 'existing'>('new');
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    students[0]?.id ? String(students[0].id) : ''
  );

  const [studentNumber, setStudentNumber] = useState(
    editingMember?.studentNumber ?? ''
  );
  const [firstName, setFirstName] = useState(editingMember?.firstName ?? '');
  const [lastName, setLastName] = useState(editingMember?.lastName ?? '');
  const [email, setEmail] = useState(editingMember?.email ?? '');
  const [gender, setGender] = useState(editingMember?.gender ?? 'Female');
  const [degreeProgram, setDegreeProgram] = useState(
    editingMember?.degreeProgram ?? 'BS Computer Science'
  );

  const [organizationId, setOrganizationId] = useState(
    editingMember?.organizationId
      ? String(editingMember.organizationId)
      : String(organizations[0]?.id ?? '')
  );
  const [batchYear, setBatchYear] = useState(
    String(editingMember?.batchYear ?? 2024)
  );
  const [status, setStatus] = useState<MembershipStatus>(
    editingMember?.status ?? 'active'
  );
  const [joinedDate, setJoinedDate] = useState(
    editingMember?.joinedDate ?? new Date().toISOString().slice(0, 10)
  );
  const [statusEffectiveDate, setStatusEffectiveDate] = useState(
    editingMember?.statusEffectiveDate ?? new Date().toISOString().slice(0, 10)
  );
  const [academicYear, setAcademicYear] = useState(
    editingMember?.academicYear ?? '2024-2025'
  );
  const [semester, setSemester] = useState<SemesterName>(
    editingMember?.semester ?? '2nd Semester'
  );
  const [role, setRole] = useState(editingMember?.role ?? 'Member');
  const [committee, setCommittee] = useState(
    editingMember?.committee ?? 'Membership'
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (isEditing && editingMember) {
        await apiFetch(`/api/members/${editingMember.membershipId}`, {
          method: 'PUT',
          body: JSON.stringify({
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            email: email.trim(),
            gender,
            degreeProgram: degreeProgram.trim(),
            batchYear: Number(batchYear),
            status,
            statusEffectiveDate,
            academicYear,
            semester,
            role,
            committee,
          }),
        });
      } else {
        const payload =
          enrollMode === 'existing'
            ? {
                studentId: Number(selectedStudentId),
                organizationId: Number(organizationId),
                batchYear: Number(batchYear),
                status,
                joinedDate,
                statusEffectiveDate,
                academicYear,
                semester,
                role,
                committee,
              }
            : {
                studentNumber: studentNumber.trim(),
                firstName: firstName.trim(),
                lastName: lastName.trim(),
                email: email.trim(),
                gender,
                degreeProgram: degreeProgram.trim(),
                organizationId: Number(organizationId),
                batchYear: Number(batchYear),
                status,
                joinedDate,
                statusEffectiveDate,
                academicYear,
                semester,
                role,
                committee,
              };

        await apiFetch('/api/members', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      await onSaved();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save member.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="member-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl p-6 space-y-5 my-8">
        <div className="flex items-center justify-between">
          <div>
            <h3
              id="member-modal-title"
              className="text-base font-semibold text-slate-900 font-display"
            >
              {isEditing
                ? `Update Member: ${editingMember?.firstName} ${editingMember?.lastName}`
                : 'Add or Enroll Organization Member'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              One committee membership is enforced per organization per semester.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close member form"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!isEditing && students.length > 0 && (
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
            <button
              type="button"
              onClick={() => setEnrollMode('new')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                enrollMode === 'new'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              New Student Profile
            </button>
            <button
              type="button"
              onClick={() => setEnrollMode('existing')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                enrollMode === 'existing'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Enroll Existing Student in Another Org
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
            >
              {error}
            </div>
          )}

          {!isEditing && enrollMode === 'existing' ? (
            <div>
              <label
                htmlFor="existing-student"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Select Student (Multi-Organization Enrollment)
              </label>
              <select
                id="existing-student"
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.studentNumber} — {s.lastName}, {s.firstName} ({s.degreeProgram})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="student-number"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Student Number
                </label>
                <input
                  id="student-number"
                  type="text"
                  required
                  disabled={isEditing}
                  placeholder="2024-01234"
                  value={studentNumber}
                  onChange={(e) => setStudentNumber(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-900"
                />
              </div>

              <div>
                <label
                  htmlFor="student-email"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  University Email
                </label>
                <input
                  id="student-email"
                  type="email"
                  required
                  placeholder="name@up.edu.ph"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                />
              </div>

              <div>
                <label
                  htmlFor="student-first-name"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  First Name
                </label>
                <input
                  id="student-first-name"
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                />
              </div>

              <div>
                <label
                  htmlFor="student-last-name"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Last Name
                </label>
                <input
                  id="student-last-name"
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                />
              </div>

              <div>
                <label
                  htmlFor="student-gender"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Gender
                </label>
                <select
                  id="student-gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
                >
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Non-Binary">Non-Binary</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="student-degree"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Degree Program
                </label>
                <input
                  id="student-degree"
                  type="text"
                  required
                  placeholder="BS Computer Science"
                  value={degreeProgram}
                  onChange={(e) => setDegreeProgram(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                />
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="member-org"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Organization
              </label>
              <select
                id="member-org"
                disabled={isEditing}
                value={organizationId}
                onChange={(e) => setOrganizationId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-900"
              >
                {organizations.map((org) => (
                  <option key={org.id} value={org.id}>
                    {org.code} — {org.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="member-batch"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Batch (Year of Membership)
              </label>
              <input
                id="member-batch"
                type="number"
                min={1970}
                max={2035}
                required
                value={batchYear}
                onChange={(e) => setBatchYear(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-900"
              />
            </div>

            <div>
              <label
                htmlFor="member-status"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Membership Status
              </label>
              <select
                id="member-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as MembershipStatus)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white capitalize focus:outline-none focus:ring-2 focus:ring-blue-900"
              >
                {MEMBERSHIP_STATUSES.map((s) => (
                  <option key={s} value={s} className="capitalize">
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="member-ay"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Academic Year
              </label>
              <select
                id="member-ay"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white font-mono focus:outline-none focus:ring-2 focus:ring-blue-900"
              >
                <option value="2024-2025">2024-2025</option>
                <option value="2023-2024">2023-2024</option>
                <option value="2022-2023">2022-2023</option>
                <option value="2025-2026">2025-2026</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="member-semester"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Semester
              </label>
              <select
                id="member-semester"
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
              <label
                htmlFor="member-role"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Semester Role
              </label>
              <select
                id="member-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="member-committee"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Committee (1 per sem)
              </label>
              <select
                id="member-committee"
                value={committee}
                onChange={(e) => setCommittee(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
              >
                {COMMITTEES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {!isEditing && (
              <div>
                <label
                  htmlFor="member-joined"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Joined Date
                </label>
                <input
                  id="member-joined"
                  type="date"
                  required
                  value={joinedDate}
                  onChange={(e) => setJoinedDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-900"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="member-effective"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Status Effective Date
              </label>
              <input
                id="member-effective"
                type="date"
                required
                value={statusEffectiveDate}
                onChange={(e) => setStatusEffectiveDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-900"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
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
              {submitting ? 'Saving...' : isEditing ? 'Update Member' : 'Save Member'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
