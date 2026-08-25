import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  RefreshCw,
  Search,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';
import { useToast } from '../context/ToastContext.js';
import { api } from '../services/api.js';
import { DashboardKPIs, ZoneSummaryItem, AuditLog, Zone } from '../types.js';
import { StatusBadge, ActionBadge, EntityBadge } from '../components/common/Badge.js';
import { Modal } from '../components/common/Modal.js';

interface DashboardProps {
  onNavigate: (path: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [kpis, setKpis] = useState<DashboardKPIs>({
    total_zones: 0,
    active_zones: 0,
    total_branches: 0,
    active_branches: 0,
    inactive_branches: 0,
  });
  const [zoneSummary, setZoneSummary] = useState<ZoneSummaryItem[]>([]);
  const [recentAudit, setRecentAudit] = useState<AuditLog[]>([]);
  const [zoneSearch, setZoneSearch] = useState('');

  // Modals for Quick Actions
  const [isCreateZoneModalOpen, setIsCreateZoneModalOpen] = useState(false);
  const [isCreateBranchModalOpen, setIsCreateBranchModalOpen] = useState(false);
  const [selectedAuditLog, setSelectedAuditLog] = useState<AuditLog | null>(null);

  // Form states for Quick Create Zone
  const [newZoneName, setNewZoneName] = useState('');
  const [newZoneCode, setNewZoneCode] = useState('');
  const [newZoneDesc, setNewZoneDesc] = useState('');
  const [newZoneActive, setNewZoneActive] = useState(true);
  const [submittingZone, setSubmittingZone] = useState(false);

  // Form states for Quick Create Branch
  const [zonesList, setZonesList] = useState<Zone[]>([]);
  const [newBranchName, setNewBranchName] = useState('');
  const [newBranchCode, setNewBranchCode] = useState('');
  const [newBranchZoneId, setNewBranchZoneId] = useState('');
  const [newBranchAddress, setNewBranchAddress] = useState('');
  const [newBranchContact, setNewBranchContact] = useState('');
  const [newBranchActive, setNewBranchActive] = useState(true);
  const [submittingBranch, setSubmittingBranch] = useState(false);

  const fetchDashboardData = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const stats = await api.getStats();
      setKpis(stats.kpis);
      setZoneSummary(stats.zoneSummary);
      setRecentAudit(stats.recentAudit || []);

      const allZones = await api.getZones();
      setZonesList(allZones);
    } catch (err: any) {
      console.error('Failed to fetch dashboard data:', err);
      showToast('Error loading live dashboard metrics', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleCreateZone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newZoneName.trim() || !newZoneCode.trim()) {
      showToast('Zone Name and Zone Code are required', 'warning');
      return;
    }

    try {
      setSubmittingZone(true);
      await api.createZone({
        name: newZoneName.trim(),
        code: newZoneCode.trim().toUpperCase(),
        description: newZoneDesc.trim(),
        active: newZoneActive,
      });
      showToast(`Zone "${newZoneName}" created successfully`, 'success');
      setIsCreateZoneModalOpen(false);
      setNewZoneName('');
      setNewZoneCode('');
      setNewZoneDesc('');
      setNewZoneActive(true);
      fetchDashboardData(true);
    } catch (err: any) {
      showToast(err.message || 'Failed to create zone', 'error');
    } finally {
      setSubmittingZone(false);
    }
  };

  const handleCreateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBranchName.trim() || !newBranchCode.trim() || !newBranchZoneId) {
      showToast('Branch Name, Branch Code, and Zone are required', 'warning');
      return;
    }

    try {
      setSubmittingBranch(true);
      await api.createBranch({
        name: newBranchName.trim(),
        code: newBranchCode.trim().toUpperCase(),
        zone_id: newBranchZoneId,
        address: newBranchAddress.trim(),
        contact_number: newBranchContact.trim(),
        active: newBranchActive,
      });
      showToast(`Branch "${newBranchName}" created successfully`, 'success');
      setIsCreateBranchModalOpen(false);
      setNewBranchName('');
      setNewBranchCode('');
      setNewBranchZoneId('');
      setNewBranchAddress('');
      setNewBranchContact('');
      setNewBranchActive(true);
      fetchDashboardData(true);
    } catch (err: any) {
      showToast(err.message || 'Failed to create branch', 'error');
    } finally {
      setSubmittingBranch(false);
    }
  };

  const activeZonesList = zonesList.filter((z) => z.active);

  const filteredZoneSummary = zoneSummary.filter((z) => {
    const term = zoneSearch.toLowerCase();
    return (
      z.zone_name.toLowerCase().includes(term) ||
      z.zone_code.toLowerCase().includes(term)
    );
  });

  const getAuditLineColor = (action: string) => {
    if (action.includes('CREATED')) return 'bg-blue-500';
    if (action.includes('ACTIVATED')) return 'bg-green-500';
    if (action.includes('DEACTIVATED')) return 'bg-red-500';
    if (action.includes('PASSWORD') || action.includes('PROFILE')) return 'bg-amber-500';
    return 'bg-blue-500';
  };

  const formatRelativeTime = (dateStr: string) => {
    try {
      const diffMs = Date.now() - new Date(dateStr).getTime();
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
      const diffDays = Math.floor(diffHours / 24);
      return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* High Density Metric Cards Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 flex-shrink-0">
        {/* Total Zones */}
        <div
          onClick={() => onNavigate('/admin/zones')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm cursor-pointer hover:border-blue-400 transition-colors"
        >
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Zones</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 font-mono">
            {loading ? '-' : String(kpis.total_zones).padStart(2, '0')}
          </p>
        </div>

        {/* Active Zones */}
        <div
          onClick={() => onNavigate('/admin/zones')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm cursor-pointer hover:border-green-400 transition-colors"
        >
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Active Zones</p>
          <p className="text-2xl font-bold text-green-600 mt-1 font-mono">
            {loading ? '-' : String(kpis.active_zones).padStart(2, '0')}
          </p>
        </div>

        {/* Total Branches */}
        <div
          onClick={() => onNavigate('/admin/branches')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm cursor-pointer hover:border-blue-400 transition-colors"
        >
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Branches</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 font-mono">
            {loading ? '-' : String(kpis.total_branches).padStart(2, '0')}
          </p>
        </div>

        {/* Active Branches */}
        <div
          onClick={() => onNavigate('/admin/branches')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm cursor-pointer hover:border-green-400 transition-colors"
        >
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Active Branches</p>
          <p className="text-2xl font-bold text-green-600 mt-1 font-mono">
            {loading ? '-' : String(kpis.active_branches).padStart(2, '0')}
          </p>
        </div>

        {/* Inactive Branches */}
        <div
          onClick={() => onNavigate('/admin/branches')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm cursor-pointer hover:border-red-400 transition-colors col-span-2 sm:col-span-1"
        >
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Inactive Branches</p>
          <p className="text-2xl font-bold text-red-500 mt-1 font-mono">
            {loading ? '-' : String(kpis.inactive_branches).padStart(2, '0')}
          </p>
        </div>
      </div>

      {/* Main High Density Split: Organization Summary (Zones) + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols (Flex 3 in design): Organization Summary */}
        <section className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2">
            <h3 className="font-bold text-sm text-slate-800">Organization Summary (Zones)</h3>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search zones..."
                  value={zoneSearch}
                  onChange={(e) => setZoneSearch(e.target.value)}
                  className="text-xs border border-slate-200 rounded pl-8 pr-3 py-1 w-44 sm:w-56 focus:outline-none focus:border-blue-600"
                />
              </div>
              <button
                type="button"
                onClick={() => setIsCreateZoneModalOpen(true)}
                className="bg-blue-600 text-white px-3 py-1 rounded text-xs font-semibold hover:bg-blue-700 transition-colors shrink-0"
              >
                + Create Zone
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    Zone Name
                  </th>
                  <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    Code
                  </th>
                  <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider text-center">
                    Branches
                  </th>
                  <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider text-center">
                    Active
                  </th>
                  <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredZoneSummary.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-400">
                      No zones found matching your search.
                    </td>
                  </tr>
                ) : (
                  filteredZoneSummary.map((z) => (
                    <tr
                      key={z.zone_id}
                      className={`hover:bg-slate-50 transition-colors ${!z.active ? 'text-slate-400' : ''}`}
                    >
                      <td className="px-4 py-3 text-sm font-semibold text-slate-900">
                        <button
                          type="button"
                          onClick={() => onNavigate(`/admin/zones/${z.zone_id}`)}
                          className="hover:text-blue-600 text-left font-semibold"
                        >
                          {z.zone_name}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-sm font-mono text-slate-500">
                        {z.zone_code}
                      </td>
                      <td className="px-4 py-3 text-sm text-center font-medium text-slate-800">
                        {z.total_branches}
                      </td>
                      <td className="px-4 py-3 text-sm text-center text-green-600 font-medium">
                        {z.active_branches}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge active={z.active} size="sm" />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onNavigate(`/admin/zones/${z.zone_id}`)}
                          className="text-blue-600 font-bold text-[11px] uppercase hover:underline cursor-pointer"
                        >
                          View Detail
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right Col (Flex 1 in design): Recent Activity */}
        <section className="bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-800">Recent Activity</h3>
            <button
              type="button"
              onClick={() => onNavigate('/admin/activity')}
              className="text-xs text-blue-600 hover:underline font-medium"
            >
              View All
            </button>
          </div>

          <div className="p-4 space-y-4 overflow-y-auto max-h-[420px]">
            {recentAudit.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No recent activity recorded.</p>
            ) : (
              recentAudit.slice(0, 8).map((log) => {
                const detailText =
                  typeof log.details === 'string'
                    ? log.details
                    : log.details?.message || JSON.stringify(log.details);

                const lineColor = getAuditLineColor(log.action);

                return (
                  <div
                    key={log.id}
                    onClick={() => setSelectedAuditLog(log)}
                    className="flex gap-3 cursor-pointer group hover:bg-slate-50 p-1 rounded-md transition-colors"
                  >
                    <div className={`w-1 ${lineColor} rounded shrink-0 self-stretch min-h-[36px]`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-800 group-hover:text-blue-600 transition-colors">
                        {log.action}
                      </p>
                      <p className="text-[10px] text-slate-500 truncate">{detailText}</p>
                      <p className="text-[9px] text-slate-400 mt-1 font-mono uppercase">
                        {formatRelativeTime(log.created_date)}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Modal: Quick Create Zone */}
      <Modal
        isOpen={isCreateZoneModalOpen}
        onClose={() => setIsCreateZoneModalOpen(false)}
        title="Create Zone"
        subtitle="Establish a primary organizational zone for POSTEX logistics"
        maxWidth="md"
      >
        <form onSubmit={handleCreateZone} className="space-y-4 text-xs">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Zone Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={newZoneName}
              onChange={(e) => setNewZoneName(e.target.value)}
              placeholder="e.g. South Zone"
              required
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Zone Code <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={newZoneCode}
              onChange={(e) => setNewZoneCode(e.target.value.toUpperCase())}
              placeholder="e.g. SZ"
              required
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs font-mono uppercase text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Description
            </label>
            <textarea
              value={newZoneDesc}
              onChange={(e) => setNewZoneDesc(e.target.value)}
              placeholder="Operational coverage, regional territory and notes..."
              rows={3}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200">
            <div>
              <div className="text-xs font-bold text-slate-900">Zone Active Status</div>
              <div className="text-[10px] text-slate-500">Active zones can host operational branches</div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={newZoneActive}
                onChange={(e) => setNewZoneActive(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsCreateZoneModalOpen(false)}
              className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingZone}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded disabled:opacity-50 transition-colors"
            >
              {submittingZone ? 'Creating...' : 'Create Zone'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Quick Create Branch */}
      <Modal
        isOpen={isCreateBranchModalOpen}
        onClose={() => setIsCreateBranchModalOpen(false)}
        title="Create Branch"
        subtitle="Provision a branch serving under an active operational zone"
        maxWidth="md"
      >
        <form onSubmit={handleCreateBranch} className="space-y-4 text-xs">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Target Zone <span className="text-red-500">*</span>
            </label>
            <select
              value={newBranchZoneId}
              onChange={(e) => setNewBranchZoneId(e.target.value)}
              required
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
            >
              <option value="" disabled>Select an active Zone</option>
              {activeZonesList.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name} ({z.code})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Branch Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={newBranchName}
                onChange={(e) => setNewBranchName(e.target.value)}
                placeholder="e.g. SIP or Branch A"
                required
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Branch Code <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={newBranchCode}
                onChange={(e) => setNewBranchCode(e.target.value.toUpperCase())}
                placeholder="e.g. SIP"
                required
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs font-mono uppercase text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Contact Number
            </label>
            <input
              type="text"
              value={newBranchContact}
              onChange={(e) => setNewBranchContact(e.target.value)}
              placeholder="e.g. 03001234567"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Branch Address
            </label>
            <textarea
              value={newBranchAddress}
              onChange={(e) => setNewBranchAddress(e.target.value)}
              placeholder="Full physical address / warehouse location..."
              rows={2}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200">
            <div>
              <div className="text-xs font-bold text-slate-900">Branch Status</div>
              <div className="text-[10px] text-slate-500">Active status enables branch operations</div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={newBranchActive}
                onChange={(e) => setNewBranchActive(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsCreateBranchModalOpen(false)}
              className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingBranch}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded disabled:opacity-50 transition-colors"
            >
              {submittingBranch ? 'Creating...' : 'Create Branch'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Audit Log Details */}
      <Modal
        isOpen={!!selectedAuditLog}
        onClose={() => setSelectedAuditLog(null)}
        title="Audit Log Entry"
        subtitle={`Record ID: ${selectedAuditLog?.id}`}
        maxWidth="lg"
      >
        {selectedAuditLog && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-slate-50 border border-slate-200">
              <div>
                <span className="text-slate-400 font-bold uppercase tracking-wider block text-[10px]">Action</span>
                <div className="mt-1"><ActionBadge action={selectedAuditLog.action} /></div>
              </div>
              <div>
                <span className="text-slate-400 font-bold uppercase tracking-wider block text-[10px]">Entity</span>
                <div className="mt-1"><EntityBadge entity={selectedAuditLog.entity_type} /></div>
              </div>
              <div>
                <span className="text-slate-400 font-bold uppercase tracking-wider block text-[10px]">User / Role</span>
                <div className="font-semibold text-slate-900 mt-0.5">{selectedAuditLog.user_name} ({selectedAuditLog.user_role})</div>
              </div>
              <div>
                <span className="text-slate-400 font-bold uppercase tracking-wider block text-[10px]">Timestamp</span>
                <div className="font-mono text-slate-600 mt-0.5">{new Date(selectedAuditLog.created_date).toLocaleString()}</div>
              </div>
            </div>

            <div>
              <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[10px] mb-1">Payload Details</h4>
              <div className="p-3 rounded-lg bg-[#0F172A] text-slate-200 font-mono text-[11px] overflow-x-auto max-h-60">
                <pre>{JSON.stringify(selectedAuditLog.details, null, 2)}</pre>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedAuditLog(null)}
                className="px-4 py-1.5 bg-[#0F172A] text-white text-xs font-semibold rounded hover:bg-slate-800 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
