import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.js';
import { ToastProvider } from './context/ToastContext.js';
import { AdminLayout } from './components/layout/AdminLayout.js';
import { Login } from './pages/Login.js';
import { Dashboard } from './pages/Dashboard.js';
import { HrDashboard } from './pages/HrDashboard.js';
import { BmDashboard } from './pages/BmDashboard.js';
import { Users } from './pages/Users.js';
import { Zones } from './pages/Zones.js';
import { ZoneDetail } from './pages/ZoneDetail.js';
import { Branches } from './pages/Branches.js';
import { BranchDetail } from './pages/BranchDetail.js';
import { OrganizationOverview } from './pages/OrganizationOverview.js';
import { OrganizationSettings } from './pages/OrganizationSettings.js';
import { Profile } from './pages/Profile.js';
import { Security } from './pages/Security.js';
import { ActivityLog } from './pages/ActivityLog.js';
import { EmployeeLogin } from './pages/EmployeeLogin.js';
import { EmployeeDashboard } from './pages/EmployeeDashboard.js';
import { HrApplications } from './pages/HrApplications.js';
import { BmApplications } from './pages/BmApplications.js';
import { DigitalEmployeeRecords } from './pages/DigitalEmployeeRecords.js';
import { ReportsDashboard } from './pages/ReportsDashboard.js';
import { Departments } from './pages/Departments.js';
import { Designations } from './pages/Designations.js';

const AppContent: React.FC = () => {
  const { user, loading } = useAuth();
  const [currentPath, setCurrentPath] = useState<string>(() => {
    return window.location.pathname === '/' ? '/admin/dashboard' : window.location.pathname;
  });

  // Handle browser back / forward navigation
  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname === '/' ? '/admin/dashboard' : window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = (path: string) => {
    window.history.pushState({}, '', path);
    setCurrentPath(path);
  };

  // 1. Employee Portal Standalone Routing (CNIC/OTP verification for New Joiners)
  if (currentPath === '/employee/login') {
    return <EmployeeLogin />;
  }
  if (currentPath === '/employee/dashboard' || currentPath.startsWith('/employee/')) {
    return <EmployeeDashboard />;
  }

  // 2. Staff Authentication Loading State
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white space-y-4 font-sans">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-sky-400 to-blue-600 flex items-center justify-center font-black text-2xl shadow-xl shadow-blue-500/30 animate-pulse">
          PX
        </div>
        <div className="text-center space-y-1">
          <div className="text-sm font-bold tracking-tight">POSTEX HR &amp; DIGITAL ONBOARDING</div>
          <div className="text-xs text-slate-400">Verifying secure enterprise session...</div>
        </div>
      </div>
    );
  }

  // 3. Staff Login View
  if (!user) {
    return (
      <Login
        onSuccess={() => {
          navigate('/admin/dashboard');
        }}
      />
    );
  }

  // Role based redirection when role changes or at startup
  // (Avoid redirecting if user explicitly requested a valid sub-route)
  const isHrOrBmSpecificDashboard = (path: string) => {
    if (user.role === 'hr' && (path === '/admin/dashboard' || path === '/')) {
      return '/hr/dashboard';
    }
    if (user.role === 'bm' && (path === '/admin/dashboard' || path === '/')) {
      return '/bm/dashboard';
    }
    return path;
  };

  // 4. Main Admin & Staff Layout Routes
  const renderCurrentPage = () => {
    const basePath = currentPath.split('?')[0];

    // Zone detail route: /admin/zones/:zoneId
    if (basePath.startsWith('/admin/zones/')) {
      const zoneId = basePath.replace('/admin/zones/', '');
      return <ZoneDetail zoneId={zoneId} onNavigate={navigate} />;
    }

    // Branch detail route: /admin/branches/:branchId
    if (basePath.startsWith('/admin/branches/')) {
      const branchId = basePath.replace('/admin/branches/', '');
      return <BranchDetail branchId={branchId} onNavigate={navigate} />;
    }

    switch (basePath) {
      case '/admin/dashboard':
      case '/':
        if (user.role === 'hr') return <HrDashboard onNavigate={navigate} />;
        if (user.role === 'bm') return <BmDashboard onNavigate={navigate} />;
        return <Dashboard onNavigate={navigate} />;

      case '/hr/dashboard':
        return <HrDashboard onNavigate={navigate} />;

      case '/bm/dashboard':
        return <BmDashboard onNavigate={navigate} />;

      case '/bm/applications':
        return <BmApplications currentUser={user} />;

      case '/hr/applications':
      case '/admin/applications':
        return <HrApplications currentUser={user} />;

      case '/admin/digital-records':
      case '/hr/digital-records':
      case '/bm/digital-records':
        return <DigitalEmployeeRecords />;

      case '/admin/reports':
      case '/hr/reports':
      case '/bm/reports':
        return <ReportsDashboard />;

      case '/admin/users':
        if (user.role !== 'admin') {
          return (
            <div className="p-8 text-center bg-white rounded-lg border border-slate-200 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900">Access Denied</h3>
              <p className="text-xs text-slate-500 mt-1">
                User Management is restricted to Main Administrators.
              </p>
            </div>
          );
        }
        return <Users />;

      case '/admin/zones':
        return <Zones onNavigate={navigate} />;

      case '/admin/branches':
        return <Branches onNavigate={navigate} />;

      case '/admin/organization':
        return <OrganizationOverview onNavigate={navigate} />;

      case '/admin/departments':
        return <Departments onNavigate={navigate} />;

      case '/admin/designations':
        return <Designations onNavigate={navigate} />;

      case '/admin/settings/organization':
        return <OrganizationSettings />;

      case '/admin/profile':
        return <Profile onNavigate={navigate} />;

      case '/admin/security':
        return <Security />;

      case '/admin/activity':
        return <ActivityLog />;

      default:
        if (user.role === 'hr') return <HrDashboard onNavigate={navigate} />;
        if (user.role === 'bm') return <BmDashboard onNavigate={navigate} />;
        return <Dashboard onNavigate={navigate} />;
    }
  };

  return (
    <AdminLayout currentPath={currentPath} onNavigate={navigate}>
      {renderCurrentPage()}
    </AdminLayout>
  );
};

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ToastProvider>
  );
}
