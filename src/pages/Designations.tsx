import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Search,
  SlidersHorizontal,
  Edit2,
  Power,
  Award,
  ArrowUpDown,
  Layers,
  Building2,
  Users as UsersIcon
} from 'lucide-react';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.js';
import { Designation, Department } from '../types.js';
import { StatusBadge } from '../components/common/Badge.js';
import { Modal } from '../components/common/Modal.js';

interface DesignationsProps {
  onNavigate: (path: string) => void;
}

export const Designations: React.FC<DesignationsProps> = ({ onNavigate }) => {
  const { showToast } = useToast();
  const [designations, setDesignations] = useState<Designation[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDeptFilter, setSelectedDeptFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [sortBy, setSortBy] = useState<'name' | 'department' | 'date'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Create Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [description, setDescription] = useState('');
  const [active, setActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Edit Modal
  const [editingDesg, setEditingDesg] = useState<Designation | null>(null);
  const [editName, setEditName] = useState('');
  const [editDepartmentId, setEditDepartmentId] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editActive, setEditActive] = useState(true);
  const [savingEdit, setSavingEdit] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [desgData, deptData] = await Promise.all([
        api.getDesignations().catch(() => []),
        api.getDepartments().catch(() => [])
      ]);
      setDesignations(Array.isArray(desgData) ? desgData : []);
      setDepartments(Array.isArray(deptData) ? deptData : []);
    } catch (err: any) {
      showToast('Failed to load designations data', 'error');
      setDesignations([]);
      setDepartments([]);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Check URL query for department filter on mount
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const deptParam = urlParams.get('department_id');
    if (deptParam) {
      setSelectedDeptFilter(deptParam);
    }
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Designation Name is required', 'warning');
      return;
    }
    if (!departmentId) {
      showToast('Please select a Department', 'warning');
      return;
    }

    try {
      setSubmitting(true);
      await api.createDesignation({
        name: name.trim(),
        department_id: departmentId,
        description: description.trim(),
        active,
      });
      showToast(`Designation "${name}" created successfully`, 'success');
      setIsCreateModalOpen(false);
      setName('');
      setDepartmentId('');
      setDescription('');
      setActive(true);
      fetchData();
    } catch (err: any) {
      showToast(err.message || 'Failed to create designation', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartEdit = (desg: Designation) => {
    setEditingDesg(desg);
    setEditName(desg.name);
    setEditDepartmentId(desg.department_id);
    setEditDescription(desg.description || '');
    setEditActive(desg.active);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDesg) return;
    if (!editName.trim()) {
      showToast('Designation Name is required', 'warning');
      return;
    }
    if (!editDepartmentId) {
      showToast('Department is required', 'warning');
      return;
    }

    try {
      setSavingEdit(true);
      await api.updateDesignation(editingDesg.id, {
        name: editName.trim(),
        department_id: editDepartmentId,
        description: editDescription.trim(),
        active: editActive,
      });
      showToast(`Designation "${editName}" updated successfully`, 'success');
      setEditingDesg(null);
      fetchData();
    } catch (err: any) {
      showToast(err.message || 'Failed to update designation', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggleStatus = async (desg: Designation) => {
    const targetStatus = !desg.active;
    try {
      await api.setDesignationStatus(desg.id, targetStatus);
      showToast(`Designation "${desg.name}" ${targetStatus ? 'activated' : 'deactivated'}`, 'success');
      fetchData();
    } catch (err: any) {
      showToast(err.message || 'Status change failed', 'error');
    }
  };

  const activeDepartments = (departments || []).filter((d) => d.active);

  // Filter and Sort Logic
  const filteredDesignations = (designations || [])
    .filter((desg) => {
      const matchesSearch =
        desg.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (desg.department_name && desg.department_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (desg.department_code && desg.department_code.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (desg.description && desg.description.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesDept = selectedDeptFilter === 'ALL' || desg.department_id === selectedDeptFilter;
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && desg.active) ||
        (statusFilter === 'INACTIVE' && !desg.active);
      return matchesSearch && matchesDept && matchesStatus;
    })
    .sort((a, b) => {
      let comparison = 0;
      if (sortBy === 'name') {
        comparison = a.name.localeCompare(b.name);
      } else if (sortBy === 'department') {
        comparison = (a.department_name || '').localeCompare(b.department_name || '');
      } else if (sortBy === 'date') {
        comparison = new Date(a.created_at || '').getTime() - new Date(b.created_at || '').getTime();
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

  const activeCount = (designations || []).filter((d) => d.active).length;
  const inactiveCount = (designations || []).filter((d) => !d.active).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Award className="w-5 h-5 text-blue-600" />
            Designations
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage job titles, functional designations, and departmental role hierarchies
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigate('/admin/departments')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 shadow-xs transition-colors"
          >
            <Layers className="w-4 h-4 text-slate-500" />
            View Departments
          </button>
          <button
            onClick={() => {
              if (activeDepartments.length === 0) {
                showToast('Please create and activate at least one Department first.', 'warning');
                return;
              }
              if (selectedDeptFilter !== 'ALL') {
                setDepartmentId(selectedDeptFilter);
              } else if (activeDepartments.length > 0) {
                setDepartmentId(activeDepartments[0].id);
              }
              setIsCreateModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Designation
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total Designations</div>
            <div className="text-2xl font-black text-slate-900 mt-1">{designations.length}</div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <Award className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold text-emerald-600 uppercase tracking-wider">Active</div>
            <div className="text-2xl font-black text-emerald-700 mt-1">{activeCount}</div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <Power className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Inactive</div>
            <div className="text-2xl font-black text-slate-600 mt-1">{inactiveCount}</div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center font-bold">
            <Power className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold text-purple-600 uppercase tracking-wider">Departments Covered</div>
            <div className="text-2xl font-black text-purple-700 mt-1">{departments.length}</div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
            <Layers className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-3 rounded-xl border border-slate-200/80 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search designations by title, department, or description..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Department Dropdown Filter */}
          <div className="flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
            <select
              value={selectedDeptFilter}
              onChange={(e) => setSelectedDeptFilter(e.target.value)}
              className="px-2.5 py-1 text-xs border border-slate-200 bg-slate-50 rounded-lg text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="ALL">All Departments ({departments.length})</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name} ({dept.code}) {!dept.active ? '[Inactive]' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Status Tabs */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
            {(['ALL', 'ACTIVE', 'INACTIVE'] as const).map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors ${
                  statusFilter === status
                    ? 'bg-white text-blue-600 shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {status === 'ALL' ? 'All' : status === 'ACTIVE' ? 'Active' : 'Inactive'}
              </button>
            ))}
          </div>

          {/* Sort Buttons */}
          <div className="flex items-center gap-1 border-l border-slate-200 pl-2">
            <button
              onClick={() => {
                if (sortBy === 'name') setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                else {
                  setSortBy('name');
                  setSortOrder('asc');
                }
              }}
              className={`p-1.5 rounded-lg border text-xs flex items-center gap-1 ${
                sortBy === 'name' ? 'bg-blue-50 border-blue-200 text-blue-700 font-semibold' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
              title="Sort by Title"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Title</span>
            </button>

            <button
              onClick={() => {
                if (sortBy === 'department') setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                else {
                  setSortBy('department');
                  setSortOrder('asc');
                }
              }}
              className={`p-1.5 rounded-lg border text-xs flex items-center gap-1 ${
                sortBy === 'department' ? 'bg-blue-50 border-blue-200 text-blue-700 font-semibold' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
              title="Sort by Department"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Dept</span>
            </button>
          </div>
        </div>
      </div>

      {/* Designations Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <div className="inline-block animate-spin w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full mb-2"></div>
            <p className="text-xs text-slate-500 font-medium">Loading designations data...</p>
          </div>
        ) : filteredDesignations.length === 0 ? (
          <div className="p-12 text-center">
            <Award className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-slate-800">No designations found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              {searchTerm || selectedDeptFilter !== 'ALL' || statusFilter !== 'ALL'
                ? 'Try adjusting your filter parameters or search query.'
                : 'No designations have been configured yet. Click "Add Designation" to create one.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 text-slate-500 font-semibold uppercase tracking-wider border-b border-slate-200 text-[10px]">
                <tr>
                  <th className="py-3 px-4">Designation Title</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDesignations.map((desg) => (
                  <tr key={desg.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900 flex items-center gap-2">
                        <div className="w-7 h-7 rounded-md bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs shrink-0">
                          <Award className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <span>{desg.name}</span>
                          <div className="text-[10px] text-slate-400 font-normal">
                            Added {desg.created_at ? new Date(desg.created_at).toLocaleDateString() : 'N/A'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 text-slate-800 font-medium text-[11px]">
                        <Layers className="w-3 h-3 text-blue-600 shrink-0" />
                        <span>{desg.department_name || 'Unassigned'}</span>
                        {desg.department_code && (
                          <span className="font-mono text-[9px] text-slate-500 font-bold bg-white px-1 rounded border border-slate-200">
                            {desg.department_code}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs truncate">
                      {desg.description || <span className="text-slate-400 italic">No description</span>}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <StatusBadge status={desg.active ? 'ACTIVE' : 'INACTIVE'} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleStartEdit(desg)}
                          className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                          title="Edit Designation"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleToggleStatus(desg)}
                          className={`p-1.5 rounded-md transition-colors ${
                            desg.active
                              ? 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
                              : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'
                          }`}
                          title={desg.active ? 'Deactivate Designation' : 'Activate Designation'}
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Designation Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Add New Designation"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Designation Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Courier Rider, Dispatch Supervisor, HR Coordinator"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Linked Department <span className="text-rose-500">*</span>
            </label>
            <select
              required
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="">Select Department...</option>
              {activeDepartments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name} ({dept.code})
                </option>
              ))}
            </select>
            <p className="text-[10px] text-slate-500 mt-1">
              Only active departments are available for designation assignment.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Job Description / Notes</label>
            <textarea
              rows={3}
              placeholder="Key responsibilities and role summary..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
            />
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-200">
            <div>
              <div className="text-xs font-semibold text-slate-700">Initial Status</div>
              <div className="text-[10px] text-slate-500">Active designations can be assigned to users and new hires.</div>
            </div>
            <button
              type="button"
              onClick={() => setActive(!active)}
              className={`px-3 py-1 text-xs font-bold rounded-md transition-colors ${
                active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {active ? 'Active' : 'Inactive'}
            </button>
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(false)}
              className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg shadow-xs transition-colors"
            >
              {submitting ? 'Creating...' : 'Create Designation'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Designation Modal */}
      <Modal
        isOpen={!!editingDesg}
        onClose={() => setEditingDesg(null)}
        title="Edit Designation"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Designation Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Linked Department <span className="text-rose-500">*</span>
            </label>
            <select
              required
              value={editDepartmentId}
              onChange={(e) => setEditDepartmentId(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name} ({dept.code}) {!dept.active ? '[Inactive]' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Job Description / Notes</label>
            <textarea
              rows={3}
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
            />
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-200">
            <div>
              <div className="text-xs font-semibold text-slate-700">Designation Status</div>
              <div className="text-[10px] text-slate-500">Toggle whether this designation is active for new assignments.</div>
            </div>
            <button
              type="button"
              onClick={() => setEditActive(!editActive)}
              className={`px-3 py-1 text-xs font-bold rounded-md transition-colors ${
                editActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {editActive ? 'Active' : 'Inactive'}
            </button>
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setEditingDesg(null)}
              className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg shadow-xs transition-colors"
            >
              {savingEdit ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
