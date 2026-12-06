import { and, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  events,
  fees,
  membershipTerms,
  memberships,
  organizations,
  students,
} from './schema.ts';
import {
  FeeRecord,
  MemberDirectoryRow,
  MembershipStatus,
  SemesterName,
  TermRecord,
  deriveFeeStatus,
  isExecomRole,
} from '../lib/org-reports.ts';

function wrapDbError(action: string, error: unknown): never {
  console.error(`Database error (${action}):`, error);
  throw new Error(`Unable to ${action}. Please try again.`, { cause: error });
}

export async function getOrganizations() {
  try {
    return await db
      .select()
      .from(organizations)
      .orderBy(organizations.name);
  } catch (error) {
    wrapDbError('fetch organizations', error);
  }
}

export async function createOrganization(input: {
  code: string;
  name: string;
  category: string;
  description: string;
  foundedYear: number;
}) {
  try {
    const [created] = await db
      .insert(organizations)
      .values(input)
      .returning();
    return created;
  } catch (error) {
    wrapDbError('create organization', error);
  }
}

export async function getStudents() {
  try {
    return await db
      .select()
      .from(students)
      .orderBy(students.lastName, students.firstName);
  } catch (error) {
    wrapDbError('fetch students', error);
  }
}

export async function getAllMembershipsJoined(): Promise<MemberDirectoryRow[]> {
  try {
    const rows = await db
      .select({
        membershipId: memberships.id,
        studentId: students.id,
        studentNumber: students.studentNumber,
        firstName: students.firstName,
        lastName: students.lastName,
        email: students.email,
        gender: students.gender,
        degreeProgram: students.degreeProgram,
        organizationId: organizations.id,
        organizationCode: organizations.code,
        organizationName: organizations.name,
        batchYear: memberships.batchYear,
        status: memberships.status,
        joinedDate: memberships.joinedDate,
        statusEffectiveDate: memberships.statusEffectiveDate,
      })
      .from(memberships)
      .innerJoin(students, eq(memberships.studentId, students.id))
      .innerJoin(organizations, eq(memberships.organizationId, organizations.id));

    return rows.map((r) => ({
      ...r,
      status: r.status as MembershipStatus,
    }));
  } catch (error) {
    wrapDbError('fetch memberships', error);
  }
}

export async function getAllTermsJoined(): Promise<TermRecord[]> {
  try {
    const rows = await db
      .select({
        termId: membershipTerms.id,
        membershipId: memberships.id,
        studentId: students.id,
        studentNumber: students.studentNumber,
        firstName: students.firstName,
        lastName: students.lastName,
        degreeProgram: students.degreeProgram,
        gender: students.gender,
        batchYear: memberships.batchYear,
        organizationId: organizations.id,
        organizationCode: organizations.code,
        organizationName: organizations.name,
        academicYear: membershipTerms.academicYear,
        semester: membershipTerms.semester,
        role: membershipTerms.role,
        isExecom: membershipTerms.isExecom,
        committee: membershipTerms.committee,
        termStatus: membershipTerms.termStatus,
      })
      .from(membershipTerms)
      .innerJoin(memberships, eq(membershipTerms.membershipId, memberships.id))
      .innerJoin(students, eq(memberships.studentId, students.id))
      .innerJoin(organizations, eq(memberships.organizationId, organizations.id));

    return rows.map((r) => ({
      ...r,
      semester: r.semester as SemesterName,
      termStatus: r.termStatus as MembershipStatus,
    }));
  } catch (error) {
    wrapDbError('fetch membership terms', error);
  }
}

export async function getDirectoryRowsWithLatestOrSelectedTerm(params: {
  academicYear?: string;
  semester?: string;
}): Promise<MemberDirectoryRow[]> {
  const [baseMemberships, allTerms] = await Promise.all([
    getAllMembershipsJoined(),
    getAllTermsJoined(),
  ]);

  if (params.academicYear || params.semester) {
    const matchedTerms = allTerms.filter((t) => {
      if (params.academicYear && t.academicYear !== params.academicYear) {
        return false;
      }
      if (params.semester && t.semester !== params.semester) {
        return false;
      }
      return true;
    });

    return matchedTerms.map((t) => {
      const m = baseMemberships.find((bm) => bm.membershipId === t.membershipId)!;
      return {
        ...m,
        academicYear: t.academicYear,
        semester: t.semester,
        role: t.role,
        isExecom: t.isExecom,
        committee: t.committee,
        termStatus: t.termStatus,
      };
    });
  }

  return baseMemberships.map((m) => {
    const termsForMember = allTerms
      .filter((t) => t.membershipId === m.membershipId)
      .sort((a, b) => b.academicYear.localeCompare(a.academicYear));
    const latest = termsForMember[0];
    return {
      ...m,
      academicYear: latest?.academicYear,
      semester: latest?.semester,
      role: latest?.role ?? 'Member',
      isExecom: latest?.isExecom ?? false,
      committee: latest?.committee ?? 'Unassigned',
      termStatus: latest?.termStatus ?? m.status,
    };
  });
}

export async function addOrEnrollMember(input: {
  studentId?: number;
  studentNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  gender: string;
  degreeProgram: string;
  organizationId: number;
  batchYear: number;
  status: MembershipStatus;
  joinedDate: string;
  statusEffectiveDate: string;
  academicYear: string;
  semester: SemesterName;
  role: string;
  committee: string;
}) {
  try {
    let studentId = input.studentId;

    if (!studentId) {
      const existingByNum = await db
        .select()
        .from(students)
        .where(eq(students.studentNumber, input.studentNumber));

      if (existingByNum.length > 0) {
        studentId = existingByNum[0].id;
      } else {
        const [newStudent] = await db
          .insert(students)
          .values({
            studentNumber: input.studentNumber,
            firstName: input.firstName,
            lastName: input.lastName,
            email: input.email,
            gender: input.gender,
            degreeProgram: input.degreeProgram,
          })
          .returning();
        studentId = newStudent.id;
      }
    }

    const existingMembership = await db
      .select()
      .from(memberships)
      .where(
        and(
          eq(memberships.studentId, studentId),
          eq(memberships.organizationId, input.organizationId)
        )
      );

    let membershipId: number;
    if (existingMembership.length > 0) {
      membershipId = existingMembership[0].id;
      await db
        .update(memberships)
        .set({
          batchYear: input.batchYear,
          status: input.status,
          statusEffectiveDate: input.statusEffectiveDate,
        })
        .where(eq(memberships.id, membershipId));
    } else {
      const [createdMembership] = await db
        .insert(memberships)
        .values({
          studentId,
          organizationId: input.organizationId,
          batchYear: input.batchYear,
          status: input.status,
          joinedDate: input.joinedDate,
          statusEffectiveDate: input.statusEffectiveDate,
        })
        .returning();
      membershipId = createdMembership.id;
    }

    const isExecom = isExecomRole(input.role);
    await db
      .insert(membershipTerms)
      .values({
        membershipId,
        academicYear: input.academicYear,
        semester: input.semester,
        role: input.role,
        isExecom,
        committee: input.committee,
        termStatus: input.status,
      })
      .onConflictDoUpdate({
        target: [
          membershipTerms.membershipId,
          membershipTerms.academicYear,
          membershipTerms.semester,
        ],
        set: {
          role: input.role,
          isExecom,
          committee: input.committee,
          termStatus: input.status,
        },
      });

    return { studentId, membershipId };
  } catch (error) {
    wrapDbError('add or enroll member', error);
  }
}

export async function updateMembershipRecord(
  membershipId: number,
  input: {
    firstName: string;
    lastName: string;
    email: string;
    gender: string;
    degreeProgram: string;
    batchYear: number;
    status: MembershipStatus;
    statusEffectiveDate: string;
    academicYear: string;
    semester: SemesterName;
    role: string;
    committee: string;
  }
) {
  try {
    const [membership] = await db
      .select()
      .from(memberships)
      .where(eq(memberships.id, membershipId));

    if (!membership) {
      throw new Error('Membership not found.');
    }

    await db
      .update(students)
      .set({
        firstName: input.firstName,
        lastName: input.lastName,
        email: input.email,
        gender: input.gender,
        degreeProgram: input.degreeProgram,
      })
      .where(eq(students.id, membership.studentId));

    await db
      .update(memberships)
      .set({
        batchYear: input.batchYear,
        status: input.status,
        statusEffectiveDate: input.statusEffectiveDate,
      })
      .where(eq(memberships.id, membershipId));

    const isExecom = isExecomRole(input.role);
    await db
      .insert(membershipTerms)
      .values({
        membershipId,
        academicYear: input.academicYear,
        semester: input.semester,
        role: input.role,
        isExecom,
        committee: input.committee,
        termStatus: input.status,
      })
      .onConflictDoUpdate({
        target: [
          membershipTerms.membershipId,
          membershipTerms.academicYear,
          membershipTerms.semester,
        ],
        set: {
          role: input.role,
          isExecom,
          committee: input.committee,
          termStatus: input.status,
        },
      });

    return { ok: true };
  } catch (error) {
    wrapDbError('update membership record', error);
  }
}

export async function deleteMembershipRecord(membershipId: number) {
  try {
    await db.delete(memberships).where(eq(memberships.id, membershipId));
    return { ok: true };
  } catch (error) {
    wrapDbError('delete membership record', error);
  }
}

export async function getAllFeesJoined(): Promise<FeeRecord[]> {
  try {
    const rows = await db
      .select({
        feeId: fees.id,
        membershipId: fees.membershipId,
        studentId: students.id,
        studentNumber: students.studentNumber,
        firstName: students.firstName,
        lastName: students.lastName,
        organizationId: organizations.id,
        organizationCode: organizations.code,
        organizationName: organizations.name,
        title: fees.title,
        feeType: fees.feeType,
        academicYear: fees.academicYear,
        semester: fees.semester,
        amount: fees.amount,
        amountPaid: fees.amountPaid,
        issuedDate: fees.issuedDate,
        dueDate: fees.dueDate,
        paidDate: fees.paidDate,
        status: fees.status,
      })
      .from(fees)
      .innerJoin(memberships, eq(fees.membershipId, memberships.id))
      .innerJoin(students, eq(memberships.studentId, students.id))
      .innerJoin(organizations, eq(memberships.organizationId, organizations.id))
      .orderBy(desc(fees.issuedDate), desc(fees.id));

    return rows.map((r) => ({
      ...r,
      semester: r.semester as SemesterName,
      amount: Number(r.amount),
      amountPaid: Number(r.amountPaid),
      status: r.status as 'unpaid' | 'partial' | 'paid',
    }));
  } catch (error) {
    wrapDbError('fetch fees', error);
  }
}

export async function createFeeRecord(input: {
  membershipId: number;
  title: string;
  feeType: string;
  academicYear: string;
  semester: SemesterName;
  amount: number;
  amountPaid: number;
  issuedDate: string;
  dueDate: string;
  paidDate: string | null;
}) {
  try {
    const status = deriveFeeStatus(input.amount, input.amountPaid);
    const [created] = await db
      .insert(fees)
      .values({
        membershipId: input.membershipId,
        title: input.title,
        feeType: input.feeType,
        academicYear: input.academicYear,
        semester: input.semester,
        amount: input.amount.toFixed(2),
        amountPaid: input.amountPaid.toFixed(2),
        issuedDate: input.issuedDate,
        dueDate: input.dueDate,
        paidDate: input.amountPaid > 0 ? input.paidDate : null,
        status,
      })
      .returning();
    return created;
  } catch (error) {
    wrapDbError('create fee record', error);
  }
}

export async function recordFeePayment(
  feeId: number,
  input: { amountPaid: number; paidDate: string }
) {
  try {
    const [existing] = await db.select().from(fees).where(eq(fees.id, feeId));
    if (!existing) {
      throw new Error('Fee record not found.');
    }
    const amount = Number(existing.amount);
    const clampedPaid = Math.min(amount, Math.max(0, input.amountPaid));
    const status = deriveFeeStatus(amount, clampedPaid);

    const [updated] = await db
      .update(fees)
      .set({
        amountPaid: clampedPaid.toFixed(2),
        paidDate: clampedPaid > 0 ? input.paidDate : null,
        status,
      })
      .where(eq(fees.id, feeId))
      .returning();

    return updated;
  } catch (error) {
    wrapDbError('record fee payment', error);
  }
}

export async function deleteFeeRecord(feeId: number) {
  try {
    await db.delete(fees).where(eq(fees.id, feeId));
    return { ok: true };
  } catch (error) {
    wrapDbError('delete fee record', error);
  }
}

export async function getEventsJoined() {
  try {
    return await db
      .select({
        id: events.id,
        organizationId: events.organizationId,
        organizationCode: organizations.code,
        organizationName: organizations.name,
        title: events.title,
        eventDate: events.eventDate,
        venue: events.venue,
        academicYear: events.academicYear,
        semester: events.semester,
        budget: events.budget,
        status: events.status,
        description: events.description,
      })
      .from(events)
      .innerJoin(organizations, eq(events.organizationId, organizations.id))
      .orderBy(desc(events.eventDate));
  } catch (error) {
    wrapDbError('fetch events', error);
  }
}

export async function createEventRecord(input: {
  organizationId: number;
  title: string;
  eventDate: string;
  venue: string;
  academicYear: string;
  semester: SemesterName;
  budget: number;
  status: string;
  description: string;
}) {
  try {
    const [created] = await db
      .insert(events)
      .values({
        organizationId: input.organizationId,
        title: input.title,
        eventDate: input.eventDate,
        venue: input.venue,
        academicYear: input.academicYear,
        semester: input.semester,
        budget: input.budget.toFixed(2),
        status: input.status,
        description: input.description,
      })
      .returning();
    return created;
  } catch (error) {
    wrapDbError('create event', error);
  }
}

export async function deleteEventRecord(eventId: number) {
  try {
    await db.delete(events).where(eq(events.id, eventId));
    return { ok: true };
  } catch (error) {
    wrapDbError('delete event', error);
  }
}
