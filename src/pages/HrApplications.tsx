import React, { useState, useEffect } from 'react';
import {
  UserPlus,
  Search,
  Filter,
  ArrowUpDown,
  Building2,
  Calendar,
  CreditCard,
  Phone,
  FileCheck,
  CheckCircle2,
  Clock,
  AlertCircle,
  Eye,
  RefreshCw,
  X,
  FileText,
  ShieldCheck,
  ExternalLink,
  ChevronDown
} from 'lucide-react';
import { api } from '../services/api.js';
import { OnboardingApplication, ApplicationStatus, EmploymentType, Branch, User } from '../types.js';
import { CreateNewJoinerModal } from '../components/onboarding/CreateNewJoinerModal.js';
import { ApplicationReviewModal } from '../components/applications/ApplicationReviewModal.js';

interface HrApplicationsProps {
  currentUser: User | null;
}

export const HrApplications: React.FC<HrApplicationsProps> = ({ currentUser }) => {
  const [applications, setApplications] = useState<OnboardingApplication[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedBranch, setSelectedBranch] = useState<string>('ALL');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'created_date' | 'employee_name' | 'form_progress' | 'application_id'>('created_date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [viewingApp, setViewingApp] = useState<OnboardingApplication | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [appsData, branchesData] = await Promise.all([
        api.getApplications({
          search: search || undefined,
          status: selectedStatus !== 'ALL' ? selectedStatus : undefined,
          branch_id: selectedBranch !== 'ALL' ? selectedBranch : undefined,
          employment_type: selectedType !== 'ALL' ? selectedType : undefined,
          sort_by: sortBy,
          sort_dir: sortDir,
        }).catch((err) => {
          console.warn('Failed to load applications in HrApplications:', err);
          return [];
        }),
        api.getBranches().catch((err) => {
          console.warn('Failed to load branches in HrApplications:', err);
          return [];
        }),
      ]);

      const safeApps = Array.isArray(appsData) ? appsData : [];
      setApplications(safeApps);

      // Scoped branches for filter
      const safeBranches = Array.isArray(branchesData) ? branchesData : [];
      let userBranches = safeBranches;
      if (currentUser?.role === 'hr' && currentUser.assigned_branch_ids && Array.isArray(currentUser.assigned_branch_ids) && currentUser.assigned_branch_ids.length > 0) {
        userBranches = safeBranches.filter((b) => currentUser.assigned_branch_ids!.includes(b.id));
      }
      setBranches(userBranches);
    } catch (error) {
      console.error('Error loading applications:', error);
      setApplications([]);
      setBranches([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [search, selectedStatus, selectedBranch, selectedType, sortBy, sortDir]);

  const handleCreated = (newApp: OnboardingApplication) => {
    setApplications((prev) => [newApp, ...prev]);
  };

  const getStatusBadge = (status: ApplicationStatus) => {
    switch (status) {
      case 'completed':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">COMPLETED</span>;
      case 'hr_review':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-200">HR REVIEW</span>;
      case 'bm_review':
      case 'submitted':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">BM REVIEW</span>;
      case 'correction_required':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-orange-100 text-orange-800 border border-orange-200">CORRECTION REQ.</span>;
      case 'in_progress':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">IN PROGRESS</span>;
      case 'rejected':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">REJECTED</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">DRAFT</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            New Joiners & Onboarding Applications
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage digital induction dossiers across authorized branches ({applications.length} total joiners)
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsCreateModalOpen(true)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold shadow-xs transition-colors flex items-center gap-2 self-start sm:self-auto"
        >
          <UserPlus className="w-4 h-4" />
          <span>Create New Joiner</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search */}
          <div className="lg:col-span-2 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Name, CNIC, Joining ID, or Mobile..."
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
            />
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-hidden bg-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="draft">Draft</option>
              <option value="in_progress">In Progress</option>
              <option value="bm_review">BM Review</option>
              <option value="correction_required">Correction Required</option>
              <option value="hr_review">HR Review</option>
              <option value="completed">Completed</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          {/* Branch Filter */}
          <div>
            <select
              value={selectedBranch}
              onChange={(e) => setSelectedBranch(e.target.value)}
              className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-hidden bg-white"
            >
              <option value="ALL">All Authorized Branches</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.code})
                </option>
              ))}
            </select>
          </div>

          {/* Employment Type Filter */}
          <div>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-hidden bg-white"
            >
              <option value="ALL">All Types</option>
              <option value="Executive">Executive</option>
              <option value="Non-Executive">Non-Executive</option>
            </select>
          </div>
        </div>
      </div>

      {/* Applications Table Card */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
            <span>Loading onboarding records...</span>
          </div>
        ) : applications.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <h3 className="text-xs font-bold text-slate-700">No onboarding applications found</h3>
            <p className="text-[11px] text-slate-400 mt-1">
              Create a new joiner using the button above to begin the digital induction flow.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700 border-collapse">
              <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Joining ID</th>
                  <th className="py-3 px-4">Employee Details</th>
                  <th className="py-3 px-4">Branch & Dept</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Progress</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Expected Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {applications.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Joining ID */}
                    <td className="py-3 px-4 font-mono font-bold text-blue-600 whitespace-nowrap">
                      {app.application_id}
                    </td>

                    {/* Employee Details */}
                    <td className="py-3 px-4">
                      <div>
                        <span className="font-bold text-slate-900 block">{app.employee_name}</span>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 font-mono mt-0.5">
                          <span>{app.cnic}</span>
                          <span>•</span>
                          <span>{app.mobile_number}</span>
                        </div>
                      </div>
                    </td>

                    {/* Branch & Dept */}
                    <td className="py-3 px-4">
                      <div>
                        <span className="font-semibold text-slate-800 block">
                          {app.branch_name || app.branch_id}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {app.position} ({app.department})
                        </span>
                      </div>
                    </td>

                    {/* Type */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          app.employment_type === 'Executive'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        {app.employment_type}
                      </span>
                    </td>

                    {/* Progress */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="w-28 space-y-1">
                        <div className="flex justify-between text-[10px]">
                          <span className="text-slate-500 font-semibold">{app.form_progress}%</span>
                          <span className="text-slate-400 font-mono">
                            {(app.documents || []).filter((d) => d.status === 'uploaded' || d.status === 'verified').length}/{(app.documents || []).length} docs
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              app.form_progress === 100
                                ? 'bg-emerald-600'
                                : app.form_progress > 50
                                ? 'bg-blue-600'
                                : 'bg-amber-500'
                            }`}
                            style={{ width: `${app.form_progress}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      {getStatusBadge(app.status)}
                    </td>

                    {/* Expected Date */}
                    <td className="py-3 px-4 whitespace-nowrap text-slate-600 font-mono text-[11px]">
                      {app.expected_joining_date}
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setViewingApp(app)}
                        className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded border border-slate-200 inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5 text-slate-500" />
                        <span>View Dossier</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Joiner Modal */}
      <CreateNewJoinerModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={handleCreated}
        currentUser={currentUser}
      />

      {/* Comprehensive Application Review & Decision Modal */}
      {viewingApp && (
        <ApplicationReviewModal
          applicationId={viewingApp.id}
          isOpen={Boolean(viewingApp)}
          onClose={() => setViewingApp(null)}
          onSuccess={() => {
            fetchData();
          }}
          reviewerRole={currentUser?.role === 'admin' ? 'admin' : 'hr'}
        />
      )}
    </div>
  );
};
