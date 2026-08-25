import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  Download,
  Calendar,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  FileText,
  Building2,
  MapPin,
  Users,
  Printer,
  RefreshCw,
  Eye,
  FileSpreadsheet
} from 'lucide-react';
import { api } from '../services/api';
import { ReportMetrics, ReportFilter, Zone, Branch, OnboardingApplication, DigitalEmployeeRecord } from '../types';
import { useAuth } from '../context/AuthContext';
import { OfficialJoiningPdfModal } from '../components/applications/OfficialJoiningPdfModal';
import { downloadJoiningDossierPdf } from '../utils/pdfGenerator';

export const ReportsDashboard: React.FC = () => {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState<ReportMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [zones, setZones] = useState<Zone[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);

  // Filter States
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedZone, setSelectedZone] = useState('');
  const [selectedBranch, setSelectedBranch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedType, setSelectedType] = useState('');

  // Selected PDF Modal
  const [selectedAppForPdf, setSelectedAppForPdf] = useState<{
    app: OnboardingApplication;
    record?: DigitalEmployeeRecord;
  } | null>(null);

  const fetchFilters = async () => {
    try {
      const [zList, bList] = await Promise.all([api.getZones(), api.getBranches()]);
      setZones(zList || []);
      setBranches(bList || []);
    } catch (err) {
      console.warn('Failed to load filter options:', err);
    }
  };

  const fetchReports = async () => {
    setLoading(true);
    try {
      const filters: ReportFilter = {
        start_date: startDate || undefined,
        end_date: endDate || undefined,
        zone_id: selectedZone || undefined,
        branch_id: selectedBranch || undefined,
        status: selectedStatus || undefined,
        employment_type: selectedType || undefined,
      };
      const data = await api.getReports(filters);
      setMetrics(data);
    } catch (err) {
      console.error('Failed to load report analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFilters();
  }, []);

  useEffect(() => {
    fetchReports();
  }, [startDate, endDate, selectedZone, selectedBranch, selectedStatus, selectedType]);

  const handleExportCsv = () => {
    const params = new URLSearchParams();
    if (startDate) params.set('start_date', startDate);
    if (endDate) params.set('end_date', endDate);
    if (selectedZone) params.set('zone_id', selectedZone);
    if (selectedBranch) params.set('branch_id', selectedBranch);
    if (selectedStatus) params.set('status', selectedStatus);
    if (selectedType) params.set('employment_type', selectedType);

    const qs = params.toString() ? `?${params.toString()}` : '';
    const exportUrl = `/api/reports/export-csv${qs}`;
    window.open(exportUrl, '_blank');
  };

  const handlePrint = () => {
    window.print();
  };

  const handleOpenPdf = async (record: DigitalEmployeeRecord) => {
    try {
      const app = await api.getApplicationById(record.id);
      setSelectedAppForPdf({ app, record });
    } catch {
      const fallbackApp: OnboardingApplication = {
        id: record.id,
        application_id: record.joining_id,
        employee_name: record.employee_name,
        cnic: record.cnic,
        mobile_number: record.mobile,
        email: record.email,
        position: record.position,
        department: record.department,
        branch: record.branch,
        branch_id: record.branch_id,
        zone: record.zone,
        zone_id: record.zone_id,
        employment_type: record.employment_type as any,
        expected_joining_date: record.joining_date,
        status: 'onboarding_completed',
        form_progress: 100,
        form_data: {},
        created_by_hr_id: 'usr_hr_001',
        created_by_hr_name: 'HR Operations',
        documents: record.final_documents || [],
        created_date: record.created_date,
        updated_date: record.created_date,
        bm_decision: {
          approved: true,
          bm_id: record.approval_details?.bm_approver_id || 'bm_01',
          bm_name: record.approval_details?.bm_approver_name || 'Branch Manager',
          bm_comment: record.approval_details?.bm_comment || 'Verified and approved.',
          review_date: record.approval_details?.bm_approval_date || record.created_date,
        },
        hr_decision: {
          approved: true,
          hr_id: record.approval_details?.hr_approver_id || 'hr_01',
          hr_name: record.approval_details?.hr_approver_name || 'HR Specialist',
          hr_comment: record.approval_details?.hr_comment || 'HR final certification issued.',
          review_date: record.approval_details?.hr_approval_date || record.created_date,
        },
      };
      setSelectedAppForPdf({ app: fallbackApp, record });
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center border border-red-100">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              Onboarding Analytics & Reports
            </h2>
            <p className="text-xs text-slate-500">
              Executive pipeline metrics, zone velocity, branch breakdown, and exportable datasets
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            id="print-report-button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors shadow-2xs"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Report
          </button>
          <button
            type="button"
            id="export-csv-button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Export to CSV
          </button>
        </div>
      </div>

      {/* Filter Control Center */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-700 pb-1 border-b border-slate-100">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <span>Report Data Filters</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {/* Start Date */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Start Date
            </label>
            <input
              type="date"
              id="report-start-date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50/50 text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-red-500/20"
            />
          </div>

          {/* End Date */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              End Date
            </label>
            <input
              type="date"
              id="report-end-date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50/50 text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-red-500/20"
            />
          </div>

          {/* Zone Filter */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Primary Zone
            </label>
            <select
              id="report-zone-filter"
              value={selectedZone}
              onChange={(e) => setSelectedZone(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50/50 text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-red-500/20"
            >
              <option value="">All Primary Zones</option>
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name}
                </option>
              ))}
            </select>
          </div>

          {/* Branch Filter */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Assigned Facility
            </label>
            <select
              id="report-branch-filter"
              value={selectedBranch}
              onChange={(e) => setSelectedBranch(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50/50 text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-red-500/20"
            >
              <option value="">All Operating Branches</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Workflow Status
            </label>
            <select
              id="report-status-filter"
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50/50 text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-red-500/20"
            >
              <option value="">All Lifecycle States</option>
              <option value="bm_review">Pending BM Review</option>
              <option value="hr_review">Pending HR Review</option>
              <option value="onboarding_completed">Onboarding Completed</option>
              <option value="returned_to_employee">Correction Required</option>
              <option value="hr_rejected">Rejected</option>
            </select>
          </div>

          {/* Employment Type */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Employment Track
            </label>
            <select
              id="report-type-filter"
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50/50 text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-red-500/20"
            >
              <option value="">All Tracks</option>
              <option value="Executive">Executive</option>
              <option value="Non-Executive">Non-Executive</option>
            </select>
          </div>
        </div>
      </div>

      {loading || !metrics ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-400 text-xs">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-red-500" />
          Computing onboarding analytics and aggregated metrics...
        </div>
      ) : (
        <>
          {/* Main KPI Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {/* Total Joiners */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Total Joiners
              </span>
              <div className="text-2xl font-black text-slate-900 mt-1 font-mono">
                {metrics.total_joiners}
              </div>
              <span className="text-[10px] text-slate-400 mt-0.5 block">Pipeline applications</span>
            </div>

            {/* Completed */}
            <div className="bg-white rounded-xl border border-emerald-200 bg-emerald-50/30 p-4 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 block">
                Completed
              </span>
              <div className="text-2xl font-black text-emerald-600 mt-1 font-mono">
                {metrics.completed}
              </div>
              <span className="text-[10px] text-emerald-700 font-medium mt-0.5 block">
                HR Approved & Dossiers
              </span>
            </div>

            {/* Pending BM */}
            <div className="bg-white rounded-xl border border-amber-200 bg-amber-50/30 p-4 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 block">
                Pending BM
              </span>
              <div className="text-2xl font-black text-amber-600 mt-1 font-mono">
                {metrics.pending_bm_review}
              </div>
              <span className="text-[10px] text-amber-700 font-medium mt-0.5 block">
                Awaiting branch signoff
              </span>
            </div>

            {/* Pending HR */}
            <div className="bg-white rounded-xl border border-blue-200 bg-blue-50/30 p-4 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-800 block">
                Pending HR
              </span>
              <div className="text-2xl font-black text-blue-600 mt-1 font-mono">
                {metrics.pending_hr_review}
              </div>
              <span className="text-[10px] text-blue-700 font-medium mt-0.5 block">
                Awaiting final review
              </span>
            </div>

            {/* Corrections */}
            <div className="bg-white rounded-xl border border-rose-200 bg-rose-50/30 p-4 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-800 block">
                Corrections
              </span>
              <div className="text-2xl font-black text-rose-600 mt-1 font-mono">
                {metrics.correction_cases}
              </div>
              <span className="text-[10px] text-rose-700 font-medium mt-0.5 block">
                Returned to candidate
              </span>
            </div>

            {/* Rejected */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Rejected
              </span>
              <div className="text-2xl font-black text-slate-700 mt-1 font-mono">
                {metrics.rejected}
              </div>
              <span className="text-[10px] text-slate-400 mt-0.5 block">BM or HR rejected</span>
            </div>
          </div>

          {/* Document Verification & Workforce Track Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Document Verification Health */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                  Document Verification Health
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 bg-slate-100 text-slate-700 rounded">
                  Compliance Audit
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                  <div className="text-lg font-black text-emerald-700 font-mono">
                    {metrics.verified_documents}
                  </div>
                  <span className="text-[10px] font-bold text-emerald-800 uppercase">Verified</span>
                </div>
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
                  <div className="text-lg font-black text-amber-700 font-mono">
                    {metrics.pending_documents}
                  </div>
                  <span className="text-[10px] font-bold text-amber-800 uppercase">Pending</span>
                </div>
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl">
                  <div className="text-lg font-black text-rose-700 font-mono">
                    {metrics.rejected_documents}
                  </div>
                  <span className="text-[10px] font-bold text-rose-800 uppercase">Rejected / Reupload</span>
                </div>
              </div>

              {/* Progress bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-600">
                  <span>Overall Document Verification Progress</span>
                  <span className="font-bold text-slate-900">
                    {metrics.verified_documents + metrics.pending_documents > 0
                      ? Math.round(
                          (metrics.verified_documents /
                            (metrics.verified_documents + metrics.pending_documents + metrics.rejected_documents)) *
                            100
                        )
                      : 0}
                    %
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden flex">
                  <div
                    className="bg-emerald-500 h-full"
                    style={{
                      width: `${
                        metrics.verified_documents + metrics.pending_documents > 0
                          ? (metrics.verified_documents /
                              (metrics.verified_documents + metrics.pending_documents + metrics.rejected_documents)) *
                            100
                          : 0
                      }%`,
                    }}
                  />
                  <div
                    className="bg-amber-400 h-full"
                    style={{
                      width: `${
                        metrics.verified_documents + metrics.pending_documents > 0
                          ? (metrics.pending_documents /
                              (metrics.verified_documents + metrics.pending_documents + metrics.rejected_documents)) *
                            100
                          : 0
                      }%`,
                    }}
                  />
                  <div
                    className="bg-rose-500 h-full"
                    style={{
                      width: `${
                        metrics.verified_documents + metrics.pending_documents > 0
                          ? (metrics.rejected_documents /
                              (metrics.verified_documents + metrics.pending_documents + metrics.rejected_documents)) *
                            100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Employment Track Breakdown */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                  Workforce Track Distribution
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 bg-slate-100 text-slate-700 rounded">
                  Track Proportions
                </span>
              </div>

              <div className="space-y-3">
                {metrics.by_employment_type.map((item, idx) => {
                  const pct = metrics.total_joiners > 0 ? Math.round((item.count / metrics.total_joiners) * 100) : 0;
                  return (
                    <div key={idx} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold text-slate-800">
                        <span>{item.type}</span>
                        <span>{item.count} Joiners ({pct}%)</span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${idx === 0 ? 'bg-indigo-600' : 'bg-red-600'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Zone & Branch Breakdown Matrix */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Zone Performance */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 tracking-tight flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-slate-400" />
                  Primary Zone Performance
                </h3>
              </div>

              {metrics.by_zone.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No zone onboarding metrics recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {metrics.by_zone.map((z) => {
                    const rate = z.count > 0 ? Math.round((z.completed / z.count) * 100) : 0;
                    return (
                      <div key={z.zone_id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1.5">
                        <div className="flex justify-between font-bold text-slate-900">
                          <span>{z.zone_name}</span>
                          <span className="font-mono text-emerald-700">{z.completed} / {z.count} Completed</span>
                        </div>
                        <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-600" style={{ width: `${rate}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Operating Branch Performance */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 tracking-tight flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-slate-400" />
                  Branch Facility Pipeline
                </h3>
              </div>

              {metrics.by_branch.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No branch onboarding metrics recorded yet.</p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {metrics.by_branch.map((b) => (
                    <div key={b.branch_id} className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-xs">
                      <div>
                        <span className="font-bold text-slate-900">{b.branch_name}</span>
                        <span className="text-[10px] text-slate-500 block">{b.zone_name}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-mono font-bold text-slate-800">{b.count} Total</span>
                        <span className="text-[10px] text-emerald-600 font-bold block">{b.completed} Finalized</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Recent Completed Dossiers Table */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                  Recent Certified Onboardings
                </h3>
                <p className="text-xs text-slate-500">
                  Latest candidates certified with digital employee records and official PDF joining dossiers
                </p>
              </div>
            </div>

            {metrics.recent_completions.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No recent completed dossiers in the current filter scope.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2.5">Joining ID</th>
                      <th className="px-3 py-2.5">Candidate Name</th>
                      <th className="px-3 py-2.5">Position & Branch</th>
                      <th className="px-3 py-2.5">Joining Date</th>
                      <th className="px-3 py-2.5">Audit Reference</th>
                      <th className="px-3 py-2.5 text-right">Official Dossier</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {metrics.recent_completions.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-3 py-2.5 font-mono font-bold text-red-600">{r.joining_id}</td>
                        <td className="px-3 py-2.5 font-bold text-slate-900">{r.employee_name}</td>
                        <td className="px-3 py-2.5 text-slate-700">{r.position} ({r.branch})</td>
                        <td className="px-3 py-2.5 text-slate-600">{r.joining_date}</td>
                        <td className="px-3 py-2.5 font-mono text-[11px] text-slate-500">{r.audit_reference || 'aud_final_001'}</td>
                        <td className="px-3 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleOpenPdf(r)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-700 font-bold rounded-lg transition-colors text-xs"
                          >
                            <Download className="w-3.5 h-3.5" />
                            PDF Dossier
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* Official PDF Modal */}
      {selectedAppForPdf && (
        <OfficialJoiningPdfModal
          application={selectedAppForPdf.app}
          digitalRecord={selectedAppForPdf.record}
          onClose={() => setSelectedAppForPdf(null)}
        />
      )}
    </div>
  );
};
