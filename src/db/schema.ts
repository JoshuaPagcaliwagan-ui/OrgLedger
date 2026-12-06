import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow(),
});

export const organizations = pgTable('organizations', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  description: text('description').notNull().default(''),
  foundedYear: integer('founded_year').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const students = pgTable('students', {
  id: serial('id').primaryKey(),
  studentNumber: text('student_number').notNull().unique(),
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  email: text('email').notNull().unique(),
  gender: text('gender').notNull(),
  degreeProgram: text('degree_program').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const memberships = pgTable(
  'memberships',
  {
    id: serial('id').primaryKey(),
    studentId: integer('student_id')
      .references(() => students.id, { onDelete: 'cascade' })
      .notNull(),
    organizationId: integer('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    batchYear: integer('batch_year').notNull(),
    status: text('status').notNull(), // active | inactive | expelled | suspended | alumni
    joinedDate: text('joined_date').notNull(), // YYYY-MM-DD
    statusEffectiveDate: text('status_effective_date').notNull(), // YYYY-MM-DD
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [
    uniqueIndex('memberships_student_org_idx').on(
      table.studentId,
      table.organizationId
    ),
  ]
);

export const membershipTerms = pgTable(
  'membership_terms',
  {
    id: serial('id').primaryKey(),
    membershipId: integer('membership_id')
      .references(() => memberships.id, { onDelete: 'cascade' })
      .notNull(),
    academicYear: text('academic_year').notNull(), // e.g. 2024-2025
    semester: text('semester').notNull(), // 1st Semester | 2nd Semester | Midyear
    role: text('role').notNull(), // President | Vice President | Secretary | Treasurer | Auditor | Committee Head | Member
    isExecom: boolean('is_execom').notNull().default(false),
    committee: text('committee').notNull(), // One committee membership only per org per semester
    termStatus: text('term_status').notNull(), // active | inactive | expelled | suspended | alumni
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [
    uniqueIndex('membership_terms_unique_sem_idx').on(
      table.membershipId,
      table.academicYear,
      table.semester
    ),
  ]
);

export const fees = pgTable('fees', {
  id: serial('id').primaryKey(),
  membershipId: integer('membership_id')
    .references(() => memberships.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  feeType: text('fee_type').notNull(), // Membership Fee | Semester Due | Event Assessment | Penalty
  academicYear: text('academic_year').notNull(),
  semester: text('semester').notNull(),
  amount: numeric('amount', { precision: 10, scale: 2 }).notNull(),
  amountPaid: numeric('amount_paid', { precision: 10, scale: 2 })
    .notNull()
    .default('0.00'),
  issuedDate: text('issued_date').notNull(), // YYYY-MM-DD
  dueDate: text('due_date').notNull(), // YYYY-MM-DD
  paidDate: text('paid_date'), // YYYY-MM-DD or null
  status: text('status').notNull(), // unpaid | partial | paid
  createdAt: timestamp('created_at').defaultNow(),
});

export const events = pgTable('events', {
  id: serial('id').primaryKey(),
  organizationId: integer('organization_id')
    .references(() => organizations.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  eventDate: text('event_date').notNull(), // YYYY-MM-DD
  venue: text('venue').notNull(),
  academicYear: text('academic_year').notNull(),
  semester: text('semester').notNull(),
  budget: numeric('budget', { precision: 10, scale: 2 })
    .notNull()
    .default('0.00'),
  status: text('status').notNull(), // upcoming | completed | cancelled
  description: text('description').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow(),
});

export const organizationsRelations = relations(organizations, ({ many }) => ({
  memberships: many(memberships),
  events: many(events),
}));

export const studentsRelations = relations(students, ({ many }) => ({
  memberships: many(memberships),
}));

export const membershipsRelations = relations(memberships, ({ one, many }) => ({
  student: one(students, {
    fields: [memberships.studentId],
    references: [students.id],
  }),
  organization: one(organizations, {
    fields: [memberships.organizationId],
    references: [organizations.id],
  }),
  terms: many(membershipTerms),
  fees: many(fees),
}));

export const membershipTermsRelations = relations(
  membershipTerms,
  ({ one }) => ({
    membership: one(memberships, {
      fields: [membershipTerms.membershipId],
      references: [memberships.id],
    }),
  })
);

export const feesRelations = relations(fees, ({ one }) => ({
  membership: one(memberships, {
    fields: [fees.membershipId],
    references: [memberships.id],
  }),
}));

export const eventsRelations = relations(events, ({ one }) => ({
  organization: one(organizations, {
    fields: [events.organizationId],
    references: [organizations.id],
  }),
}));
