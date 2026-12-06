import { ArrowRight, BookOpen, CalendarDays, FileSpreadsheet, Users, Wallet } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function SignInScreen() {
  const { signInWithGoogle, authError } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 font-display">
            OrgLedger
          </span>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#modules" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Modules
            </a>
            <a href="#capabilities" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Membership
            </a>
            <a href="#reports" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Committees
            </a>
            <a href="#governance" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Audit Reports
            </a>
          </nav>
          <button
            type="button"
            onClick={signInWithGoogle}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-900"
          >
            Sign in with Google
          </button>
        </div>
      </header>

      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-6 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <p className="text-sm font-medium text-blue-900">
              Student Organization Management System
            </p>
            <h1 className="text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance] font-display">
              Unified membership, committee, and financial records for student organizations.
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-xl">
              Manage multi-organization student enrollments, track executive committees and semester roles, administer membership dues, and generate all ten institutional audit reports from a single relational ledger.
            </p>

            {authError && (
              <div
                role="alert"
                className="p-3.5 rounded-lg border border-red-200 bg-red-50 text-sm text-red-800 max-w-xl"
              >
                {authError}
              </div>
            )}

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={signInWithGoogle}
                className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-900"
              >
                <span>Sign in with Google</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <span className="text-xs text-slate-500">
                Institutional Google account required for ledger access
              </span>
            </div>
          </div>

          <div id="modules" className="lg:col-span-5">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="pb-4 border-b border-slate-100">
                <h2 className="text-base font-semibold text-slate-900 font-display">
                  Core Ledger Modules
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Structured institutional tracking across academic terms
                </p>
              </div>
              <dl className="space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <Users className="w-4 h-4 text-blue-900 mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <dt className="font-medium text-slate-900">Multi-Org Membership Registry</dt>
                    <dd className="text-slate-600 text-xs mt-0.5">
                      Track active, inactive, suspended, expelled, and alumni statuses across multiple organizations with one committee per semester.
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Wallet className="w-4 h-4 text-blue-900 mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <dt className="font-medium text-slate-900">Dues &amp; Late Payment Ledger</dt>
                    <dd className="text-slate-600 text-xs mt-0.5">
                      Issue semester dues, log partial or full settlements, flag overdue balances, and audit as-of-date financial totals.
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CalendarDays className="w-4 h-4 text-blue-900 mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <dt className="font-medium text-slate-900">Organization Events Schedule</dt>
                    <dd className="text-slate-600 text-xs mt-0.5">
                      Coordinate assemblies, technical summits, and budgets across semesters and venues.
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <FileSpreadsheet className="w-4 h-4 text-blue-900 mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <dt className="font-medium text-slate-900">10 Standard Audit Reports</dt>
                    <dd className="text-slate-600 text-xs mt-0.5">
                      Executive rosters, reverse-chronological role histories, n-semester activity ratios, highest debtors, and CSV exports.
                    </dd>
                  </div>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <section id="capabilities" className="border-t border-slate-200 bg-white">
          <div className="max-w-6xl mx-auto px-6 py-14 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-slate-900 font-display">
                01. Normalized Relational Integrity
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Students are modeled independently from organization memberships, allowing varsitarians and multi-org members to hold distinct roles and statuses in each organization.
              </p>
            </div>
            <div id="reports" className="space-y-2">
              <h3 className="text-sm font-semibold text-slate-900 font-display">
                02. Semester Committee Enforcement
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Unique semester constraints enforce one committee assignment per organization per semester while preserving historical leadership transitions.
              </p>
            </div>
            <div id="governance" className="space-y-2">
              <h3 className="text-sm font-semibold text-slate-900 font-display">
                03. Point-in-Time Financial Audits
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Query alumni standing, paid vs. unpaid dues totals, late settlements, and highest semester debt ties accurately for any chosen cutoff date.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-slate-50">
        <div className="max-w-6xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <BookOpen className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span>OrgLedger · Student Organization Information System</span>
          </div>
          <span>Institutional Governance · Authenticated Workspace</span>
        </div>
      </footer>
    </div>
  );
}
