import React, { useState, useEffect } from 'react';
import {
  Building2,
  MapPin,
  Clock,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  FileCheck2,
  UserCheck,
  RefreshCw,
  ChevronRight,
  ArrowRight,
  Phone,
  Layers
} from 'lucide-react';
import { api } from '../services/api.js';
import { BmDashboardData, Branch, AuditLog } from '../types.js';

interface BmDashboardProps {
  onNavigate: (path: string) => void;
}

export const BmDashboard: React.FC<BmDashboardProps> = ({ onNavigate }) => {
  const [data, setData] = useState<BmDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.getBmDashboard();
      setData(res);
    } catch (err: any) {
      setError(err.message || 'Failed to load Branch Manager dashboard.');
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
        <RefreshCw className="w-4 h-4 animate-spin text-emerald-600" />
        Loading Branch Manager Workspace & Dedicated Branch Hub...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-4 bg-rose-50 border border-rose-200 rounded-md text-rose-800 text-xs flex items-center justify-between">
        <div className="flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error || 'Branch Manager Dashboard data could not be loaded.'}</span>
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

  const { bm_user, zone, assigned_branch, branch_stats, recent_activity } = data;

  return (
    <div className="space-y-4">
      {/* BM Welcome & Scope Banner */}
      <div className="bg-gradient-to-r from-emerald-950 via-teal-900 to-slate-900 rounded-lg p-4 text-white shadow-xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-sm border-2 border-emerald-400/40 shrink-0">
              {(bm_user.full_name || bm_user.name || 'BM').substring(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold tracking-tight">
                  Welcome, {bm_user.full_name || bm_user.name}
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/30 text-emerald-200 border border-emerald-400/30 uppercase tracking-wider">
                  Branch Manager
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5 flex items-center gap-2 flex-wrap">
                <span>Emp ID: <strong className="font-mono text-white">{bm_user.employee_id}</strong></span>
                <span>•</span>
                <span>Zone: <strong className="text-white">{zone ? `${zone.name} (${zone.code})` : 'Unassigned'}</strong></span>
                <span>•</span>
                <span>
                  Branch:{' '}
                  <strong className="text-white">
                    {assigned_branch ? `${assigned_branch.name} (${assigned_branch.code})` : 'No branch assigned'}
                  </strong>
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={fetchDashboard}
              title="Refresh Dashboard"
              className="p-1.5 bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white rounded-md border border-slate-700 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            {assigned_branch && (
              <button
                type="button"
                onClick={() => onNavigate(`/admin/branches/${assigned_branch.id}`)}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-md text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5"
              >
                <span>Manage Branch Hub</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Dedicated Branch */}
        <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Assigned Branch</span>
            <Building2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-lg font-bold text-slate-900 mt-1 truncate">
            {assigned_branch ? assigned_branch.name : 'Unassigned'}
          </p>
          <p className="text-[10px] text-slate-500 mt-0.5 font-mono">
            {assigned_branch ? `Code: ${assigned_branch.code}` : 'No branch'}
          </p>
        </div>

        {/* Operational Status */}
        <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Hub Status</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-base font-bold text-emerald-700 mt-1">
            {branch_stats?.operational_status || 'OPERATIONAL'}
          </p>
          <p className="text-[10px] text-slate-500 mt-0.5">
            {assigned_branch?.active ? 'Accepting Operations' : 'Inactive'}
          </p>
        </div>

        {/* Pending Onboarding Queue */}
        <div
          onClick={() => onNavigate('/bm/applications')}
          className="bg-amber-50 hover:bg-amber-100 p-3.5 rounded-lg border border-amber-200 shadow-xs cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between text-amber-900">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Awaiting BM Review</span>
            <FileCheck2 className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-amber-950 mt-1">
            {branch_stats?.awaiting_review ?? 0}
          </p>
          <p className="text-[10px] text-amber-800 font-medium mt-0.5 flex items-center gap-1">
            <span>Review Applications</span>
            <ArrowRight className="w-3 h-3" />
          </p>
        </div>

        {/* Security & Access Scope */}
        <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Total Joiners</span>
            <UserCheck className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {branch_stats?.total_applications ?? 0}
          </p>
          <p className="text-[10px] text-slate-500 mt-0.5 truncate">
            {branch_stats?.completed ?? 0} Completed • {branch_stats?.correction_required ?? 0} In Correction
          </p>
        </div>
      </div>

      {/* Dedicated Branch Detailed Overview */}
      {assigned_branch ? (
        <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-200 pb-3 mb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-emerald-50 text-emerald-700 rounded-md border border-emerald-200">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {assigned_branch.name} — Branch Operations Hub
                </h3>
                <p className="text-xs text-slate-500 font-mono">
                  Branch Code: <strong className="text-slate-800">{assigned_branch.code}</strong> • Zone:{' '}
                  <strong className="text-slate-800">{assigned_branch.zone_name}</strong>
                </p>
              </div>
            </div>

            <span
              className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                assigned_branch.active
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-100 text-rose-800 border border-rose-200'
              }`}
            >
              {assigned_branch.active ? 'Active Hub' : 'Inactive Hub'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
              <p className="text-[10px] font-semibold text-slate-400 uppercase">Physical Address</p>
              <p className="font-medium text-slate-800 mt-1">
                {assigned_branch.address || 'Standard Central POSTEX Distribution Facility'}
              </p>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
              <p className="text-[10px] font-semibold text-slate-400 uppercase">Branch Contact</p>
              <p className="font-medium text-slate-800 mt-1 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                <span>{assigned_branch.contact_number || '+92 (0)21 111-POSTEX'}</span>
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-6 text-center text-xs text-slate-500">
          No branch is currently assigned to this Branch Manager profile. Please contact the administrator.
        </div>
      )}

      {/* Recent Activity for Branch */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-slate-600" />
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Recent Branch Activity Logs
            </h3>
          </div>
          <span className="text-[10px] text-slate-400 font-mono">
            {recent_activity.length} recent records
          </span>
        </div>

        {recent_activity.length === 0 ? (
          <p className="p-6 text-center text-xs text-slate-400 italic">
            No recent activity logs recorded for this branch.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {recent_activity.map((log: AuditLog) => (
              <div key={log.id} className="p-3 hover:bg-slate-50 flex items-center justify-between text-xs transition-colors">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[10px] font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                    {log.action}
                  </span>
                  <span className="text-slate-800">
                    {typeof log.details === 'object' ? log.details.message || JSON.stringify(log.details) : log.details}
                  </span>
                </div>
                <span className="text-[10px] text-slate-400 shrink-0 font-mono">
                  {log.created_date ? new Date(log.created_date).toLocaleString() : ''}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
