import { useCallback, useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import {
  OrganizationDto,
  StudentDto,
  apiFetch,
  downloadCsv,
  formatCurrency,
} from '../lib/api';
import {
  ActiveVsInactiveSummary,
  FinancialAsOfDateReport,
  LatePaymentItem,
  MEMBERSHIP_STATUSES,
  MemberDebtSummary,
  MemberDirectoryRow,
  SEMESTERS,
  TermRecord,
  UnpaidFeeItem,
} from '../lib/org-reports';

interface ReportsViewProps {
  organizations: OrganizationDto[];
  students: StudentDto[];
}

const REPORT_DEFS = [
  {
    id: 1,
    title: '01. Members Multi-Attribute Roster',
    description:
      'View all members of an organization by role, status, gender, degree program, batch, and committee (one committee per org per semester).',
  },
  {
    id: 2,
    title: '02. Organization Unpaid Fees',
    description:
      'View members for a given organization with unpaid membership fees or dues for a given semester and academic year.',
  },
  {
    id: 3,
    title: '03. Member Unpaid Fees (Member POV)',
    description:
      'View a member’s unpaid membership fees or dues across all organizations they belong to.',
  },
  {
    id: 4,
    title: '04. Executive Committee Roster',
    description:
      'View all executive committee members of a given organization for a given academic year.',
  },
  {
    id: 5,
    title: '05. Role History (Reverse Chronological)',
    description:
      'View all Presidents (or any other role) of a given organization for every academic year from current to past.',
  },
  {
    id: 6,
    title: '06. Late Payments Audit',
    description:
      'View all late payments made by members of a given organization for a given semester and academic year.',
  },
  {
    id: 7,
    title: '07. Active vs. Inactive Ratio (Last n Semesters)',
    description:
      'View the percentage of active vs. inactive members of a given organization for the last n semesters.',
  },
  {
    id: 8,
    title: '08. Alumni Roster as of Date',
    description:
      'View all alumni members of a given organization as of a specified cutoff date.',
  },
  {
    id: 9,
    title: '09. Paid & Unpaid Fee Totals as of Date',
    description:
      'View the total amount of paid and unpaid fees or dues of a given organization as of a specified cutoff date.',
  },
  {
    id: 10,
    title: '10. Highest Debt Member(s) by Semester',
    description:
      'View the member or tied members with the highest unpaid debt of a given organization for a given semester.',
  },
] as const;

export function ReportsView({ organizations, students }: ReportsViewProps) {
  const [activeReport, setActiveReport] = useState<number>(1);
  const [organizationId, setOrganizationId] = useState<string>(
    organizations[0]?.id ? String(organizations[0].id) : '1'
  );
  const [studentId, setStudentId] = useState<string>(
    students[0]?.id ? String(students[0].id) : '2'
  );
  const [academicYear, setAcademicYear] = useState('2024-2025');
  const [semester, setSemester] = useState('2nd Semester');
  const [roleFilter, setRoleFilter] = useState('');
  const [roleHistoryTarget, setRoleHistoryTarget] = useState('President');
  const [statusFilter, setStatusFilter] = useState('');
  const [genderFilter, setGenderFilter] = useState('');
  const [degreeFilter, setDegreeFilter] = useState('');
  const [batchFilter, setBatchFilter] = useState('');
  const [committeeFilter, setCommitteeFilter] = useState('');
  const [nSemesters, setNSemesters] = useState('3');
  const [asOfDate, setAsOfDate] = useState('2025-02-28');
  const [r10AcademicYear, setR10AcademicYear] = useState('2024-2025');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [r1Data, setR1Data] = useState<MemberDirectoryRow[]>([]);
  const [r2Data, setR2Data] = useState<UnpaidFeeItem[]>([]);
  const [r3Data, setR3Data] = useState<{
    items: UnpaidFeeItem[];
    totalUnpaid: number;
    organizationCount: number;
  } | null>(null);
  const [r4Data, setR4Data] = useState<TermRecord[]>([]);
  const [r5Data, setR5Data] = useState<TermRecord[]>([]);
  const [r6Data, setR6Data] = useState<LatePaymentItem[]>([]);
  const [r7Data, setR7Data] = useState<ActiveVsInactiveSummary | null>(null);
  const [r8Data, setR8Data] = useState<MemberDirectoryRow[]>([]);
  const [r9Data, setR9Data] = useState<FinancialAsOfDateReport | null>(null);
  const [r10Data, setR10Data] = useState<{
    maxDebt: number;
    members: MemberDebtSummary[];
  } | null>(null);

  useEffect(() => {
    if (organizations.length > 0 && !organizationId) {
      setOrganizationId(String(organizations[0].id));
    }
  }, [organizations, organizationId]);

  useEffect(() => {
    if (students.length > 0 && !studentId) {
      setStudentId(String(students[0].id));
    }
  }, [students, studentId]);

  const runReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (activeReport === 1) {
        const params = new URLSearchParams();
        if (organizationId) params.set('organizationId', organizationId);
        if (academicYear) params.set('academicYear', academicYear);
        if (semester) params.set('semester', semester);
        if (roleFilter) params.set('role', roleFilter);
        if (statusFilter) params.set('status', statusFilter);
        if (genderFilter) params.set('gender', genderFilter);
        if (degreeFilter) params.set('degreeProgram', degreeFilter);
        if (batchFilter) params.set('batchYear', batchFilter);
        if (committeeFilter) params.set('committee', committeeFilter);
        const data = await apiFetch<MemberDirectoryRow[]>(
          `/api/reports/1?${params.toString()}`
        );
        setR1Data(data);
      } else if (activeReport === 2) {
        const params = new URLSearchParams({
          organizationId,
          semester,
          academicYear,
        });
        setR2Data(await apiFetch<UnpaidFeeItem[]>(`/api/reports/2?${params.toString()}`));
      } else if (activeReport === 3) {
        const params = new URLSearchParams({ studentId });
        setR3Data(
          await apiFetch<{
            items: UnpaidFeeItem[];
            totalUnpaid: number;
            organizationCount: number;
          }>(`/api/reports/3?${params.toString()}`)
        );
      } else if (activeReport === 4) {
        const params = new URLSearchParams({ organizationId, academicYear });
        setR4Data(await apiFetch<TermRecord[]>(`/api/reports/4?${params.toString()}`));
      } else if (activeReport === 5) {
        const params = new URLSearchParams({
          organizationId,
          role: roleHistoryTarget,
        });
        setR5Data(await apiFetch<TermRecord[]>(`/api/reports/5?${params.toString()}`));
      } else if (activeReport === 6) {
        const params = new URLSearchParams({
          organizationId,
          semester,
          academicYear,
        });
        setR6Data(
          await apiFetch<LatePaymentItem[]>(`/api/reports/6?${params.toString()}`)
        );
      } else if (activeReport === 7) {
        const nVal = Number(nSemesters);
        if (!Number.isInteger(nVal) || nVal < 1) {
          throw new Error('Please enter a positive integer (n ≥ 1) for semesters.');
        }
        const params = new URLSearchParams({
          organizationId,
          n: String(nVal),
        });
        setR7Data(
          await apiFetch<ActiveVsInactiveSummary>(
            `/api/reports/7?${params.toString()}`
          )
        );
      } else if (activeReport === 8) {
        const params = new URLSearchParams({ organizationId, asOfDate });
        setR8Data(
          await apiFetch<MemberDirectoryRow[]>(`/api/reports/8?${params.toString()}`)
        );
      } else if (activeReport === 9) {
        const params = new URLSearchParams({ organizationId, asOfDate });
        setR9Data(
          await apiFetch<FinancialAsOfDateReport>(
            `/api/reports/9?${params.toString()}`
          )
        );
      } else if (activeReport === 10) {
        const params = new URLSearchParams({ organizationId, semester });
        if (r10AcademicYear) params.set('academicYear', r10AcademicYear);
        setR10Data(
          await apiFetch<{ maxDebt: number; members: MemberDebtSummary[] }>(
            `/api/reports/10?${params.toString()}`
          )
        );
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to run report.');
    } finally {
      setLoading(false);
    }
  }, [
    activeReport,
    organizationId,
    studentId,
    academicYear,
    semester,
    roleFilter,
    roleHistoryTarget,
    statusFilter,
    genderFilter,
    degreeFilter,
    batchFilter,
    committeeFilter,
    nSemesters,
    asOfDate,
    r10AcademicYear,
  ]);

  useEffect(() => {
    runReport();
  }, [runReport]);

  const activeDef = REPORT_DEFS.find((r) => r.id === activeReport)!;

  const handleExportCsv = () => {
    if (activeReport === 1) {
      downloadCsv(
        'report-01-members.csv',
        ['Student Number', 'Name', 'Gender', 'Degree Program', 'Batch', 'Role', 'Committee', 'Status'],
        r1Data.map((r) => [
          r.studentNumber,
          `${r.lastName}, ${r.firstName}`,
          r.gender,
          r.degreeProgram,
          r.batchYear,
          r.role || '',
          r.committee || '',
          r.termStatus || r.status,
        ])
      );
    } else if (activeReport === 2) {
      downloadCsv(
        'report-02-org-unpaid-fees.csv',
        ['Student Number', 'Member', 'Fee Title', 'Due Date', 'Assessed', 'Paid', 'Balance'],
        r2Data.map((r) => [
          r.studentNumber,
          `${r.lastName}, ${r.firstName}`,
          r.title,
          r.dueDate,
          r.amount,
          r.amountPaid,
          r.balance,
        ])
      );
    } else if (activeReport === 3 && r3Data) {
      downloadCsv(
        'report-03-member-unpaid-fees.csv',
        ['Organization', 'Fee Title', 'Term', 'Due Date', 'Amount', 'Paid', 'Balance'],
        r3Data.items.map((r) => [
          r.organizationCode,
          r.title,
          `${r.academicYear} ${r.semester}`,
          r.dueDate,
          r.amount,
          r.amountPaid,
          r.balance,
        ])
      );
    } else if (activeReport === 4) {
      downloadCsv(
        'report-04-execom.csv',
        ['Academic Year', 'Semester', 'Role', 'Committee', 'Student Number', 'Name'],
        r4Data.map((r) => [
          r.academicYear,
          r.semester,
          r.role,
          r.committee,
          r.studentNumber,
          `${r.lastName}, ${r.firstName}`,
        ])
      );
    } else if (activeReport === 5) {
      downloadCsv(
        'report-05-role-history.csv',
        ['Academic Year', 'Semester', 'Role', 'Student Number', 'Name', 'Degree Program'],
        r5Data.map((r) => [
          r.academicYear,
          r.semester,
          r.role,
          r.studentNumber,
          `${r.lastName}, ${r.firstName}`,
          r.degreeProgram,
        ])
      );
    } else if (activeReport === 6) {
      downloadCsv(
        'report-06-late-payments.csv',
        ['Student Number', 'Member', 'Fee Title', 'Due Date', 'Paid Date', 'Days Late', 'Paid Amount'],
        r6Data.map((r) => [
          r.studentNumber,
          `${r.lastName}, ${r.firstName}`,
          r.title,
          r.dueDate,
          r.paidDate || '',
          r.daysLate,
          r.amountPaid,
        ])
      );
    } else if (activeReport === 7 && r7Data) {
      downloadCsv(
        'report-07-active-vs-inactive.csv',
        ['Academic Year', 'Semester', 'Active', 'Inactive', 'Active %', 'Inactive %'],
        r7Data.breakdown.map((b) => [
          b.academicYear,
          b.semester,
          b.activeCount,
          b.inactiveCount,
          `${b.activePercentage}%`,
          `${b.inactivePercentage}%`,
        ])
      );
    } else if (activeReport === 8) {
      downloadCsv(
        'report-08-alumni-as-of-date.csv',
        ['Student Number', 'Name', 'Degree Program', 'Batch', 'Alumni Effective Date'],
        r8Data.map((r) => [
          r.studentNumber,
          `${r.lastName}, ${r.firstName}`,
          r.degreeProgram,
          r.batchYear,
          r.statusEffectiveDate,
        ])
      );
    } else if (activeReport === 9 && r9Data) {
      downloadCsv(
        'report-09-financial-totals-as-of-date.csv',
        ['Issued Date', 'Member', 'Fee Title', 'Assessed', 'Paid as of Cutoff', 'Unpaid as of Cutoff'],
        r9Data.items.map((r) => [
          r.issuedDate,
          `${r.lastName}, ${r.firstName}`,
          r.title,
          r.amount,
          r.paidAsOfDate,
          r.unpaidAsOfDate,
        ])
      );
    } else if (activeReport === 10 && r10Data) {
      downloadCsv(
        'report-10-highest-debt.csv',
        ['Student Number', 'Member', 'Unpaid Fee Count', 'Total Debt'],
        r10Data.members.map((m) => [
          m.studentNumber,
          `${m.lastName}, ${m.firstName}`,
          m.unpaidFeeCount,
          m.totalDebt,
        ])
      );
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <aside
        aria-label="Report selection"
        className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-3 space-y-1"
      >
        <div className="px-3 py-2 border-b border-slate-100 mb-1">
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Standard Audit Reports (01–10)
          </h2>
        </div>
        {REPORT_DEFS.map((rep) => {
          const isSelected = rep.id === activeReport;
          return (
            <button
              key={rep.id}
              type="button"
              onClick={() => setActiveReport(rep.id)}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-xs transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-blue-900 text-white font-medium'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {rep.title}
            </button>
          );
        })}
      </aside>

      <div className="lg:col-span-8 space-y-5">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="space-y-1 max-w-xl">
              <h2 className="text-lg font-semibold text-slate-900 font-display">
                {activeDef.title}
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                {activeDef.description}
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          </div>

          {/* Dynamic Report Parameters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {activeReport !== 3 && (
              <div>
                <label htmlFor="rep-org" className="block text-xs font-medium text-slate-600 mb-1">
                  Organization
                </label>
                <select
                  id="rep-org"
                  value={organizationId}
                  onChange={(e) => setOrganizationId(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
                >
                  {organizations.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.code} — {o.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {activeReport === 3 && (
              <div className="sm:col-span-2">
                <label htmlFor="rep-student" className="block text-xs font-medium text-slate-600 mb-1">
                  Student (Member&apos;s POV)
                </label>
                <select
                  id="rep-student"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.studentNumber} — {s.lastName}, {s.firstName} ({s.degreeProgram})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {(activeReport === 1 || activeReport === 2 || activeReport === 4 || activeReport === 6) && (
              <div>
                <label htmlFor="rep-ay" className="block text-xs font-medium text-slate-600 mb-1">
                  Academic Year
                </label>
                <select
                  id="rep-ay"
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white font-mono focus:outline-none focus:ring-2 focus:ring-blue-900"
                >
                  {activeReport === 1 && <option value="">All Academic Years</option>}
                  <option value="2024-2025">2024-2025</option>
                  <option value="2023-2024">2023-2024</option>
                  <option value="2022-2023">2022-2023</option>
                </select>
              </div>
            )}

            {(activeReport === 1 || activeReport === 2 || activeReport === 6 || activeReport === 10) && (
              <div>
                <label htmlFor="rep-sem" className="block text-xs font-medium text-slate-600 mb-1">
                  Semester
                </label>
                <select
                  id="rep-sem"
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
                >
                  {activeReport === 1 && <option value="">All Semesters</option>}
                  {SEMESTERS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {activeReport === 1 && (
              <>
                <div>
                  <label htmlFor="rep1-role" className="block text-xs font-medium text-slate-600 mb-1">
                    Role
                  </label>
                  <select
                    id="rep1-role"
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
                  >
                    <option value="">All Roles</option>
                    <option value="President">President</option>
                    <option value="Vice President">Vice President</option>
                    <option value="Secretary">Secretary</option>
                    <option value="Treasurer">Treasurer</option>
                    <option value="Auditor">Auditor</option>
                    <option value="Committee Head">Committee Head</option>
                    <option value="Team Captain">Team Captain</option>
                    <option value="Member">Member</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="rep1-status" className="block text-xs font-medium text-slate-600 mb-1">
                    Status
                  </label>
                  <select
                    id="rep1-status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white capitalize focus:outline-none focus:ring-2 focus:ring-blue-900"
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
                  <label htmlFor="rep1-gender" className="block text-xs font-medium text-slate-600 mb-1">
                    Gender
                  </label>
                  <select
                    id="rep1-gender"
                    value={genderFilter}
                    onChange={(e) => setGenderFilter(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
                  >
                    <option value="">All Genders</option>
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Non-Binary">Non-Binary</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="rep1-degree" className="block text-xs font-medium text-slate-600 mb-1">
                    Degree Program
                  </label>
                  <select
                    id="rep1-degree"
                    value={degreeFilter}
                    onChange={(e) => setDegreeFilter(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
                  >
                    <option value="">All Degree Programs</option>
                    <option value="BS Computer Science">BS Computer Science</option>
                    <option value="BS Statistics">BS Statistics</option>
                    <option value="BS Applied Mathematics">BS Applied Mathematics</option>
                    <option value="BS Biology">BS Biology</option>
                    <option value="BA Communication Arts">BA Communication Arts</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="rep1-batch" className="block text-xs font-medium text-slate-600 mb-1">
                    Batch Year
                  </label>
                  <input
                    id="rep1-batch"
                    type="number"
                    placeholder="e.g. 2024"
                    value={batchFilter}
                    onChange={(e) => setBatchFilter(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-900"
                  />
                </div>
                <div>
                  <label htmlFor="rep1-committee" className="block text-xs font-medium text-slate-600 mb-1">
                    Committee
                  </label>
                  <select
                    id="rep1-committee"
                    value={committeeFilter}
                    onChange={(e) => setCommitteeFilter(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
                  >
                    <option value="">All Committees</option>
                    <option value="Executive">Executive</option>
                    <option value="Finance">Finance</option>
                    <option value="Membership">Membership</option>
                    <option value="Academics">Academics</option>
                    <option value="Publicity">Publicity</option>
                    <option value="Events">Events</option>
                    <option value="Logistics">Logistics</option>
                  </select>
                </div>
              </>
            )}

            {activeReport === 5 && (
              <div>
                <label htmlFor="rep5-role" className="block text-xs font-medium text-slate-600 mb-1">
                  Target Role
                </label>
                <select
                  id="rep5-role"
                  value={roleHistoryTarget}
                  onChange={(e) => setRoleHistoryTarget(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
                >
                  <option value="President">President</option>
                  <option value="Vice President">Vice President</option>
                  <option value="Secretary">Secretary</option>
                  <option value="Treasurer">Treasurer</option>
                  <option value="Auditor">Auditor</option>
                  <option value="Committee Head">Committee Head</option>
                  <option value="Team Captain">Team Captain</option>
                  <option value="Member">Member</option>
                </select>
              </div>
            )}

            {activeReport === 7 && (
              <div>
                <label htmlFor="rep7-n" className="block text-xs font-medium text-slate-600 mb-1">
                  Last n Semesters (Positive Integer)
                </label>
                <input
                  id="rep7-n"
                  type="number"
                  min={1}
                  step={1}
                  value={nSemesters}
                  onChange={(e) => setNSemesters(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-900"
                />
              </div>
            )}

            {(activeReport === 8 || activeReport === 9) && (
              <div>
                <label htmlFor="rep-asof" className="block text-xs font-medium text-slate-600 mb-1">
                  As of Date
                </label>
                <input
                  id="rep-asof"
                  type="date"
                  value={asOfDate}
                  onChange={(e) => setAsOfDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-900"
                />
              </div>
            )}

            {activeReport === 10 && (
              <div>
                <label htmlFor="rep10-ay" className="block text-xs font-medium text-slate-600 mb-1">
                  Academic Year (Optional)
                </label>
                <select
                  id="rep10-ay"
                  value={r10AcademicYear}
                  onChange={(e) => setR10AcademicYear(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white font-mono focus:outline-none focus:ring-2 focus:ring-blue-900"
                >
                  <option value="">All Academic Years</option>
                  <option value="2024-2025">2024-2025</option>
                  <option value="2023-2024">2023-2024</option>
                </select>
              </div>
            )}
          </div>
        </div>

        {error && (
          <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
            Generating report...
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            {/* Report 1 Output */}
            {activeReport === 1 && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                      <th className="py-3 px-4">Student No.</th>
                      <th className="py-3 px-4">Name</th>
                      <th className="py-3 px-4">Gender · Degree</th>
                      <th className="py-3 px-4">Batch</th>
                      <th className="py-3 px-4">Role · Committee</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {r1Data.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-500">
                          No members match these report filters.
                        </td>
                      </tr>
                    ) : (
                      r1Data.map((r) => (
                        <tr key={`${r.membershipId}-${r.academicYear}-${r.semester}`}>
                          <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700">
                            {r.studentNumber}
                          </td>
                          <td className="py-2.5 px-4 font-medium text-slate-900">
                            {r.lastName}, {r.firstName}
                          </td>
                          <td className="py-2.5 px-4 text-slate-600">
                            {r.gender} · {r.degreeProgram}
                          </td>
                          <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700">
                            {r.batchYear}
                          </td>
                          <td className="py-2.5 px-4 text-slate-800">
                            {r.role || 'Member'} · {r.committee || 'Unassigned'}
                          </td>
                          <td className="py-2.5 px-4 capitalize font-medium text-slate-700">
                            {r.termStatus || r.status}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Report 2 Output */}
            {activeReport === 2 && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                      <th className="py-3 px-4">Student No.</th>
                      <th className="py-3 px-4">Member</th>
                      <th className="py-3 px-4">Fee Title</th>
                      <th className="py-3 px-4">Due Date</th>
                      <th className="py-3 px-4 text-right">Assessed</th>
                      <th className="py-3 px-4 text-right">Unpaid Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {r2Data.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-500">
                          No unpaid fees found for this organization and semester.
                        </td>
                      </tr>
                    ) : (
                      r2Data.map((r) => (
                        <tr key={r.feeId}>
                          <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700">
                            {r.studentNumber}
                          </td>
                          <td className="py-2.5 px-4 font-medium text-slate-900">
                            {r.lastName}, {r.firstName}
                          </td>
                          <td className="py-2.5 px-4 text-slate-700">{r.title}</td>
                          <td className="py-2.5 px-4 font-mono tabular-nums text-slate-600">
                            {r.dueDate}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                            {formatCurrency(r.amount)}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-red-700">
                            {formatCurrency(r.balance)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Report 3 Output */}
            {activeReport === 3 && r3Data && (
              <div>
                <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs">
                  <span>
                    Unpaid across{' '}
                    <strong className="font-mono tabular-nums text-slate-900">
                      {r3Data.organizationCount}
                    </strong>{' '}
                    organization(s)
                  </span>
                  <span>
                    Total Member Balance:{' '}
                    <strong className="font-mono tabular-nums text-red-700 text-sm">
                      {formatCurrency(r3Data.totalUnpaid)}
                    </strong>
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                        <th className="py-3 px-4">Organization</th>
                        <th className="py-3 px-4">Fee Title</th>
                        <th className="py-3 px-4">Term</th>
                        <th className="py-3 px-4">Due Date</th>
                        <th className="py-3 px-4 text-right">Balance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {r3Data.items.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-slate-500">
                            This member has no unpaid fees across any organization.
                          </td>
                        </tr>
                      ) : (
                        r3Data.items.map((r) => (
                          <tr key={r.feeId}>
                            <td className="py-2.5 px-4 font-medium text-slate-900">
                              {r.organizationCode} · {r.organizationName}
                            </td>
                            <td className="py-2.5 px-4 text-slate-700">{r.title}</td>
                            <td className="py-2.5 px-4 text-slate-600">
                              {r.academicYear} {r.semester}
                            </td>
                            <td className="py-2.5 px-4 font-mono tabular-nums text-slate-600">
                              {r.dueDate}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-red-700">
                              {formatCurrency(r.balance)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Report 4 Output */}
            {activeReport === 4 && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                      <th className="py-3 px-4">Semester</th>
                      <th className="py-3 px-4">Executive Role</th>
                      <th className="py-3 px-4">Committee</th>
                      <th className="py-3 px-4">Student No.</th>
                      <th className="py-3 px-4">Officer Name</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {r4Data.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-500">
                          No executive committee records for this academic year.
                        </td>
                      </tr>
                    ) : (
                      r4Data.map((r) => (
                        <tr key={r.termId}>
                          <td className="py-2.5 px-4 text-slate-700">{r.semester}</td>
                          <td className="py-2.5 px-4 font-semibold text-blue-900">{r.role}</td>
                          <td className="py-2.5 px-4 text-slate-600">{r.committee}</td>
                          <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700">
                            {r.studentNumber}
                          </td>
                          <td className="py-2.5 px-4 font-medium text-slate-900">
                            {r.lastName}, {r.firstName}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Report 5 Output */}
            {activeReport === 5 && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                      <th className="py-3 px-4">Academic Year</th>
                      <th className="py-3 px-4">Semester</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4">Student No.</th>
                      <th className="py-3 px-4">Holder Name</th>
                      <th className="py-3 px-4">Degree Program</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {r5Data.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-500">
                          No historical records found for role &ldquo;{roleHistoryTarget}&rdquo;.
                        </td>
                      </tr>
                    ) : (
                      r5Data.map((r) => (
                        <tr key={r.termId}>
                          <td className="py-2.5 px-4 font-mono tabular-nums font-medium text-slate-900">
                            {r.academicYear}
                          </td>
                          <td className="py-2.5 px-4 text-slate-700">{r.semester}</td>
                          <td className="py-2.5 px-4 font-medium text-blue-900">{r.role}</td>
                          <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700">
                            {r.studentNumber}
                          </td>
                          <td className="py-2.5 px-4 font-medium text-slate-900">
                            {r.lastName}, {r.firstName}
                          </td>
                          <td className="py-2.5 px-4 text-slate-600">{r.degreeProgram}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Report 6 Output */}
            {activeReport === 6 && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                      <th className="py-3 px-4">Student No.</th>
                      <th className="py-3 px-4">Member</th>
                      <th className="py-3 px-4">Fee Title</th>
                      <th className="py-3 px-4">Due Date</th>
                      <th className="py-3 px-4">Paid Date</th>
                      <th className="py-3 px-4 text-right">Days Late</th>
                      <th className="py-3 px-4 text-right">Amount Paid</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {r6Data.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-500">
                          No late payments recorded for this semester.
                        </td>
                      </tr>
                    ) : (
                      r6Data.map((r) => (
                        <tr key={r.feeId}>
                          <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700">
                            {r.studentNumber}
                          </td>
                          <td className="py-2.5 px-4 font-medium text-slate-900">
                            {r.lastName}, {r.firstName}
                          </td>
                          <td className="py-2.5 px-4 text-slate-700">{r.title}</td>
                          <td className="py-2.5 px-4 font-mono tabular-nums text-slate-600">
                            {r.dueDate}
                          </td>
                          <td className="py-2.5 px-4 font-mono tabular-nums text-slate-900">
                            {r.paidDate}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-amber-700">
                            {r.daysLate}d
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                            {formatCurrency(r.amountPaid)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Report 7 Output */}
            {activeReport === 7 && r7Data && (
              <div>
                <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                  <div>
                    <span className="text-slate-500">Semesters Evaluated</span>
                    <p className="font-mono tabular-nums text-base font-bold text-slate-900 mt-0.5">
                      {r7Data.semestersEvaluated}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Active Ratio</span>
                    <p className="font-mono tabular-nums text-base font-bold text-emerald-700 mt-0.5">
                      {r7Data.activePercentage}% ({r7Data.totalActive})
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Inactive Ratio</span>
                    <p className="font-mono tabular-nums text-base font-bold text-amber-700 mt-0.5">
                      {r7Data.inactivePercentage}% ({r7Data.totalInactive})
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Active + Inactive Sample</span>
                    <p className="font-mono tabular-nums text-base font-bold text-slate-900 mt-0.5">
                      {r7Data.totalActive + r7Data.totalInactive}
                    </p>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                        <th className="py-3 px-4">Academic Year</th>
                        <th className="py-3 px-4">Semester</th>
                        <th className="py-3 px-4 text-right">Active</th>
                        <th className="py-3 px-4 text-right">Inactive</th>
                        <th className="py-3 px-4 text-right">Active %</th>
                        <th className="py-3 px-4 text-right">Inactive %</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {r7Data.breakdown.map((b) => (
                        <tr key={`${b.academicYear}-${b.semester}`}>
                          <td className="py-2.5 px-4 font-mono tabular-nums font-medium text-slate-900">
                            {b.academicYear}
                          </td>
                          <td className="py-2.5 px-4 text-slate-700">{b.semester}</td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-700 font-medium">
                            {b.activeCount}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums text-amber-700 font-medium">
                            {b.inactiveCount}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                            {b.activePercentage}%
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                            {b.inactivePercentage}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Report 8 Output */}
            {activeReport === 8 && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                      <th className="py-3 px-4">Student No.</th>
                      <th className="py-3 px-4">Alumni Member</th>
                      <th className="py-3 px-4">Degree Program</th>
                      <th className="py-3 px-4">Batch</th>
                      <th className="py-3 px-4">Alumni Effective Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {r8Data.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-500">
                          No alumni members recorded on or before {asOfDate}.
                        </td>
                      </tr>
                    ) : (
                      r8Data.map((r) => (
                        <tr key={r.membershipId}>
                          <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700">
                            {r.studentNumber}
                          </td>
                          <td className="py-2.5 px-4 font-medium text-slate-900">
                            {r.lastName}, {r.firstName}
                          </td>
                          <td className="py-2.5 px-4 text-slate-600">{r.degreeProgram}</td>
                          <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700">
                            {r.batchYear}
                          </td>
                          <td className="py-2.5 px-4 font-mono tabular-nums text-blue-900 font-medium">
                            {r.statusEffectiveDate}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Report 9 Output */}
            {activeReport === 9 && r9Data && (
              <div>
                <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                  <div>
                    <span className="text-slate-500">Assessed as of {r9Data.asOfDate}</span>
                    <p className="font-mono tabular-nums text-base font-bold text-slate-900 mt-0.5">
                      {formatCurrency(r9Data.totalAssessed)}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Total Paid</span>
                    <p className="font-mono tabular-nums text-base font-bold text-emerald-700 mt-0.5">
                      {formatCurrency(r9Data.totalPaid)}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Total Unpaid</span>
                    <p className="font-mono tabular-nums text-base font-bold text-red-700 mt-0.5">
                      {formatCurrency(r9Data.totalUnpaid)}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Collection Rate</span>
                    <p className="font-mono tabular-nums text-base font-bold text-slate-900 mt-0.5">
                      {r9Data.collectionRate}%
                    </p>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                        <th className="py-3 px-4">Issued Date</th>
                        <th className="py-3 px-4">Member</th>
                        <th className="py-3 px-4">Fee Title</th>
                        <th className="py-3 px-4 text-right">Assessed</th>
                        <th className="py-3 px-4 text-right">Paid (Cutoff)</th>
                        <th className="py-3 px-4 text-right">Unpaid (Cutoff)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {r9Data.items.map((item) => (
                        <tr key={item.feeId}>
                          <td className="py-2.5 px-4 font-mono tabular-nums text-slate-600">
                            {item.issuedDate}
                          </td>
                          <td className="py-2.5 px-4 font-medium text-slate-900">
                            {item.lastName}, {item.firstName}
                          </td>
                          <td className="py-2.5 px-4 text-slate-700">{item.title}</td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                            {formatCurrency(item.amount)}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-700">
                            {formatCurrency(item.paidAsOfDate)}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums text-red-700 font-medium">
                            {formatCurrency(item.unpaidAsOfDate)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Report 10 Output */}
            {activeReport === 10 && r10Data && (
              <div>
                <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs">
                  <span>
                    Members tied at highest semester debt:{' '}
                    <strong className="font-mono tabular-nums text-slate-900">
                      {r10Data.members.length}
                    </strong>
                  </span>
                  <span>
                    Highest Semester Debt:{' '}
                    <strong className="font-mono tabular-nums text-red-700 text-sm">
                      {formatCurrency(r10Data.maxDebt)}
                    </strong>
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                        <th className="py-3 px-4">Student No.</th>
                        <th className="py-3 px-4">Member Name</th>
                        <th className="py-3 px-4 text-right">Unpaid Items</th>
                        <th className="py-3 px-4">Breakdown</th>
                        <th className="py-3 px-4 text-right">Total Debt</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {r10Data.members.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-slate-500">
                            No unpaid debt recorded for this semester.
                          </td>
                        </tr>
                      ) : (
                        r10Data.members.map((m) => (
                          <tr key={m.studentId}>
                            <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700">
                              {m.studentNumber}
                            </td>
                            <td className="py-2.5 px-4 font-medium text-slate-900">
                              {m.lastName}, {m.firstName}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                              {m.unpaidFeeCount}
                            </td>
                            <td className="py-2.5 px-4 text-slate-600">
                              {m.fees
                                .map((f) => `${f.title} (${formatCurrency(f.balance)})`)
                                .join(' · ')}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono tabular-nums font-bold text-red-700">
                              {formatCurrency(m.totalDebt)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
