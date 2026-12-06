import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FeeRecord,
  MemberDirectoryRow,
  TermRecord,
  computeDaysLate,
  computeFeeBalance,
  deriveFeeStatus,
  generateActiveVsInactiveReport,
  generateAlumniAsOfDateReport,
  generateExecomReport,
  generateFinancialTotalsAsOfDateReport,
  generateHighestDebtReport,
  generateLatePaymentsReport,
  generateMemberUnpaidFeesReport,
  generateMembersFilterReport,
  generateOrgUnpaidFeesReport,
  generateRoleHistoryReport,
} from './org-reports';

const sampleDirectory: MemberDirectoryRow[] = [
  {
    membershipId: 1,
    studentId: 1,
    studentNumber: '2021-00142',
    firstName: 'Clarisse',
    lastName: 'Mendoza',
    email: 'cmmendoza@up.edu.ph',
    gender: 'Female',
    degreeProgram: 'BS Computer Science',
    organizationId: 1,
    organizationCode: 'UPLB-COSS',
    organizationName: 'UPLB Computer Science Society',
    batchYear: 2021,
    status: 'active',
    joinedDate: '2021-09-15',
    statusEffectiveDate: '2021-09-15',
    academicYear: '2024-2025',
    semester: '2nd Semester',
    role: 'President',
    isExecom: true,
    committee: 'Executive',
    termStatus: 'active',
  },
  {
    membershipId: 2,
    studentId: 2,
    studentNumber: '2021-00389',
    firstName: 'Marco',
    lastName: 'Reyes',
    email: 'mareyes@up.edu.ph',
    gender: 'Male',
    degreeProgram: 'BS Computer Science',
    organizationId: 1,
    organizationCode: 'UPLB-COSS',
    organizationName: 'UPLB Computer Science Society',
    batchYear: 2021,
    status: 'active',
    joinedDate: '2021-09-15',
    statusEffectiveDate: '2021-09-15',
    academicYear: '2024-2025',
    semester: '2nd Semester',
    role: 'Vice President',
    isExecom: true,
    committee: 'Executive',
    termStatus: 'active',
  },
  {
    membershipId: 12,
    studentId: 9,
    studentNumber: '2020-00412',
    firstName: 'Miguel',
    lastName: 'Torres',
    email: 'mbtorres@up.edu.ph',
    gender: 'Male',
    degreeProgram: 'BS Computer Science',
    organizationId: 1,
    organizationCode: 'UPLB-COSS',
    organizationName: 'UPLB Computer Science Society',
    batchYear: 2020,
    status: 'alumni',
    joinedDate: '2020-09-15',
    statusEffectiveDate: '2024-07-20',
    academicYear: '2023-2024',
    semester: '2nd Semester',
    role: 'President',
    isExecom: true,
    committee: 'Executive',
    termStatus: 'alumni',
  },
  {
    membershipId: 13,
    studentId: 10,
    studentNumber: '2020-00988',
    firstName: 'Bianca',
    lastName: 'Aquino',
    email: 'bmaquino@up.edu.ph',
    gender: 'Female',
    degreeProgram: 'BS Biology',
    organizationId: 1,
    organizationCode: 'UPLB-COSS',
    organizationName: 'UPLB Computer Science Society',
    batchYear: 2020,
    status: 'alumni',
    joinedDate: '2020-09-15',
    statusEffectiveDate: '2023-07-28',
    academicYear: '2022-2023',
    semester: '2nd Semester',
    role: 'Treasurer',
    isExecom: true,
    committee: 'Finance',
    termStatus: 'alumni',
  },
];

const sampleTerms: TermRecord[] = [
  {
    termId: 1,
    membershipId: 12,
    studentId: 9,
    studentNumber: '2020-00412',
    firstName: 'Miguel',
    lastName: 'Torres',
    degreeProgram: 'BS Computer Science',
    gender: 'Male',
    batchYear: 2020,
    organizationId: 1,
    organizationCode: 'UPLB-COSS',
    organizationName: 'UPLB Computer Science Society',
    academicYear: '2022-2023',
    semester: '2nd Semester',
    role: 'President',
    isExecom: true,
    committee: 'Executive',
    termStatus: 'active',
  },
  {
    termId: 2,
    membershipId: 12,
    studentId: 9,
    studentNumber: '2020-00412',
    firstName: 'Miguel',
    lastName: 'Torres',
    degreeProgram: 'BS Computer Science',
    gender: 'Male',
    batchYear: 2020,
    organizationId: 1,
    organizationCode: 'UPLB-COSS',
    organizationName: 'UPLB Computer Science Society',
    academicYear: '2023-2024',
    semester: '1st Semester',
    role: 'President',
    isExecom: true,
    committee: 'Executive',
    termStatus: 'active',
  },
  {
    termId: 3,
    membershipId: 7,
    studentId: 4,
    studentNumber: '2022-04115',
    firstName: 'Daniel',
    lastName: 'Bautista',
    degreeProgram: 'BS Computer Science',
    gender: 'Male',
    batchYear: 2022,
    organizationId: 1,
    organizationCode: 'UPLB-COSS',
    organizationName: 'UPLB Computer Science Society',
    academicYear: '2023-2024',
    semester: '1st Semester',
    role: 'Member',
    isExecom: false,
    committee: 'Events',
    termStatus: 'inactive',
  },
  {
    termId: 4,
    membershipId: 1,
    studentId: 1,
    studentNumber: '2021-00142',
    firstName: 'Clarisse',
    lastName: 'Mendoza',
    degreeProgram: 'BS Computer Science',
    gender: 'Female',
    batchYear: 2021,
    organizationId: 1,
    organizationCode: 'UPLB-COSS',
    organizationName: 'UPLB Computer Science Society',
    academicYear: '2024-2025',
    semester: '1st Semester',
    role: 'President',
    isExecom: true,
    committee: 'Executive',
    termStatus: 'active',
  },
  {
    termId: 5,
    membershipId: 2,
    studentId: 2,
    studentNumber: '2021-00389',
    firstName: 'Marco',
    lastName: 'Reyes',
    degreeProgram: 'BS Computer Science',
    gender: 'Male',
    batchYear: 2021,
    organizationId: 1,
    organizationCode: 'UPLB-COSS',
    organizationName: 'UPLB Computer Science Society',
    academicYear: '2024-2025',
    semester: '2nd Semester',
    role: 'Vice President',
    isExecom: true,
    committee: 'Executive',
    termStatus: 'active',
  },
  {
    termId: 6,
    membershipId: 1,
    studentId: 1,
    studentNumber: '2021-00142',
    firstName: 'Clarisse',
    lastName: 'Mendoza',
    degreeProgram: 'BS Computer Science',
    gender: 'Female',
    batchYear: 2021,
    organizationId: 1,
    organizationCode: 'UPLB-COSS',
    organizationName: 'UPLB Computer Science Society',
    academicYear: '2024-2025',
    semester: '2nd Semester',
    role: 'President',
    isExecom: true,
    committee: 'Executive',
    termStatus: 'active',
  },
  {
    termId: 7,
    membershipId: 7,
    studentId: 4,
    studentNumber: '2022-04115',
    firstName: 'Daniel',
    lastName: 'Bautista',
    degreeProgram: 'BS Computer Science',
    gender: 'Male',
    batchYear: 2022,
    organizationId: 1,
    organizationCode: 'UPLB-COSS',
    organizationName: 'UPLB Computer Science Society',
    academicYear: '2024-2025',
    semester: '2nd Semester',
    role: 'Member',
    isExecom: false,
    committee: 'Events',
    termStatus: 'inactive',
  },
];

const sampleFees: FeeRecord[] = [
  {
    feeId: 1,
    membershipId: 1,
    studentId: 1,
    studentNumber: '2021-00142',
    firstName: 'Clarisse',
    lastName: 'Mendoza',
    organizationId: 1,
    organizationCode: 'UPLB-COSS',
    organizationName: 'UPLB Computer Science Society',
    title: 'COSS Semester Due',
    feeType: 'Semester Due',
    academicYear: '2024-2025',
    semester: '2nd Semester',
    amount: 300,
    amountPaid: 300,
    issuedDate: '2025-01-20',
    dueDate: '2025-02-15',
    paidDate: '2025-02-10',
    status: 'paid',
  },
  {
    feeId: 2,
    membershipId: 2,
    studentId: 2,
    studentNumber: '2021-00389',
    firstName: 'Marco',
    lastName: 'Reyes',
    organizationId: 1,
    organizationCode: 'UPLB-COSS',
    organizationName: 'UPLB Computer Science Society',
    title: 'COSS Semester Due',
    feeType: 'Semester Due',
    academicYear: '2024-2025',
    semester: '2nd Semester',
    amount: 300,
    amountPaid: 0,
    issuedDate: '2025-01-20',
    dueDate: '2025-02-15',
    paidDate: null,
    status: 'unpaid',
  },
  {
    feeId: 3,
    membershipId: 3,
    studentId: 2,
    studentNumber: '2021-00389',
    firstName: 'Marco',
    lastName: 'Reyes',
    organizationId: 3,
    organizationCode: 'UP-VARS',
    organizationName: 'UP Varsitarian Athletic Guild',
    title: 'Varsity Uniform Fee',
    feeType: 'Event Assessment',
    academicYear: '2024-2025',
    semester: '2nd Semester',
    amount: 650,
    amountPaid: 200,
    issuedDate: '2025-01-25',
    dueDate: '2025-02-20',
    paidDate: '2025-02-25', // late!
    status: 'partial',
  },
  {
    feeId: 4,
    membershipId: 9,
    studentId: 6,
    studentNumber: '2023-05502',
    firstName: 'Gabriel',
    lastName: 'Santos',
    organizationId: 1,
    organizationCode: 'UPLB-COSS',
    organizationName: 'UPLB Computer Science Society',
    title: 'COSS Semester Due',
    feeType: 'Semester Due',
    academicYear: '2024-2025',
    semester: '2nd Semester',
    amount: 300,
    amountPaid: 0,
    issuedDate: '2025-01-20',
    dueDate: '2025-02-15',
    paidDate: null,
    status: 'unpaid',
  },
  {
    feeId: 5,
    membershipId: 9,
    studentId: 6,
    studentNumber: '2023-05502',
    firstName: 'Gabriel',
    lastName: 'Santos',
    organizationId: 1,
    organizationCode: 'UPLB-COSS',
    organizationName: 'UPLB Computer Science Society',
    title: 'GA Absence Fine',
    feeType: 'Penalty',
    academicYear: '2024-2025',
    semester: '2nd Semester',
    amount: 200,
    amountPaid: 0,
    issuedDate: '2025-02-01',
    dueDate: '2025-02-20',
    paidDate: null,
    status: 'unpaid',
  },
  {
    feeId: 6,
    membershipId: 7,
    studentId: 4,
    studentNumber: '2022-04115',
    firstName: 'Daniel',
    lastName: 'Bautista',
    organizationId: 1,
    organizationCode: 'UPLB-COSS',
    organizationName: 'UPLB Computer Science Society',
    title: 'Special Assessment',
    feeType: 'Event Assessment',
    academicYear: '2024-2025',
    semester: '2nd Semester',
    amount: 500,
    amountPaid: 0,
    issuedDate: '2025-02-05',
    dueDate: '2025-02-25',
    paidDate: null,
    status: 'unpaid',
  },
  {
    feeId: 7,
    membershipId: 10,
    studentId: 7,
    studentNumber: '2024-00871',
    firstName: 'Patricia',
    lastName: 'Cruz',
    organizationId: 1,
    organizationCode: 'UPLB-COSS',
    organizationName: 'UPLB Computer Science Society',
    title: 'COSS Semester Due',
    feeType: 'Semester Due',
    academicYear: '2024-2025',
    semester: '2nd Semester',
    amount: 300,
    amountPaid: 300,
    issuedDate: '2025-01-20',
    dueDate: '2025-02-15',
    paidDate: '2025-02-24', // 9 days late!
    status: 'paid',
  },
];

test('fee balance, status derivation, and late days calculation', () => {
  assert.equal(computeFeeBalance(300, 100), 200);
  assert.equal(computeFeeBalance(300, 350), 0);
  assert.equal(deriveFeeStatus(300, 0), 'unpaid');
  assert.equal(deriveFeeStatus(300, 150), 'partial');
  assert.equal(deriveFeeStatus(300, 300), 'paid');
  assert.equal(computeDaysLate('2025-02-15', '2025-02-10'), 0);
  assert.equal(computeDaysLate('2025-02-15', '2025-02-24'), 9);
  assert.equal(computeDaysLate('2025-02-15', null), 0);
});

test('Report 1: filters members by role, status, gender, degree program, batch, and committee', () => {
  const res = generateMembersFilterReport(sampleDirectory, {
    organizationId: 1,
    role: 'President',
    status: 'active',
    gender: 'Female',
    degreeProgram: 'BS Computer Science',
    batchYear: 2021,
    committee: 'Executive',
  });
  assert.equal(res.length, 1);
  assert.equal(res[0].firstName, 'Clarisse');
});

test('Report 2: lists members of an organization with unpaid fees for semester and AY', () => {
  const res = generateOrgUnpaidFeesReport(sampleFees, {
    organizationId: 1,
    academicYear: '2024-2025',
    semester: '2nd Semester',
  });
  assert.equal(res.length, 4);
  assert.equal(res[0].balance, 500);
});

test('Report 3: shows a member unpaid fees across all organizations (Member POV)', () => {
  const res = generateMemberUnpaidFeesReport(sampleFees, { studentId: 2 });
  assert.equal(res.organizationCount, 2);
  assert.equal(res.totalUnpaid, 750);
  assert.equal(res.items.length, 2);
});

test('Report 4: lists all executive committee members for a given academic year', () => {
  const res = generateExecomReport(sampleTerms, {
    organizationId: 1,
    academicYear: '2024-2025',
  });
  assert.equal(res.length, 3);
  assert.ok(res.every((t) => t.isExecom));
});

test('Report 5: lists all Presidents in reverse chronological order (current to past)', () => {
  const res = generateRoleHistoryReport(sampleTerms, {
    organizationId: 1,
    role: 'President',
  });
  assert.equal(res.length, 4);
  assert.equal(res[0].academicYear, '2024-2025');
  assert.equal(res[0].semester, '2nd Semester');
  assert.equal(res[1].academicYear, '2024-2025');
  assert.equal(res[1].semester, '1st Semester');
  assert.equal(res[2].academicYear, '2023-2024');
  assert.equal(res[3].academicYear, '2022-2023');
});

test('Report 6: finds all late payments for a given org, semester, and AY', () => {
  const res = generateLatePaymentsReport(sampleFees, {
    organizationId: 1,
    academicYear: '2024-2025',
    semester: '2nd Semester',
  });
  assert.equal(res.length, 1);
  assert.equal(res[0].firstName, 'Patricia');
  assert.equal(res[0].daysLate, 9);
});

test('Report 7: computes active vs inactive percentage for last n semesters and validates n', () => {
  const summary = generateActiveVsInactiveReport(sampleTerms, {
    organizationId: 1,
    n: 2,
  });
  assert.equal(summary.semestersEvaluated, 2);
  assert.equal(summary.totalActive, 3);
  assert.equal(summary.totalInactive, 1);
  assert.equal(summary.activePercentage, 75);
  assert.equal(summary.inactivePercentage, 25);

  assert.throws(
    () => generateActiveVsInactiveReport(sampleTerms, { organizationId: 1, n: 0 }),
    /positive integer/
  );
});

test('Report 8: filters alumni members of an organization as of a given date', () => {
  const mid2023 = generateAlumniAsOfDateReport(sampleDirectory, {
    organizationId: 1,
    asOfDate: '2023-12-31',
  });
  assert.equal(mid2023.length, 1);
  assert.equal(mid2023[0].firstName, 'Bianca');

  const late2024 = generateAlumniAsOfDateReport(sampleDirectory, {
    organizationId: 1,
    asOfDate: '2024-12-31',
  });
  assert.equal(late2024.length, 2);
});

test('Report 9: computes paid and unpaid totals as of a given date accurately', () => {
  // On 2025-02-12: feeId 1 (300) was paid on 2025-02-10; feeId 7 (300) was not yet paid (paid 2025-02-24);
  // feeId 2,4,5,6 were issued on or before 2025-02-05 and unpaid.
  const asOfFeb12 = generateFinancialTotalsAsOfDateReport(sampleFees, {
    organizationId: 1,
    asOfDate: '2025-02-12',
  });
  assert.equal(asOfFeb12.totalAssessed, 1900);
  assert.equal(asOfFeb12.totalPaid, 300);
  assert.equal(asOfFeb12.totalUnpaid, 1600);

  // On 2025-02-28: feeId 7 (300) is now paid too!
  const asOfFeb28 = generateFinancialTotalsAsOfDateReport(sampleFees, {
    organizationId: 1,
    asOfDate: '2025-02-28',
  });
  assert.equal(asOfFeb28.totalPaid, 600);
  assert.equal(asOfFeb28.totalUnpaid, 1300);
});

test('Report 10: returns member/s tied for the highest debt in a given semester', () => {
  // Gabriel Santos has 300 + 200 = 500 debt, Daniel Bautista has 500 debt -> tie!
  const res = generateHighestDebtReport(sampleFees, {
    organizationId: 1,
    semester: '2nd Semester',
    academicYear: '2024-2025',
  });
  assert.equal(res.maxDebt, 500);
  assert.equal(res.members.length, 2);
  assert.deepEqual(
    res.members.map((m) => m.lastName),
    ['Bautista', 'Santos']
  );
});
