import React from 'react';
import {
  Award,
  Briefcase,
  Building2,
  CalendarClock,
  CheckSquare,
  IndianRupee,
  LogOut,
  Mail,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';

export type ActiveNavTab =
  | 'overview'
  | 'jobs'
  | 'candidates'
  | 'inquiries'
  | 'employees'
  | 'onboarding'
  | 'leave'
  | 'payroll'
  | 'performance'
  | 'selfservice';

interface AppShellProps {
  activeTab: ActiveNavTab;
  onSelectTab: (tab: ActiveNavTab) => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onSelectTab,
  children,
}) => {
  const { user, logout } = useAuth();
  const isEmployeeOnly = user?.role === 'EMPLOYEE';

  const staffNav: { id: ActiveNavTab; label: string; icon: React.ReactNode }[] = [
    {
      id: 'overview',
      label: 'ATS Overview',
      icon: <ShieldCheck className="w-4 h-4" />,
    },
    {
      id: 'jobs',
      label: 'Job Requisitions',
      icon: <Briefcase className="w-4 h-4" />,
    },
    {
      id: 'candidates',
      label: 'Candidate Pipeline',
      icon: <Users className="w-4 h-4" />,
    },
    {
      id: 'inquiries',
      label: 'Website Inquiries',
      icon: <Mail className="w-4 h-4" />,
    },
    {
      id: 'employees',
      label: 'Employee Directory',
      icon: <Building2 className="w-4 h-4" />,
    },
    {
      id: 'onboarding',
      label: 'Onboarding Kits',
      icon: <CheckSquare className="w-4 h-4" />,
    },
    {
      id: 'leave',
      label: 'Leave & Attendance',
      icon: <CalendarClock className="w-4 h-4" />,
    },
    {
      id: 'payroll',
      label: 'Payroll & Compliance',
      icon: <IndianRupee className="w-4 h-4" />,
    },
    {
      id: 'performance',
      label: 'Performance Reviews',
      icon: <Award className="w-4 h-4" />,
    },
    {
      id: 'selfservice',
      label: 'My HR Portal',
      icon: <UserCheck className="w-4 h-4" />,
    },
  ];

  const navItems = isEmployeeOnly
    ? [
        {
          id: 'selfservice' as ActiveNavTab,
          label: 'My HR Portal',
          icon: <UserCheck className="w-4 h-4" />,
        },
      ]
    : staffNav;

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 text-slate-800">
      <aside className="w-full md:w-64 bg-white border-b md:border-b-0 md:border-r border-slate-200 flex flex-col">
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-brand-500 to-sprout-500 flex items-center justify-center text-white font-bold">
              S
            </div>
            <span className="font-bold text-slate-900">
              SproutWFS <span className="text-brand-500">HR</span>
            </span>
          </div>
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            v0.4
          </span>
        </div>

        <nav className="flex-1 p-3 flex md:flex-col gap-1 overflow-x-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-semibold whitespace-nowrap transition ${
                activeTab === item.id
                  ? 'bg-brand-50 text-brand-600'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-200 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-slate-900 truncate">
              {user?.full_name}
            </div>
            <div className="text-xs text-slate-500 truncate">{user?.role}</div>
          </div>
          <button
            type="button"
            onClick={logout}
            title="Sign out"
            className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      <main className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto">
        {children}
      </main>
    </div>
  );
};
