import React, { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  FileCheck2,
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Eye,
  RefreshCw,
  Building2,
  Calendar,
  ChevronRight,
  UserCheck,
  ArrowUpDown
} from 'lucide-react';
import { api } from '../services/api.js';
import { OnboardingApplication, User } from '../types.js';
import { ApplicationReviewModal } from '../components/applications/ApplicationReviewModal.js';

interface BmApplicationsProps {
  currentUser?: User | null;
}

export const BmApplications: React.FC<BmApplicationsProps> = ({ currentUser }) => {
  const [applications, setApplications] = useState<OnboardingApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [employmentFilter, setEmploymentFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'created_date' | 'employee_name' | 'status'>('created_date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  // Review Modal state
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      const data = await api.getApplications({
        search: search.trim() || undefined,
        status: statusFilter === 'all' ? undefined : statusFilter,
        employment_type: employmentFilter === 'all' ? undefined : employmentFilter,
        sort_by: sortBy,
        sort_dir: sortDir
      });
      setApplications(data || []);
    } catch (err) {
      console.error('Failed to load applications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, [statusFilter, employmentFilter, sortBy, sortDir]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchApplications();
  };

  const openReviewModal = (appId: string) => {
    setSelectedAppId(appId);
    setIsReviewModalOpen(true);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'bm_review':
      case 'submitted':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
            <Clock className="w-3 h-3" />
            Awaiting BM Review
          </span>
        );
      case 'hr_review':
      case 'bm_approved':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">
            <CheckCircle2 className="w-3 h-3" />
            BM Approved (HR Review)
          </span>
        );
      case 'returned_to_employee':
      case 'correction_required':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-100 text-purple-800 border border-purple-200">
            <AlertTriangle className="w-3 h-3" />
            Returned for Correction
          </span>
        );
      case 'hr_approved':
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3" />
            Completed &amp; Approved
          </span>
        );
      case 'bm_rejected':
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
            <XCircle className="w-3 h-3" />
            Rejected by BM
          </span>
        );
      case 'hr_rejected':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
            <XCircle className="w-3 h-3" />
            Rejected by HR
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
            {status}
          </span>
        );
    }
  };

  const safeApplications = Array.isArray(applications) ? applications : [];
  const awaitingCount = safeApplications.filter((a) => a.status === 'bm_review' || a.status === 'submitted').length;
  const correctionCount = safeApplications.filter((a) => a.status === 'returned_to_employee' || a.status === 'correction_required').length;
  const approvedCount = safeApplications.filter((a) => a.status === 'bm_approved' || a.status === 'hr_review' || a.status === 'hr_approved' || a.status === 'completed').length;

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-50 text-emerald-700 rounded-lg border border-emerald-200">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 tracking-tight">
                Branch Manager Review &amp; Onboarding Queue
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Review, verify biometrics/documents, edit candidate records, or issue corrections for assigned branch.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchApplications}
          className="px-3.5 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg flex items-center gap-1.5 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh List
        </button>
      </div>

      {/* Quick Summary Pill Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div
          onClick={() => setStatusFilter('all')}
          className={`p-3 rounded-lg border cursor-pointer transition-all ${
            statusFilter === 'all' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <div className="text-[10px] uppercase font-bold opacity-80">Total Branch Records</div>
          <div className="text-xl font-bold mt-0.5">{safeApplications.length}</div>
        </div>

        <div
          onClick={() => setStatusFilter('bm_review')}
          className={`p-3 rounded-lg border cursor-pointer transition-all ${
            statusFilter === 'bm_review' ? 'bg-amber-600 text-white border-amber-600' : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
          }`}
        >
          <div className="text-[10px] uppercase font-bold opacity-80">Awaiting BM Review</div>
          <div className="text-xl font-bold mt-0.5">{awaitingCount}</div>
        </div>

        <div
          onClick={() => setStatusFilter('returned_to_employee')}
          className={`p-3 rounded-lg border cursor-pointer transition-all ${
            statusFilter === 'returned_to_employee' ? 'bg-purple-600 text-white border-purple-600' : 'bg-purple-50 text-purple-900 border-purple-200 hover:bg-purple-100'
          }`}
        >
          <div className="text-[10px] uppercase font-bold opacity-80">Returned to Employee</div>
          <div className="text-xl font-bold mt-0.5">{correctionCount}</div>
        </div>

        <div
          onClick={() => setStatusFilter('bm_approved')}
          className={`p-3 rounded-lg border cursor-pointer transition-all ${
            statusFilter === 'bm_approved' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100'
          }`}
        >
          <div className="text-[10px] uppercase font-bold opacity-80">BM Approved</div>
          <div className="text-xl font-bold mt-0.5">{approvedCount}</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              id="bm-application-search-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search candidate name, CNIC, Joining ID (e.g. PX-ONB-...), or position..."
              className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-xs focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              id="bm-status-filter-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white text-slate-700 font-medium"
            >
              <option value="all">All Statuses</option>
              <option value="bm_review">Awaiting BM Review</option>
              <option value="returned_to_employee">Returned for Correction</option>
              <option value="bm_approved">BM Approved</option>
              <option value="hr_approved">Completed &amp; Approved</option>
              <option value="bm_rejected">Rejected</option>
            </select>

            <select
              value={employmentFilter}
              onChange={(e) => setEmploymentFilter(e.target.value)}
              className="px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white text-slate-700 font-medium"
            >
              <option value="all">All Tracks</option>
              <option value="Executive">Executive</option>
              <option value="Non-Executive">Non-Executive</option>
            </select>

            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors shadow-xs"
            >
              Filter
            </button>
          </div>
        </form>
      </div>

      {/* Applications Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Joining ID &amp; Employee</th>
                <th className="py-3 px-4">Position &amp; Track</th>
                <th className="py-3 px-4">Branch Hub</th>
                <th className="py-3 px-4">Submission Date</th>
                <th className="py-3 px-4">Workflow Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-emerald-600" />
                    Loading applications...
                  </td>
                </tr>
              ) : safeApplications.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <FileCheck2 className="w-8 h-8 mx-auto mb-2 text-slate-300 opacity-50" />
                    <p className="font-semibold text-slate-600">No applications found in this view</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Try adjusting your search criteria or status filter.</p>
                  </td>
                </tr>
              ) : (
                safeApplications.map((application) => (
                  <tr
                    key={application.id}
                    id={`bm-app-row-${application.id}`}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{application.employee_name}</div>
                      <div className="flex items-center gap-2 mt-0.5 font-mono text-[10px] text-slate-500">
                        <span className="font-bold text-blue-600">{application.application_id}</span>
                        <span>•</span>
                        <span>{application.cnic}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800">{application.position}</div>
                      <span
                        className={`inline-block px-1.5 py-0.2 rounded text-[10px] font-bold mt-0.5 ${
                          application.employment_type === 'Executive'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {application.employment_type}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-slate-700">
                      <div className="font-medium">{application.branch_name}</div>
                      <div className="text-[10px] text-slate-400">{application.zone_name}</div>
                    </td>

                    <td className="py-3.5 px-4 text-slate-600">
                      <div>
                        {application.submitted_at
                          ? new Date(application.submitted_at).toLocaleDateString('en-PK', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric'
                            })
                          : 'Not submitted'}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Joining: {application.expected_joining_date}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      {getStatusBadge(application.status)}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        id={`review-app-btn-${application.id}`}
                        onClick={() => openReviewModal(application.id)}
                        className={`px-3 py-1.5 text-xs font-bold rounded-lg shadow-xs transition-colors flex items-center gap-1 ml-auto ${
                          application.status === 'bm_review' || application.status === 'submitted'
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        {application.status === 'bm_review' || application.status === 'submitted'
                          ? 'Review & Decide'
                          : 'View Dossier'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Review & Decision Modal */}
      {selectedAppId && (
        <ApplicationReviewModal
          applicationId={selectedAppId}
          isOpen={isReviewModalOpen}
          onClose={() => setIsReviewModalOpen(false)}
          onSuccess={() => {
            fetchApplications();
          }}
          reviewerRole="bm"
        />
      )}
    </div>
  );
};
