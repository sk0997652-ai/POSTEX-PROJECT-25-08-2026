import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Search,
  SlidersHorizontal,
  Edit2,
  Power,
  ArrowUpDown,
  AlertTriangle,
} from 'lucide-react';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.js';
import { Branch, Zone } from '../types.js';
import { StatusBadge } from '../components/common/Badge.js';
import { Modal } from '../components/common/Modal.js';

interface BranchesProps {
  onNavigate: (path: string) => void;
}

export const Branches: React.FC<BranchesProps> = ({ onNavigate }) => {
  const { showToast } = useToast();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [zoneFilter, setZoneFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [sortBy, setSortBy] = useState<'name' | 'code' | 'zone' | 'date'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Create Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [zoneId, setZoneId] = useState('');
  const [address, setAddress] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [active, setActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Edit Modal
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [editName, setEditName] = useState('');
  const [editCode, setEditCode] = useState('');
  const [editZoneId, setEditZoneId] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editContact, setEditContact] = useState('');
  const [editActive, setEditActive] = useState(true);
  const [savingEdit, setSavingEdit] = useState(false);
  const [zoneChangeConfirmed, setZoneChangeConfirmed] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [branchesData, zonesData] = await Promise.all([
        api.getBranches().catch(() => []),
        api.getZones().catch(() => []),
      ]);
      setBranches(Array.isArray(branchesData) ? branchesData : []);
      setZones(Array.isArray(zonesData) ? zonesData : []);
    } catch (err: any) {
      showToast('Failed to load branches data', 'error');
      setBranches([]);
      setZones([]);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const activeZones = (zones || []).filter((z) => z.active);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim() || !zoneId) {
      showToast('Branch Name, Code, and Zone are required', 'warning');
      return;
    }

    try {
      setSubmitting(true);
      await api.createBranch({
        name: name.trim(),
        code: code.trim().toUpperCase(),
        zone_id: zoneId,
        address: address.trim(),
        contact_number: contactNumber.trim(),
        active,
      });
      showToast(`Branch "${name}" created successfully`, 'success');
      setIsCreateModalOpen(false);
      setName('');
      setCode('');
      setZoneId('');
      setAddress('');
      setContactNumber('');
      setActive(true);
      fetchData();
    } catch (err: any) {
      showToast(err.message || 'Failed to create branch', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartEdit = (branch: Branch) => {
    setEditingBranch(branch);
    setEditName(branch.name);
    setEditCode(branch.code);
    setEditZoneId(branch.zone_id);
    setEditAddress(branch.address || '');
    setEditContact(branch.contact_number || '');
    setEditActive(branch.active);
    setZoneChangeConfirmed(false);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBranch) return;
    if (!editName.trim() || !editCode.trim() || !editZoneId) {
      showToast('Branch Name, Code, and Zone are required', 'warning');
      return;
    }

    // If changing zone and not confirmed yet, prompt confirmation
    if (editingBranch.zone_id !== editZoneId && !zoneChangeConfirmed) {
      setZoneChangeConfirmed(true);
      showToast('Please confirm reassigning this branch to a different Zone', 'warning');
      return;
    }

    try {
      setSavingEdit(true);
      await api.updateBranch(editingBranch.id, {
        name: editName.trim(),
        code: editCode.trim().toUpperCase(),
        zone_id: editZoneId,
        address: editAddress.trim(),
        contact_number: editContact.trim(),
        active: editActive,
      });
      showToast(`Branch "${editName}" updated successfully`, 'success');
      setEditingBranch(null);
      fetchData();
    } catch (err: any) {
      showToast(err.message || 'Failed to update branch', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggleStatus = async (branch: Branch) => {
    const targetStatus = !branch.active;
    try {
      await api.setBranchStatus(branch.id, targetStatus);
      showToast(`Branch "${branch.name}" ${targetStatus ? 'activated' : 'deactivated'}`, 'success');
      fetchData();
    } catch (err: any) {
      showToast(err.message || 'Failed to update status', 'error');
    }
  };

  // Filter and sort
  const filteredBranches = (branches || [])
    .filter((b) => {
      const matchesSearch =
        b.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (b.zone_name && b.zone_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (b.address && b.address.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (b.contact_number && b.contact_number.includes(searchTerm));

      const matchesZone = zoneFilter === 'ALL' || b.zone_id === zoneFilter;
      const matchesStatus =
        statusFilter === 'ALL'
          ? true
          : statusFilter === 'ACTIVE'
          ? b.active
          : !b.active;

      return matchesSearch && matchesZone && matchesStatus;
    })
    .sort((a, b) => {
      let comp = 0;
      if (sortBy === 'name') comp = a.name.localeCompare(b.name);
      else if (sortBy === 'code') comp = a.code.localeCompare(b.code);
      else if (sortBy === 'zone') comp = (a.zone_name || '').localeCompare(b.zone_name || '');
      else if (sortBy === 'date') comp = new Date(a.created_date).getTime() - new Date(b.created_date).getTime();

      return sortOrder === 'asc' ? comp : -comp;
    });

  return (
    <div className="flex flex-col gap-4">
      {/* Top Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 tracking-tight">Branch Directory</h2>
          <p className="text-xs text-slate-500">Tier 2 operational facilities under geographic zones</p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (activeZones.length === 0) {
              showToast('You must activate at least one Zone first before creating branches', 'warning');
            } else {
              setZoneId(activeZones[0]?.id || '');
              setIsCreateModalOpen(true);
            }
          }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-1.5 rounded text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Create Branch</span>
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
            placeholder="Search by branch name, code, contact..."
            className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center flex-wrap gap-2 w-full md:w-auto justify-end">
          {/* Zone filter dropdown */}
          <select
            value={zoneFilter}
            onChange={(e) => setZoneFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded px-2.5 py-1 text-xs text-slate-700 focus:outline-none focus:border-blue-600"
          >
            <option value="ALL">All Zones ({(zones || []).length})</option>
            {(zones || []).map((z) => (
              <option key={z.id} value={z.id}>
                {z.name} ({z.code}) {!z.active ? '[Inactive]' : ''}
              </option>
            ))}
          </select>

          {/* Status filter */}
          <div className="flex items-center rounded-lg bg-slate-100 p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => setStatusFilter('ALL')}
              className={`px-2.5 py-1 rounded text-xs transition-colors ${
                statusFilter === 'ALL' ? 'bg-white text-slate-900 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({(branches || []).length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('ACTIVE')}
              className={`px-2.5 py-1 rounded text-xs transition-colors ${
                statusFilter === 'ACTIVE' ? 'bg-white text-green-700 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Active ({(branches || []).filter((b) => b.active).length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('INACTIVE')}
              className={`px-2.5 py-1 rounded text-xs transition-colors ${
                statusFilter === 'INACTIVE' ? 'bg-white text-slate-900 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Inactive ({(branches || []).filter((b) => !b.active).length})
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
              <option value="zone">Sort: Zone</option>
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

      {/* Branches Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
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
                  Parent Zone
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
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    Loading branches...
                  </td>
                </tr>
              ) : filteredBranches.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    No matching branches found.
                  </td>
                </tr>
              ) : (
                filteredBranches.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 text-sm font-semibold text-slate-900">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/admin/branches/${b.id}`)}
                        className="hover:text-blue-600 text-left font-semibold"
                      >
                        {b.name}
                      </button>
                      {b.address && (
                        <p className="text-[11px] font-normal text-slate-500 max-w-xs truncate">
                          {b.address}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-slate-600">
                      {b.code}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/admin/zones/${b.zone_id}`)}
                        className="text-slate-800 hover:text-blue-600 font-medium"
                      >
                        {b.zone_name} ({b.zone_code})
                      </button>
                    </td>
                    <td className="px-4 py-3 text-slate-600 font-mono text-[11px]">
                      {b.contact_number || '-'}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge active={b.active} size="sm" />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onNavigate(`/admin/branches/${b.id}`)}
                          className="text-blue-600 font-bold text-[11px] uppercase hover:underline px-1.5 py-1"
                        >
                          View Detail
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartEdit(b)}
                          className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                          title="Edit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(b)}
                          className={`p-1 rounded transition-colors ${
                            b.active
                              ? 'text-green-600 hover:bg-red-50 hover:text-red-600'
                              : 'text-slate-400 hover:bg-green-50 hover:text-green-600'
                          }`}
                          title={b.active ? 'Deactivate' : 'Activate'}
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

      {/* Modal: Create Branch */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create Branch"
        subtitle="Provision a branch serving under an active operational zone"
        maxWidth="md"
      >
        <form onSubmit={handleCreate} className="space-y-4 text-xs">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Target Zone <span className="text-red-500">*</span>
            </label>
            <select
              value={zoneId}
              onChange={(e) => setZoneId(e.target.value)}
              required
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
            >
              <option value="" disabled>Select an active Zone</option>
              {activeZones.map((z) => (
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
                value={name}
                onChange={(e) => setName(e.target.value)}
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
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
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
              value={contactNumber}
              onChange={(e) => setContactNumber(e.target.value)}
              placeholder="e.g. 03001234567"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Branch Address
            </label>
            <textarea
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Full physical address..."
              rows={2}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200">
            <div>
              <div className="text-xs font-bold text-slate-900">Branch Status</div>
              <div className="text-[10px] text-slate-500">Active status enables operations</div>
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
              {submitting ? 'Creating...' : 'Create Branch'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Edit Branch */}
      <Modal
        isOpen={!!editingBranch}
        onClose={() => setEditingBranch(null)}
        title={`Edit Branch: ${editingBranch?.name}`}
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

          {editingBranch && editingBranch.zone_id !== editZoneId && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-[11px]">
                You are changing this branch&apos;s parent zone. Click Save Changes to confirm the reassignment.
              </p>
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
              <div className="text-[10px] text-slate-500">Active status enables branch operations</div>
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
              onClick={() => setEditingBranch(null)}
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
    </div>
  );
};
