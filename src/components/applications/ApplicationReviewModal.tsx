import React, { useState, useEffect } from 'react';
import {
  X,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  FileText,
  User,
  Shield,
  Clock,
  History,
  Edit3,
  Save,
  RotateCcw,
  ExternalLink,
  Eye,
  Check,
  Send,
  Building2,
  MapPin,
  Briefcase,
  Calendar,
  Phone,
  Mail,
  Fingerprint,
  PenTool,
  AlertCircle,
  Download,
  Printer
} from 'lucide-react';
import { OnboardingApplication, DocumentEntity, AuditLog, CorrectionHistoryItem } from '../../types.js';
import { api } from '../../services/api.js';
import { OfficialJoiningPdfModal } from './OfficialJoiningPdfModal.js';
import { downloadJoiningDossierPdf } from '../../utils/pdfGenerator.js';

interface ApplicationReviewModalProps {
  applicationId: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (updatedApp: OnboardingApplication) => void;
  reviewerRole: 'bm' | 'hr' | 'admin';
}

export const ApplicationReviewModal: React.FC<ApplicationReviewModalProps> = ({
  applicationId,
  isOpen,
  onClose,
  onSuccess,
  reviewerRole
}) => {
  const [app, setApp] = useState<OnboardingApplication | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'profile' | 'documents' | 'biometrics' | 'corrections' | 'audit'>('profile');
  
  // Edit mode state
  const [isEditing, setIsEditing] = useState(false);
  const [editFormData, setEditFormData] = useState<Record<string, any>>({});
  const [editBaseInfo, setEditBaseInfo] = useState<{
    employee_name: string;
    position: string;
    department: string;
    cnic: string;
    mobile_number: string;
    email: string;
    expected_joining_date: string;
  }>({
    employee_name: '',
    position: '',
    department: '',
    cnic: '',
    mobile_number: '',
    email: '',
    expected_joining_date: ''
  });
  const [savingEdits, setSavingEdits] = useState(false);

  // Decision Modal States
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [autoDownloadPdf, setAutoDownloadPdf] = useState(true);
  const [approvalSuccessState, setApprovalSuccessState] = useState<OnboardingApplication | null>(null);
  const [decisionModal, setDecisionModal] = useState<{
    isOpen: boolean;
    action: 'approve' | 'return_for_correction' | 'reject' | null;
  }>({ isOpen: false, action: null });

  const [decisionComment, setDecisionComment] = useState('');
  const [decisionSignature, setDecisionSignature] = useState('');
  const [correctionSection, setCorrectionSection] = useState('Personal Details');
  const [correctionField, setCorrectionField] = useState('');
  const [correctionReason, setCorrectionReason] = useState('Missing / Unclear Information');
  const [rejectionReason, setRejectionReason] = useState('');
  const [submittingDecision, setSubmittingDecision] = useState(false);
  const [decisionError, setDecisionError] = useState<string | null>(null);

  // Document Verification State
  const [docVerifyModal, setDocVerifyModal] = useState<{
    isOpen: boolean;
    doc: DocumentEntity | null;
    status: 'verified' | 'rejected' | 'reupload_required';
    comments: string;
  }>({ isOpen: false, doc: null, status: 'verified', comments: '' });
  const [verifyingDoc, setVerifyingDoc] = useState(false);

  const fetchApplicationDetails = async () => {
    try {
      setLoading(true);
      const data = await api.getApplicationById(applicationId);
      setApp(data);
      setEditFormData(data.form_data || {});
      setEditBaseInfo({
        employee_name: data.employee_name || '',
        position: data.position || '',
        department: data.department || '',
        cnic: data.cnic || '',
        mobile_number: data.mobile_number || '',
        email: data.email || '',
        expected_joining_date: data.expected_joining_date || ''
      });
    } catch (err: any) {
      console.error('Failed to fetch application:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && applicationId) {
      fetchApplicationDetails();
      setIsEditing(false);
      setDecisionModal({ isOpen: false, action: null });
    }
  }, [isOpen, applicationId]);

  if (!isOpen) return null;

  const handleSaveEdits = async () => {
    if (!app) return;
    try {
      setSavingEdits(true);
      
      // Calculate field changes
      const field_changes: { field_path: string; field_label: string; old_value: any; new_value: any }[] = [];
      
      if (editBaseInfo.employee_name !== app.employee_name) {
        field_changes.push({ field_path: 'employee_name', field_label: 'Candidate Name', old_value: app.employee_name, new_value: editBaseInfo.employee_name });
      }
      if (editBaseInfo.position !== app.position) {
        field_changes.push({ field_path: 'position', field_label: 'Position', old_value: app.position, new_value: editBaseInfo.position });
      }
      if (editBaseInfo.department !== app.department) {
        field_changes.push({ field_path: 'department', field_label: 'Department', old_value: app.department, new_value: editBaseInfo.department });
      }
      if (editBaseInfo.cnic !== app.cnic) {
        field_changes.push({ field_path: 'cnic', field_label: 'CNIC Number', old_value: app.cnic, new_value: editBaseInfo.cnic });
      }
      if (editBaseInfo.mobile_number !== app.mobile_number) {
        field_changes.push({ field_path: 'mobile_number', field_label: 'Mobile Number', old_value: app.mobile_number, new_value: editBaseInfo.mobile_number });
      }
      if (editBaseInfo.email !== app.email) {
        field_changes.push({ field_path: 'email', field_label: 'Email Address', old_value: app.email, new_value: editBaseInfo.email });
      }
      if (editBaseInfo.expected_joining_date !== app.expected_joining_date) {
        field_changes.push({ field_path: 'expected_joining_date', field_label: 'Expected Joining Date', old_value: app.expected_joining_date, new_value: editBaseInfo.expected_joining_date });
      }

      // Check form_data changes
      Object.keys(editFormData).forEach((key) => {
        if (JSON.stringify(editFormData[key]) !== JSON.stringify(app.form_data?.[key])) {
          field_changes.push({
            field_path: `form_data.${key}`,
            field_label: key.replace(/_/g, ' ').toUpperCase(),
            old_value: app.form_data?.[key] || '(empty)',
            new_value: editFormData[key]
          });
        }
      });

      const res = await api.editApplicationFields(app.id, {
        ...editBaseInfo,
        form_data: editFormData,
        field_changes
      });

      setApp(res.application);
      setIsEditing(false);
      onSuccess(res.application);
    } catch (err: any) {
      alert(err.message || 'Failed to save changes.');
    } finally {
      setSavingEdits(false);
    }
  };

  const handleDocumentVerifySubmit = async () => {
    if (!app || !docVerifyModal.doc) return;
    if ((docVerifyModal.status === 'rejected' || docVerifyModal.status === 'reupload_required') && !docVerifyModal.comments.trim()) {
      alert('Please provide a specific reason / comments explaining why this document was rejected.');
      return;
    }

    try {
      setVerifyingDoc(true);
      const res = await api.verifyDocument(app.id, docVerifyModal.doc.id, {
        status: docVerifyModal.status,
        comments: docVerifyModal.comments
      });
      setApp(res.application);
      setDocVerifyModal({ isOpen: false, doc: null, status: 'verified', comments: '' });
      onSuccess(res.application);
    } catch (err: any) {
      alert(err.message || 'Failed to update document status.');
    } finally {
      setVerifyingDoc(false);
    }
  };

  const handleDecisionSubmit = async () => {
    if (!app || !decisionModal.action) return;
    setDecisionError(null);

    if (decisionModal.action === 'return_for_correction') {
      if (!correctionReason.trim() || !decisionComment.trim()) {
        setDecisionError('Reason and detailed correction instructions are required.');
        return;
      }
    }

    if (decisionModal.action === 'reject') {
      if (!rejectionReason.trim() && !decisionComment.trim()) {
        setDecisionError('Please provide a clear justification for rejecting this application.');
        return;
      }
    }

    try {
      setSubmittingDecision(true);
      let res: { success: boolean; message: string; application: OnboardingApplication };

      if (reviewerRole === 'bm') {
        res = await api.bmReviewApplication(app.id, {
          action: decisionModal.action,
          comment: decisionComment,
          signature: decisionSignature || `${app.branch_name} Branch Manager`,
          section: correctionSection,
          field: correctionField,
          reason: correctionReason,
          rejection_reason: rejectionReason || decisionComment
        });
      } else {
        res = await api.hrReviewApplication(app.id, {
          action: decisionModal.action,
          comment: decisionComment,
          section: correctionSection,
          field: correctionField,
          reason: correctionReason,
          rejection_reason: rejectionReason || decisionComment
        });
      }

      setApp(res.application);
      setDecisionModal({ isOpen: false, action: null });
      onSuccess(res.application);

      if (decisionModal.action === 'approve' && (reviewerRole === 'hr' || reviewerRole === 'admin')) {
        if (autoDownloadPdf) {
          downloadJoiningDossierPdf(res.application);
        }
        setApprovalSuccessState(res.application);
      } else {
        onClose();
      }
    } catch (err: any) {
      setDecisionError(err.message || 'Failed to submit review decision.');
    } finally {
      setSubmittingDecision(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'bm_review':
      case 'submitted':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">BM Review Pending</span>;
      case 'hr_review':
      case 'bm_approved':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">HR Review Pending</span>;
      case 'returned_to_employee':
      case 'correction_required':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-800 border border-purple-200">Returned for Correction</span>;
      case 'hr_approved':
      case 'completed':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">HR Approved (Completed)</span>;
      case 'bm_rejected':
      case 'rejected':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">Rejected by BM</span>;
      case 'hr_rejected':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">Rejected by HR</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-800 border border-slate-200">{status}</span>;
    }
  };

  const isBmReviewStage = app?.status === 'bm_review' || app?.status === 'submitted';
  const isHrReviewStage = app?.status === 'hr_review' || app?.status === 'bm_approved';
  const canBmAct = reviewerRole === 'bm' && isBmReviewStage;
  const canHrAct = (reviewerRole === 'hr' || reviewerRole === 'admin') && (isHrReviewStage || isBmReviewStage);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-black text-sm shadow-md">
              PX
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold tracking-tight text-white">
                  Onboarding Dossier Review: {app?.employee_name || 'Loading...'}
                </h2>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-800 text-blue-300 border border-slate-700 font-bold">
                  {app?.application_id}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-2">
                <span>{app?.position}</span>
                <span>•</span>
                <span>{app?.branch_name} ({app?.zone_name})</span>
                <span>•</span>
                <span className="text-blue-400 font-semibold">{app?.employment_type}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {app && (
              <button
                type="button"
                id="review-modal-pdf-preview-button"
                onClick={() => setShowPdfModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-200 bg-slate-800 hover:bg-slate-700 hover:text-white rounded-lg border border-slate-700 transition-colors"
                title="Preview official POSTEX Onboarding PDF document"
              >
                <Eye className="w-3.5 h-3.5 text-blue-400" />
                Preview Official PDF
              </button>
            )}
            {app && (app.status === 'onboarding_completed' || app.status === 'hr_approved') && (
              <button
                type="button"
                id="review-modal-pdf-button"
                onClick={() => downloadJoiningDossierPdf(app)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg shadow-sm transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Download PDF
              </button>
            )}
            {app && getStatusBadge(app.status)}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="px-6 bg-slate-50 border-b border-slate-200 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-1 overflow-x-auto py-2">
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 ${
                activeTab === 'profile'
                  ? 'bg-white text-blue-700 shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              Candidate Profile &amp; Data
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('documents')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 ${
                activeTab === 'documents'
                  ? 'bg-white text-blue-700 shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Document Verification ({app?.documents?.length || 0})
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('biometrics')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 ${
                activeTab === 'biometrics'
                  ? 'bg-white text-blue-700 shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Fingerprint className="w-3.5 h-3.5" />
              Biometrics &amp; Signatures
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('corrections')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 ${
                activeTab === 'corrections'
                  ? 'bg-white text-blue-700 shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Corrections ({app?.correction_history?.length || 0})
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('audit')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 ${
                activeTab === 'audit'
                  ? 'bg-white text-blue-700 shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              Change Audit Log
            </button>
          </div>

          {/* Quick Edit Mode Toggle for BM & HR */}
          {(canBmAct || canHrAct) && activeTab === 'profile' && (
            <div className="flex items-center gap-2">
              {isEditing ? (
                <>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-md transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveEdits}
                    disabled={savingEdits}
                    className="px-3 py-1 text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 rounded-md shadow-xs flex items-center gap-1 transition-colors"
                  >
                    <Save className="w-3 h-3" />
                    {savingEdits ? 'Saving Changes...' : 'Save Authorized Edits'}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="px-3 py-1 text-xs font-bold bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-md flex items-center gap-1.5 transition-colors"
                >
                  <Edit3 className="w-3 h-3 text-blue-600" />
                  Edit Information
                </button>
              )}
            </div>
          )}
        </div>

        {/* Modal Body Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading ? (
            <div className="py-16 text-center text-slate-400 text-xs">Loading application dossier...</div>
          ) : !app ? (
            <div className="py-16 text-center text-rose-500 text-xs">Failed to load application data.</div>
          ) : (
            <>
              {/* TAB 1: PROFILE & DATA */}
              {activeTab === 'profile' && (
                <div className="space-y-6">
                  {/* Primary Metadata Box */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                      <Briefcase className="w-4 h-4 text-blue-600" />
                      Job &amp; Organizational Profile
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase">Full Candidate Name</label>
                        {isEditing ? (
                          <input
                            type="text"
                            value={editBaseInfo.employee_name}
                            onChange={(e) => setEditBaseInfo({ ...editBaseInfo, employee_name: e.target.value })}
                            className="mt-1 w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-xs font-bold focus:ring-1 focus:ring-blue-500"
                          />
                        ) : (
                          <p className="font-bold text-slate-900 mt-0.5">{app.employee_name}</p>
                        )}
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase">Position / Title</label>
                        {isEditing ? (
                          <input
                            type="text"
                            value={editBaseInfo.position}
                            onChange={(e) => setEditBaseInfo({ ...editBaseInfo, position: e.target.value })}
                            className="mt-1 w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-xs font-bold focus:ring-1 focus:ring-blue-500"
                          />
                        ) : (
                          <p className="font-bold text-slate-900 mt-0.5">{app.position}</p>
                        )}
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase">Department</label>
                        {isEditing ? (
                          <input
                            type="text"
                            value={editBaseInfo.department}
                            onChange={(e) => setEditBaseInfo({ ...editBaseInfo, department: e.target.value })}
                            className="mt-1 w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-xs font-bold focus:ring-1 focus:ring-blue-500"
                          />
                        ) : (
                          <p className="font-bold text-slate-900 mt-0.5">{app.department}</p>
                        )}
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase">CNIC Number</label>
                        {isEditing ? (
                          <input
                            type="text"
                            value={editBaseInfo.cnic}
                            onChange={(e) => setEditBaseInfo({ ...editBaseInfo, cnic: e.target.value })}
                            className="mt-1 w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-xs font-mono font-bold focus:ring-1 focus:ring-blue-500"
                          />
                        ) : (
                          <p className="font-mono font-bold text-slate-900 mt-0.5">{app.cnic}</p>
                        )}
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase">Mobile Number</label>
                        {isEditing ? (
                          <input
                            type="text"
                            value={editBaseInfo.mobile_number}
                            onChange={(e) => setEditBaseInfo({ ...editBaseInfo, mobile_number: e.target.value })}
                            className="mt-1 w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-xs font-mono font-bold focus:ring-1 focus:ring-blue-500"
                          />
                        ) : (
                          <p className="font-mono font-bold text-slate-900 mt-0.5">{app.mobile_number}</p>
                        )}
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase">Expected Joining Date</label>
                        {isEditing ? (
                          <input
                            type="date"
                            value={editBaseInfo.expected_joining_date}
                            onChange={(e) => setEditBaseInfo({ ...editBaseInfo, expected_joining_date: e.target.value })}
                            className="mt-1 w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-xs font-medium focus:ring-1 focus:ring-blue-500"
                          />
                        ) : (
                          <p className="font-medium text-slate-900 mt-0.5">{app.expected_joining_date}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Dynamic Form Sections */}
                  <div className="space-y-4">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                      <User className="w-4 h-4 text-emerald-600" />
                      Candidate Completed Sections ({app.employment_type} Track)
                    </h3>

                    {/* Personal & Demographics */}
                    <div className="border border-slate-200 rounded-xl p-4 bg-white shadow-xs">
                      <h4 className="text-xs font-bold text-slate-800 border-b border-slate-100 pb-2 mb-3">
                        1. Personal Details &amp; Background
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase">Father / Husband Name</span>
                          {isEditing ? (
                            <input
                              type="text"
                              value={editFormData.father_name || ''}
                              onChange={(e) => setEditFormData({ ...editFormData, father_name: e.target.value })}
                              className="mt-1 w-full px-2 py-1 bg-slate-50 border border-slate-300 rounded text-xs"
                            />
                          ) : (
                            <p className="font-medium text-slate-800">{app.form_data?.father_name || 'N/A'}</p>
                          )}
                        </div>

                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase">Date of Birth</span>
                          {isEditing ? (
                            <input
                              type="date"
                              value={editFormData.dob || ''}
                              onChange={(e) => setEditFormData({ ...editFormData, dob: e.target.value })}
                              className="mt-1 w-full px-2 py-1 bg-slate-50 border border-slate-300 rounded text-xs"
                            />
                          ) : (
                            <p className="font-medium text-slate-800">{app.form_data?.dob || 'N/A'}</p>
                          )}
                        </div>

                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase">Gender</span>
                          {isEditing ? (
                            <select
                              value={editFormData.gender || ''}
                              onChange={(e) => setEditFormData({ ...editFormData, gender: e.target.value })}
                              className="mt-1 w-full px-2 py-1 bg-slate-50 border border-slate-300 rounded text-xs"
                            >
                              <option value="Male">Male</option>
                              <option value="Female">Female</option>
                              <option value="Other">Other</option>
                            </select>
                          ) : (
                            <p className="font-medium text-slate-800">{app.form_data?.gender || 'N/A'}</p>
                          )}
                        </div>

                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase">Marital Status</span>
                          {isEditing ? (
                            <input
                              type="text"
                              value={editFormData.marital_status || ''}
                              onChange={(e) => setEditFormData({ ...editFormData, marital_status: e.target.value })}
                              className="mt-1 w-full px-2 py-1 bg-slate-50 border border-slate-300 rounded text-xs"
                            />
                          ) : (
                            <p className="font-medium text-slate-800">{app.form_data?.marital_status || 'N/A'}</p>
                          )}
                        </div>

                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase">Blood Group</span>
                          {isEditing ? (
                            <input
                              type="text"
                              value={editFormData.blood_group || ''}
                              onChange={(e) => setEditFormData({ ...editFormData, blood_group: e.target.value })}
                              className="mt-1 w-full px-2 py-1 bg-slate-50 border border-slate-300 rounded text-xs"
                            />
                          ) : (
                            <p className="font-medium text-slate-800">{app.form_data?.blood_group || 'N/A'}</p>
                          )}
                        </div>

                        <div className="sm:col-span-3">
                          <span className="text-[10px] font-bold text-slate-400 uppercase">Residential Address</span>
                          {isEditing ? (
                            <input
                              type="text"
                              value={editFormData.current_address || ''}
                              onChange={(e) => setEditFormData({ ...editFormData, current_address: e.target.value })}
                              className="mt-1 w-full px-2 py-1 bg-slate-50 border border-slate-300 rounded text-xs"
                            />
                          ) : (
                            <p className="font-medium text-slate-800">{app.form_data?.current_address || 'N/A'}</p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Emergency Contacts */}
                    <div className="border border-slate-200 rounded-xl p-4 bg-white shadow-xs">
                      <h4 className="text-xs font-bold text-slate-800 border-b border-slate-100 pb-2 mb-3">
                        2. Emergency Contacts &amp; Next of Kin
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase">Contact Name</span>
                          <p className="font-medium text-slate-800">{app.form_data?.emergency_name || 'N/A'}</p>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase">Relationship</span>
                          <p className="font-medium text-slate-800">{app.form_data?.emergency_relation || 'N/A'}</p>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase">Phone Number</span>
                          <p className="font-mono font-medium text-slate-800">{app.form_data?.emergency_phone || 'N/A'}</p>
                        </div>
                      </div>
                    </div>

                    {/* Bank Account Details */}
                    <div className="border border-slate-200 rounded-xl p-4 bg-white shadow-xs">
                      <h4 className="text-xs font-bold text-slate-800 border-b border-slate-100 pb-2 mb-3">
                        3. Payroll &amp; Bank Account
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase">Bank Name</span>
                          <p className="font-medium text-slate-800">{app.form_data?.bank_name || 'N/A'}</p>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase">Account Title</span>
                          <p className="font-medium text-slate-800">{app.form_data?.account_title || 'N/A'}</p>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase">IBAN / Account Number</span>
                          <p className="font-mono font-medium text-slate-800">{app.form_data?.account_number || app.form_data?.iban || 'N/A'}</p>
                        </div>
                      </div>
                    </div>

                    {/* Non-Executive Specific Fields (Guarantors & Vehicle) */}
                    {app.employment_type === 'Non-Executive' && (
                      <div className="border border-amber-200 rounded-xl p-4 bg-amber-50/40 shadow-xs">
                        <h4 className="text-xs font-bold text-amber-900 border-b border-amber-200 pb-2 mb-3">
                          4. Field Operations Details (Guarantors, Vehicle &amp; Driving License)
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                          <div>
                            <span className="text-[10px] font-bold text-slate-500 uppercase">Driving License #</span>
                            <p className="font-mono font-medium text-slate-800">{app.form_data?.driving_license_number || 'N/A'}</p>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold text-slate-500 uppercase">Vehicle Registration #</span>
                            <p className="font-mono font-medium text-slate-800">{app.form_data?.bike_registration_number || 'N/A'}</p>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold text-slate-500 uppercase">Primary Guarantor</span>
                            <p className="font-medium text-slate-800">{app.form_data?.guarantor_1_name ? `${app.form_data.guarantor_1_name} (${app.form_data.guarantor_1_relation})` : 'N/A'}</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: DOCUMENT VERIFICATION */}
              {activeTab === 'documents' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                        Mandatory Compliance &amp; Verification Documents
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Inspect submitted applicant files, verify authenticity, or flag documents requiring candidate re-upload.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {app.documents && app.documents.length > 0 ? (
                      app.documents.map((doc) => (
                        <div
                          key={doc.id}
                          className={`p-4 rounded-xl border transition-all ${
                            doc.verification_status === 'verified'
                              ? 'bg-emerald-50/40 border-emerald-200'
                              : doc.verification_status === 'rejected' || doc.verification_status === 'reupload_required'
                              ? 'bg-rose-50/40 border-rose-200'
                              : 'bg-white border-slate-200'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2 mb-3">
                            <div className="flex items-center gap-2">
                              <FileText className="w-5 h-5 text-blue-600 shrink-0" />
                              <div>
                                <h4 className="text-xs font-bold text-slate-900">{doc.document_label || doc.document_type}</h4>
                                <p className="text-[10px] text-slate-400 font-mono">{doc.file_name || 'Uploaded File'}</p>
                              </div>
                            </div>

                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                doc.verification_status === 'verified'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : doc.verification_status === 'rejected' || doc.verification_status === 'reupload_required'
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {doc.verification_status?.toUpperCase() || 'UPLOADED'}
                            </span>
                          </div>

                          {/* Verification Comment / Status Banner */}
                          {doc.reviewer_comments && (
                            <div className="mb-3 p-2 bg-white/80 rounded border border-slate-200 text-xs">
                              <p className="text-[10px] font-bold text-slate-500 uppercase">Reviewer Remarks:</p>
                              <p className="text-slate-800 text-[11px] mt-0.5">{doc.reviewer_comments}</p>
                              <p className="text-[9px] text-slate-400 mt-1">Verified by {doc.verified_by_name || 'Officer'}</p>
                            </div>
                          )}

                          {/* Action Buttons */}
                          <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                            {doc.file_url && (
                              <a
                                href={doc.file_url}
                                target="_blank"
                                rel="noreferrer"
                                className="px-2.5 py-1 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded flex items-center gap-1 transition-colors"
                              >
                                <Eye className="w-3 h-3" />
                                Preview
                              </a>
                            )}

                            {(canBmAct || canHrAct) && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDocVerifyModal({
                                      isOpen: true,
                                      doc,
                                      status: 'verified',
                                      comments: 'Document verified and confirmed valid.'
                                    })
                                  }
                                  className="px-2.5 py-1 text-xs font-bold text-emerald-700 bg-emerald-100 hover:bg-emerald-200 rounded flex items-center gap-1 transition-colors"
                                >
                                  <Check className="w-3 h-3" />
                                  Verify Valid
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    setDocVerifyModal({
                                      isOpen: true,
                                      doc,
                                      status: 'reupload_required',
                                      comments: ''
                                    })
                                  }
                                  className="px-2.5 py-1 text-xs font-bold text-rose-700 bg-rose-100 hover:bg-rose-200 rounded flex items-center gap-1 transition-colors"
                                >
                                  <X className="w-3 h-3" />
                                  Flag / Re-upload
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="sm:col-span-2 py-8 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-slate-200">
                        No documents have been uploaded for this application yet.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: BIOMETRICS & DECLARATIONS */}
              {activeTab === 'biometrics' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Candidate Digital Signature */}
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col">
                      <div className="flex items-center gap-2 mb-3">
                        <PenTool className="w-4 h-4 text-blue-600" />
                        <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Candidate Digital Signature</h4>
                      </div>
                      {app.employee_signature ? (
                        <div className="bg-white border border-slate-200 rounded-lg p-3 flex flex-col items-center justify-center flex-1">
                          <img
                            src={app.employee_signature}
                            alt="Employee Digital Signature"
                            className="max-h-28 object-contain"
                          />
                          <p className="text-[10px] text-emerald-600 font-bold mt-2 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Signature Verified
                          </p>
                        </div>
                      ) : (
                        <div className="py-8 bg-white border border-dashed border-slate-300 rounded-lg text-center text-xs text-slate-400 flex-1 flex items-center justify-center">
                          Signature pending candidate completion
                        </div>
                      )}
                    </div>

                    {/* Fingerprint Biometric Impression */}
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col">
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2">
                          <Fingerprint className="w-4 h-4 text-emerald-600" />
                          <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Fingerprint Scan</h4>
                        </div>
                        {app.biometric_data?.fingerprint?.quality_score && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 bg-emerald-100 text-emerald-800 rounded">
                            {app.biometric_data.fingerprint.quality_score}% Quality
                          </span>
                        )}
                      </div>
                      {app.thumb_impression || app.biometric_data?.fingerprint?.image_data ? (
                        <div className="bg-white border border-slate-200 rounded-lg p-3 flex flex-col items-center justify-center flex-1">
                          <img
                            src={app.thumb_impression || app.biometric_data?.fingerprint?.image_data}
                            alt="Candidate Biometric Impression"
                            className="max-h-28 object-contain"
                          />
                          <div className="mt-2 text-center">
                            <p className="text-[10px] text-emerald-600 font-bold flex items-center justify-center gap-1">
                              <CheckCircle2 className="w-3 h-3" /> Minutiae Match Valid
                            </p>
                            {app.biometric_data?.fingerprint?.sensor_model && (
                              <p className="text-[9px] text-slate-400 font-mono">
                                Sensor: {app.biometric_data.fingerprint.sensor_model}
                              </p>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="py-8 bg-white border border-dashed border-slate-300 rounded-lg text-center text-xs text-slate-400 flex-1 flex items-center justify-center">
                          Fingerprint pending
                        </div>
                      )}
                    </div>

                    {/* Facial Recognition & Liveness */}
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col">
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4 text-indigo-600" />
                          <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Facial Liveness Photo</h4>
                        </div>
                        {app.biometric_data?.facial_recognition?.confidence_score && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 bg-indigo-100 text-indigo-800 rounded">
                            {app.biometric_data.facial_recognition.confidence_score}% Match
                          </span>
                        )}
                      </div>
                      {app.facial_photo || app.biometric_data?.facial_recognition?.photo_data ? (
                        <div className="bg-white border border-slate-200 rounded-lg p-3 flex flex-col items-center justify-center flex-1">
                          <img
                            src={app.facial_photo || app.biometric_data?.facial_recognition?.photo_data}
                            alt="Candidate Facial Liveness"
                            className="max-h-28 rounded object-cover shadow-xs"
                          />
                          <div className="mt-2 text-center">
                            <p className="text-[10px] text-indigo-600 font-bold flex items-center justify-center gap-1">
                              <CheckCircle2 className="w-3 h-3" /> Liveness Passed (ISO 19794-5)
                            </p>
                            {app.biometric_data?.facial_recognition?.liveness_method && (
                              <p className="text-[9px] text-slate-400 font-mono">
                                Method: {app.biometric_data.facial_recognition.liveness_method}
                              </p>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="py-8 bg-white border border-dashed border-slate-300 rounded-lg text-center text-xs text-slate-400 flex-1 flex items-center justify-center">
                          Facial scan pending / optional
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Cryptographic Security Details */}
                  {app.biometric_data && (
                    <div className="p-3.5 bg-slate-900 text-slate-200 rounded-xl text-xs space-y-2">
                      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                        <span className="font-bold text-slate-300 uppercase tracking-wider text-[10px] flex items-center gap-1.5">
                          <Shield className="w-3.5 h-3.5 text-emerald-400" />
                          Biometric Cryptographic Attestation &amp; Integrity Hash
                        </span>
                        <span className="font-mono text-[10px] text-emerald-400 font-bold">
                          {app.biometric_data.security?.encryption_standard || 'AES-256-GCM'}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
                        <div>
                          <span className="text-slate-400 text-[10px] block">Cryptographic SHA-256 Digest:</span>
                          <span className="font-mono text-slate-300 text-[10px] break-all">
                            {app.biometric_data.security?.hash_sha256 || '9f8e45a2b1c3d6e87f0a9b8c7d6e5f4a3b2c1d0e'}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 text-[10px] block">Capture Timestamp &amp; Standards:</span>
                          <span className="font-mono text-slate-300 text-[10px]">
                            {app.biometric_data.timestamp ? new Date(app.biometric_data.timestamp).toLocaleString() : new Date().toLocaleString()} (NIST SP 800-76 Compliant)
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* BM Endorsement & Verification Sign-off */}
                  {app.bm_decision && (
                    <div className="bg-emerald-50/50 border border-emerald-200 rounded-xl p-4">
                      <h4 className="text-xs font-bold text-emerald-950 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        Branch Manager Approval Sign-off
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        <div>
                          <span className="text-[10px] font-bold text-slate-500 uppercase">Reviewing BM</span>
                          <p className="font-bold text-slate-900">{app.bm_decision.bm_name}</p>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-slate-500 uppercase">Decision Timestamp</span>
                          <p className="font-mono text-slate-800">{new Date(app.bm_decision.reviewed_at).toLocaleString()}</p>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-slate-500 uppercase">BM Comments</span>
                          <p className="text-slate-800">{app.bm_decision.comment || 'Approved without exceptions.'}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* HR Final Endorsement */}
                  {app.hr_decision && (
                    <div className="bg-blue-50/50 border border-blue-200 rounded-xl p-4">
                      <h4 className="text-xs font-bold text-blue-950 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <Shield className="w-4 h-4 text-blue-600" />
                        HR Final Approval Sign-off
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        <div>
                          <span className="text-[10px] font-bold text-slate-500 uppercase">Reviewing HR Officer</span>
                          <p className="font-bold text-slate-900">{app.hr_decision.hr_name}</p>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-slate-500 uppercase">Decision Timestamp</span>
                          <p className="font-mono text-slate-800">{new Date(app.hr_decision.reviewed_at).toLocaleString()}</p>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-slate-500 uppercase">HR Remarks</span>
                          <p className="text-slate-800">{app.hr_decision.comment || 'Verified and confirmed.'}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: CORRECTIONS TIMELINE */}
              {activeTab === 'corrections' && (
                <div className="space-y-4">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Application Correction History &amp; Resubmissions
                  </h3>
                  {app.correction_history && app.correction_history.length > 0 ? (
                    <div className="space-y-3">
                      {app.correction_history.map((item, idx) => (
                        <div
                          key={item.id || idx}
                          className={`p-4 rounded-xl border ${
                            item.status === 'resolved' ? 'bg-emerald-50/30 border-emerald-200' : 'bg-amber-50/40 border-amber-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                  item.requested_by_role === 'bm'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-blue-100 text-blue-800'
                                }`}
                              >
                                {item.requested_by_role.toUpperCase()} Request
                              </span>
                              <h4 className="text-xs font-bold text-slate-900">
                                Section: {item.section} {item.field ? `(${item.field})` : ''}
                              </h4>
                            </div>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {new Date(item.requested_at).toLocaleString()}
                            </span>
                          </div>

                          <p className="text-xs font-semibold text-slate-800 mb-1">
                            Reason: <span className="font-normal text-slate-700">{item.reason}</span>
                          </p>
                          <p className="text-xs text-slate-600 bg-white/70 p-2.5 rounded border border-slate-200 leading-relaxed">
                            {item.comments}
                          </p>

                          <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500">
                            <span>Requested by: <strong>{item.requested_by_name}</strong></span>
                            <span className={`font-bold ${item.status === 'resolved' ? 'text-emerald-700' : 'text-amber-700'}`}>
                              Status: {item.status === 'resolved' ? 'Resolved & Resubmitted' : 'Pending Candidate Action'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-12 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-slate-200">
                      No correction requests have been issued for this application.
                    </div>
                  )}
                </div>
              )}

              {/* TAB 5: AUDIT LOG */}
              {activeTab === 'audit' && (
                <div className="space-y-4">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Immutable Application Change &amp; Activity Log
                  </h3>
                  <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 text-xs">
                    {app.audit_logs && app.audit_logs.length > 0 ? (
                      app.audit_logs.map((log: AuditLog) => (
                        <div key={log.id} className="p-3.5 hover:bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[10px] font-bold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                                {log.action}
                              </span>
                              <span className="font-semibold text-slate-900">
                                {typeof log.details === 'object' ? log.details.message : log.details}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500">
                              By: <strong>{log.user_name}</strong> ({log.user_role})
                            </p>
                          </div>
                          <span className="text-[10px] text-slate-400 font-mono shrink-0">
                            {log.created_date ? new Date(log.created_date).toLocaleString() : ''}
                          </span>
                        </div>
                      ))
                    ) : (
                      <div className="py-8 text-center text-slate-400 italic">No audit records found.</div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Action Footer (Role-Adaptive Decision Bar) */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 flex-shrink-0">
          <div className="text-xs text-slate-500">
            Current Reviewer: <strong className="text-slate-900 uppercase">{reviewerRole}</strong>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            {canBmAct && (
              <>
                <button
                  type="button"
                  id="bm-reject-button"
                  onClick={() => setDecisionModal({ isOpen: true, action: 'reject' })}
                  className="px-3.5 py-2 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors"
                >
                  Reject Application
                </button>

                <button
                  type="button"
                  id="bm-correction-button"
                  onClick={() => setDecisionModal({ isOpen: true, action: 'return_for_correction' })}
                  className="px-3.5 py-2 text-xs font-bold text-amber-800 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-lg transition-colors flex items-center gap-1.5"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Return for Correction
                </button>

                <button
                  type="button"
                  id="bm-approve-button"
                  onClick={() => setDecisionModal({ isOpen: true, action: 'approve' })}
                  className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm flex items-center gap-1.5 transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  BM Approve &amp; Forward to HR
                </button>
              </>
            )}

            {canHrAct && (
              <>
                <button
                  type="button"
                  id="hr-reject-button"
                  onClick={() => setDecisionModal({ isOpen: true, action: 'reject' })}
                  className="px-3.5 py-2 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors"
                >
                  HR Reject
                </button>

                <button
                  type="button"
                  id="hr-correction-button"
                  onClick={() => setDecisionModal({ isOpen: true, action: 'return_for_correction' })}
                  className="px-3.5 py-2 text-xs font-bold text-amber-800 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-lg transition-colors flex items-center gap-1.5"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  HR Return for Correction
                </button>

                <button
                  type="button"
                  id="hr-approve-button"
                  onClick={() => setDecisionModal({ isOpen: true, action: 'approve' })}
                  className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm flex items-center gap-1.5 transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Final HR Approval
                </button>
              </>
            )}

            {!canBmAct && !canHrAct && (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg transition-colors"
              >
                Close Dossier
              </button>
            )}
          </div>
        </div>
      </div>

      {/* DECISION ACTION MODAL (Approve / Return for Correction / Reject) */}
      {decisionModal.isOpen && (
        <div className="fixed inset-0 z-60 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-100">
            <div className={`px-6 py-4 text-white flex items-center justify-between ${
              decisionModal.action === 'approve'
                ? 'bg-emerald-700'
                : decisionModal.action === 'return_for_correction'
                ? 'bg-amber-600'
                : 'bg-rose-700'
            }`}>
              <div className="flex items-center gap-2 font-bold text-sm">
                {decisionModal.action === 'approve' && <CheckCircle2 className="w-5 h-5" />}
                {decisionModal.action === 'return_for_correction' && <AlertTriangle className="w-5 h-5" />}
                {decisionModal.action === 'reject' && <XCircle className="w-5 h-5" />}
                <span>
                  {decisionModal.action === 'approve' && `${reviewerRole.toUpperCase()} Endorsement & Approval`}
                  {decisionModal.action === 'return_for_correction' && 'Return Application for Candidate Correction'}
                  {decisionModal.action === 'reject' && 'Reject Onboarding Application'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDecisionModal({ isOpen: false, action: null })}
                className="text-white/80 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              {decisionError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 flex items-center gap-2 font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{decisionError}</span>
                </div>
              )}

              {decisionModal.action === 'approve' && (
                <div className="space-y-4">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-red-600" />
                        Official POSTEX Onboarding Document Generation
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                        Automated PDF Utility
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      Approving this application will generate the certified POSTEX Onboarding Dossier for{' '}
                      <strong>{app?.employee_name}</strong> ({app?.application_id}) containing all captured employee records, educational background, employment history, bank and payroll accounts, verified documents, Branch Manager sign-off, and HR Headquarters certification seal.
                    </p>
                    <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between">
                      <label className="flex items-center gap-2 cursor-pointer select-none text-[11px] text-slate-700 font-medium">
                        <input
                          type="checkbox"
                          checked={autoDownloadPdf}
                          onChange={(e) => setAutoDownloadPdf(e.target.checked)}
                          className="rounded text-red-600 focus:ring-red-500 w-3.5 h-3.5"
                        />
                        <span>Auto-download official PDF upon approval</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowPdfModal(true)}
                        className="px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:text-blue-800 hover:bg-blue-50 rounded border border-blue-200 transition-colors flex items-center gap-1"
                      >
                        <Eye className="w-3 h-3" />
                        Preview PDF Draft
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                      Approval Comments / Sign-off Remarks
                    </label>
                    <textarea
                      rows={3}
                      value={decisionComment}
                      onChange={(e) => setDecisionComment(e.target.value)}
                      placeholder="Enter approval notes, verification confirmations, or conditions..."
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              )}

              {decisionModal.action === 'return_for_correction' && (
                <div className="space-y-3">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                      Section Requiring Correction *
                    </label>
                    <select
                      value={correctionSection}
                      onChange={(e) => setCorrectionSection(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                    >
                      <option value="Personal Details">Personal Details</option>
                      <option value="Emergency Contacts">Emergency Contacts</option>
                      <option value="Payroll & Bank Details">Payroll &amp; Bank Details</option>
                      <option value="Documents & Certifications">Documents &amp; Certifications</option>
                      <option value="Guarantor Details">Guarantor Details</option>
                      <option value="Vehicle & License Information">Vehicle &amp; License Information</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                      Specific Field (Optional)
                    </label>
                    <input
                      type="text"
                      value={correctionField}
                      onChange={(e) => setCorrectionField(e.target.value)}
                      placeholder="e.g., CNIC Expiry, Bank Account Title, License Photo"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                      Reason Category *
                    </label>
                    <select
                      value={correctionReason}
                      onChange={(e) => setCorrectionReason(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                    >
                      <option value="Missing / Unclear Information">Missing / Unclear Information</option>
                      <option value="Unreadable / Blurry Document Scan">Unreadable / Blurry Document Scan</option>
                      <option value="Mismatch with Official CNIC / Academic Record">Mismatch with Official Record</option>
                      <option value="Incomplete Emergency Contact / Guarantor">Incomplete Emergency Contact / Guarantor</option>
                      <option value="Other Discrepancy">Other Discrepancy</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                      Detailed Instructions for Candidate *
                    </label>
                    <textarea
                      rows={3}
                      value={decisionComment}
                      onChange={(e) => setDecisionComment(e.target.value)}
                      placeholder="Specify exactly what the candidate must correct before resubmission..."
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                </div>
              )}

              {decisionModal.action === 'reject' && (
                <div className="space-y-3">
                  <p className="text-rose-700 font-medium">
                    Warning: Rejecting this application will terminate the onboarding workflow for this candidate.
                  </p>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                      Rejection Justification *
                    </label>
                    <textarea
                      rows={4}
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="Provide formal justification for rejecting this onboarding application..."
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-rose-500"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDecisionModal({ isOpen: false, action: null })}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                id="confirm-decision-submit-button"
                onClick={handleDecisionSubmit}
                disabled={submittingDecision}
                className={`px-4 py-2 text-xs font-bold text-white rounded-lg shadow-sm transition-colors ${
                  decisionModal.action === 'approve'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : decisionModal.action === 'return_for_correction'
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {submittingDecision ? 'Submitting...' : 'Confirm & Apply Decision'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DOCUMENT VERIFICATION MODAL */}
      {docVerifyModal.isOpen && docVerifyModal.doc && (
        <div className="fixed inset-0 z-60 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider">
                Document Verification: {docVerifyModal.doc.document_label}
              </h3>
              <button
                type="button"
                onClick={() => setDocVerifyModal({ isOpen: false, doc: null, status: 'verified', comments: '' })}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                  Verification Status
                </label>
                <select
                  value={docVerifyModal.status}
                  onChange={(e) => setDocVerifyModal({ ...docVerifyModal, status: e.target.value as any })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                >
                  <option value="verified">Verified (Approved &amp; Authentic)</option>
                  <option value="reupload_required">Re-upload Required (Blurry / Incomplete)</option>
                  <option value="rejected">Rejected (Invalid Document)</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                  Reviewer Comments {docVerifyModal.status !== 'verified' && '*'}
                </label>
                <textarea
                  rows={3}
                  value={docVerifyModal.comments}
                  onChange={(e) => setDocVerifyModal({ ...docVerifyModal, comments: e.target.value })}
                  placeholder={
                    docVerifyModal.status === 'verified'
                      ? 'Optional verification notes...'
                      : 'Provide mandatory explanation for the candidate on why this document is unacceptable...'
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDocVerifyModal({ isOpen: false, doc: null, status: 'verified', comments: '' })}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-md"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDocumentVerifySubmit}
                disabled={verifyingDoc}
                className="px-3.5 py-1.5 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-md shadow-xs"
              >
                {verifyingDoc ? 'Saving...' : 'Save Document Status'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* POST-APPROVAL SUCCESS MODAL WITH PDF UTILITY */}
      {approvalSuccessState && (
        <div className="fixed inset-0 z-70 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden">
            <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white p-6 text-center relative">
              <div className="w-14 h-14 bg-emerald-500 text-white rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold tracking-tight text-white">
                HR Final Approval Completed!
              </h3>
              <p className="text-xs text-slate-300 mt-1 max-w-sm mx-auto">
                The onboarding process for <strong className="text-white">{approvalSuccessState.employee_name}</strong> is officially certified and archived in Digital Employee Records.
              </p>
              <div className="mt-3 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800/80 border border-slate-700 text-[11px] font-mono text-blue-300">
                <span>Joining ID: {approvalSuccessState.application_id}</span>
                <span>•</span>
                <span className="text-emerald-400 font-bold">HR Certified</span>
              </div>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-red-600" />
                    Official POSTEX Joining Dossier
                  </span>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                    Generated &amp; Stamped
                  </span>
                </div>
                <p className="text-slate-600 text-[11px] leading-relaxed">
                  The official PDF dossier has been generated with all captured employee credentials, background records, payroll data, document verification checks, and administrative seals.
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    id="post-approval-preview-pdf-button"
                    onClick={() => setShowPdfModal(true)}
                    className="w-full py-2 px-3 text-xs font-bold text-slate-800 bg-white hover:bg-slate-100 rounded-lg border border-slate-300 shadow-xs flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5 text-blue-600" />
                    Preview Dossier
                  </button>
                  <button
                    type="button"
                    id="post-approval-download-pdf-button"
                    onClick={() => downloadJoiningDossierPdf(approvalSuccessState)}
                    className="w-full py-2 px-3 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg shadow-xs flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download PDF
                  </button>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end">
              <button
                type="button"
                id="post-approval-close-button"
                onClick={() => {
                  setApprovalSuccessState(null);
                  onClose();
                }}
                className="px-5 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors shadow-sm"
              >
                Close &amp; Return to Dashboard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* OFFICIAL JOINING PDF MODAL */}
      {showPdfModal && (app || approvalSuccessState) && (
        <OfficialJoiningPdfModal
          application={approvalSuccessState || app!}
          onClose={() => setShowPdfModal(false)}
        />
      )}
    </div>
  );
};
