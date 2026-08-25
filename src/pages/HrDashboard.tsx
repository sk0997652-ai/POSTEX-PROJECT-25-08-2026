import React, { useState, useEffect } from 'react';
import {
  Users as UsersIcon,
  Building2,
  MapPin,
  Clock,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  FileCheck2,
  UserPlus,
  RefreshCw,
  ChevronRight,
  ArrowRight,
  Send,
  FileEdit,
  XCircle,
  HelpCircle,
  Briefcase
} from 'lucide-react';
import { api } from '../services/api.js';
import { HrDashboardData, HrStats, Branch, AuditLog, OnboardingApplication } from '../types.js';
import { CreateNewJoinerModal } from '../components/onboarding/CreateNewJoinerModal.js';

interface HrDashboardProps {
  onNavigate: (path: string) => void;
}

export const HrDashboard: React.FC<HrDashboardProps> = ({ onNavigate }) => {
  const [data, setData] = useState<HrDashboardData | null>(null);
  const [stats, setStats] = useState<HrStats | null>(null);
  const [recentJoiners, setRecentJoiners] = useState<OnboardingApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError(null);
      const [dashboardRes, statsRes, appsRes] = await Promise.all([
        api.getHrDashboard(),
        api.getHrStats(),
        api.getApplications({ limit: 5 }),
      ]);
      setData(dashboardRes);
      setStats(statsRes);
      setRecentJoiners(appsRes);
    } catch (err: any) {
      setError(err.message || 'Failed to load HR dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="p-8 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
        <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
        Loading HR Workspace, Onboarding Statistics & Scoped Branches...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-4 bg-rose-50 border border-rose-200 rounded-md text-rose-800 text-xs flex items-center justify-between">
        <div className="flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error || 'HR Dashboard data could not be loaded.'}</span>
        </div>
        <button
          type="button"
          onClick={fetchDashboard}
          className="underline font-semibold hover:text-rose-900"
        >
          Retry
        </button>
      </div>
    );
  }

  const { hr_user, zone, assigned_branches, active_branches_count, recent_activity } = data;

  const handleJoinerCreated = (newApp: OnboardingApplication) => {
    setRecentJoiners((prev) => [newApp, ...prev.slice(0, 4)]);
    fetchDashboard();
  };

  return (
    <div className="space-y-5">
      {/* HR Welcome & Scope Banner */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 rounded-xl p-5 text-white shadow-xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-blue-600 text-white font-black flex items-center justify-center text-sm border-2 border-blue-400/40 shrink-0 shadow-xs">
              {(hr_user.full_name || hr_user.name || 'HR').substring(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold tracking-tight">
                  Welcome, {hr_user.full_name || hr_user.name}
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/30 text-blue-200 border border-blue-400/30 uppercase tracking-wider">
                  HR Specialist
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5 flex items-center gap-2 flex-wrap">
                <span>Emp ID: <strong className="font-mono text-white">{hr_user.employee_id}</strong></span>
                <span>•</span>
                <span>Zone: <strong className="text-white">{zone ? `${zone.name} (${zone.code})` : 'Unassigned'}</strong></span>
                <span>•</span>
                <span>Branch Scope: <strong className="text-white">{assigned_branches.length} Authorized Branches</strong></span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold shadow-xs transition-colors flex items-center gap-1.5"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Create New Joiner</span>
            </button>
            <button
              type="button"
              onClick={fetchDashboard}
              title="Refresh Dashboard"
              className="p-1.5 bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg border border-slate-700 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Real Statistics: Realtime Onboarding Pipeline (Strictly from authorized branches) */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
            <FileCheck2 className="w-4 h-4 text-blue-600" />
            <span>Onboarding Pipeline (Authorized Branches Scope)</span>
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('/hr/applications')}
            className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1"
          >
            <span>View All Joiner Applications</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-2.5">
          {/* Total Joiners */}
          <div
            onClick={() => onNavigate('/hr/applications')}
            className="bg-white p-3 rounded-lg border border-slate-200 hover:border-blue-400 cursor-pointer shadow-2xs transition-all"
          >
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Total Joiners</span>
            <span className="text-xl font-black text-slate-900 mt-0.5 block">{stats?.total ?? 0}</span>
            <span className="text-[9px] text-slate-400">All dossier records</span>
          </div>

          {/* Draft */}
          <div
            onClick={() => onNavigate('/hr/applications')}
            className="bg-white p-3 rounded-lg border border-slate-200 hover:border-slate-400 cursor-pointer shadow-2xs transition-all"
          >
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Draft</span>
            <span className="text-xl font-black text-slate-700 mt-0.5 block">{stats?.draft ?? 0}</span>
            <span className="text-[9px] text-slate-400">Not started yet</span>
          </div>

          {/* In Progress */}
          <div
            onClick={() => onNavigate('/hr/applications')}
            className="bg-white p-3 rounded-lg border border-blue-200 bg-blue-50/20 hover:border-blue-400 cursor-pointer shadow-2xs transition-all"
          >
            <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider block">In Progress</span>
            <span className="text-xl font-black text-blue-600 mt-0.5 block">{stats?.in_progress ?? 0}</span>
            <span className="text-[9px] text-blue-500">Employee filling</span>
          </div>

          {/* Submitted */}
          <div
            onClick={() => onNavigate('/hr/applications')}
            className="bg-white p-3 rounded-lg border border-indigo-200 hover:border-indigo-400 cursor-pointer shadow-2xs transition-all"
          >
            <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider block">Submitted</span>
            <span className="text-xl font-black text-indigo-600 mt-0.5 block">{stats?.submitted ?? 0}</span>
            <span className="text-[9px] text-indigo-500">Ready for review</span>
          </div>

          {/* BM Review */}
          <div
            onClick={() => onNavigate('/hr/applications')}
            className="bg-white p-3 rounded-lg border border-amber-200 bg-amber-50/20 hover:border-amber-400 cursor-pointer shadow-2xs transition-all"
          >
            <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider block">BM Review</span>
            <span className="text-xl font-black text-amber-600 mt-0.5 block">{stats?.bm_review ?? 0}</span>
            <span className="text-[9px] text-amber-500">Branch Manager queue</span>
          </div>

          {/* Correction Required */}
          <div
            onClick={() => onNavigate('/hr/applications')}
            className="bg-white p-3 rounded-lg border border-orange-200 hover:border-orange-400 cursor-pointer shadow-2xs transition-all"
          >
            <span className="text-[10px] font-bold text-orange-700 uppercase tracking-wider block">Correction Req.</span>
            <span className="text-xl font-black text-orange-600 mt-0.5 block">{stats?.correction_required ?? 0}</span>
            <span className="text-[9px] text-orange-500">Returned to employee</span>
          </div>

          {/* HR Review */}
          <div
            onClick={() => onNavigate('/hr/applications')}
            className="bg-white p-3 rounded-lg border border-purple-200 bg-purple-50/20 hover:border-purple-400 cursor-pointer shadow-2xs transition-all"
          >
            <span className="text-[10px] font-bold text-purple-700 uppercase tracking-wider block">HR Review</span>
            <span className="text-xl font-black text-purple-600 mt-0.5 block">{stats?.hr_review ?? 0}</span>
            <span className="text-[9px] text-purple-500">Awaiting HR seal</span>
          </div>

          {/* Completed */}
          <div
            onClick={() => onNavigate('/hr/applications')}
            className="bg-white p-3 rounded-lg border border-emerald-200 bg-emerald-50/20 hover:border-emerald-400 cursor-pointer shadow-2xs transition-all"
          >
            <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block">Completed</span>
            <span className="text-xl font-black text-emerald-600 mt-0.5 block">{stats?.completed ?? 0}</span>
            <span className="text-[9px] text-emerald-500">Successfully inducted</span>
          </div>

          {/* Rejected */}
          <div
            onClick={() => onNavigate('/hr/applications')}
            className="bg-white p-3 rounded-lg border border-rose-200 hover:border-rose-400 cursor-pointer shadow-2xs transition-all"
          >
            <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wider block">Rejected</span>
            <span className="text-xl font-black text-rose-600 mt-0.5 block">{stats?.rejected ?? 0}</span>
            <span className="text-[9px] text-rose-500">Declined induction</span>
          </div>
        </div>
      </div>

      {/* Recent Onboarding Joiners Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UsersIcon className="w-4 h-4 text-blue-600" />
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Recent Joiners in Authorized Scope
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/hr/applications')}
            className="text-xs font-semibold text-blue-600 hover:text-blue-800"
          >
            View All ({stats?.total ?? 0})
          </button>
        </div>

        {recentJoiners.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            No joiners found in your authorized branches. Click "Create New Joiner" to initiate onboarding.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700 border-collapse">
              <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4">Joining ID</th>
                  <th className="py-2.5 px-4">Candidate Name</th>
                  <th className="py-2.5 px-4">Branch</th>
                  <th className="py-2.5 px-4">Position</th>
                  <th className="py-2.5 px-4">Type</th>
                  <th className="py-2.5 px-4">Progress</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentJoiners.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2.5 px-4 font-mono font-bold text-blue-600">{app.application_id}</td>
                    <td className="py-2.5 px-4 font-bold text-slate-900">{app.employee_name}</td>
                    <td className="py-2.5 px-4 text-slate-600">{app.branch_name || app.branch_id}</td>
                    <td className="py-2.5 px-4 text-slate-600">{app.position}</td>
                    <td className="py-2.5 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                        {app.employment_type}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-mono font-semibold text-blue-600">{app.form_progress}%</td>
                    <td className="py-2.5 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 uppercase">
                        {app.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onNavigate('/hr/applications')}
                        className="text-xs font-semibold text-blue-600 hover:text-blue-800"
                      >
                        Inspect Dossier →
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Assigned Branches Section */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-blue-600" />
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Assigned Operational Branches ({assigned_branches.length})
            </h3>
          </div>
          <span className="text-[11px] text-slate-500">
            HR access strictly isolated to these branches
          </span>
        </div>

        {assigned_branches.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-xs">
            No branches have been assigned to your HR profile yet. Please contact the Main Admin.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 p-3">
            {assigned_branches.map((branch) => (
              <div
                key={branch.id}
                onClick={() => onNavigate(`/admin/branches/${branch.id}`)}
                className="p-3 bg-slate-50 hover:bg-blue-50/50 border border-slate-200 hover:border-blue-300 rounded-lg cursor-pointer transition-all group"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                      {branch.name}
                    </h4>
                    <p className="text-[10px] font-mono text-slate-500">Code: {branch.code}</p>
                  </div>
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                      branch.active
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {branch.active ? 'ACTIVE' : 'INACTIVE'}
                  </span>
                </div>

                <div className="mt-2.5 pt-2 border-t border-slate-200 text-[10px] text-slate-600 space-y-0.5">
                  <p className="truncate">
                    <strong>Address:</strong> {branch.address || 'Standard Hub'}
                  </p>
                  <p>
                    <strong>City:</strong> {branch.city || 'Pakistan'}
                  </p>
                </div>

                <div className="mt-2 text-[10px] font-semibold text-blue-600 flex items-center justify-end gap-1 group-hover:translate-x-0.5 transition-transform">
                  <span>View Branch Hub</span>
                  <ChevronRight className="w-3 h-3" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Joiner Modal */}
      <CreateNewJoinerModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={handleJoinerCreated}
        currentUser={hr_user}
      />
    </div>
  );
};
