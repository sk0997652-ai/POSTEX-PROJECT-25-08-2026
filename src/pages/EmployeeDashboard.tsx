import React, { useState, useEffect } from 'react';
import {
  LogOut,
  Building2,
  Calendar,
  CreditCard,
  FileCheck,
  CheckCircle2,
  Clock,
  AlertCircle,
  ShieldCheck,
  RefreshCw,
  User,
  ChevronRight,
  Briefcase,
  Layers,
  Download,
  Eye,
  FileText,
  Sparkles
} from 'lucide-react';
import { api } from '../services/api.js';
import { OnboardingApplication, ApplicationStatus } from '../types.js';
import { ExecutiveFormWizard } from '../components/onboarding/ExecutiveFormWizard.js';
import { NonExecutiveFormWizard } from '../components/onboarding/NonExecutiveFormWizard.js';
import { NotificationBell } from '../components/common/NotificationBell.js';
import { OfficialJoiningPdfModal } from '../components/applications/OfficialJoiningPdfModal.js';
import { downloadJoiningDossierPdf } from '../utils/pdfGenerator.js';

export const EmployeeDashboard: React.FC = () => {
  const navigate = (path: string) => {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  const [application, setApplication] = useState<OnboardingApplication | null>(() => {
    try {
      const cached = localStorage.getItem('postex_emp_app_cache');
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(() => {
    const cached = localStorage.getItem('postex_emp_app_cache');
    return !cached;
  });
  const [error, setError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [showPdfModal, setShowPdfModal] = useState(false);

  const fetchApplication = async () => {
    try {
      if (!application) {
        setLoading(true);
      }
      setError(null);
      const data = await api.getEmployeeApplication();
      if (data) {
        setApplication(data);
        localStorage.setItem('postex_emp_app_cache', JSON.stringify(data));
        if (data.id) localStorage.setItem('postex_emp_app_id', data.id);
        if (data.application_id) localStorage.setItem('postex_emp_joining_id', data.application_id);
      }
    } catch (err: any) {
      console.error('Error fetching employee application:', err);
      // If we already have cached application, don't block user
      if (!application) {
        setError(err.message || 'Failed to load application profile.');
      }
      if (err.status === 401 && !application) {
        localStorage.removeItem('postex_emp_token');
        localStorage.removeItem('postex_emp_app_cache');
        navigate('/employee/login');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('postex_emp_token');
    const appId = localStorage.getItem('postex_emp_app_id');
    if (!token && !appId) {
      navigate('/employee/login');
      return;
    }
    fetchApplication();
  }, []);

  const handleLogout = async () => {
    try {
      await api.logoutEmployee();
    } catch (e) {
      console.warn('Logout error', e);
    }
    localStorage.removeItem('postex_emp_token');
    localStorage.removeItem('postex_emp_app_id');
    localStorage.removeItem('postex_emp_joining_id');
    navigate('/employee/login');
  };

  const handleSaveDraft = async (
    formData: Record<string, any>,
    sig?: string,
    thumb?: string,
    biometrics?: any,
    facialPhoto?: string
  ) => {
    const res = await api.saveEmployeeDraft({
      form_data: formData,
      employee_signature: sig,
      thumb_impression: thumb,
      facial_photo: facialPhoto,
      biometric_data: biometrics,
    });
    setApplication(res.application);
  };

  const handleUploadDocument = async (doc: any) => {
    const res = await api.uploadEmployeeDocument(doc);
    setApplication(res.application);
  };

  const handleSubmitApplication = async () => {
    const res = await api.submitEmployeeApplication();
    setApplication(res.application);
    setActionSuccess('Application submitted successfully for Branch Manager verification!');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResubmitApplication = async () => {
    try {
      const res = await api.resubmitEmployeeApplication();
      setApplication(res.application);
      setActionSuccess('Corrected application successfully resubmitted for Branch Manager review!');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      alert(err.message || 'Failed to resubmit application.');
    }
  };

  const getStatusBanner = (status: ApplicationStatus) => {
    switch (status) {
      case 'draft':
      case 'in_progress':
        return {
          bg: 'bg-blue-50 border-blue-200 text-blue-900',
          badge: 'bg-blue-600 text-white',
          title: 'Onboarding Application in Progress',
          desc: 'Please complete all required fields, attach mandatory identity documents, and submit your file.',
          icon: Clock
        };
      case 'submitted':
      case 'bm_review':
        return {
          bg: 'bg-amber-50 border-amber-200 text-amber-900',
          badge: 'bg-amber-600 text-white',
          title: 'Submitted — Under Branch Manager Review',
          desc: 'Your application and uploaded documents are currently being verified by your Branch Manager.',
          icon: ShieldCheck
        };
      case 'correction_required':
        return {
          bg: 'bg-orange-50 border-orange-200 text-orange-900',
          badge: 'bg-orange-600 text-white',
          title: 'Correction Required',
          desc: 'The Branch Manager or HR has requested corrections. Please update the requested fields or re-upload rejected documents.',
          icon: AlertCircle
        };
      case 'hr_review':
        return {
          bg: 'bg-indigo-50 border-indigo-200 text-indigo-900',
          badge: 'bg-indigo-600 text-white',
          title: 'Branch Verified — Under Central HR Review',
          desc: 'Your Branch Manager has endorsed your application. Central HR is conducting final confirmation.',
          icon: CheckCircle2
        };
      case 'completed':
        return {
          bg: 'bg-emerald-50 border-emerald-200 text-emerald-900',
          badge: 'bg-emerald-600 text-white',
          title: 'Onboarding Completed & Approved',
          desc: 'Congratulations! Your PostEx onboarding record is fully approved and active.',
          icon: CheckCircle2
        };
      case 'rejected':
        return {
          bg: 'bg-rose-50 border-rose-200 text-rose-900',
          badge: 'bg-rose-600 text-white',
          title: 'Application Rejected',
          desc: 'Your application was not approved during administrative verification.',
          icon: AlertCircle
        };
      default:
        return {
          bg: 'bg-slate-50 border-slate-200 text-slate-800',
          badge: 'bg-slate-600 text-white',
          title: 'Application Status: ' + status,
          desc: '',
          icon: Clock
        };
    }
  };

  if (loading && !application) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-4">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs max-w-sm w-full flex flex-col items-center gap-3 text-center">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
          <div>
            <h3 className="text-sm font-bold text-slate-800">Loading your onboarding profile...</h3>
            <p className="text-xs text-slate-500 mt-0.5">Fetching digital joining dossier and verification status</p>
          </div>
          <button
            type="button"
            onClick={() => fetchApplication()}
            className="mt-2 text-xs font-bold text-blue-600 hover:text-blue-800 underline cursor-pointer"
          >
            Click here if taking too long (Retry)
          </button>
        </div>
      </div>
    );
  }

  if (error || !application) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm max-w-md w-full text-center">
          <AlertCircle className="w-10 h-10 text-rose-600 mx-auto mb-2" />
          <h3 className="text-sm font-bold text-slate-900">Application Record Notice</h3>
          <p className="text-xs text-slate-600 mt-1">{error || 'Could not load application record.'}</p>
          <div className="mt-4 flex items-center justify-center gap-2">
            <button
              onClick={() => fetchApplication()}
              className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-200 cursor-pointer"
            >
              Retry Loading
            </button>
            <button
              onClick={() => navigate('/employee/login')}
              className="px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-500 cursor-pointer"
            >
              Return to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  const banner = getStatusBanner(application.status);
  const StatusIcon = banner.icon;
  const isReadOnly = application.status !== 'draft' && application.status !== 'in_progress' && application.status !== 'correction_required';

  // Calculate timeline steps
  const timeline = [
    { label: 'Profile Created', status: 'done', date: application.created_date },
    {
      label: 'Forms & Documents',
      status: application.form_progress === 100 || isReadOnly ? 'done' : 'current',
      progress: `${application.form_progress}%`
    },
    {
      label: 'BM Review',
      status: application.status === 'completed' || application.status === 'hr_review' ? 'done' : application.status === 'bm_review' ? 'current' : 'pending'
    },
    {
      label: 'HR Approval',
      status: application.status === 'completed' ? 'done' : application.status === 'hr_review' ? 'current' : 'pending'
    },
    {
      label: 'Final Induction',
      status: application.status === 'completed' ? 'done' : 'pending'
    }
  ];

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-black text-sm">
              PX
            </div>
            <div>
              <span className="text-xs font-black tracking-tight text-slate-900 block">
                POSTEX ONBOARDING
              </span>
              <span className="text-[10px] text-slate-400 font-mono">
                Employee Digital Induction
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <NotificationBell isEmployeeContext={true} />

            <div className="hidden sm:block text-right">
              <span className="text-xs font-bold text-slate-800 block">
                {application.employee_name}
              </span>
              <span className="text-[10px] font-mono text-blue-600 font-semibold">
                {application.application_id}
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 border border-slate-200 transition-colors cursor-pointer"
              title="Exit or switch candidate profile"
            >
              <LogOut className="w-3.5 h-3.5 text-slate-500" />
              <span>Use Different Joiner / Exit</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full space-y-6">
        {/* Success Alert Banner */}
        {actionSuccess && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{actionSuccess}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionSuccess(null)}
              className="text-emerald-700 hover:text-emerald-900 text-xs font-bold"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Correction Action Required Box (When Returned to Employee) */}
        {(application.status === 'returned_to_employee' || application.status === 'correction_required') && (
          <div className="bg-amber-500/10 border-2 border-amber-500 rounded-2xl p-5 shadow-md">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-amber-200 pb-4 mb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-amber-500 text-white rounded-xl shadow-xs">
                  <AlertCircle className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-amber-950 uppercase tracking-wide">
                    Action Required: Reviewer Requested Corrections
                  </h2>
                  <p className="text-xs text-amber-800 mt-0.5">
                    Your onboarding file was returned with specific adjustment requests. Please review remarks below, update your details, and resubmit.
                  </p>
                </div>
              </div>

              <button
                type="button"
                id="employee-resubmit-button"
                onClick={handleResubmitApplication}
                className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow-md flex items-center gap-2 transition-transform active:scale-95 shrink-0"
              >
                <CheckCircle2 className="w-4 h-4" />
                Resubmit Application for Review
              </button>
            </div>

            {/* List of active correction remarks */}
            <div className="space-y-3">
              {application.correction_history && application.correction_history.length > 0 ? (
                application.correction_history.map((corr, idx) => (
                  <div key={corr.id || idx} className="bg-white rounded-xl p-3.5 border border-amber-200 text-xs shadow-2xs">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-100 text-amber-800">
                          {corr.requested_by_role.toUpperCase()} Request
                        </span>
                        <strong className="text-slate-900">Section: {corr.section}</strong>
                        {corr.field && <span className="text-slate-500 font-mono">({corr.field})</span>}
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {new Date(corr.requested_at).toLocaleString()}
                      </span>
                    </div>

                    <p className="text-slate-700 mt-1">
                      <strong className="text-slate-900">Reason:</strong> {corr.reason}
                    </p>
                    <p className="text-slate-800 font-medium bg-amber-50/60 p-2 rounded border border-amber-100 mt-1">
                      "{corr.comments}"
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-xs text-amber-800 italic">
                  Please review the sections below, correct any flagged fields or re-upload blurry documents, and click "Resubmit Application".
                </p>
              )}
            </div>
          </div>
        )}
        {/* Status Notification Banner */}
        <div className={`p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-xs ${banner.bg}`}>
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-white/80 shrink-0 shadow-2xs">
              <StatusIcon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider">{banner.title}</h3>
                <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${banner.badge}`}>
                  {application.status.replace('_', ' ')}
                </span>
              </div>
              <p className="text-xs mt-0.5 opacity-90">{banner.desc}</p>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0 bg-white/60 px-3 py-1.5 rounded-lg border border-black/5">
            <div className="text-right">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Joining ID
              </span>
              <span className="text-xs font-mono font-bold text-blue-700">
                {application.application_id}
              </span>
            </div>
            <div className="h-6 w-px bg-slate-300" />
            <div className="text-right">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Expected Date
              </span>
              <span className="text-xs font-semibold text-slate-800">
                {application.expected_joining_date}
              </span>
            </div>
          </div>
        </div>

        {/* Milestone Timeline Tracker */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-3">
            Onboarding Lifecycle Tracker
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {timeline.map((step, idx) => (
              <div
                key={idx}
                className={`p-2.5 rounded-lg border flex flex-col justify-between transition-colors ${
                  step.status === 'done'
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                    : step.status === 'current'
                    ? 'bg-blue-50 border-blue-300 text-blue-900 shadow-2xs'
                    : 'bg-slate-50 border-slate-200 text-slate-400'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-mono font-bold">0{idx + 1}</span>
                  {step.status === 'done' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  ) : step.status === 'current' ? (
                    <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
                  ) : (
                    <Clock className="w-3 h-3 text-slate-300" />
                  )}
                </div>
                <span className="text-xs font-bold leading-tight truncate">{step.label}</span>
                {step.progress && (
                  <span className="text-[10px] font-mono font-semibold text-blue-600 mt-1">
                    {step.progress} Completed
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Form Wizard Component */}
        {application.employment_type === 'Executive' ? (
          <ExecutiveFormWizard
            application={application}
            onSaveDraft={handleSaveDraft}
            onUploadDocument={handleUploadDocument}
            onSubmit={handleSubmitApplication}
            readOnly={isReadOnly}
          />
        ) : (
          <NonExecutiveFormWizard
            application={application}
            onSaveDraft={handleSaveDraft}
            onUploadDocument={handleUploadDocument}
            onSubmit={handleSubmitApplication}
            readOnly={isReadOnly}
          />
        )}

        {/* Completed Onboarding Official Dossier Action Card */}
        {(application.status === 'completed' || application.status === 'onboarding_completed' || application.status === 'hr_approved') && (
          <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-2xl p-6 sm:p-8 shadow-xl border border-slate-700 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-400" />
                  <h3 className="text-base font-bold text-white tracking-tight">
                    Official POSTEX Joining Dossier Ready
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    HR &amp; BM Certified
                  </span>
                </div>
                <p className="text-xs text-slate-300">
                  Your digital onboarding dossier is officially approved. You can view or download your certified PDF record anytime.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  id="view-employee-dossier-button"
                  onClick={() => setShowPdfModal(true)}
                  className="px-4 py-2 text-xs font-bold text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-xl border border-slate-600 transition-colors flex items-center gap-1.5"
                >
                  <Eye className="w-4 h-4 text-blue-400" />
                  Preview Dossier
                </button>
                <button
                  type="button"
                  id="download-employee-dossier-button"
                  onClick={() => downloadJoiningDossierPdf(application)}
                  className="px-5 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl shadow-lg transition-transform active:scale-95 flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  Download PDF
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Official Joining PDF Modal */}
      {showPdfModal && (
        <OfficialJoiningPdfModal
          application={application}
          onClose={() => setShowPdfModal(false)}
        />
      )}
    </div>
  );
};
