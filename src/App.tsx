import { useCallback, useEffect, useState } from 'react';
import {
  CalendarDays,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SignInScreen } from './components/SignInScreen';
import { OverviewView } from './components/OverviewView';
import { MembershipsView } from './components/MembershipsView';
import { FeesView } from './components/FeesView';
import { EventsView } from './components/EventsView';
import { ReportsView } from './components/ReportsView';
import { EventDto, OrganizationDto, StudentDto, apiFetch } from './lib/api';
import { FeeRecord, MemberDirectoryRow } from './lib/org-reports';

type TabKey = 'overview' | 'memberships' | 'fees' | 'events' | 'reports';

const NAV_ITEMS: Array<{
  key: TabKey;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'memberships', label: 'Memberships', icon: Users },
  { key: 'fees', label: 'Fees & Dues', icon: Wallet },
  { key: 'events', label: 'Events', icon: CalendarDays },
  { key: 'reports', label: 'Reports', icon: FileSpreadsheet },
];

const TAB_TITLES: Record<TabKey, string> = {
  overview: 'Organizations Overview',
  memberships: 'Membership Registry',
  fees: 'Fees & Dues Ledger',
  events: 'Events Schedule',
  reports: 'Institutional Audit Reports',
};

function WorkspaceShell() {
  const { user, loading: authLoading, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [organizations, setOrganizations] = useState<OrganizationDto[]>([]);
  const [students, setStudents] = useState<StudentDto[]>([]);
  const [members, setMembers] = useState<MemberDirectoryRow[]>([]);
  const [fees, setFees] = useState<FeeRecord[]>([]);
  const [events, setEvents] = useState<EventDto[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const loadAllData = useCallback(async () => {
    if (!user) return;
    setDataLoading(true);
    setDataError(null);
    try {
      const [orgsRes, studentsRes, membersRes, feesRes, eventsRes] =
        await Promise.all([
          apiFetch<OrganizationDto[]>('/api/organizations'),
          apiFetch<StudentDto[]>('/api/students'),
          apiFetch<MemberDirectoryRow[]>('/api/members'),
          apiFetch<FeeRecord[]>('/api/fees'),
          apiFetch<EventDto[]>('/api/events'),
        ]);
      setOrganizations(orgsRes);
      setStudents(studentsRes);
      setMembers(membersRes);
      setFees(feesRes);
      setEvents(eventsRes);
    } catch (err: unknown) {
      setDataError(
        err instanceof Error ? err.message : 'Unable to load organization data.'
      );
    } finally {
      setDataLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      loadAllData();
    }
  }, [user, loadAllData]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-sm text-slate-600">Loading workspace...</p>
      </div>
    );
  }

  if (!user) {
    return <SignInScreen />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col bg-white border-r border-slate-200 shrink-0">
        <div className="px-6 py-5 border-b border-slate-200">
          <span className="text-lg font-bold tracking-tight text-slate-900 font-display whitespace-nowrap">
            OrgLedger
          </span>
        </div>

        <nav aria-label="Primary navigation" className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-blue-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-2">
          <div className="text-xs text-slate-600 truncate" title={user.email ?? ''}>
            {user.displayName || user.email}
          </div>
          <button
            type="button"
            onClick={signOut}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 bg-white h-full border-r border-slate-200 flex flex-col z-10">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <span className="text-lg font-bold text-slate-900 font-display">
                OrgLedger
              </span>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-500 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav aria-label="Mobile navigation" className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.key);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                      isActive
                        ? 'bg-blue-900 text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200">
              <button
                type="button"
                onClick={signOut}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-semibold text-slate-900 truncate font-display">
              {TAB_TITLES[activeTab]}
            </h1>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('reports')}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-900 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Audit Reports
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 max-w-7xl w-full mx-auto">
          {dataError && (
            <div
              role="alert"
              className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 flex items-center justify-between gap-4 text-sm text-red-800"
            >
              <span>{dataError}</span>
              <button
                type="button"
                onClick={loadAllData}
                className="px-3 py-1.5 text-xs font-medium bg-white border border-red-200 rounded-lg hover:bg-red-100 cursor-pointer shrink-0"
              >
                Retry
              </button>
            </div>
          )}

          {dataLoading && organizations.length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="bg-white border border-slate-200 rounded-xl p-5 h-28 animate-pulse"
                />
              ))}
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <OverviewView
                  organizations={organizations}
                  members={members}
                  fees={fees}
                  events={events}
                  onRefresh={loadAllData}
                  onNavigate={setActiveTab}
                />
              )}
              {activeTab === 'memberships' && (
                <MembershipsView
                  organizations={organizations}
                  students={students}
                  members={members}
                  onRefresh={loadAllData}
                />
              )}
              {activeTab === 'fees' && (
                <FeesView
                  organizations={organizations}
                  members={members}
                  fees={fees}
                  onRefresh={loadAllData}
                />
              )}
              {activeTab === 'events' && (
                <EventsView
                  organizations={organizations}
                  events={events}
                  onRefresh={loadAllData}
                />
              )}
              {activeTab === 'reports' && (
                <ReportsView organizations={organizations} students={students} />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <WorkspaceShell />
    </AuthProvider>
  );
}
