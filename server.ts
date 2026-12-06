import express from 'express';
import * as dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { AuthRequest, requireAuth } from './src/middleware/auth.ts';
import {
  addOrEnrollMember,
  createEventRecord,
  createFeeRecord,
  createOrganization,
  deleteEventRecord,
  deleteFeeRecord,
  deleteMembershipRecord,
  getAllFeesJoined,
  getAllMembershipsJoined,
  getAllTermsJoined,
  getDirectoryRowsWithLatestOrSelectedTerm,
  getEventsJoined,
  getOrganizations,
  getStudents,
  recordFeePayment,
  updateMembershipRecord,
} from './src/db/repository.ts';
import {
  MembershipStatus,
  SemesterName,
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
} from './src/lib/org-reports.ts';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/me', requireAuth, (req: AuthRequest, res) => {
  res.json({
    uid: req.user?.uid,
    email: req.user?.email,
    name: req.user?.name || req.user?.email,
    dbUserId: req.dbUserId,
  });
});

// Organizations
app.get('/api/organizations', requireAuth, async (_req, res) => {
  try {
    const data = await getOrganizations();
    res.json(data);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to fetch organizations';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/organizations', requireAuth, async (req, res) => {
  try {
    const { code, name, category, description, foundedYear } = req.body;
    if (!code?.trim() || !name?.trim() || !category?.trim()) {
      return res.status(400).json({ error: 'Code, name, and category are required.' });
    }
    const created = await createOrganization({
      code: code.trim().toUpperCase(),
      name: name.trim(),
      category: category.trim(),
      description: description?.trim() || '',
      foundedYear: Number(foundedYear) || new Date().getFullYear(),
    });
    res.status(201).json(created);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to create organization';
    res.status(500).json({ error: msg });
  }
});

// Students
app.get('/api/students', requireAuth, async (_req, res) => {
  try {
    const data = await getStudents();
    res.json(data);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to fetch students';
    res.status(500).json({ error: msg });
  }
});

// Memberships (Directory + Add / Update / Delete)
app.get('/api/members', requireAuth, async (req, res) => {
  try {
    const academicYear = req.query.academicYear as string | undefined;
    const semester = req.query.semester as string | undefined;
    const rows = await getDirectoryRowsWithLatestOrSelectedTerm({
      academicYear: academicYear || undefined,
      semester: semester || undefined,
    });
    const filtered = generateMembersFilterReport(rows, {
      organizationId: req.query.organizationId
        ? Number(req.query.organizationId)
        : undefined,
      academicYear: academicYear || undefined,
      semester: semester || undefined,
      role: (req.query.role as string) || undefined,
      status: (req.query.status as string) || undefined,
      gender: (req.query.gender as string) || undefined,
      degreeProgram: (req.query.degreeProgram as string) || undefined,
      batchYear: req.query.batchYear ? Number(req.query.batchYear) : undefined,
      committee: (req.query.committee as string) || undefined,
      search: (req.query.search as string) || undefined,
    });
    res.json(filtered);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to fetch members';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/members', requireAuth, async (req, res) => {
  try {
    const body = req.body;
    if (
      !body.organizationId ||
      !body.academicYear ||
      !body.semester ||
      !body.role ||
      !body.committee ||
      !body.status
    ) {
      return res
        .status(400)
        .json({ error: 'Organization, academic year, semester, role, committee, and status are required.' });
    }
    if (!body.studentId && (!body.studentNumber || !body.firstName || !body.lastName || !body.email)) {
      return res
        .status(400)
        .json({ error: 'Student details or existing student selection are required.' });
    }
    const result = await addOrEnrollMember({
      studentId: body.studentId ? Number(body.studentId) : undefined,
      studentNumber: String(body.studentNumber || '').trim(),
      firstName: String(body.firstName || '').trim(),
      lastName: String(body.lastName || '').trim(),
      email: String(body.email || '').trim(),
      gender: String(body.gender || 'Female').trim(),
      degreeProgram: String(body.degreeProgram || 'BS Computer Science').trim(),
      organizationId: Number(body.organizationId),
      batchYear: Number(body.batchYear) || new Date().getFullYear(),
      status: body.status as MembershipStatus,
      joinedDate: body.joinedDate || new Date().toISOString().slice(0, 10),
      statusEffectiveDate:
        body.statusEffectiveDate || new Date().toISOString().slice(0, 10),
      academicYear: String(body.academicYear),
      semester: body.semester as SemesterName,
      role: String(body.role),
      committee: String(body.committee),
    });
    res.status(201).json(result);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to add member';
    res.status(500).json({ error: msg });
  }
});

app.put('/api/members/:membershipId', requireAuth, async (req, res) => {
  try {
    const membershipId = Number(req.params.membershipId);
    const body = req.body;
    if (!membershipId) {
      return res.status(400).json({ error: 'Invalid membership ID.' });
    }
    const result = await updateMembershipRecord(membershipId, {
      firstName: String(body.firstName).trim(),
      lastName: String(body.lastName).trim(),
      email: String(body.email).trim(),
      gender: String(body.gender).trim(),
      degreeProgram: String(body.degreeProgram).trim(),
      batchYear: Number(body.batchYear),
      status: body.status as MembershipStatus,
      statusEffectiveDate: String(body.statusEffectiveDate),
      academicYear: String(body.academicYear),
      semester: body.semester as SemesterName,
      role: String(body.role),
      committee: String(body.committee),
    });
    res.json(result);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to update member';
    res.status(500).json({ error: msg });
  }
});

app.delete('/api/members/:membershipId', requireAuth, async (req, res) => {
  try {
    const membershipId = Number(req.params.membershipId);
    if (!membershipId) {
      return res.status(400).json({ error: 'Invalid membership ID.' });
    }
    const result = await deleteMembershipRecord(membershipId);
    res.json(result);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to delete member';
    res.status(500).json({ error: msg });
  }
});

// Fees & Dues
app.get('/api/fees', requireAuth, async (req, res) => {
  try {
    const allFees = await getAllFeesJoined();
    const orgId = req.query.organizationId ? Number(req.query.organizationId) : undefined;
    const filtered = orgId
      ? allFees.filter((f) => f.organizationId === orgId)
      : allFees;
    res.json(filtered);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to fetch fees';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/fees', requireAuth, async (req, res) => {
  try {
    const body = req.body;
    if (!body.membershipId || !body.title?.trim() || Number(body.amount) <= 0) {
      return res.status(400).json({ error: 'Member, fee title, and positive amount are required.' });
    }
    const created = await createFeeRecord({
      membershipId: Number(body.membershipId),
      title: String(body.title).trim(),
      feeType: String(body.feeType || 'Semester Due'),
      academicYear: String(body.academicYear),
      semester: body.semester as SemesterName,
      amount: Number(body.amount),
      amountPaid: Number(body.amountPaid || 0),
      issuedDate: String(body.issuedDate),
      dueDate: String(body.dueDate),
      paidDate: body.paidDate ? String(body.paidDate) : null,
    });
    res.status(201).json(created);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to create fee';
    res.status(500).json({ error: msg });
  }
});

app.patch('/api/fees/:feeId/payment', requireAuth, async (req, res) => {
  try {
    const feeId = Number(req.params.feeId);
    const { amountPaid, paidDate } = req.body;
    if (!feeId || amountPaid === undefined || !paidDate) {
      return res.status(400).json({ error: 'Amount paid and payment date are required.' });
    }
    const updated = await recordFeePayment(feeId, {
      amountPaid: Number(amountPaid),
      paidDate: String(paidDate),
    });
    res.json(updated);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to record payment';
    res.status(500).json({ error: msg });
  }
});

app.delete('/api/fees/:feeId', requireAuth, async (req, res) => {
  try {
    const feeId = Number(req.params.feeId);
    if (!feeId) {
      return res.status(400).json({ error: 'Invalid fee ID.' });
    }
    const result = await deleteFeeRecord(feeId);
    res.json(result);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to delete fee';
    res.status(500).json({ error: msg });
  }
});

// Events
app.get('/api/events', requireAuth, async (_req, res) => {
  try {
    const data = await getEventsJoined();
    res.json(data);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to fetch events';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/events', requireAuth, async (req, res) => {
  try {
    const body = req.body;
    if (!body.organizationId || !body.title?.trim() || !body.eventDate || !body.venue?.trim()) {
      return res.status(400).json({ error: 'Organization, title, date, and venue are required.' });
    }
    const created = await createEventRecord({
      organizationId: Number(body.organizationId),
      title: String(body.title).trim(),
      eventDate: String(body.eventDate),
      venue: String(body.venue).trim(),
      academicYear: String(body.academicYear),
      semester: body.semester as SemesterName,
      budget: Number(body.budget || 0),
      status: String(body.status || 'upcoming'),
      description: String(body.description || '').trim(),
    });
    res.status(201).json(created);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to create event';
    res.status(500).json({ error: msg });
  }
});

app.delete('/api/events/:eventId', requireAuth, async (req, res) => {
  try {
    const eventId = Number(req.params.eventId);
    const result = await deleteEventRecord(eventId);
    res.json(result);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to delete event';
    res.status(500).json({ error: msg });
  }
});

// ==========================================
// 10 Required CMSC 127 Reports Endpoints
// ==========================================

// Report 1: Members by role, status, gender, degree program, batch, and committee
app.get('/api/reports/1', requireAuth, async (req, res) => {
  try {
    const academicYear = (req.query.academicYear as string) || undefined;
    const semester = (req.query.semester as string) || undefined;
    const rows = await getDirectoryRowsWithLatestOrSelectedTerm({
      academicYear,
      semester,
    });
    const result = generateMembersFilterReport(rows, {
      organizationId: req.query.organizationId
        ? Number(req.query.organizationId)
        : undefined,
      academicYear,
      semester,
      role: (req.query.role as string) || undefined,
      status: (req.query.status as string) || undefined,
      gender: (req.query.gender as string) || undefined,
      degreeProgram: (req.query.degreeProgram as string) || undefined,
      batchYear: req.query.batchYear ? Number(req.query.batchYear) : undefined,
      committee: (req.query.committee as string) || undefined,
    });
    res.json(result);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Report 1 failed';
    res.status(500).json({ error: msg });
  }
});

// Report 2: Members for a given organization with unpaid fees for a given semester and academic year
app.get('/api/reports/2', requireAuth, async (req, res) => {
  try {
    const organizationId = Number(req.query.organizationId);
    const semester = String(req.query.semester || '');
    const academicYear = String(req.query.academicYear || '');
    if (!organizationId || !semester || !academicYear) {
      return res.status(400).json({ error: 'organizationId, semester, and academicYear are required.' });
    }
    const allFees = await getAllFeesJoined();
    res.json(
      generateOrgUnpaidFeesReport(allFees, {
        organizationId,
        semester,
        academicYear,
      })
    );
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Report 2 failed';
    res.status(500).json({ error: msg });
  }
});

// Report 3: Member's unpaid fees across all their organizations (Member's POV)
app.get('/api/reports/3', requireAuth, async (req, res) => {
  try {
    const studentId = Number(req.query.studentId);
    if (!studentId) {
      return res.status(400).json({ error: 'studentId is required.' });
    }
    const allFees = await getAllFeesJoined();
    res.json(generateMemberUnpaidFeesReport(allFees, { studentId }));
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Report 3 failed';
    res.status(500).json({ error: msg });
  }
});

// Report 4: Executive committee members of a given organization for a given academic year
app.get('/api/reports/4', requireAuth, async (req, res) => {
  try {
    const organizationId = Number(req.query.organizationId);
    const academicYear = String(req.query.academicYear || '');
    if (!organizationId || !academicYear) {
      return res.status(400).json({ error: 'organizationId and academicYear are required.' });
    }
    const allTerms = await getAllTermsJoined();
    res.json(generateExecomReport(allTerms, { organizationId, academicYear }));
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Report 4 failed';
    res.status(500).json({ error: msg });
  }
});

// Report 5: All Presidents (or any other role) of a given organization in reverse chronological order
app.get('/api/reports/5', requireAuth, async (req, res) => {
  try {
    const organizationId = Number(req.query.organizationId);
    const role = String(req.query.role || 'President');
    if (!organizationId || !role) {
      return res.status(400).json({ error: 'organizationId and role are required.' });
    }
    const allTerms = await getAllTermsJoined();
    res.json(generateRoleHistoryReport(allTerms, { organizationId, role }));
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Report 5 failed';
    res.status(500).json({ error: msg });
  }
});

// Report 6: All late payments made by all members of an organization for a given semester and AY
app.get('/api/reports/6', requireAuth, async (req, res) => {
  try {
    const organizationId = Number(req.query.organizationId);
    const semester = String(req.query.semester || '');
    const academicYear = String(req.query.academicYear || '');
    if (!organizationId || !semester || !academicYear) {
      return res.status(400).json({ error: 'organizationId, semester, and academicYear are required.' });
    }
    const allFees = await getAllFeesJoined();
    res.json(
      generateLatePaymentsReport(allFees, {
        organizationId,
        semester,
        academicYear,
      })
    );
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Report 6 failed';
    res.status(500).json({ error: msg });
  }
});

// Report 7: Percentage of active vs inactive members for the last n semesters
app.get('/api/reports/7', requireAuth, async (req, res) => {
  try {
    const organizationId = Number(req.query.organizationId);
    const n = Number(req.query.n);
    if (!organizationId || !Number.isInteger(n) || n < 1) {
      return res.status(400).json({ error: 'organizationId and positive integer n are required.' });
    }
    const allTerms = await getAllTermsJoined();
    res.json(generateActiveVsInactiveReport(allTerms, { organizationId, n }));
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Report 7 failed';
    res.status(500).json({ error: msg });
  }
});

// Report 8: All alumni members of a given organization as of a given date
app.get('/api/reports/8', requireAuth, async (req, res) => {
  try {
    const organizationId = Number(req.query.organizationId);
    const asOfDate = String(req.query.asOfDate || '');
    if (!organizationId || !asOfDate) {
      return res.status(400).json({ error: 'organizationId and asOfDate are required.' });
    }
    const rows = await getAllMembershipsJoined();
    res.json(generateAlumniAsOfDateReport(rows, { organizationId, asOfDate }));
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Report 8 failed';
    res.status(500).json({ error: msg });
  }
});

// Report 9: Total amount of unpaid and paid fees or dues of a given organization as of a given date
app.get('/api/reports/9', requireAuth, async (req, res) => {
  try {
    const organizationId = Number(req.query.organizationId);
    const asOfDate = String(req.query.asOfDate || '');
    if (!organizationId || !asOfDate) {
      return res.status(400).json({ error: 'organizationId and asOfDate are required.' });
    }
    const allFees = await getAllFeesJoined();
    res.json(
      generateFinancialTotalsAsOfDateReport(allFees, {
        organizationId,
        asOfDate,
      })
    );
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Report 9 failed';
    res.status(500).json({ error: msg });
  }
});

// Report 10: Member/s with the highest debt of a given organization for a given semester
app.get('/api/reports/10', requireAuth, async (req, res) => {
  try {
    const organizationId = Number(req.query.organizationId);
    const semester = String(req.query.semester || '');
    const academicYear = (req.query.academicYear as string) || undefined;
    if (!organizationId || !semester) {
      return res.status(400).json({ error: 'organizationId and semester are required.' });
    }
    const allFees = await getAllFeesJoined();
    res.json(
      generateHighestDebtReport(allFees, {
        organizationId,
        semester,
        academicYear,
      })
    );
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Report 10 failed';
    res.status(500).json({ error: msg });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(process.cwd(), 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(process.cwd(), 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer();
