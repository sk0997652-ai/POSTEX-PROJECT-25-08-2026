import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Search,
  SlidersHorizontal,
  Edit2,
  Power,
  Eye,
  AlertTriangle,
  ArrowUpDown,
} from 'lucide-react';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.js';
import { Zone } from '../types.js';
import { StatusBadge } from '../components/common/Badge.js';
import { Modal } from '../components/common/Modal.js';

interface ZonesProps {
  onNavigate: (path: string) => void;
}

export const Zones: React.FC<ZonesProps> = ({ onNavigate }) => {
  const { showToast } = useToast();
  const [zones, setZones] = useState<Zone[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [sortBy, setSortBy] = useState<'name' | 'code' | 'branches' | 'date'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Create Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [active, setActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Edit Modal
  const [editingZone, setEditingZone] = useState<Zone | null>(null);
  const [editName, setEditName] = useState('');
  const [editCode, setEditCode] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editActive, setEditActive] = useState(true);
  const [savingEdit, setSavingEdit] = useState(false);

  // Deactivate Warning Modal
  const [deactivatingZone, setDeactivatingZone] = useState<Zone | null>(null);
  const [confirmingDeactivate, setConfirmingDeactivate] = useState(false);

  const fetchZones = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.getZones();
      setZones(Array.isArray(data) ? data : []);
    } catch (err: any) {
      showToast('Failed to load zones', 'error');
      setZones([]);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchZones();
  }, [fetchZones]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) {
      showToast('Zone Name and Zone Code are required', 'warning');
      return;
    }

    try {
      setSubmitting(true);
      await api.createZone({
        name: name.trim(),
        code: code.trim().toUpperCase(),
        description: description.trim(),
        active,
      });
      showToast(`Zone "${name}" created successfully`, 'success');
      setIsCreateModalOpen(false);
      setName('');
      setCode('');
      setDescription('');
      setActive(true);
      fetchZones();
    } catch (err: any) {
      showToast(err.message || 'Failed to create zone', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartEdit = (zone: Zone) => {
    setEditingZone(zone);
    setEditName(zone.name);
    setEditCode(zone.code);
    setEditDescription(zone.description || '');
    setEditActive(zone.active);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingZone) return;
    if (!editName.trim() || !editCode.trim()) {
      showToast('Zone Name and Zone Code are required', 'warning');
      return;
    }

    try {
      setSavingEdit(true);
      await api.updateZone(editingZone.id, {
        name: editName.trim(),
        code: editCode.trim().toUpperCase(),
        description: editDescription.trim(),
        active: editActive,
      });
      showToast(`Zone "${editName}" updated successfully`, 'success');
      setEditingZone(null);
      fetchZones();
    } catch (err: any) {
      showToast(err.message || 'Failed to update zone', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggleStatus = async (zone: Zone) => {
    const targetStatus = !zone.active;

    // If deactivating and has active branches, show warning modal first
    if (!targetStatus && zone.active_branch_count && zone.active_branch_count > 0) {
      setDeactivatingZone(zone);
      return;
    }

    try {
      await api.setZoneStatus(zone.id, targetStatus);
      showToast(`Zone "${zone.name}" ${targetStatus ? 'activated' : 'deactivated'}`, 'success');
      fetchZones();
    } catch (err: any) {
      showToast(err.message || 'Status change failed', 'error');
    }
  };

  const handleConfirmDeactivation = async () => {
    if (!deactivatingZone) return;
    try {
      setConfirmingDeactivate(true);
      await api.setZoneStatus(deactivatingZone.id, false, true);
      showToast(`Zone "${deactivatingZone.name}" deactivated`, 'success');
      setDeactivatingZone(null);
      fetchZones();
    } catch (err: any) {
      showToast(err.message || 'Deactivation failed', 'error');
    } finally {
      setConfirmingDeactivate(false);
    }
  };

  // Filter and sort logic
  const filteredZones = (zones || [])
    .filter((z) => {
      const matchesSearch =
        z.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        z.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (z.description && z.description.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesStatus =
        statusFilter === 'ALL'
          ? true
          : statusFilter === 'ACTIVE'
          ? z.active
          : !z.active;

      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      let comp = 0;
      if (sortBy === 'name') comp = a.name.localeCompare(b.name);
      else if (sortBy === 'code') comp = a.code.localeCompare(b.code);
      else if (sortBy === 'branches') comp = (a.branch_count || 0) - (b.branch_count || 0);
      else if (sortBy === 'date') comp = new Date(a.created_date).getTime() - new Date(b.created_date).getTime();

      return sortOrder === 'asc' ? comp : -comp;
    });

  return (
    <div className="flex flex-col gap-4">
      {/* Top Header / Actions */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 tracking-tight">Zone Directory</h2>
          <p className="text-xs text-slate-500">Tier 1 operational geographic territories</p>
        </div>

        <button
          type="button"
          onClick={() => setIsCreateModalOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-1.5 rounded text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Create Zone</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
        {/* Search */}
        <div className="relative w-full md:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search zones by name, code..."
            className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center flex-wrap gap-2 w-full md:w-auto justify-end">
          <div className="flex items-center rounded-lg bg-slate-100 p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => setStatusFilter('ALL')}
              className={`px-2.5 py-1 rounded text-xs transition-colors ${
                statusFilter === 'ALL' ? 'bg-white text-slate-900 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({(zones || []).length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('ACTIVE')}
              className={`px-2.5 py-1 rounded text-xs transition-colors ${
                statusFilter === 'ACTIVE' ? 'bg-white text-green-700 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Active ({(zones || []).filter((z) => z.active).length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('INACTIVE')}
              className={`px-2.5 py-1 rounded text-xs transition-colors ${
                statusFilter === 'INACTIVE' ? 'bg-white text-slate-900 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Inactive ({(zones || []).filter((z) => !z.active).length})
            </button>
          </div>

          <div className="flex items-center gap-1.5 border-l pl-2 border-slate-200 text-xs">
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-transparent border-none text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="name">Sort: Name</option>
              <option value="code">Sort: Code</option>
              <option value="branches">Sort: Branches</option>
              <option value="date">Sort: Date</option>
            </select>
            <button
              type="button"
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              className="p-1 rounded hover:bg-slate-100 text-slate-500"
              title="Toggle sort order"
            >
              <ArrowUpDown className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Zones Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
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
                  Total Branches
                </th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider text-center">
                  Active Branches
                </th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  Created Date
                </th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    Loading zones...
                  </td>
                </tr>
              ) : filteredZones.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    No matching zones found.
                  </td>
                </tr>
              ) : (
                filteredZones.map((z) => (
                  <tr key={z.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 text-sm font-semibold text-slate-900">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/admin/zones/${z.id}`)}
                        className="hover:text-blue-600 text-left font-semibold"
                      >
                        {z.name}
                      </button>
                      {z.description && (
                        <p className="text-[11px] font-normal text-slate-500 max-w-xs truncate">
                          {z.description}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-slate-600">
                      {z.code}
                    </td>
                    <td className="px-4 py-3 text-center font-medium text-slate-800">
                      {z.branch_count || 0}
                    </td>
                    <td className="px-4 py-3 text-center text-green-600 font-medium">
                      {z.active_branch_count || 0}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge active={z.active} size="sm" />
                    </td>
                    <td className="px-4 py-3 text-slate-500 font-mono text-[11px]">
                      {new Date(z.created_date).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onNavigate(`/admin/zones/${z.id}`)}
                          className="text-blue-600 font-bold text-[11px] uppercase hover:underline px-1.5 py-1"
                        >
                          View Detail
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartEdit(z)}
                          className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                          title="Edit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(z)}
                          className={`p-1 rounded transition-colors ${
                            z.active
                              ? 'text-green-600 hover:bg-red-50 hover:text-red-600'
                              : 'text-slate-400 hover:bg-green-50 hover:text-green-600'
                          }`}
                          title={z.active ? 'Deactivate' : 'Activate'}
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Create Zone */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create Zone"
        subtitle="Establish a primary organizational zone for POSTEX logistics"
        maxWidth="md"
      >
        <form onSubmit={handleCreate} className="space-y-4 text-xs">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Zone Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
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
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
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
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Operational coverage and notes..."
              rows={3}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200">
            <div>
              <div className="text-xs font-bold text-slate-900">Zone Operational Status</div>
              <div className="text-[10px] text-slate-500">Active zones can host branches</div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(false)}
              className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded disabled:opacity-50 transition-colors"
            >
              {submitting ? 'Creating...' : 'Create Zone'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Edit Zone */}
      <Modal
        isOpen={!!editingZone}
        onClose={() => setEditingZone(null)}
        title={`Edit Zone: ${editingZone?.name}`}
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

          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200">
            <div>
              <div className="text-xs font-bold text-slate-900">Zone Operational Status</div>
              <div className="text-[10px] text-slate-500">Active status allows branch creation</div>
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
              onClick={() => setEditingZone(null)}
              className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded disabled:opacity-50 transition-colors"
            >
              {savingEdit ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Deactivate Warning Confirmation */}
      <Modal
        isOpen={!!deactivatingZone}
        onClose={() => setDeactivatingZone(null)}
        title="Confirm Zone Deactivation"
        subtitle="Critical status change warning"
        maxWidth="md"
      >
        {deactivatingZone && (
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold">
                  Zone &quot;{deactivatingZone.name}&quot; ({deactivatingZone.code}) has{' '}
                  <span className="font-extrabold">{deactivatingZone.active_branch_count} active branch(es)</span>.
                </p>
                <p className="text-amber-800 leading-relaxed text-[11px]">
                  Deactivating this Zone will set its status to Inactive. Historical branch records remain intact.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDeactivatingZone(null)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeactivation}
                disabled={confirmingDeactivate}
                className="px-4 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded disabled:opacity-50 transition-colors"
              >
                {confirmingDeactivate ? 'Deactivating...' : 'Confirm Deactivation'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
