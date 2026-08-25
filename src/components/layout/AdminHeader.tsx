import React from 'react';
import { Menu, MapPin, Building2, UserCog } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.js';
import { NotificationBell } from '../common/NotificationBell.js';

interface AdminHeaderProps {
  onToggleSidebar: () => void;
  currentPath: string;
  onNavigate: (path: string) => void;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  onToggleSidebar,
  currentPath,
  onNavigate,
}) => {
  const { user } = useAuth();

  const getPageInfo = () => {
    if (currentPath === '/admin/dashboard' || currentPath === '/') {
      return {
        title: 'Main Admin Control Center',
        subtitle: `Welcome back, ${user?.name || 'Admin'} (Super Administrator)`,
      };
    }
    if (currentPath === '/admin/users') {
      return {
        title: 'User Management',
        subtitle: 'HR, Branch Manager and Admin user provision, role binding and scoped permissions',
      };
    }
    if (currentPath === '/hr/dashboard') {
      return {
        title: 'HR Regional Workspace',
        subtitle: `Assigned Zone: ${user?.zone_name || 'Operational'} • Scoped Multi-Branch Oversight`,
      };
    }
    if (currentPath === '/bm/dashboard') {
      return {
        title: 'Branch Operations Hub',
        subtitle: `Dedicated Facility: ${user?.assigned_branches?.[0]?.name || 'Branch'} • Daily Staff Oversight`,
      };
    }
    if (currentPath === '/admin/zones') {
      return {
        title: 'Zone Management',
        subtitle: 'Primary organizational zones governing operations across Pakistan',
      };
    }
    if (currentPath.startsWith('/admin/zones/')) {
      return {
        title: 'Zone Specification',
        subtitle: 'Zone profile and affiliated branch roster',
      };
    }
    if (currentPath === '/admin/branches') {
      return {
        title: 'Branch Management',
        subtitle: 'Operational logistics serving points and facilities',
      };
    }
    if (currentPath.startsWith('/admin/branches/')) {
      return {
        title: 'Branch Specification',
        subtitle: 'Facility configuration and parent zone details',
      };
    }
    if (currentPath === '/admin/organization') {
      return {
        title: 'Organization Overview',
        subtitle: 'Two-tier hierarchical architecture (POSTEX → Zone → Branch)',
      };
    }
    if (currentPath === '/admin/settings/organization') {
      return {
        title: 'Organization Settings',
        subtitle: 'Enterprise corporate profile and operational configuration',
      };
    }
    if (currentPath === '/admin/profile') {
      return {
        title: 'User Profile',
        subtitle: 'Manage administrative identity and credentials',
      };
    }
    if (currentPath === '/admin/security') {
      return {
        title: 'Security & Access',
        subtitle: 'Credential policies and active session security logs',
      };
    }
    if (currentPath === '/admin/activity') {
      return {
        title: 'Audit Activity Log',
        subtitle: 'Immutable system event ledger and state change records',
      };
    }
    if (currentPath.includes('/digital-records')) {
      return {
        title: 'Digital Employee Records',
        subtitle: 'Certified employee archives with Joining IDs and downloadable official PDF dossiers',
      };
    }
    if (currentPath.includes('/reports')) {
      return {
        title: 'Reports & Pipeline Analytics',
        subtitle: 'Real-time onboarding KPIs, zone distributions, facility pipelines, and CSV data exports',
      };
    }
    return {
      title: 'Administration Portal',
      subtitle: 'POSTEX HR & Digital Onboarding Platform',
    };
  };

  const { title, subtitle } = getPageInfo();

  const getInitials = (name?: string) => {
    if (!name) return 'PX';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.substring(0, 2).toUpperCase();
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 sm:px-8 flex-shrink-0 sticky top-0 z-30 shadow-xs">
      {/* Left side: Hamburger + Page Title */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="lg:hidden p-2 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          aria-label="Toggle navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight leading-tight">{title}</h2>
          <p className="text-xs text-slate-500 hidden sm:block leading-none mt-0.5">{subtitle}</p>
        </div>
      </div>

      {/* Right side: Quick Actions & Notifications */}
      <div className="flex items-center gap-2 sm:gap-3">
        {user?.role === 'admin' && (
          <button
            type="button"
            onClick={() => onNavigate('/admin/users')}
            className="bg-blue-600 text-white px-3 py-1.5 rounded text-xs font-semibold hover:bg-blue-700 transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <UserCog className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Users</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => onNavigate('/admin/zones')}
          className="border border-slate-200 text-slate-700 px-3 py-1.5 rounded text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center gap-1.5"
        >
          <MapPin className="w-3.5 h-3.5 text-blue-600" />
          <span className="hidden xs:inline">Zones</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('/admin/branches')}
          className="border border-slate-200 text-slate-700 px-3 py-1.5 rounded text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center gap-1.5"
        >
          <Building2 className="w-3.5 h-3.5 text-emerald-600" />
          <span className="hidden xs:inline">Branches</span>
        </button>

        {/* Real-time System & Onboarding Workflow Notifications */}
        <NotificationBell
          onNotificationClick={() => {
            if (user?.role === 'bm') {
              onNavigate('/bm/applications');
            } else if (user?.role === 'hr' || user?.role === 'admin') {
              onNavigate('/hr/applications');
            }
          }}
        />

        {/* User avatar button */}
        <button
          type="button"
          onClick={() => onNavigate('/admin/profile')}
          className="flex items-center gap-2 p-1 pl-2 rounded-lg hover:bg-slate-100 transition-colors ml-1"
          title="View profile"
        >
          <div className="w-8 h-8 rounded-full bg-slate-800 text-white flex items-center justify-center text-[11px] font-bold shadow-xs">
            {getInitials(user?.name)}
          </div>
        </button>
      </div>
    </header>
  );
};
