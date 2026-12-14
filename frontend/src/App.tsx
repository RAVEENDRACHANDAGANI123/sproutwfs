import React, { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppShell, type ActiveNavTab } from '@/components/layout/AppShell';
import { AuthProvider, useAuth } from '@/features/auth/AuthContext';
import { LoginPage } from '@/features/auth/LoginPage';
import { EmployeesPage } from '@/features/employees/EmployeesPage';
import { LeavePage } from '@/features/leave/LeavePage';
import { OnboardingPage } from '@/features/onboarding/OnboardingPage';
import { PayrollPage } from '@/features/payroll/PayrollPage';
import { PerformancePage } from '@/features/performance/PerformancePage';
import { RecruitmentDashboard } from '@/features/recruitment/RecruitmentDashboard';
import { SelfServicePage } from '@/features/selfservice/SelfServicePage';

const queryClient = new QueryClient();

const AuthenticatedApp: React.FC = () => {
  const { user, isLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveNavTab>('overview');

  useEffect(() => {
    if (user?.role === 'EMPLOYEE') {
      setActiveTab('selfservice');
    } else if (user) {
      setActiveTab('overview');
    }
  }, [user]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm font-semibold text-slate-500">
        Loading SproutWFS HR...
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  const renderContent = () => {
    if (activeTab === 'selfservice') return <SelfServicePage />;
    if (activeTab === 'employees') return <EmployeesPage />;
    if (activeTab === 'onboarding') return <OnboardingPage />;
    if (activeTab === 'leave') return <LeavePage />;
    if (activeTab === 'payroll') return <PayrollPage />;
    if (activeTab === 'performance') return <PerformancePage />;
    return <RecruitmentDashboard activeTab={activeTab} />;
  };

  return (
    <AppShell activeTab={activeTab} onSelectTab={setActiveTab}>
      {renderContent()}
    </AppShell>
  );
};

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AuthenticatedApp />
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
