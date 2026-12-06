# OrgLedger — Student Organization Management System

OrgLedger is a full-stack, enterprise-grade Student Organization Management System built for tracking multi-organization student memberships, semester-based committees, executive roles, event schedules, membership fees and dues, and institutional audit reports.

---

## 🌟 Key Features

1. **Multi-Organization Membership Registry**
   - Track students across multiple organizations independently.
   - Monitor 5 membership statuses: `active`, `inactive`, `suspended`, `expelled`, and `alumni`.
   - Record join dates and status effective timestamps.

2. **Semester Committees & Roles**
   - Enforce unique semester constraints (one committee assignment per organization per semester).
   - Track executive committee leadership (`President`, `Vice President`, `Secretary`, `Treasurer`, `Auditor`, `Committee Head`, `Team Captain`) alongside general member roles.

3. **Dues & Late Payment Ledger**
   - Issue semester dues, membership fees, event assessments, and penalties.
   - Record full or partial settlements and automatically calculate remaining balances and days late against due dates.

4. **Organization Events Schedule**
   - Plan and monitor assemblies, symposiums, buildathons, and athletic tournaments across academic years and semesters with budget tracking.

5. **10 Institutional Audit Reports (with CSV Export)**
   - **Report 01:** Members multi-attribute filtered roster (by role, status, gender, degree program, batch year, committee).
   - **Report 02:** Organization unpaid fees for a given semester and academic year.
   - **Report 03:** Member unpaid fees across all their organizations (Member's POV).
   - **Report 04:** Executive committee roster for a given academic year.
   - **Report 05:** Role history (e.g., all Presidents) in reverse chronological order (current to past).
   - **Report 06:** Late payments audit for a given semester and academic year.
   - **Report 07:** Active vs. inactive percentage breakdown for the last $n$ semesters.
   - **Report 08:** Alumni roster as of a specified cutoff date.
   - **Report 09:** Total paid and unpaid fee totals as of a specified cutoff date.
   - **Report 10:** Member(s) with the highest debt for a given semester (including tie handling).

---

## 🛠️ Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Vite, Lucide React
- **Backend:** Node.js, Express, Vite middleware integration
- **Database & ORM:** PostgreSQL (Cloud SQL) with Drizzle ORM (`pg` pool)
- **Authentication:** Firebase Authentication (Google Sign-In + Firebase Admin token verification)
- **Testing:** Node.js built-in test runner (`node:test`) with `tsx`

---

## 🚀 Getting Started & Local Development

1. **Install Dependencies:**
   ```bash
   npm install
   ```

2. **Run Development Server:**
   ```bash
   npm run dev
   ```
   The application runs on `http://localhost:3000`.

3. **Run Unit Tests:**
   ```bash
   npx tsx --test src/lib/org-reports.test.ts
   ```

4. **Build for Production:**
   ```bash
   npm run build
   ```

---

## 🔒 Security & Architecture

- **Authentication:** All backend API endpoints require a valid Firebase ID Token in the `Authorization: Bearer <token>` header, verified server-side using Firebase Admin SDK (`adminAuth.verifyIdToken`).
- **Relational Integrity:** Normalized foreign keys with CASCADE delete constraints and unique compound indexes on `(membershipId, academicYear, semester)` and `(studentId, organizationId)`.
- **Sanitized Error Handling:** Database exceptions are caught at the repository layer, sanitized to prevent schema/connection leaks, and handled gracefully at the caller layer.
