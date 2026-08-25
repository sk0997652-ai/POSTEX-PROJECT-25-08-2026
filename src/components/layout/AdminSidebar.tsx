import React from 'react';
import {
  LayoutDashboard,
  MapPin,
  Building2,
  Network,
  Settings,
  UserCircle2,
  ShieldCheck,
  History,
  LogOut,
  Users as UsersIcon,
  Shield,
  Briefcase,
  FileCheck2,
  ExternalLink,
  UserPlus,
  BarChart3,
  FolderArchive,
  Layers,
  Award
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.js';

interface AdminSidebarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  currentPath,
  onNavigate,
  isOpen,
  onClose,
}) => {
  const { user, logout } = useAuth();
  const role = user?.role || 'admin';

  // Role-specific Navigation Sections
  const getNavSections = () => {
    if (role === 'admin') {
      return [
        {
          label: 'Main',
          items: [
            { name: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
          ],
        },
        {
          label: 'Digital Onboarding',
          items: [
            { name: 'Joiner Applications', path: '/hr/applications', icon: FileCheck2 },
            { name: 'Digital Records', path: '/admin/digital-records', icon: FolderArchive },
            { name: 'Reports & Analytics', path: '/admin/reports', icon: BarChart3 },
          ],
        },
        {
          label: 'User Management',
          items: [
            { name: 'Users & Roles', path: '/admin/users', icon: UsersIcon },
          ],
        },
        {
          label: 'Organization',
          items: [
            { name: 'Zones', path: '/admin/zones', icon: MapPin },
            { name: 'Branches', path: '/admin/branches', icon: Building2 },
            { name: 'Organization Tree', path: '/admin/organization', icon: Network },
            { name: 'Departments', path: '/admin/departments', icon: Layers },
            { name: 'Designations', path: '/admin/designations', icon: Award },
          ],
        },
        {
          label: 'Administration',
          items: [
            { name: 'Settings', path: '/admin/settings/organization', icon: Settings },
            { name: 'Profile', path: '/admin/profile', icon: UserCircle2 },
            { name: 'Security', path: '/admin/security', icon: ShieldCheck },
          ],
        },
        {
          label: 'Audit & Compliance',
          items: [
            { name: 'Activity Log', path: '/admin/activity', icon: History },
          ],
        },
      ];
    }

    if (role === 'hr') {
      return [
        {
          label: 'HR Workspace',
          items: [
            { name: 'HR Dashboard', path: '/hr/dashboard', icon: LayoutDashboard },
          ],
        },
        {
          label: 'Digital Onboarding',
          items: [
            { name: 'Joiner Applications', path: '/hr/applications', icon: FileCheck2 },
            { name: 'Digital Records', path: '/hr/digital-records', icon: FolderArchive },
            { name: 'Reports & Analytics', path: '/hr/reports', icon: BarChart3 },
          ],
        },
        {
          label: 'Assigned Scope',
          items: [
            { name: 'Assigned Branches', path: '/admin/branches', icon: Building2 },
            { name: 'Assigned Zone', path: '/admin/zones', icon: MapPin },
            { name: 'Organization View', path: '/admin/organization', icon: Network },
          ],
        },
        {
          label: 'Account & Security',
          items: [
            { name: 'My Profile', path: '/admin/profile', icon: UserCircle2 },
            { name: 'Security Settings', path: '/admin/security', icon: ShieldCheck },
            { name: 'Scoped Activity', path: '/admin/activity', icon: History },
          ],
        },
      ];
    }

    // Branch Manager
    return [
      {
        label: 'Branch Workspace',
        items: [
          { name: 'Branch Dashboard', path: '/bm/dashboard', icon: LayoutDashboard },
          { name: 'Branch Applications', path: '/bm/applications', icon: FileCheck2 },
          { name: 'Digital Records', path: '/bm/digital-records', icon: FolderArchive },
          { name: 'Branch Reports', path: '/bm/reports', icon: BarChart3 },
        ],
      },
      {
        label: 'Assigned Facility',
        items: [
          { name: 'My Branch Hub', path: '/admin/branches', icon: Building2 },
          { name: 'My Parent Zone', path: '/admin/zones', icon: MapPin },
          { name: 'Organization Structure', path: '/admin/organization', icon: Network },
        ],
      },
      {
        label: 'Account & Security',
        items: [
          { name: 'My Profile', path: '/admin/profile', icon: UserCircle2 },
          { name: 'Security Settings', path: '/admin/security', icon: ShieldCheck },
          { name: 'Branch Activity', path: '/admin/activity', icon: History },
        ],
      },
    ];
  };

  const navSections = getNavSections();

  const handleItemClick = (path: string) => {
    onNavigate(path);
    if (window.innerWidth < 1024) {
      onClose();
    }
  };

  const handleLogout = async () => {
    await logout();
    onNavigate('/login');
  };

  const getInitials = (name?: string) => {
    if (!name) return 'PX';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.substring(0, 2).toUpperCase();
  };

  const getRoleLabel = () => {
    if (role === 'admin') return 'Super Administrator';
    if (role === 'hr') return 'HR Specialist';
    if (role === 'bm') return 'Branch Manager';
    return 'Staff User';
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Fixed Sidebar */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-60 bg-slate-900 text-slate-300 flex flex-col transition-transform duration-200 ease-in-out border-r border-slate-800 ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="h-14 px-4 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center font-black text-white text-xs shadow-md shadow-blue-500/20">
              PX
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-black text-white tracking-wider leading-none">
                POSTEX
              </span>
              <span className="text-[10px] text-slate-400 font-medium leading-tight">
                HR & ONBOARDING
              </span>
            </div>
          </div>
          <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-800 text-blue-400 border border-slate-700">
            PHASE 3
          </span>
        </div>

        {/* User Scope / Identity Card in Sidebar */}
        <div className="px-3 py-2.5 border-b border-slate-800/80 bg-slate-950/40 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 text-slate-200 flex items-center justify-center text-[10px] font-bold shrink-0">
              {getInitials(user?.full_name || user?.name)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-bold text-white truncate leading-tight">
                {user?.full_name || user?.name || 'Administrator'}
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[9px] text-blue-400 font-semibold truncate leading-none">
                  {getRoleLabel()}
                </span>
                {user?.employee_id && (
                  <span className="text-[8px] font-mono text-slate-400 bg-slate-800 px-1 rounded">
                    {user.employee_id}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Link List */}
        <div className="flex-1 overflow-y-auto px-2 py-3 space-y-4 scrollbar-thin scrollbar-thumb-slate-700">
          {navSections.map((section, idx) => (
            <div key={idx} className="space-y-1">
              <div className="px-2 text-[10px] font-bold text-slate-300 uppercase tracking-wider">
                {section.label}
              </div>
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentPath === item.path || (item.path !== '/admin/dashboard' && item.path !== '/hr/dashboard' && item.path !== '/bm/dashboard' && currentPath.startsWith(item.path));
                  return (
                    <button
                      key={item.path}
                      onClick={() => handleItemClick(item.path)}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors text-left ${
                        isActive
                          ? 'bg-blue-600 text-white font-semibold shadow-xs'
                          : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                      <span className="truncate">{item.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Quick Access to Employee Portal */}
          <div className="pt-2 border-t border-slate-800/80">
            <div className="px-2 text-[10px] font-bold text-slate-300 uppercase tracking-wider mb-1">
              Portals
            </div>
            <button
              type="button"
              onClick={() => handleItemClick('/employee/login')}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs font-medium text-emerald-400 bg-emerald-950/40 hover:bg-emerald-900/50 border border-emerald-800/50 transition-colors"
            >
              <span className="flex items-center gap-2">
                <UserPlus className="w-3.5 h-3.5" />
                <span>Employee Portal</span>
              </span>
              <ExternalLink className="w-3 h-3 opacity-70" />
            </button>
          </div>
        </div>

        {/* Sidebar Footer Logout */}
        <div className="p-3 border-t border-slate-800 bg-slate-950/60 shrink-0">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-950/30 rounded-md transition-colors font-medium"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
};
