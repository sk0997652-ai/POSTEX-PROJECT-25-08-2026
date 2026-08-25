import React, { useState, useEffect, useCallback } from 'react';
import {
  MapPin,
  Building2,
  Edit2,
  Power,
  Plus,
  ArrowLeft,
  Calendar,
  Phone,
  AlertTriangle,
} from 'lucide-react';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.js';
import { Zone, Branch } from '../types.js';
import { StatusBadge } from '../components/common/Badge.js';
import { Modal } from '../components/common/Modal.js';

interface ZoneDetailProps {
  zoneId: string;
  onNavigate: (path: string) => void;
}

export const ZoneDetail: React.FC<ZoneDetailProps> = ({ zoneId, onNavigate }) => {
  const { showToast } = useToast();
  const [zone, setZone] = useState<(Zone & { branches: Branch[] }) | null>(null);
  const [loading, setLoading] = useState(true);

  // Edit Modal
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editCode, setEditCode] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editActive, setEditActive] = useState(true);
  const [saving, setSaving] = useState(false);

  // Create Branch Modal for this Zone
  const [isAddBranchModalOpen, setIsAddBranchModalOpen] = useState(false);
  const [branchName, setBranchName] = useState('');
  const [branchCode, setBranchCode] = useState('');
  const [branchAddress, setBranchAddress] = useState('');
  const [branchContact, setBranchContact] = useState('');
  const [branchActive, setBranchActive] = useState(true);
  const [savingBranch, setSavingBranch] = useState(false);

  // Deactivate Warning Modal
  const [isDeactivateWarningOpen, setIsDeactivateWarningOpen] = useState(false);
  const [confirmingDeactivate, setConfirmingDeactivate] = useState(false);

  const fetchZoneData = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.getZoneById(zoneId);
      setZone(data);
      setEditName(data.name);
      setEditCode(data.code);
      setEditDescription(data.description || '');
      setEditActive(data.active);
    } catch (err: any) {
      showToast('Failed to load zone details', 'error');
    } finally {
      setLoading(false);
    }
  }, [zoneId, showToast]);

  useEffect(() => {
    fetchZoneData();
  }, [fetchZoneData]);

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim() || !editCode.trim()) {
      showToast('Zone Name and Code are required', 'warning');
      return;
    }

    try {
      setSaving(true);
      await api.updateZone(zoneId, {
        name: editName.trim(),
        code: editCode.trim().toUpperCase(),
        description: editDescription.trim(),
        active: editActive,
      });
      showToast('Zone details updated successfully', 'success');
      setIsEditModalOpen(false);
      fetchZoneData();
    } catch (err: any) {
      showToast(err.message || 'Failed to update zone', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!zone) return;
    const targetStatus = !zone.active;

    if (!targetStatus && zone.active_branch_count && zone.active_branch_count > 0) {
      setIsDeactivateWarningOpen(true);
      return;
    }

    try {
      await api.setZoneStatus(zone.id, targetStatus);
      showToast(`Zone "${zone.name}" ${targetStatus ? 'activated' : 'deactivated'}`, 'success');
      fetchZoneData();
    } catch (err: any) {
      showToast(err.message || 'Status update failed', 'error');
    }
  };

  const handleConfirmDeactivate = async () => {
    if (!zone) return;
    try {
      setConfirmingDeactivate(true);
      await api.setZoneStatus(zone.id, false, true);
      showToast(`Zone "${zone.name}" deactivated (soft)`, 'success');
      setIsDeactivateWarningOpen(false);
      fetchZoneData();
    } catch (err: any) {
      showToast(err.message || 'Deactivation failed', 'error');
    } finally {
      setConfirmingDeactivate(false);
    }
  };

  const handleAddBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchName.trim() || !branchCode.trim()) {
      showToast('Branch Name and Branch Code are required', 'warning');
      return;
    }

    try {
      setSavingBranch(true);
      await api.createBranch({
        name: branchName.trim(),
        code: branchCode.trim().toUpperCase(),
        zone_id: zoneId,
        address: branchAddress.trim(),
        contact_number: branchContact.trim(),
        active: branchActive,
      });
      showToast(`Branch "${branchName}" created in ${zone?.name}`, 'success');
      setIsAddBranchModalOpen(false);
      setBranchName('');
      setBranchCode('');
      setBranchAddress('');
      setBranchContact('');
      setBranchActive(true);
      fetchZoneData();
    } catch (err: any) {
      showToast(err.message || 'Failed to create branch', 'error');
    } finally {
      setSavingBranch(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="flex items-center gap-3 text-slate-500 text-xs">
          <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <span>Loading zone specification...</span>
        </div>
      </div>
    );
  }

  if (!zone) {
    return (
      <div className="bg-white p-8 rounded-xl border border-slate-200 text-center space-y-4">
        <MapPin className="w-10 h-10 text-slate-300 mx-auto" />
        <h2 className="text-base font-bold text-slate-900">Zone Not Found</h2>
        <p className="text-xs text-slate-500">The requested operational zone ID does not exist in the database.</p>
        <button
          type="button"
          onClick={() => onNavigate('/admin/zones')}
          className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded"
        >
          Return to Zones
        </button>
      </div>
    );
  }

  const inactiveBranchesCount = (zone.branch_count || 0) - (zone.active_branch_count || 0);

  return (
    <div className="flex flex-col gap-4">
      {/* Back Button & Top Navigation */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onNavigate('/admin/zones')}
          className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to All Zones</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsEditModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-50 text-xs font-semibold transition-colors"
          >
            <Edit2 className="w-3.5 h-3.5" />
            <span>Edit Zone</span>
          </button>
          <button
            type="button"
            onClick={handleToggleStatus}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
              zone.active
                ? 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
                : 'bg-green-50 text-green-700 hover:bg-green-100 border border-green-200'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>{zone.active ? 'Deactivate Zone' : 'Activate Zone'}</span>
          </button>
        </div>
      </div>

      {/* Main Zone Banner */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded bg-blue-600 text-white shadow-xs">
                {zone.code}
              </span>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                {zone.name}
              </h1>
              <StatusBadge active={zone.active} size="sm" />
            </div>

            <p className="text-xs text-slate-600 max-w-3xl leading-relaxed">
              {zone.description || 'No detailed description provided for this operational zone.'}
            </p>

            <div className="flex items-center gap-3 text-[11px] text-slate-500 pt-1 font-mono">
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3 text-slate-400" />
                Created: {new Date(zone.created_date).toLocaleDateString()}
              </span>
              <span>•</span>
              <span>Updated: {new Date(zone.updated_date).toLocaleDateString()}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Branches</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 font-mono">{zone.branch_count || 0}</p>
          <p className="text-[10px] text-slate-500 mt-0.5">Assigned under {zone.code}</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Active Branches</p>
          <p className="text-2xl font-bold text-green-600 mt-1 font-mono">{zone.active_branch_count || 0}</p>
          <p className="text-[10px] text-green-600 mt-0.5">Serving operations</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Inactive Branches</p>
          <p className="text-2xl font-bold text-amber-600 mt-1 font-mono">{inactiveBranchesCount}</p>
          <p className="text-[10px] text-amber-600 mt-0.5">Deactivated</p>
        </div>
      </div>

      {/* Branches Belonging to this Zone */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-800">
              Branches in {zone.name}
            </h2>
            <p className="text-[11px] text-slate-500">
              Facilities and logistics hubs operating under this zone
            </p>
          </div>

          <button
            type="button"
            disabled={!zone.active}
            onClick={() => {
              if (!zone.active) {
                showToast('Cannot add branch to an inactive Zone', 'warning');
              } else {
                setIsAddBranchModalOpen(true);
              }
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-semibold rounded transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Branch</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  Branch Name
                </th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  Code
                </th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  Address
                </th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  Contact
                </th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-xs">
              {!zone.branches || zone.branches.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    No branches currently established under this zone.
                  </td>
                </tr>
              ) : (
                zone.branches.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/admin/branches/${b.id}`)}
                        className="hover:text-blue-600 text-left font-semibold"
                      >
                        {b.name}
                      </button>
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-slate-600">
                      {b.code}
                    </td>
                    <td className="px-4 py-3 text-slate-500 max-w-xs truncate">
                      {b.address || '-'}
                    </td>
                    <td className="px-4 py-3 text-slate-600 font-mono text-[11px]">
                      {b.contact_number || '-'}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge active={b.active} size="sm" />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/admin/branches/${b.id}`)}
                        className="text-blue-600 font-bold text-[11px] uppercase hover:underline"
                      >
                        View Branch
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Edit Zone */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title={`Edit Zone: ${zone.name}`}
        subtitle="Update zone metadata"
        maxWidth="md"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Zone Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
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
              value={editCode}
              onChange={(e) => setEditCode(e.target.value.toUpperCase())}
              required
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs font-mono uppercase text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Description
            </label>
            <textarea
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsEditModalOpen(false)}
              className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded disabled:opacity-50 transition-colors"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Add Branch to Zone */}
      <Modal
        isOpen={isAddBranchModalOpen}
        onClose={() => setIsAddBranchModalOpen(false)}
        title={`Add Branch to ${zone.name}`}
        subtitle={`Assigning under parent zone code ${zone.code}`}
        maxWidth="md"
      >
        <form onSubmit={handleAddBranch} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Branch Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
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
                value={branchCode}
                onChange={(e) => setBranchCode(e.target.value.toUpperCase())}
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
              value={branchContact}
              onChange={(e) => setBranchContact(e.target.value)}
              placeholder="e.g. 03001234567"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Branch Address
            </label>
            <textarea
              value={branchAddress}
              onChange={(e) => setBranchAddress(e.target.value)}
              placeholder="Full physical address..."
              rows={2}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsAddBranchModalOpen(false)}
              className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingBranch}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded disabled:opacity-50 transition-colors"
            >
              {savingBranch ? 'Creating...' : 'Create Branch'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Deactivate Warning Confirmation */}
      <Modal
        isOpen={isDeactivateWarningOpen}
        onClose={() => setIsDeactivateWarningOpen(false)}
        title="Confirm Zone Deactivation"
        subtitle="Critical status change warning"
        maxWidth="md"
      >
        <div className="space-y-4 text-xs">
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold">
                Zone &quot;{zone.name}&quot; ({zone.code}) currently hosts{' '}
                <span className="font-extrabold">{zone.active_branch_count} active branch(es)</span>.
              </p>
              <p className="text-amber-800 leading-relaxed text-[11px]">
                Deactivating this Zone will flag its status as Inactive. Historical records remain intact.
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsDeactivateWarningOpen(false)}
              className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDeactivate}
              disabled={confirmingDeactivate}
              className="px-4 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded disabled:opacity-50 transition-colors"
            >
              {confirmingDeactivate ? 'Deactivating...' : 'Confirm Deactivation'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
