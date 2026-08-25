import React, { useState, useEffect, useMemo } from 'react';
import {
  Users as UsersIcon,
  UserPlus,
  Search,
  Filter,
  Shield,
  UserCheck,
  Building2,
  MapPin,
  MoreVertical,
  KeyRound,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  Eye,
  Edit2,
  Power,
  RefreshCw,
  Copy,
  Check,
  ChevronRight,
  ShieldAlert,
  ShieldCheck,
  UserCog,
  UserCircle2,
  FileText,
  Lock,
  Mail,
  Phone,
  Briefcase,
  Layers,
  X
} from 'lucide-react';
import { api, ApiError } from '../services/api.js';
import { User, UserRole, Zone, Branch, AuditLog, Department, Designation } from '../types.js';

export const Users: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [designations, setDesignations] = useState<Designation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [zoneFilter, setZoneFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createRole, setCreateRole] = useState<'hr' | 'bm' | 'admin'>('hr');
  
  const [viewUser, setViewUser] = useState<User | null>(null);
  const [viewUserLogs, setViewUserLogs] = useState<AuditLog[]>([]);
  const [loadingViewLogs, setLoadingViewLogs] = useState(false);

  const [editUser, setEditUser] = useState<User | null>(null);
  const [statusModalUser, setStatusModalUser] = useState<User | null>(null);
  const [resetModalUser, setResetModalUser] = useState<User | null>(null);

  // Password reset result modal
  const [resetResult, setResetResult] = useState<{ user: User; tempPass: string } | null>(null);
  const [copied, setCopied] = useState(false);

  // Form states
  const [createForm, setCreateForm] = useState({
    full_name: '',
    employee_id: '',
    department_id: '',
    designation_id: '',
    designation: '',
    cnic: '',
    mobile: '',
    email: '',
    username: '',
    password: '',
    zone_id: '',
    assigned_branch_ids: [] as string[],
    active: true
  });

  const [editForm, setEditForm] = useState({
    full_name: '',
    employee_id: '',
    department_id: '',
    designation_id: '',
    designation: '',
    cnic: '',
    mobile: '',
    email: '',
    username: '',
    zone_id: '',
    assigned_branch_ids: [] as string[],
    active: true
  });

  const [customPassword, setCustomPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Fetch initial data
  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [usersData, zonesData, branchesData, deptsData, desgsData] = await Promise.all([
        api.getUsers().catch(() => []),
        api.getZones().catch(() => []),
        api.getBranches().catch(() => []),
        api.getDepartments().catch(() => []),
        api.getDesignations().catch(() => [])
      ]);
      setUsers(Array.isArray(usersData) ? usersData : []);
      setZones(Array.isArray(zonesData) ? zonesData : []);
      setBranches(Array.isArray(branchesData) ? branchesData : []);
      setDepartments(Array.isArray(deptsData) ? deptsData : []);
      setDesignations(Array.isArray(desgsData) ? desgsData : []);
    } catch (err: any) {
      setError(err.message || 'Failed to load user records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const showNotification = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(null), 4000);
  };

  // Filtered users
  const filteredUsers = useMemo(() => {
    return (users || []).filter((u) => {
      // Role filter
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      // Zone filter
      if (zoneFilter !== 'all' && u.zone_id !== zoneFilter) return false;
      // Status filter
      if (statusFilter === 'active' && !u.active) return false;
      if (statusFilter === 'inactive' && u.active) return false;
      // Search
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchName = (u.name || '').toLowerCase().includes(q) || (u.full_name || '').toLowerCase().includes(q);
        const matchEmpId = (u.employee_id || '').toLowerCase().includes(q);
        const matchEmail = (u.email || '').toLowerCase().includes(q);
        const matchUsername = (u.username || '').toLowerCase().includes(q);
        const matchDesignation = (u.designation || '').toLowerCase().includes(q);
        const matchZone = (u.zone_name || '').toLowerCase().includes(q);
        const matchBranches = (u.assigned_branches || []).some(
          (b) => b.name.toLowerCase().includes(q) || b.code.toLowerCase().includes(q)
        );
        return matchName || matchEmpId || matchEmail || matchUsername || matchDesignation || matchZone || matchBranches;
      }
      return true;
    });
  }, [users, roleFilter, zoneFilter, statusFilter, search]);

  // Available branches for selected zone in Create Form
  const createZoneBranches = useMemo(() => {
    if (!createForm.zone_id) return [];
    return (branches || []).filter((b) => b.zone_id === createForm.zone_id && b.active);
  }, [branches, createForm.zone_id]);

  // Available branches for selected zone in Edit Form
  const editZoneBranches = useMemo(() => {
    if (!editForm.zone_id) return [];
    return (branches || []).filter((b) => b.zone_id === editForm.zone_id && b.active);
  }, [branches, editForm.zone_id]);

  // Open Create Modal
  const handleOpenCreate = (role: 'hr' | 'bm' | 'admin') => {
    setCreateRole(role);
    setFormError(null);
    const activeZones = (zones || []).filter((z) => z.active);
    const initialZone = activeZones.length > 0 ? activeZones[0].id : '';

    const activeDepts = (departments || []).filter((d) => d.active);
    const initialDept = activeDepts.find((d) => role === 'hr' ? d.code === 'HR' : role === 'admin' ? d.code === 'ADM' || d.code === 'MGMT' : d.code === 'OPS') || activeDepts[0];
    const initialDeptId = initialDept ? initialDept.id : '';

    const activeDesgs = (designations || []).filter((d) => d.active && (!initialDeptId || d.department_id === initialDeptId));
    const initialDesg = activeDesgs[0];

    const defaultDesignation = role === 'admin' 
      ? 'System Administrator' 
      : role === 'hr' 
      ? 'HR Specialist' 
      : 'Branch Operations Manager';

    setCreateForm({
      full_name: '',
      employee_id: role === 'admin' ? 'ADM-' : role === 'hr' ? 'HR-' : 'BM-',
      department_id: initialDeptId,
      designation_id: initialDesg ? initialDesg.id : '',
      designation: initialDesg ? initialDesg.name : defaultDesignation,
      cnic: '',
      mobile: '',
      email: '',
      username: '',
      password: '',
      zone_id: initialZone,
      assigned_branch_ids: [],
      active: true
    });
    setIsCreateOpen(true);
  };

  // Submit Create
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!createForm.full_name.trim()) return setFormError('Full Name is required.');
    if (!createForm.employee_id.trim()) return setFormError('Employee ID is required.');
    if (!createForm.email.trim()) return setFormError('Email is required.');
    if (!createForm.username.trim()) return setFormError('Username is required.');
    if (!createForm.password || createForm.password.length < 6) {
      return setFormError('Password must be at least 6 characters.');
    }

    if (createRole === 'hr') {
      if (!createForm.zone_id) return setFormError('Please select a Zone for HR user.');
      if (createForm.assigned_branch_ids.length === 0) {
        return setFormError('HR User must be assigned to at least one branch in the selected zone.');
      }
    } else if (createRole === 'bm') {
      if (!createForm.zone_id) return setFormError('Please select a Zone for Branch Manager.');
      if (createForm.assigned_branch_ids.length !== 1) {
        return setFormError('Branch Manager must be assigned to exactly ONE branch.');
      }
    }

    try {
      setSubmitting(true);
      let created: User;
      if (createRole === 'admin') {
        created = await api.createAdminUser(createForm);
      } else if (createRole === 'hr') {
        created = await api.createHrUser(createForm);
      } else {
        created = await api.createBmUser(createForm);
      }

      setUsers((prev) => [created, ...prev]);
      setIsCreateOpen(false);
      showNotification(`Successfully created ${created.role.toUpperCase()} user: ${created.name} (${created.employee_id})`);
    } catch (err: any) {
      setFormError(err.message || 'Failed to create user.');
    } finally {
      setSubmitting(false);
    }
  };

  // View User Details
  const handleOpenView = async (user: User) => {
    setViewUser(user);
    setLoadingViewLogs(true);
    try {
      const res = await api.getUserById(user.id);
      setViewUser(res.user);
      setViewUserLogs(res.audit_logs || []);
    } catch (err) {
      console.error('Failed to load user logs:', err);
    } finally {
      setLoadingViewLogs(false);
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (user: User) => {
    setEditUser(user);
    setFormError(null);
    setEditForm({
      full_name: user.full_name || user.name,
      employee_id: user.employee_id,
      department_id: user.department_id || '',
      designation_id: user.designation_id || '',
      designation: user.designation || '',
      cnic: user.cnic || '',
      mobile: user.mobile || user.phone || '',
      email: user.email,
      username: user.username,
      zone_id: user.zone_id || '',
      assigned_branch_ids: user.assigned_branch_ids || [],
      active: user.active
    });
  };

  // Submit Edit
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUser) return;
    setFormError(null);

    if (!editForm.full_name.trim()) return setFormError('Full Name is required.');
    if (!editForm.employee_id.trim()) return setFormError('Employee ID is required.');
    if (!editForm.email.trim()) return setFormError('Email is required.');
    if (!editForm.username.trim()) return setFormError('Username is required.');

    if (editUser.role === 'hr') {
      if (editForm.assigned_branch_ids.length === 0) {
        return setFormError('HR User must be assigned to at least one branch.');
      }
    } else if (editUser.role === 'bm') {
      if (editForm.assigned_branch_ids.length !== 1) {
        return setFormError('Branch Manager must be assigned to exactly ONE branch.');
      }
    }

    try {
      setSubmitting(true);
      const updated = await api.updateUser(editUser.id, editForm);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      setEditUser(null);
      showNotification(`Successfully updated user: ${updated.name}`);
    } catch (err: any) {
      setFormError(err.message || 'Failed to update user.');
    } finally {
      setSubmitting(false);
    }
  };

  // Toggle Status
  const handleToggleStatus = async () => {
    if (!statusModalUser) return;
    try {
      setSubmitting(true);
      const nextStatus = !statusModalUser.active;
      const updated = await api.setUserStatus(statusModalUser.id, nextStatus);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      setStatusModalUser(null);
      showNotification(`User ${updated.name} has been ${nextStatus ? 'activated' : 'deactivated'}.`);
    } catch (err: any) {
      alert(err.message || 'Failed to update user status.');
    } finally {
      setSubmitting(false);
    }
  };

  // Reset Password
  const handleResetPassword = async () => {
    if (!resetModalUser) return;
    try {
      setSubmitting(true);
      const res = await api.resetUserPassword(resetModalUser.id, customPassword.trim() || undefined);
      setResetResult({
        user: resetModalUser,
        tempPass: res.temporaryPassword
      });
      setResetModalUser(null);
      setCustomPassword('');
      showNotification(`Password for ${resetModalUser.name} has been reset.`);
    } catch (err: any) {
      alert(err.message || 'Failed to reset user password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyPassword = () => {
    if (resetResult) {
      navigator.clipboard.writeText(resetResult.tempPass);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'admin':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-purple-100 text-purple-800 border border-purple-200">
            <Shield className="w-3 h-3" />
            Main Admin
          </span>
        );
      case 'hr':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-100 text-blue-800 border border-blue-200">
            <UsersIcon className="w-3 h-3" />
            HR Specialist
          </span>
        );
      case 'bm':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <Building2 className="w-3 h-3" />
            Branch Manager
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-700">
            {role}
          </span>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Toast Notification */}
      {successMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md flex items-center gap-2 text-xs text-emerald-800 animate-in fade-in duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="font-medium">{successMessage}</span>
        </div>
      )}

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-md flex items-center gap-2 text-xs text-rose-800">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span className="font-medium">{error}</span>
          <button
            type="button"
            onClick={fetchData}
            className="ml-auto text-xs underline font-semibold hover:text-rose-900"
          >
            Retry
          </button>
        </div>
      )}

      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <UserCog className="w-5 h-5 text-blue-600" />
            User Management
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Create and manage HR, Branch Manager and Admin accounts with scoped zone & branch permissions.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => handleOpenCreate('hr')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-xs font-semibold shadow-xs transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Create HR User
          </button>
          <button
            type="button"
            onClick={() => handleOpenCreate('bm')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-xs transition-colors"
          >
            <Building2 className="w-3.5 h-3.5" />
            Create Branch Manager
          </button>
          <button
            type="button"
            onClick={() => handleOpenCreate('admin')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-md text-xs font-semibold shadow-xs transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Create Admin
          </button>
        </div>
      </div>

      {/* KPI Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs">
          <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Total Users</p>
          <p className="text-xl font-bold text-slate-900 mt-1">{users.length}</p>
        </div>
        <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs">
          <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">HR Specialists</p>
          <p className="text-xl font-bold text-blue-600 mt-1">
            {users.filter((u) => u.role === 'hr').length}
          </p>
        </div>
        <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs">
          <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Branch Managers</p>
          <p className="text-xl font-bold text-emerald-600 mt-1">
            {users.filter((u) => u.role === 'bm').length}
          </p>
        </div>
        <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs">
          <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Active Status</p>
          <p className="text-xl font-bold text-slate-900 mt-1">
            {users.filter((u) => u.active).length} <span className="text-xs font-normal text-slate-500">/ {users.length}</span>
          </p>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs flex flex-col md:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, Employee ID, email, designation, branch or zone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto shrink-0 flex-wrap">
          {/* Role Filter */}
          <div className="flex items-center gap-1">
            <span className="text-[11px] font-medium text-slate-500">Role:</span>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as any)}
              className="text-xs bg-slate-50 border border-slate-200 rounded-md px-2 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-blue-500 font-medium text-slate-700"
            >
              <option value="all">All Roles</option>
              <option value="admin">Main Admin</option>
              <option value="hr">HR</option>
              <option value="bm">Branch Manager</option>
            </select>
          </div>

          {/* Zone Filter */}
          <div className="flex items-center gap-1">
            <span className="text-[11px] font-medium text-slate-500">Zone:</span>
            <select
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value)}
              className="text-xs bg-slate-50 border border-slate-200 rounded-md px-2 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-blue-500 font-medium text-slate-700"
            >
              <option value="all">All Zones</option>
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name} ({z.code})
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1">
            <span className="text-[11px] font-medium text-slate-500">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="text-xs bg-slate-50 border border-slate-200 rounded-md px-2 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-blue-500 font-medium text-slate-700"
            >
              <option value="all">All Status</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>
          </div>

          <button
            type="button"
            onClick={fetchData}
            title="Refresh Data"
            className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-md border border-slate-200 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
            Loading user directory...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-8 text-center">
            <UserCog className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-700">No users found</p>
            <p className="text-xs text-slate-400 mt-0.5">
              {search || roleFilter !== 'all' || zoneFilter !== 'all' || statusFilter !== 'all'
                ? 'Try adjusting your filters or search query.'
                : 'Get started by creating your first HR or Branch Manager user.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase text-[10px] tracking-wider">
                  <th className="py-2.5 px-3">User & Emp ID</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">Designation / Contact</th>
                  <th className="py-2.5 px-3">Assigned Zone</th>
                  <th className="py-2.5 px-3">Assigned Branch(es)</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* User & Emp ID */}
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-slate-800 text-white font-bold flex items-center justify-center text-[10px] shrink-0">
                          {(u.full_name || u.name || 'U').substring(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 truncate">
                            {u.full_name || u.name}
                          </p>
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                            <span className="font-mono font-medium text-slate-600 bg-slate-100 px-1 rounded">
                              {u.employee_id}
                            </span>
                            <span>•</span>
                            <span>@{u.username}</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Role */}
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {getRoleBadge(u.role)}
                    </td>

                    {/* Designation / Contact */}
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-medium text-slate-800">{u.designation || 'Staff'}</span>
                        {u.department_name && (
                          <span className="text-[9px] font-semibold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100">
                            {u.department_name}
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400 truncate">{u.email}</p>
                      {(u.mobile || u.phone) && (
                        <p className="text-[10px] text-slate-500">{u.mobile || u.phone}</p>
                      )}
                    </td>

                    {/* Assigned Zone */}
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {u.zone_name ? (
                        <div className="flex items-center gap-1 text-slate-800 font-medium">
                          <MapPin className="w-3 h-3 text-blue-600 shrink-0" />
                          <span>{u.zone_name}</span>
                          <span className="text-[10px] text-slate-400 font-mono">({u.zone_code})</span>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic text-[11px]">
                          {u.role === 'admin' ? 'Organization-wide' : 'Unassigned'}
                        </span>
                      )}
                    </td>

                    {/* Assigned Branch(es) */}
                    <td className="py-2.5 px-3">
                      {u.role === 'admin' ? (
                        <span className="text-[11px] text-purple-700 font-medium bg-purple-50 px-1.5 py-0.5 rounded border border-purple-100">
                          Full Access (All Branches)
                        </span>
                      ) : u.assigned_branches && u.assigned_branches.length > 0 ? (
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {u.assigned_branches.map((b) => (
                            <span
                              key={b.id}
                              className="inline-flex items-center gap-1 text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded border border-slate-200 font-medium"
                            >
                              <Building2 className="w-2.5 h-2.5 text-slate-500" />
                              {b.name} <span className="font-mono text-slate-400">({b.code})</span>
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-rose-500 italic text-[11px]">No branches assigned</span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {u.active ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                          Deactivated
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenView(u)}
                          title="View Details"
                          className="p-1 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(u)}
                          title="Edit User"
                          className="p-1 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded transition-colors"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setResetModalUser(u);
                            setCustomPassword('');
                          }}
                          title="Reset Password"
                          className="p-1 text-slate-500 hover:text-purple-600 hover:bg-purple-50 rounded transition-colors"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                        </button>
                        {u.role !== 'admin' && (
                          <button
                            type="button"
                            onClick={() => setStatusModalUser(u)}
                            title={u.active ? 'Deactivate User' : 'Activate User'}
                            className={`p-1 rounded transition-colors ${
                              u.active
                                ? 'text-slate-500 hover:text-rose-600 hover:bg-rose-50'
                                : 'text-slate-500 hover:text-emerald-600 hover:bg-emerald-50'
                            }`}
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: CREATE USER (HR, BM, or Admin)                                   */}
      {/* ========================================================================= */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-lg border border-slate-200 shadow-xl max-w-xl w-full my-8 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                {createRole === 'admin' ? (
                  <ShieldCheck className="w-4 h-4 text-purple-400" />
                ) : createRole === 'hr' ? (
                  <UserPlus className="w-4 h-4 text-blue-400" />
                ) : (
                  <Building2 className="w-4 h-4 text-emerald-400" />
                )}
                <h3 className="text-sm font-bold tracking-tight">
                  Create New {createRole === 'admin' ? 'Administrator' : createRole === 'hr' ? 'HR Specialist' : 'Branch Manager'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Role Switcher in Modal */}
            <div className="p-1.5 bg-slate-100 border-b border-slate-200 flex gap-1 px-5">
              <button
                type="button"
                onClick={() => handleOpenCreate('hr')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  createRole === 'hr'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
                }`}
              >
                HR Specialist
              </button>
              <button
                type="button"
                onClick={() => handleOpenCreate('bm')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  createRole === 'bm'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
                }`}
              >
                Branch Manager
              </button>
              <button
                type="button"
                onClick={() => handleOpenCreate('admin')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  createRole === 'admin'
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
                }`}
              >
                Administrator
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleCreateSubmit} className="p-5 space-y-4 text-xs">
              {formError && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded text-rose-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Full Name */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Umair Ali"
                    value={createForm.full_name}
                    onChange={(e) => setCreateForm({ ...createForm, full_name: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                {/* Employee ID */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Employee ID <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={createRole === 'hr' ? 'e.g. HR-002' : 'e.g. BM-003'}
                    value={createForm.employee_id}
                    onChange={(e) => setCreateForm({ ...createForm, employee_id: e.target.value.toUpperCase() })}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500 font-mono font-semibold"
                  />
                </div>

                {/* Department Selection */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Department
                  </label>
                  <select
                    value={createForm.department_id}
                    onChange={(e) => {
                      const deptId = e.target.value;
                      const activeDesgs = designations.filter((d) => d.active && d.department_id === deptId);
                      const defaultDesg = activeDesgs[0];
                      setCreateForm({
                        ...createForm,
                        department_id: deptId,
                        designation_id: defaultDesg ? defaultDesg.id : '',
                        designation: defaultDesg ? defaultDesg.name : createForm.designation
                      });
                    }}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500 font-medium"
                  >
                    <option value="">-- Select Department --</option>
                    {departments.filter((d) => d.active).map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.code})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Designation */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Designation <span className="text-rose-500">*</span>
                  </label>
                  {designations.filter((d) => d.active && (!createForm.department_id || d.department_id === createForm.department_id)).length > 0 ? (
                    <select
                      value={createForm.designation_id}
                      onChange={(e) => {
                        const desg = designations.find((d) => d.id === e.target.value);
                        setCreateForm({
                          ...createForm,
                          designation_id: e.target.value,
                          designation: desg ? desg.name : createForm.designation
                        });
                      }}
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500 font-medium"
                    >
                      <option value="">-- Select Designation --</option>
                      {designations
                        .filter((d) => d.active && (!createForm.department_id || d.department_id === createForm.department_id))
                        .map((desg) => (
                          <option key={desg.id} value={desg.id}>
                            {desg.name}
                          </option>
                        ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      required
                      placeholder={createRole === 'hr' ? 'HR Specialist' : 'Branch Operations Manager'}
                      value={createForm.designation}
                      onChange={(e) => setCreateForm({ ...createForm, designation: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500"
                    />
                  )}
                </div>

                {/* CNIC */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    CNIC (National ID)
                  </label>
                  <input
                    type="text"
                    placeholder="42101-1234567-1"
                    value={createForm.cnic}
                    onChange={(e) => setCreateForm({ ...createForm, cnic: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500 font-mono"
                  />
                </div>

                {/* Email */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Official Email <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="user@postex.pk"
                    value={createForm.email}
                    onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                {/* Mobile */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Mobile Phone
                  </label>
                  <input
                    type="tel"
                    placeholder="+92 300 1234567"
                    value={createForm.mobile}
                    onChange={(e) => setCreateForm({ ...createForm, mobile: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                {/* Username */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Login Username <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. uali"
                    value={createForm.username}
                    onChange={(e) => setCreateForm({ ...createForm, username: e.target.value.toLowerCase() })}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500 font-mono"
                  />
                </div>

                {/* Initial Password */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Initial Password <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Min 6 characters"
                    value={createForm.password}
                    onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500 font-mono"
                  />
                </div>
              </div>

              {/* Zone Selection (For HR and BM) */}
              {createRole !== 'admin' ? (
                <div className="pt-2 border-t border-slate-200">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Assigned Zone <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={createForm.zone_id}
                    onChange={(e) => {
                      setCreateForm({
                        ...createForm,
                        zone_id: e.target.value,
                        assigned_branch_ids: []
                      });
                    }}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500 font-medium text-slate-800"
                  >
                    <option value="" disabled>
                      -- Select Operational Zone --
                    </option>
                    {zones
                      .filter((z) => z.active)
                      .map((z) => (
                        <option key={z.id} value={z.id}>
                          {z.name} ({z.code}) — {z.branch_count || 0} branches
                        </option>
                      ))}
                  </select>
                </div>
              ) : (
                <div className="p-3 bg-purple-50 rounded-lg border border-purple-200 text-purple-900 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-purple-950 mb-0.5">
                    <ShieldCheck className="w-4 h-4 text-purple-700 shrink-0" />
                    Organization-Wide Administrator
                  </div>
                  <p className="text-[11px] text-purple-700">
                    Administrator accounts have full organization-wide access to all zones, branches, applicants, user management, and security settings.
                  </p>
                </div>
              )}

              {/* Branch Assignment Section */}
              {createRole !== 'admin' && createForm.zone_id && (
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-[11px] font-semibold text-slate-800">
                      {createRole === 'hr'
                        ? 'Assign Branches (Multi-select within Zone):'
                        : 'Assign Branch (Single-select):'}
                      <span className="text-rose-500 ml-0.5">*</span>
                    </label>
                    {createRole === 'hr' && createZoneBranches.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          if (createForm.assigned_branch_ids.length === createZoneBranches.length) {
                            setCreateForm({ ...createForm, assigned_branch_ids: [] });
                          } else {
                            setCreateForm({
                              ...createForm,
                              assigned_branch_ids: createZoneBranches.map((b) => b.id)
                            });
                          }
                        }}
                        className="text-[10px] font-semibold text-blue-600 hover:text-blue-800"
                      >
                        {createForm.assigned_branch_ids.length === createZoneBranches.length
                          ? 'Deselect All'
                          : 'Select All in Zone'}
                      </button>
                    )}
                  </div>

                  {createZoneBranches.length === 0 ? (
                    <p className="text-xs text-amber-700 italic bg-amber-50 p-2 rounded border border-amber-200">
                      No active branches found in this zone. Please add branches to the zone first.
                    </p>
                  ) : createRole === 'hr' ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-36 overflow-y-auto p-1">
                      {createZoneBranches.map((branch) => {
                        const isChecked = createForm.assigned_branch_ids.includes(branch.id);
                        return (
                          <label
                            key={branch.id}
                            className={`flex items-center gap-2 p-2 rounded border cursor-pointer transition-colors text-xs ${
                              isChecked
                                ? 'bg-blue-50 border-blue-300 text-blue-900 font-semibold'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setCreateForm({
                                    ...createForm,
                                    assigned_branch_ids: [...createForm.assigned_branch_ids, branch.id]
                                  });
                                } else {
                                  setCreateForm({
                                    ...createForm,
                                    assigned_branch_ids: createForm.assigned_branch_ids.filter((id) => id !== branch.id)
                                  });
                                }
                              }}
                              className="rounded text-blue-600 focus:ring-blue-500"
                            />
                            <span className="truncate">
                              {branch.name} <span className="font-mono text-[10px] text-slate-400">({branch.code})</span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  ) : (
                    // Branch Manager Single Branch Select
                    <select
                      required
                      value={createForm.assigned_branch_ids[0] || ''}
                      onChange={(e) => {
                        setCreateForm({
                          ...createForm,
                          assigned_branch_ids: e.target.value ? [e.target.value] : []
                        });
                      }}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-md focus:ring-1 focus:ring-emerald-500 font-medium text-slate-800"
                    >
                      <option value="" disabled>
                        -- Select Branch for Branch Manager --
                      </option>
                      {createZoneBranches.map((branch) => (
                        <option key={branch.id} value={branch.id}>
                          {branch.name} ({branch.code}) — {branch.address || 'Standard Hub'}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              {/* Active Toggle */}
              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="create_user_active"
                  checked={createForm.active}
                  onChange={(e) => setCreateForm({ ...createForm, active: e.target.checked })}
                  className="rounded text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="create_user_active" className="text-xs font-semibold text-slate-800 cursor-pointer">
                  Activate account immediately upon creation
                </label>
              </div>

              {/* Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-medium text-xs transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`px-4 py-1.5 text-white rounded-md font-semibold text-xs transition-colors flex items-center gap-1.5 ${
                    createRole === 'admin' 
                      ? 'bg-purple-600 hover:bg-purple-700' 
                      : createRole === 'hr' 
                      ? 'bg-blue-600 hover:bg-blue-700' 
                      : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  {submitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>Confirm & Create {createRole.toUpperCase()} User</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: VIEW USER DETAILS & AUDIT LOGS                                   */}
      {/* ========================================================================= */}
      {viewUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-lg border border-slate-200 shadow-xl max-w-2xl w-full my-8 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserCircle2 className="w-4 h-4 text-blue-400" />
                <h3 className="text-sm font-bold tracking-tight">User Account & Permission Details</h3>
              </div>
              <button
                type="button"
                onClick={() => setViewUser(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              {/* Profile Card */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-slate-800 text-white font-bold flex items-center justify-center text-sm shrink-0">
                    {(viewUser.full_name || viewUser.name || 'U').substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-slate-900">{viewUser.full_name || viewUser.name}</h4>
                      {getRoleBadge(viewUser.role)}
                    </div>
                    <p className="text-xs text-slate-500 font-mono mt-0.5">
                      Emp ID: <span className="font-bold text-slate-800">{viewUser.employee_id}</span> • @{viewUser.username}
                    </p>
                    <div className="flex items-center gap-1.5 mt-1">
                      <p className="text-xs text-slate-700 font-semibold">{viewUser.designation || 'Staff'}</p>
                      {viewUser.department_name && (
                        <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
                          {viewUser.department_name}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  {viewUser.active ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      Active Account
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-200">
                      <XCircle className="w-3.5 h-3.5 text-rose-600" />
                      Deactivated
                    </span>
                  )}
                </div>
              </div>

              {/* Detailed Specs Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3 bg-white border border-slate-200 rounded-lg">
                <div>
                  <p className="text-[10px] font-semibold text-slate-400 uppercase">Login ID</p>
                  <p className="font-mono font-bold text-blue-700 truncate mt-0.5">
                    {viewUser.login_id || `PXT-${viewUser.role.toUpperCase()}-${viewUser.employee_id}`}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold text-slate-400 uppercase">Email Address</p>
                  <p className="font-medium text-slate-900 truncate mt-0.5">{viewUser.email}</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold text-slate-400 uppercase">Phone Number</p>
                  <p className="font-medium text-slate-900 truncate mt-0.5">{viewUser.mobile || viewUser.phone || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold text-slate-400 uppercase">CNIC / ID</p>
                  <p className="font-mono font-medium text-slate-900 truncate mt-0.5">{viewUser.cnic || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold text-slate-400 uppercase">Assigned Zone</p>
                  <p className="font-medium text-slate-900 truncate mt-0.5">
                    {viewUser.zone_name ? `${viewUser.zone_name} (${viewUser.zone_code})` : 'All (Admin)'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold text-slate-400 uppercase">Status & Status Text</p>
                  <p className="font-semibold text-slate-900 truncate mt-0.5">
                    {viewUser.status || (viewUser.active ? 'ACTIVE' : 'INACTIVE')}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold text-slate-400 uppercase">Created Date</p>
                  <p className="text-slate-700 mt-0.5">
                    {viewUser.created_date ? new Date(viewUser.created_date).toLocaleDateString() : 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold text-slate-400 uppercase">Last Login</p>
                  <p className="text-slate-700 mt-0.5">
                    {viewUser.last_login ? new Date(viewUser.last_login).toLocaleString() : 'Never logged in'}
                  </p>
                </div>
              </div>

              {/* Assigned Branches Breakdown */}
              <div>
                <p className="text-xs font-bold text-slate-900 mb-1.5 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-blue-600" />
                  Assigned Branch Scope ({viewUser.assigned_branches?.length || 0})
                </p>
                {viewUser.role === 'admin' ? (
                  <p className="p-2 bg-purple-50 text-purple-900 border border-purple-200 rounded text-xs">
                    Main Administrator has full system-wide permissions across all zones and branches.
                  </p>
                ) : viewUser.assigned_branches && viewUser.assigned_branches.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                    {viewUser.assigned_branches.map((b) => (
                      <div key={b.id} className="p-2 bg-slate-50 border border-slate-200 rounded flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-slate-800">{b.name}</p>
                          <p className="text-[10px] text-slate-400 font-mono">Code: {b.code}</p>
                        </div>
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${b.active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                          {b.active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-rose-600 italic">No assigned branches.</p>
                )}
              </div>

              {/* Recent User Audit History */}
              <div className="pt-2 border-t border-slate-200">
                <p className="text-xs font-bold text-slate-900 mb-1.5 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-600" />
                  Security & Audit Activity Trail
                </p>
                {loadingViewLogs ? (
                  <p className="text-xs text-slate-400 italic">Loading audit trail...</p>
                ) : viewUserLogs.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No activity logs recorded for this user yet.</p>
                ) : (
                  <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                    {viewUserLogs.map((log) => (
                      <div key={log.id} className="p-2 bg-slate-50 border border-slate-100 rounded text-[11px] flex items-start justify-between gap-2">
                        <div>
                          <span className="font-bold text-slate-800 font-mono text-[10px] bg-slate-200 px-1 py-0.5 rounded mr-1.5">
                            {log.action}
                          </span>
                          <span className="text-slate-600">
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

              {/* Footer */}
              <div className="flex justify-end pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setViewUser(null)}
                  className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-md font-semibold text-xs transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: EDIT USER                                                        */}
      {/* ========================================================================= */}
      {editUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-lg border border-slate-200 shadow-xl max-w-xl w-full my-8 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold tracking-tight">
                  Edit User: {editUser.name} ({editUser.role.toUpperCase()})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditUser(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-5 space-y-4 text-xs">
              {formError && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded text-rose-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.full_name}
                    onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Employee ID <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.employee_id}
                    onChange={(e) => setEditForm({ ...editForm, employee_id: e.target.value.toUpperCase() })}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500 font-mono font-semibold"
                  />
                </div>

                {/* Department Selection */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Department
                  </label>
                  <select
                    value={editForm.department_id}
                    onChange={(e) => {
                      const deptId = e.target.value;
                      const activeDesgs = designations.filter((d) => d.department_id === deptId);
                      const defaultDesg = activeDesgs[0];
                      setEditForm({
                        ...editForm,
                        department_id: deptId,
                        designation_id: defaultDesg ? defaultDesg.id : '',
                        designation: defaultDesg ? defaultDesg.name : editForm.designation
                      });
                    }}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500 font-medium"
                  >
                    <option value="">-- Select Department --</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.code}) {!d.active ? '[Inactive]' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Designation */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Designation
                  </label>
                  {designations.filter((d) => !editForm.department_id || d.department_id === editForm.department_id).length > 0 ? (
                    <select
                      value={editForm.designation_id}
                      onChange={(e) => {
                        const desg = designations.find((d) => d.id === e.target.value);
                        setEditForm({
                          ...editForm,
                          designation_id: e.target.value,
                          designation: desg ? desg.name : editForm.designation
                        });
                      }}
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500 font-medium"
                    >
                      <option value="">-- Select Designation --</option>
                      {designations
                        .filter((d) => !editForm.department_id || d.department_id === editForm.department_id)
                        .map((desg) => (
                          <option key={desg.id} value={desg.id}>
                            {desg.name} {!desg.active ? '[Inactive]' : ''}
                          </option>
                        ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={editForm.designation}
                      onChange={(e) => setEditForm({ ...editForm, designation: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    CNIC
                  </label>
                  <input
                    type="text"
                    value={editForm.cnic}
                    onChange={(e) => setEditForm({ ...editForm, cnic: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Official Email <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Mobile Phone
                  </label>
                  <input
                    type="tel"
                    value={editForm.mobile}
                    onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Username <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.username}
                    onChange={(e) => setEditForm({ ...editForm, username: e.target.value.toLowerCase() })}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500 font-mono"
                  />
                </div>

                <div className="flex items-center pt-5">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editForm.active}
                      onChange={(e) => setEditForm({ ...editForm, active: e.target.checked })}
                      className="rounded text-blue-600 focus:ring-blue-500"
                    />
                    Account is Active
                  </label>
                </div>
              </div>

              {/* Zone and Branch for HR/BM */}
              {editUser.role !== 'admin' && (
                <div className="pt-3 border-t border-slate-200 space-y-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Assigned Zone <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={editForm.zone_id}
                      onChange={(e) => {
                        setEditForm({
                          ...editForm,
                          zone_id: e.target.value,
                          assigned_branch_ids: []
                        });
                      }}
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:ring-1 focus:ring-blue-500 font-medium text-slate-800"
                    >
                      <option value="" disabled>-- Select Zone --</option>
                      {zones
                        .filter((z) => z.active)
                        .map((z) => (
                          <option key={z.id} value={z.id}>
                            {z.name} ({z.code})
                          </option>
                        ))}
                    </select>
                  </div>

                  {editForm.zone_id && (
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <label className="block text-[11px] font-semibold text-slate-800 mb-2">
                        {editUser.role === 'hr'
                          ? 'Assigned Branches (Multi-select within Zone):'
                          : 'Assigned Branch (Single Branch):'}
                      </label>

                      {editZoneBranches.length === 0 ? (
                        <p className="text-xs text-amber-700 italic">No active branches in this zone.</p>
                      ) : editUser.role === 'hr' ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-36 overflow-y-auto">
                          {editZoneBranches.map((branch) => {
                            const isChecked = editForm.assigned_branch_ids.includes(branch.id);
                            return (
                              <label
                                key={branch.id}
                                className={`flex items-center gap-2 p-2 rounded border cursor-pointer text-xs ${
                                  isChecked
                                    ? 'bg-blue-50 border-blue-300 text-blue-900 font-semibold'
                                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setEditForm({
                                        ...editForm,
                                        assigned_branch_ids: [...editForm.assigned_branch_ids, branch.id]
                                      });
                                    } else {
                                      setEditForm({
                                        ...editForm,
                                        assigned_branch_ids: editForm.assigned_branch_ids.filter((id) => id !== branch.id)
                                      });
                                    }
                                  }}
                                  className="rounded text-blue-600 focus:ring-blue-500"
                                />
                                <span className="truncate">
                                  {branch.name} <span className="font-mono text-[10px] text-slate-400">({branch.code})</span>
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      ) : (
                        <select
                          value={editForm.assigned_branch_ids[0] || ''}
                          onChange={(e) => {
                            setEditForm({
                              ...editForm,
                              assigned_branch_ids: e.target.value ? [e.target.value] : []
                            });
                          }}
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-md focus:ring-1 focus:ring-emerald-500 font-medium text-slate-800"
                        >
                          <option value="" disabled>-- Select Branch --</option>
                          {editZoneBranches.map((branch) => (
                            <option key={branch.id} value={branch.id}>
                              {branch.name} ({branch.code})
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditUser(null)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-medium text-xs transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md font-semibold text-xs transition-colors flex items-center gap-1.5"
                >
                  {submitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: ACTIVATE / DEACTIVATE CONFIRMATION                                */}
      {/* ========================================================================= */}
      {statusModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-lg border border-slate-200 shadow-xl max-w-md w-full p-5 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${statusModalUser.active ? 'bg-rose-100 text-rose-600' : 'bg-emerald-100 text-emerald-600'}`}>
                <Power className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {statusModalUser.active ? 'Deactivate User Account' : 'Activate User Account'}
                </h3>
                <p className="text-xs text-slate-500">
                  User: <span className="font-semibold text-slate-800">{statusModalUser.name}</span> ({statusModalUser.employee_id})
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded border border-slate-200">
              {statusModalUser.active ? (
                <>
                  Are you sure you want to deactivate this user? They will immediately lose access to the POSTEX portal and any branch operations.
                </>
              ) : (
                <>
                  Activating this user will restore their portal access and branch review permissions immediately.
                </>
              )}
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStatusModalUser(null)}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-medium text-xs transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleToggleStatus}
                className={`px-4 py-1.5 text-white rounded-md font-semibold text-xs transition-colors flex items-center gap-1.5 ${
                  statusModalUser.active ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {submitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>{statusModalUser.active ? 'Confirm Deactivation' : 'Confirm Activation'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 5: RESET PASSWORD                                                   */}
      {/* ========================================================================= */}
      {resetModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-lg border border-slate-200 shadow-xl max-w-md w-full p-5 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Reset User Credentials</h3>
                <p className="text-xs text-slate-500">
                  Target: <span className="font-semibold text-slate-800">{resetModalUser.name}</span> ({resetModalUser.employee_id})
                </p>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <label className="block text-[11px] font-semibold text-slate-700">
                Custom Password (optional — leave blank to auto-generate):
              </label>
              <input
                type="text"
                placeholder="Leave blank for secure auto-generation"
                value={customPassword}
                onChange={(e) => setCustomPassword(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:ring-1 focus:ring-purple-500 font-mono"
              />
              <p className="text-[10px] text-slate-400">
                A secure temporary password will be created and displayed for you to share with the user.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setResetModalUser(null)}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-medium text-xs transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleResetPassword}
                className="px-4 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-md font-semibold text-xs transition-colors flex items-center gap-1.5"
              >
                {submitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>Reset Password</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 6: TEMPORARY CREDENTIALS DISPLAY                                    */}
      {/* ========================================================================= */}
      {resetResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-lg border border-slate-200 shadow-xl max-w-md w-full p-5 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-2 text-emerald-600">
              <CheckCircle2 className="w-5 h-5" />
              <h3 className="text-sm font-bold text-slate-900">Password Reset Successful</h3>
            </div>

            <p className="text-xs text-slate-600">
              New temporary credentials for <span className="font-semibold">{resetResult.user.name}</span> (@{resetResult.user.username}):
            </p>

            <div className="p-3 bg-slate-900 rounded-lg text-white flex items-center justify-between gap-2 font-mono text-sm">
              <span className="tracking-wider select-all font-bold text-amber-400">
                {resetResult.tempPass}
              </span>
              <button
                type="button"
                onClick={handleCopyPassword}
                className="p-1.5 bg-slate-800 hover:bg-slate-700 rounded text-slate-300 hover:text-white transition-colors shrink-0 flex items-center gap-1 text-xs"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <p className="text-[11px] text-slate-500 bg-amber-50 p-2.5 rounded border border-amber-200 leading-normal">
              <strong>Security Notice:</strong> Please securely convey this temporary password to the user.
            </p>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setResetResult(null)}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-md font-semibold text-xs transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
