import React, { useState, useEffect, useCallback } from 'react';
import {
  Building2,
  MapPin,
  Edit2,
  Power,
  ArrowLeft,
  Calendar,
  Phone,
  ChevronRight,
  AlertTriangle,
} from 'lucide-react';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.js';
import { Branch, Zone } from '../types.js';
import { StatusBadge } from '../components/common/Badge.js';
import { Modal } from '../components/common/Modal.js';

interface BranchDetailProps {
  branchId: string;
  onNavigate: (path: string) => void;
}

export const BranchDetail: React.FC<BranchDetailProps> = ({ branchId, onNavigate }) => {
  const { showToast } = useToast();
  const [branch, setBranch] = useState<Branch | null>(null);
  const [zones, setZones] = useState<Zone[]>([]);
  const [loading, setLoading] = useState(true);

  // Edit Modal
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editCode, setEditCode] = useState('');
  const [editZoneId, setEditZoneId] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editContact, setEditContact] = useState('');
  const [editActive, setEditActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [zoneChangeConfirmed, setZoneChangeConfirmed] = useState(false);

  const fetchBranchData = useCallback(async () => {
    try {
      setLoading(true);
      const [branchData, zonesData] = await Promise.all([
        api.getBranchById(branchId),
        api.getZones(),
      ]);
      setBranch(branchData);
      setZones(zonesData);
      setEditName(branchData.name);
      setEditCode(branchData.code);
      setEditZoneId(branchData.zone_id);
      setEditAddress(branchData.address || '');
      setEditContact(branchData.contact_number || '');
      setEditActive(branchData.active);
    } catch (err: any) {
      showToast('Failed to load branch details', 'error');
    } finally {
      setLoading(false);
    }
  }, [branchId, showToast]);

  useEffect(() => {
    fetchBranchData();
  }, [fetchBranchData]);

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!branch) return;

    if (!editName.trim() || !editCode.trim() || !editZoneId) {
      showToast('Branch Name, Code, and Zone are required', 'warning');
      return;
    }

    const hasZoneChanged = editZoneId !== branch.zone_id;
    if (hasZoneChanged && !zoneChangeConfirmed) {
      setZoneChangeConfirmed(true);
      return;
    }

    try {
      setSaving(true);
      await api.updateBranch(branchId, {
        name: editName.trim(),
        code: editCode.trim().toUpperCase(),
        zone_id: editZoneId,
        address: editAddress.trim(),
        contact_number: editContact.trim(),
        active: editActive,
      });
      showToast('Branch details updated successfully', 'success');
      setIsEditModalOpen(false);
      setZoneChangeConfirmed(false);
      fetchBranchData();
    } catch (err: any) {
      showToast(err.message || 'Failed to update branch', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!branch) return;
    const targetStatus = !branch.active;
    try {
      await api.setBranchStatus(branch.id, targetStatus);
      showToast(`Branch "${branch.name}" ${targetStatus ? 'activated' : 'deactivated'}`, 'success');
      fetchBranchData();
    } catch (err: any) {
      showToast(err.message || 'Status update failed', 'error');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="flex items-center gap-3 text-slate-500 text-xs">
          <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <span>Loading branch specification...</span>
        </div>
      </div>
    );
  }

  if (!branch) {
    return (
      <div className="bg-white p-8 rounded-xl border border-slate-200 text-center space-y-4">
        <Building2 className="w-10 h-10 text-slate-300 mx-auto" />
        <h2 className="text-base font-bold text-slate-900">Branch Not Found</h2>
        <p className="text-xs text-slate-500">The requested branch ID does not exist in the database.</p>
        <button
          type="button"
          onClick={() => onNavigate('/admin/branches')}
          className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded"
        >
          Return to Branches
        </button>
      </div>
    );
  }

  const currentZone = zones.find((z) => z.id === branch.zone_id);

  return (
    <div className="flex flex-col gap-4">
      {/* Back Button & Top Navigation */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onNavigate('/admin/branches')}
          className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to All Branches</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setEditName(branch.name);
              setEditCode(branch.code);
              setEditZoneId(branch.zone_id);
              setEditAddress(branch.address || '');
              setEditContact(branch.contact_number || '');
              setEditActive(branch.active);
              setZoneChangeConfirmed(false);
              setIsEditModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-50 text-xs font-semibold transition-colors"
          >
            <Edit2 className="w-3.5 h-3.5" />
            <span>Edit Branch</span>
          </button>
          <button
            type="button"
            onClick={handleToggleStatus}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
              branch.active
                ? 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
                : 'bg-green-50 text-green-700 hover:bg-green-100 border border-green-200'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>{branch.active ? 'Deactivate Branch' : 'Activate Branch'}</span>
          </button>
        </div>
      </div>

      {/* Main Branch Banner */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded bg-blue-600 text-white shadow-xs">
                {branch.code}
              </span>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                {branch.name}
              </h1>
              <StatusBadge active={branch.active} size="sm" />
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-600">
              <span className="font-semibold text-slate-500 uppercase tracking-wider text-[10px]">Zone:</span>
              <button
                type="button"
                onClick={() => onNavigate(`/admin/zones/${branch.zone_id}`)}
                className="font-bold text-blue-600 hover:underline inline-flex items-center gap-1"
              >
                <span>{branch.zone_name || currentZone?.name} ({branch.zone_code || currentZone?.code})</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>

            <div className="flex items-center gap-3 text-[11px] text-slate-500 pt-1 font-mono">
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3 text-slate-400" />
                Created: {new Date(branch.created_date).toLocaleDateString()}
              </span>
              <span>•</span>
              <span>Updated: {new Date(branch.updated_date).toLocaleDateString()}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Detail Specifications Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Contact & Location Info */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Operational Facility Info
          </h3>

          <div className="space-y-3 text-xs">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Official Contact Number
              </span>
              <div className="flex items-center gap-2 text-slate-900 font-mono font-bold mt-1">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                <span>{branch.contact_number || 'No contact phone recorded'}</span>
              </div>
            </div>

            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Physical Facility Address
              </span>
              <div className="flex items-start gap-2 text-slate-700 mt-1 leading-relaxed">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                <span>{branch.address || 'No physical address specified for this facility.'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Parent Zone Assignment */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Hierarchy Link
          </h3>

          <div className="space-y-3 text-xs">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Parent Administrative Zone
              </span>
              <div className="flex items-center justify-between mt-1 p-3 rounded-lg bg-slate-50 border border-slate-200">
                <div>
                  <div className="font-bold text-slate-900">{branch.zone_name}</div>
                  <div className="text-[10px] font-mono text-slate-500">Code: {branch.zone_code}</div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(`/admin/zones/${branch.zone_id}`)}
                  className="text-blue-600 font-bold text-[11px] uppercase hover:underline"
                >
                  View Zone Spec
                </button>
              </div>
            </div>

            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Hierarchy Level
              </span>
              <p className="text-[11px] text-slate-600 mt-1 font-mono">
                Tier 2: POSTEX Operational Branch
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Modal: Edit Branch */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setZoneChangeConfirmed(false);
        }}
        title={`Edit Branch: ${branch.name}`}
        subtitle="Update branch details and parent zone assignment"
        maxWidth="md"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Parent Zone <span className="text-red-500">*</span>
            </label>
            <select
              value={editZoneId}
              onChange={(e) => {
                setEditZoneId(e.target.value);
                setZoneChangeConfirmed(false);
              }}
              required
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
            >
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name} ({z.code}) {!z.active ? '[Inactive]' : ''}
                </option>
              ))}
            </select>
          </div>

          {editZoneId !== branch.zone_id && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-[11px]">
                <p className="font-bold">Zone Reassignment Warning:</p>
                <p>This branch will be detached from {branch.zone_name} and linked to the newly selected zone.</p>
                {!zoneChangeConfirmed && (
                  <p className="mt-1 text-amber-700 font-semibold">Click &apos;Confirm &amp; Save&apos; to proceed.</p>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Branch Name <span className="text-red-500">*</span>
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
                Branch Code <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={editCode}
                onChange={(e) => setEditCode(e.target.value.toUpperCase())}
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
              value={editContact}
              onChange={(e) => setEditContact(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Branch Address
            </label>
            <textarea
              value={editAddress}
              onChange={(e) => setEditAddress(e.target.value)}
              rows={2}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200">
            <div>
              <div className="text-xs font-bold text-slate-900">Branch Status</div>
              <div className="text-[10px] text-slate-500">Active status enables operational functions</div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={editActive}
                onChange={(e) => setEditActive(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setIsEditModalOpen(false);
                setZoneChangeConfirmed(false);
              }}
              className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded disabled:opacity-50 transition-colors"
            >
              {saving ? 'Saving...' : editZoneId !== branch.zone_id && !zoneChangeConfirmed ? 'Confirm & Save' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
