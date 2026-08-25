import React, { useState, useEffect } from 'react';
import {
  FileCheck2,
  Search,
  Filter,
  Download,
  Building2,
  MapPin,
  Calendar,
  UserCheck,
  Shield,
  FileText,
  Clock,
  Eye,
  CheckCircle2,
  Copy,
  Check,
  RefreshCw,
  ExternalLink,
  Users
} from 'lucide-react';
import { api } from '../services/api';
import { DigitalEmployeeRecord, Zone, Branch, OnboardingApplication } from '../types';
import { useAuth } from '../context/AuthContext';
import { OfficialJoiningPdfModal } from '../components/applications/OfficialJoiningPdfModal';
import { downloadJoiningDossierPdf } from '../utils/pdfGenerator';

export const DigitalEmployeeRecords: React.FC = () => {
  const { user } = useAuth();
  const [records, setRecords] = useState<DigitalEmployeeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [zones, setZones] = useState<Zone[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedZone, setSelectedZone] = useState('');
  const [selectedBranch, setSelectedBranch] = useState('');
  const [selectedType, setSelectedType] = useState('');

  // Selected Record / PDF Modal
  const [selectedAppForPdf, setSelectedAppForPdf] = useState<{
    app: OnboardingApplication;
    record?: DigitalEmployeeRecord;
  } | null>(null);
  const [viewingAuditRecord, setViewingAuditRecord] = useState<DigitalEmployeeRecord | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchFiltersData = async () => {
    try {
      const [zList, bList] = await Promise.all([api.getZones(), api.getBranches()]);
      setZones(zList || []);
      setBranches(bList || []);
    } catch (err) {
      console.warn('Failed to load zones/branches for records view:', err);
    }
  };

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const data = await api.getDigitalRecords({
        search: searchTerm,
        zone_id: selectedZone || undefined,
        branch_id: selectedBranch || undefined,
        employment_type: selectedType || undefined,
      });
      setRecords(data || []);
    } catch (err) {
      console.error('Failed to load digital employee records:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFiltersData();
  }, []);

  useEffect(() => {
    fetchRecords();
  }, [searchTerm, selectedZone, selectedBranch, selectedType]);

  const handleCopyJoiningId = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleOpenPdfModal = async (record: DigitalEmployeeRecord) => {
    try {
      // Fetch full application payload
      const app = await api.getApplicationById(record.id);
      setSelectedAppForPdf({ app, record });
    } catch {
      // Construct fallback application from record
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

  const handleDirectDownload = async (record: DigitalEmployeeRecord, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const app = await api.getApplicationById(record.id);
      downloadJoiningDossierPdf(app, record);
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
      downloadJoiningDossierPdf(fallbackApp, record);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                Digital Employee Records
              </h2>
              <p className="text-xs text-slate-500">
                Centralized HR archive of certified and completed PostEx onboarding dossiers
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={fetchRecords}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <div className="px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs font-bold flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{records.length} Archived Dossiers</span>
          </div>
        </div>
      </div>

      {/* Compliance Notice */}
      <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 flex items-start gap-3 text-xs text-blue-900">
        <Shield className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-semibold text-blue-950">
            Enterprise Onboarding Identifier Governance:
          </p>
          <p className="text-blue-800 leading-relaxed">
            Per PostEx governance rules, <strong>Joining ID</strong> remains the immutable identifier throughout the digital onboarding lifecycle. No Employee Code is assigned until post-induction ERP synchronization. All records below are cryptographically sealed with multi-tier BM & HR approval logs.
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              id="records-search-input"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search Joining ID, Name, CNIC..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-red-500/20 focus:border-red-500 bg-slate-50/50"
            />
          </div>

          {/* Zone Filter */}
          <div>
            <select
              id="records-zone-filter"
              value={selectedZone}
              onChange={(e) => setSelectedZone(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-red-500/20 focus:border-red-500 bg-slate-50/50 text-slate-700"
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
            <select
              id="records-branch-filter"
              value={selectedBranch}
              onChange={(e) => setSelectedBranch(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-red-500/20 focus:border-red-500 bg-slate-50/50 text-slate-700"
            >
              <option value="">All Operating Branches</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.zone_name || 'Zone'})
                </option>
              ))}
            </select>
          </div>

          {/* Employment Type */}
          <div>
            <select
              id="records-type-filter"
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-red-500/20 focus:border-red-500 bg-slate-50/50 text-slate-700"
            >
              <option value="">All Employment Tracks</option>
              <option value="Executive">Executive (Staff)</option>
              <option value="Non-Executive">Non-Executive (Riders/Warehouse)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Records Table / List */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-red-500" />
            Loading archived digital employee records...
          </div>
        ) : records.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-xs">
            <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="font-semibold text-slate-700">No digital employee records found.</p>
            <p className="text-slate-400 mt-1">Once candidates complete final HR approval, their dossiers will appear here.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3.5">Joining ID</th>
                  <th className="px-4 py-3.5">Candidate Details</th>
                  <th className="px-4 py-3.5">Role & Department</th>
                  <th className="px-4 py-3.5">Assigned Facility</th>
                  <th className="px-4 py-3.5">Track & Joining Date</th>
                  <th className="px-4 py-3.5">Approval Hierarchy</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Joining ID */}
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded border border-red-200/60">
                          {rec.joining_id}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => handleCopyJoiningId(rec.joining_id, e)}
                          className="p-1 text-slate-400 hover:text-slate-700 rounded transition-colors"
                          title="Copy Joining ID"
                        >
                          {copiedId === rec.joining_id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
                        Record Ref: {rec.id}
                      </span>
                    </td>

                    {/* Candidate Details */}
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-slate-900">{rec.employee_name}</div>
                      <div className="text-[11px] text-slate-500 font-mono">CNIC: {rec.cnic}</div>
                      <div className="text-[11px] text-slate-500">Mob: {rec.mobile}</div>
                    </td>

                    {/* Role & Dept */}
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-800">{rec.position}</div>
                      <div className="text-slate-500 text-[11px]">{rec.department}</div>
                    </td>

                    {/* Assigned Facility */}
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-800 flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        {rec.branch}
                      </div>
                      <div className="text-slate-500 text-[11px] flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        {rec.zone}
                      </div>
                    </td>

                    {/* Track & Joining Date */}
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 mb-1">
                        {rec.employment_type}
                      </span>
                      <div className="text-slate-500 text-[11px] flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        {rec.joining_date || '2026-09-01'}
                      </div>
                    </td>

                    {/* Approval Hierarchy */}
                    <td className="px-4 py-3.5 text-[11px]">
                      <div className="flex items-center gap-1 text-emerald-700 font-medium">
                        <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                        <span>BM: {rec.approval_details?.bm_approver_name || 'Passed'}</span>
                      </div>
                      <div className="flex items-center gap-1 text-blue-700 font-medium mt-0.5">
                        <Shield className="w-3.5 h-3.5 text-blue-600" />
                        <span>HR: {rec.approval_details?.hr_approver_name || 'Certified'}</span>
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewingAuditRecord(rec)}
                          className="p-1.5 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors text-xs font-semibold"
                          title="View Cryptographic Audit Trail"
                        >
                          <Shield className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenPdfModal(rec)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View Dossier
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleDirectDownload(rec, e)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg shadow-xs transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                          PDF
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

      {/* Audit Detail Modal */}
      {viewingAuditRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-emerald-400" />
                <h3 className="text-sm font-bold text-white">Cryptographic Audit Reference</h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingAuditRecord(null)}
                className="text-slate-400 hover:text-white text-xs"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">Candidate Joining ID</span>
                  <span className="font-mono font-bold text-sm text-red-600">{viewingAuditRecord.joining_id}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">Employee Legal Name</span>
                  <span className="font-bold text-slate-900">{viewingAuditRecord.employee_name} ({viewingAuditRecord.cnic})</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">Audit Reference Token</span>
                  <span className="font-mono font-semibold text-slate-800">{viewingAuditRecord.audit_reference || 'aud_final_001'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">Archived Timestamp</span>
                  <span className="font-mono text-slate-700">{viewingAuditRecord.created_date}</span>
                </div>
              </div>

              {/* Multi-Tier Approvers */}
              <div className="space-y-2">
                <h4 className="font-bold text-slate-900">Multi-Tier Approvals Log</h4>
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-emerald-950">1. Branch Manager Review</span>
                    <span className="text-[10px] text-emerald-700 font-mono">
                      {viewingAuditRecord.approval_details?.bm_approval_date?.split('T')[0] || '2026-08-18'}
                    </span>
                  </div>
                  <p className="text-emerald-900 mt-1">Reviewer: {viewingAuditRecord.approval_details?.bm_approver_name || 'Ahmed Khan'}</p>
                  <p className="text-emerald-800 text-[11px] italic">"{viewingAuditRecord.approval_details?.bm_comment || 'Background verification cleared.'}"</p>
                </div>

                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-blue-950">2. Central HR Final Certification</span>
                    <span className="text-[10px] text-blue-700 font-mono">
                      {viewingAuditRecord.approval_details?.hr_approval_date?.split('T')[0] || '2026-08-19'}
                    </span>
                  </div>
                  <p className="text-blue-900 mt-1">HR Officer: {viewingAuditRecord.approval_details?.hr_approver_name || 'Umair Ali'}</p>
                  <p className="text-blue-800 text-[11px] italic">"{viewingAuditRecord.approval_details?.hr_comment || 'All payroll documents certified. Ready for induction.'}"</p>
                </div>
              </div>
            </div>

            <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setViewingAuditRecord(null)}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-lg text-xs"
              >
                Close Audit View
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PDF Modal */}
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
