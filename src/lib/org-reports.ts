export type MembershipStatus =
  | 'active'
  | 'inactive'
  | 'expelled'
  | 'suspended'
  | 'alumni';

export type SemesterName = '1st Semester' | '2nd Semester' | 'Midyear';

export type FeeStatus = 'unpaid' | 'partial' | 'paid';

export const MEMBERSHIP_STATUSES: readonly MembershipStatus[] = [
  'active',
  'inactive',
  'expelled',
  'suspended',
  'alumni',
];

export const SEMESTERS: readonly SemesterName[] = [
  '1st Semester',
  '2nd Semester',
  'Midyear',
];

export const EXECOM_ROLES = new Set([
  'President',
  'Vice President',
  'Secretary',
  'Treasurer',
  'Auditor',
  'Committee Head',
  'Team Captain',
]);

export interface MemberDirectoryRow {
  membershipId: number;
  studentId: number;
  studentNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  gender: string;
  degreeProgram: string;
  organizationId: number;
  organizationCode: string;
  organizationName: string;
  batchYear: number;
  status: MembershipStatus;
  joinedDate: string;
  statusEffectiveDate: string;
  academicYear?: string;
  semester?: SemesterName;
  role?: string;
  isExecom?: boolean;
  committee?: string;
  termStatus?: MembershipStatus;
}

export interface TermRecord {
  termId: number;
  membershipId: number;
  studentId: number;
  studentNumber: string;
  firstName: string;
  lastName: string;
  degreeProgram: string;
  gender: string;
  batchYear: number;
  organizationId: number;
  organizationCode: string;
  organizationName: string;
  academicYear: string;
  semester: SemesterName;
  role: string;
  isExecom: boolean;
  committee: string;
  termStatus: MembershipStatus;
}

export interface FeeRecord {
  feeId: number;
  membershipId: number;
  studentId: number;
  studentNumber: string;
  firstName: string;
  lastName: string;
  organizationId: number;
  organizationCode: string;
  organizationName: string;
  title: string;
  feeType: string;
  academicYear: string;
  semester: SemesterName;
  amount: number;
  amountPaid: number;
  issuedDate: string;
  dueDate: string;
  paidDate: string | null;
  status: FeeStatus;
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function computeFeeBalance(amount: number, amountPaid: number): number {
  return roundCurrency(Math.max(0, amount - amountPaid));
}

export function deriveFeeStatus(amount: number, amountPaid: number): FeeStatus {
  if (amountPaid <= 0) return 'unpaid';
  if (amountPaid + 0.001 >= amount) return 'paid';
  return 'partial';
}

export function isExecomRole(role: string): boolean {
  return EXECOM_ROLES.has(role.trim());
}

export function getSemesterRank(semester: string): number {
  if (semester === '1st Semester') return 1;
  if (semester === '2nd Semester') return 2;
  if (semester === 'Midyear') return 3;
  return 0;
}

export function parseAcademicYearStart(academicYear: string): number {
  const match = /^(\d{4})/.exec(academicYear.trim());
  return match ? Number(match[1]) : 0;
}

export function compareTermChronological(
  a: { academicYear: string; semester: string },
  b: { academicYear: string; semester: string }
): number {
  const yearDiff =
    parseAcademicYearStart(a.academicYear) -
    parseAcademicYearStart(b.academicYear);
  if (yearDiff !== 0) return yearDiff;
  return getSemesterRank(a.semester) - getSemesterRank(b.semester);
}

export function compareTermReverseChronological(
  a: { academicYear: string; semester: string },
  b: { academicYear: string; semester: string }
): number {
  return compareTermChronological(b, a);
}

export function computeDaysLate(
  dueDate: string,
  paidDate: string | null
): number {
  if (!paidDate) return 0;
  const dueMs = Date.parse(`${dueDate}T00:00:00Z`);
  const paidMs = Date.parse(`${paidDate}T00:00:00Z`);
  if (Number.isNaN(dueMs) || Number.isNaN(paidMs) || paidMs <= dueMs) {
    return 0;
  }
  return Math.round((paidMs - dueMs) / (1000 * 60 * 60 * 24));
}

export interface MembersFilterParams {
  organizationId?: number;
  academicYear?: string;
  semester?: string;
  role?: string;
  status?: string;
  gender?: string;
  degreeProgram?: string;
  batchYear?: number;
  committee?: string;
  search?: string;
}

/** Report 1: View all members of the organization by role, status, gender, degree program, batch, and committee. */
export function generateMembersFilterReport(
  rows: MemberDirectoryRow[],
  filters: MembersFilterParams
): MemberDirectoryRow[] {
  const searchLower = filters.search?.trim().toLowerCase() ?? '';
  return rows
    .filter((row) => {
      if (
        filters.organizationId &&
        row.organizationId !== filters.organizationId
      ) {
        return false;
      }
      if (filters.academicYear && row.academicYear !== filters.academicYear) {
        return false;
      }
      if (filters.semester && row.semester !== filters.semester) {
        return false;
      }
      if (filters.role && row.role !== filters.role) {
        return false;
      }
      const effectiveStatus = row.termStatus ?? row.status;
      if (filters.status && effectiveStatus !== filters.status) {
        return false;
      }
      if (filters.gender && row.gender !== filters.gender) {
        return false;
      }
      if (
        filters.degreeProgram &&
        row.degreeProgram !== filters.degreeProgram
      ) {
        return false;
      }
      if (filters.batchYear && row.batchYear !== filters.batchYear) {
        return false;
      }
      if (filters.committee && row.committee !== filters.committee) {
        return false;
      }
      if (searchLower) {
        const fullName = `${row.firstName} ${row.lastName}`.toLowerCase();
        const matches =
          fullName.includes(searchLower) ||
          row.studentNumber.toLowerCase().includes(searchLower) ||
          row.email.toLowerCase().includes(searchLower) ||
          row.degreeProgram.toLowerCase().includes(searchLower);
        if (!matches) return false;
      }
      return true;
    })
    .sort((a, b) =>
      `${a.lastName} ${a.firstName}`.localeCompare(
        `${b.lastName} ${b.firstName}`
      )
    );
}

export interface UnpaidFeeItem extends FeeRecord {
  balance: number;
}

/** Report 2: View members for a given organization with unpaid membership fees or dues for a given semester and academic year. */
export function generateOrgUnpaidFeesReport(
  fees: FeeRecord[],
  params: { organizationId: number; semester: string; academicYear: string }
): UnpaidFeeItem[] {
  return fees
    .filter(
      (f) =>
        f.organizationId === params.organizationId &&
        f.semester === params.semester &&
        f.academicYear === params.academicYear &&
        computeFeeBalance(f.amount, f.amountPaid) > 0
    )
    .map((f) => ({
      ...f,
      balance: computeFeeBalance(f.amount, f.amountPaid),
    }))
    .sort((a, b) => b.balance - a.balance || a.lastName.localeCompare(b.lastName));
}

/** Report 3: View a member's unpaid membership fees or dues for all their organizations (Member's POV). */
export function generateMemberUnpaidFeesReport(
  fees: FeeRecord[],
  params: { studentId: number }
): { items: UnpaidFeeItem[]; totalUnpaid: number; organizationCount: number } {
  const items = fees
    .filter(
      (f) =>
        f.studentId === params.studentId &&
        computeFeeBalance(f.amount, f.amountPaid) > 0
    )
    .map((f) => ({
      ...f,
      balance: computeFeeBalance(f.amount, f.amountPaid),
    }))
    .sort(
      (a, b) =>
        compareTermReverseChronological(a, b) ||
        a.organizationName.localeCompare(b.organizationName)
    );

  const totalUnpaid = roundCurrency(
    items.reduce((sum, item) => sum + item.balance, 0)
  );
  const organizationCount = new Set(items.map((i) => i.organizationId)).size;

  return { items, totalUnpaid, organizationCount };
}

/** Report 4: View all executive committee members of a given organization for a given academic year. */
export function generateExecomReport(
  terms: TermRecord[],
  params: { organizationId: number; academicYear: string }
): TermRecord[] {
  const roleOrder: Record<string, number> = {
    President: 1,
    'Team Captain': 1,
    'Vice President': 2,
    Secretary: 3,
    Treasurer: 4,
    Auditor: 5,
    'Committee Head': 6,
  };

  return terms
    .filter(
      (t) =>
        t.organizationId === params.organizationId &&
        t.academicYear === params.academicYear &&
        t.isExecom
    )
    .sort((a, b) => {
      const semCmp = getSemesterRank(a.semester) - getSemesterRank(b.semester);
      if (semCmp !== 0) return semCmp;
      const rA = roleOrder[a.role] ?? 99;
      const rB = roleOrder[b.role] ?? 99;
      if (rA !== rB) return rA - rB;
      return a.lastName.localeCompare(b.lastName);
    });
}

/** Report 5: View all Presidents (or any other role) of a given organization for every academic year in reverse chronological order. */
export function generateRoleHistoryReport(
  terms: TermRecord[],
  params: { organizationId: number; role: string }
): TermRecord[] {
  const targetRole = params.role.trim().toLowerCase();
  return terms
    .filter(
      (t) =>
        t.organizationId === params.organizationId &&
        t.role.trim().toLowerCase() === targetRole
    )
    .sort(
      (a, b) =>
        compareTermReverseChronological(a, b) ||
        a.lastName.localeCompare(b.lastName)
    );
}

export interface LatePaymentItem extends FeeRecord {
  daysLate: number;
}

/** Report 6: View all late payments made by all members of a given organization for a given semester and academic year. */
export function generateLatePaymentsReport(
  fees: FeeRecord[],
  params: { organizationId: number; semester: string; academicYear: string }
): LatePaymentItem[] {
  return fees
    .filter(
      (f) =>
        f.organizationId === params.organizationId &&
        f.semester === params.semester &&
        f.academicYear === params.academicYear &&
        f.amountPaid > 0 &&
        computeDaysLate(f.dueDate, f.paidDate) > 0
    )
    .map((f) => ({
      ...f,
      daysLate: computeDaysLate(f.dueDate, f.paidDate),
    }))
    .sort((a, b) => b.daysLate - a.daysLate || a.lastName.localeCompare(b.lastName));
}

export interface SemesterActivityBreakdown {
  academicYear: string;
  semester: SemesterName;
  activeCount: number;
  inactiveCount: number;
  otherCount: number;
  totalMembers: number;
  activePercentage: number;
  inactivePercentage: number;
}

export interface ActiveVsInactiveSummary {
  n: number;
  semestersEvaluated: number;
  totalActive: number;
  totalInactive: number;
  activePercentage: number;
  inactivePercentage: number;
  breakdown: SemesterActivityBreakdown[];
}

/** Report 7: View the percentage of active vs inactive members of a given organization for the last n semesters (n is a positive integer). */
export function generateActiveVsInactiveReport(
  terms: TermRecord[],
  params: { organizationId: number; n: number }
): ActiveVsInactiveSummary {
  if (!Number.isInteger(params.n) || params.n < 1) {
    throw new Error('Parameter n must be a positive integer.');
  }

  const orgTerms = terms.filter(
    (t) => t.organizationId === params.organizationId
  );

  const termBuckets = new Map<
    string,
    { academicYear: string; semester: SemesterName; rows: TermRecord[] }
  >();

  for (const row of orgTerms) {
    const key = `${row.academicYear}::${row.semester}`;
    const existing = termBuckets.get(key);
    if (existing) {
      existing.rows.push(row);
    } else {
      termBuckets.set(key, {
        academicYear: row.academicYear,
        semester: row.semester,
        rows: [row],
      });
    }
  }

  const lastNBuckets = Array.from(termBuckets.values())
    .sort(compareTermReverseChronological)
    .slice(0, params.n);

  const breakdown: SemesterActivityBreakdown[] = lastNBuckets.map((bucket) => {
    let activeCount = 0;
    let inactiveCount = 0;
    let otherCount = 0;
    for (const r of bucket.rows) {
      if (r.termStatus === 'active') activeCount++;
      else if (r.termStatus === 'inactive') inactiveCount++;
      else otherCount++;
    }
    const activeInactiveTotal = activeCount + inactiveCount;
    const activePercentage =
      activeInactiveTotal > 0
        ? roundCurrency((activeCount / activeInactiveTotal) * 100)
        : 0;
    const inactivePercentage =
      activeInactiveTotal > 0
        ? roundCurrency((inactiveCount / activeInactiveTotal) * 100)
        : 0;

    return {
      academicYear: bucket.academicYear,
      semester: bucket.semester,
      activeCount,
      inactiveCount,
      otherCount,
      totalMembers: bucket.rows.length,
      activePercentage,
      inactivePercentage,
    };
  });

  const totalActive = breakdown.reduce((s, b) => s + b.activeCount, 0);
  const totalInactive = breakdown.reduce((s, b) => s + b.inactiveCount, 0);
  const combined = totalActive + totalInactive;

  return {
    n: params.n,
    semestersEvaluated: breakdown.length,
    totalActive,
    totalInactive,
    activePercentage:
      combined > 0 ? roundCurrency((totalActive / combined) * 100) : 0,
    inactivePercentage:
      combined > 0 ? roundCurrency((totalInactive / combined) * 100) : 0,
    breakdown,
  };
}

/** Report 8: View all alumni members of a given organization as of a given date. */
export function generateAlumniAsOfDateReport(
  memberships: MemberDirectoryRow[],
  params: { organizationId: number; asOfDate: string }
): MemberDirectoryRow[] {
  return memberships
    .filter(
      (m) =>
        m.organizationId === params.organizationId &&
        m.status === 'alumni' &&
        m.statusEffectiveDate <= params.asOfDate
    )
    .sort((a, b) =>
      b.statusEffectiveDate.localeCompare(a.statusEffectiveDate) ||
      a.lastName.localeCompare(b.lastName)
    );
}

export interface FinancialAsOfDateReport {
  asOfDate: string;
  feeCount: number;
  totalAssessed: number;
  totalPaid: number;
  totalUnpaid: number;
  collectionRate: number;
  items: Array<
    FeeRecord & {
      paidAsOfDate: number;
      unpaidAsOfDate: number;
      statusAsOfDate: FeeStatus;
    }
  >;
}

/** Report 9: View the total amount of unpaid and paid fees or dues of a given organization as of a given date. */
export function generateFinancialTotalsAsOfDateReport(
  fees: FeeRecord[],
  params: { organizationId: number; asOfDate: string }
): FinancialAsOfDateReport {
  const relevant = fees
    .filter(
      (f) =>
        f.organizationId === params.organizationId &&
        f.issuedDate <= params.asOfDate
    )
    .map((f) => {
      const paidBeforeCutoff = f.paidDate !== null && f.paidDate <= params.asOfDate;
      const paidAsOfDate = paidBeforeCutoff ? roundCurrency(f.amountPaid) : 0;
      const unpaidAsOfDate = computeFeeBalance(f.amount, paidAsOfDate);
      const statusAsOfDate = deriveFeeStatus(f.amount, paidAsOfDate);
      return {
        ...f,
        paidAsOfDate,
        unpaidAsOfDate,
        statusAsOfDate,
      };
    })
    .sort((a, b) => b.issuedDate.localeCompare(a.issuedDate));

  const totalAssessed = roundCurrency(
    relevant.reduce((s, f) => s + f.amount, 0)
  );
  const totalPaid = roundCurrency(
    relevant.reduce((s, f) => s + f.paidAsOfDate, 0)
  );
  const totalUnpaid = roundCurrency(
    relevant.reduce((s, f) => s + f.unpaidAsOfDate, 0)
  );
  const collectionRate =
    totalAssessed > 0
      ? roundCurrency((totalPaid / totalAssessed) * 100)
      : 0;

  return {
    asOfDate: params.asOfDate,
    feeCount: relevant.length,
    totalAssessed,
    totalPaid,
    totalUnpaid,
    collectionRate,
    items: relevant,
  };
}

export interface MemberDebtSummary {
  studentId: number;
  studentNumber: string;
  firstName: string;
  lastName: string;
  membershipId: number;
  totalDebt: number;
  unpaidFeeCount: number;
  fees: UnpaidFeeItem[];
}

/** Report 10: View the member/s with the highest debt of a given organization for a given semester. */
export function generateHighestDebtReport(
  fees: FeeRecord[],
  params: { organizationId: number; semester: string; academicYear?: string }
): { maxDebt: number; members: MemberDebtSummary[] } {
  const matchingFees = fees.filter((f) => {
    if (f.organizationId !== params.organizationId) return false;
    if (f.semester !== params.semester) return false;
    if (params.academicYear && f.academicYear !== params.academicYear) {
      return false;
    }
    return computeFeeBalance(f.amount, f.amountPaid) > 0;
  });

  const byStudent = new Map<number, MemberDebtSummary>();
  for (const fee of matchingFees) {
    const balance = computeFeeBalance(fee.amount, fee.amountPaid);
    const existing = byStudent.get(fee.studentId);
    const item: UnpaidFeeItem = { ...fee, balance };
    if (existing) {
      existing.totalDebt = roundCurrency(existing.totalDebt + balance);
      existing.unpaidFeeCount += 1;
      existing.fees.push(item);
    } else {
      byStudent.set(fee.studentId, {
        studentId: fee.studentId,
        studentNumber: fee.studentNumber,
        firstName: fee.firstName,
        lastName: fee.lastName,
        membershipId: fee.membershipId,
        totalDebt: balance,
        unpaidFeeCount: 1,
        fees: [item],
      });
    }
  }

  const summaries = Array.from(byStudent.values());
  if (summaries.length === 0) {
    return { maxDebt: 0, members: [] };
  }

  const maxDebt = Math.max(...summaries.map((s) => s.totalDebt));
  const topMembers = summaries
    .filter((s) => Math.abs(s.totalDebt - maxDebt) < 0.001)
    .sort((a, b) => a.lastName.localeCompare(b.lastName));

  return { maxDebt: roundCurrency(maxDebt), members: topMembers };
}
