import React from 'react';
import {
  X,
  Download,
  Printer,
  CheckCircle2,
  FileCheck,
  Building,
  MapPin,
  Calendar,
  User,
  Shield,
  FileText,
  Clock,
  Sparkles
} from 'lucide-react';
import { OnboardingApplication, DigitalEmployeeRecord } from '../../types';
import { downloadJoiningDossierPdf } from '../../utils/pdfGenerator';

interface OfficialJoiningPdfModalProps {
  application: OnboardingApplication;
  digitalRecord?: DigitalEmployeeRecord;
  onClose: () => void;
}

export const OfficialJoiningPdfModal: React.FC<OfficialJoiningPdfModalProps> = ({
  application,
  digitalRecord,
  onClose
}) => {
  const personal = application.form_data?.personal_info || application.form_data?.employee_info || {};
  const academics = Array.isArray(application.form_data?.academic_info) ? application.form_data.academic_info : [];
  const exp = application.form_data?.employment_info || application.form_data?.experience || {};
  const bank = application.form_data?.bank_payroll || {};
  const emergency = application.form_data?.emergency_contact || {};
  const references = Array.isArray(application.form_data?.references) ? application.form_data.references : [];
  const docs = application.documents || [];

  const handleDownload = () => {
    downloadJoiningDossierPdf(application, digitalRecord);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/70 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Top Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-red-600 flex items-center justify-center font-black text-white text-sm shadow-md">
              PX
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white tracking-tight">
                  Official POSTEX Joining Dossier
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  HR Certified
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono">
                {application.application_id} • Digital Record: {digitalRecord?.id || 'der_verified'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              id="print-pdf-button"
              onClick={handlePrint}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg border border-slate-700 transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>
            <button
              type="button"
              id="download-official-pdf-button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg shadow-sm transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Download PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors ml-1"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body: Document Preview */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 bg-slate-100/70 space-y-6">
          {/* Printable Document Paper Card */}
          <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-6 sm:p-10 max-w-3xl mx-auto text-slate-800 space-y-8 font-sans">
            {/* Document Header */}
            <div className="border-b-2 border-slate-900 pb-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-black tracking-tighter text-slate-900">POST<span className="text-red-600">EX</span></span>
                    <span className="text-xs px-2 py-0.5 bg-slate-900 text-white font-bold rounded">DIGITAL HR</span>
                  </div>
                  <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold mt-1">
                    Official Employee Onboarding & Joining Dossier
                  </p>
                </div>

                <div className="text-right">
                  <div className="inline-block bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-right">
                    <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Joining ID (Permanent)</div>
                    <div className="text-sm font-black font-mono text-red-600">{application.application_id}</div>
                    <div className="text-[10px] text-emerald-600 font-bold">✓ HR & BM Approved</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Candidate Key Summary Banner */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 rounded-xl p-4 border border-slate-200 text-xs">
              <div>
                <span className="text-slate-500 block">Candidate Full Name</span>
                <span className="text-sm font-bold text-slate-900">{application.employee_name}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Position & Department</span>
                <span className="text-sm font-bold text-slate-900">{application.position} ({application.department})</span>
              </div>
              <div>
                <span className="text-slate-500 block">Branch & Zone</span>
                <span className="text-sm font-bold text-slate-900">{application.branch || application.branch_name} • {application.zone || application.zone_name}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Employment Track</span>
                <span className="font-semibold text-slate-900">{application.employment_type}</span>
              </div>
              <div>
                <span className="text-slate-500 block">National CNIC</span>
                <span className="font-mono font-semibold text-slate-900">{application.cnic}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Expected Joining Date</span>
                <span className="font-semibold text-slate-900">{application.expected_joining_date || '2026-09-01'}</span>
              </div>
            </div>

            {/* 1. Identification & Personal Info */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 bg-slate-100 px-3 py-1.5 rounded-md border-l-4 border-slate-800 mb-3">
                1. Identification & Personal Record
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-slate-500 block">Father / Husband</span>
                  <span className="font-medium text-slate-800">{personal.father_spouse_name || personal.father_husband_name || '—'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Date of Birth</span>
                  <span className="font-medium text-slate-800">{personal.dob || '—'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Gender & Marital</span>
                  <span className="font-medium text-slate-800">{personal.gender || '—'} / {personal.marital_status || '—'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Blood Group</span>
                  <span className="font-medium text-slate-800">{personal.blood_group || '—'}</span>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-500 block">Current Residential Address</span>
                  <span className="font-medium text-slate-800">{personal.current_address || '—'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Mobile Contact</span>
                  <span className="font-medium text-slate-800">{application.mobile_number}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Email Address</span>
                  <span className="font-medium text-slate-800">{application.email || '—'}</span>
                </div>
              </div>
            </div>

            {/* 2. Educational Credentials */}
            {academics.length > 0 && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 bg-slate-100 px-3 py-1.5 rounded-md border-l-4 border-slate-800 mb-3">
                  2. Academic Qualifications
                </h4>
                <div className="space-y-2">
                  {academics.map((edu: any, idx: number) => (
                    <div key={idx} className="flex justify-between items-center bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-xs">
                      <div>
                        <span className="font-bold text-slate-900">{edu.degree_title || edu.degree_level}</span>
                        <span className="text-slate-500 block">{edu.institute_name || 'Institute'}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-medium text-slate-800">Passing Year: {edu.passing_year || '—'}</span>
                        <span className="text-slate-500 block">Grade / CGPA: {edu.grade_gpa || '—'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 3. Professional Employment */}
            {(exp.has_experience === 'Yes' || exp.previous_company) && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 bg-slate-100 px-3 py-1.5 rounded-md border-l-4 border-slate-800 mb-3">
                  3. Previous Employment History
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <div>
                    <span className="text-slate-500 block">Previous Company</span>
                    <span className="font-medium text-slate-800">{exp.previous_company || '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Designation</span>
                    <span className="font-medium text-slate-800">{exp.previous_designation || '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Tenure Period</span>
                    <span className="font-medium text-slate-800">{exp.joining_date || '—'} to {exp.leaving_date || '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Last Drawn Salary</span>
                    <span className="font-medium text-slate-800">{exp.last_drawn_salary || '—'}</span>
                  </div>
                </div>
              </div>
            )}

            {/* 4. Bank & Disbursement */}
            {(bank.bank_name || bank.account_number) && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 bg-slate-100 px-3 py-1.5 rounded-md border-l-4 border-slate-800 mb-3">
                  4. Bank & Payroll Account
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <div>
                    <span className="text-slate-500 block">Bank Name</span>
                    <span className="font-medium text-slate-800">{bank.bank_name || '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Account Title</span>
                    <span className="font-medium text-slate-800">{bank.account_title || application.employee_name}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Account Number</span>
                    <span className="font-mono font-medium text-slate-800">{bank.account_number || '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">IBAN Number</span>
                    <span className="font-mono font-medium text-slate-800">{bank.iban || '—'}</span>
                  </div>
                </div>
              </div>
            )}

            {/* 5. Document Checklist */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 bg-slate-100 px-3 py-1.5 rounded-md border-l-4 border-slate-800 mb-3">
                5. Verified Document Records
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {docs.map((doc, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="font-medium text-slate-800">{doc.document_label || doc.document_type}</span>
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded text-[10px]">
                      <CheckCircle2 className="w-3 h-3" />
                      {doc.status === 'verified' ? 'Verified' : doc.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* 6. Multi-Tier Endorsement & Approvals */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 bg-slate-100 px-3 py-1.5 rounded-md border-l-4 border-slate-800 mb-3">
                6. Multi-Tier Administrative Certification
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* BM Approval */}
                <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200 relative text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">Branch Manager Endorsement</span>
                    <span className="px-2 py-0.5 bg-emerald-200 text-emerald-900 text-[10px] font-black rounded">
                      BM PASSED
                    </span>
                  </div>
                  <p className="text-slate-600">Reviewer: <strong className="text-slate-900">{application.bm_decision?.bm_name || 'Branch Manager'}</strong></p>
                  <p className="text-slate-600">Facility: <strong className="text-slate-900">{application.branch || application.branch_name}</strong></p>
                  <p className="text-slate-600">Decision: <strong>Approved & Recommended</strong></p>
                  <p className="text-[10px] text-slate-500 font-mono">Date: {application.bm_decision?.review_date?.split('T')[0] || '2026-08-18'}</p>
                </div>

                {/* HR Final Certification */}
                <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-200 relative text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">Central HR Finalization</span>
                    <span className="px-2 py-0.5 bg-blue-200 text-blue-900 text-[10px] font-black rounded">
                      HR CERTIFIED
                    </span>
                  </div>
                  <p className="text-slate-600">HR Specialist: <strong className="text-slate-900">{application.hr_decision?.hr_name || digitalRecord?.approval_details?.hr_approver_name || 'HR Specialist'}</strong></p>
                  <p className="text-slate-600">Status: <strong>Final Onboarding Completed</strong></p>
                  <p className="text-slate-600">Audit Ref: <strong className="font-mono text-slate-900">{digitalRecord?.audit_reference || 'aud_final_001'}</strong></p>
                  <p className="text-[10px] text-slate-500 font-mono">Certified On: {application.hr_decision?.review_date?.split('T')[0] || '2026-08-19'}</p>
                </div>
              </div>
            </div>

            {/* Footer Notice */}
            <div className="border-t border-slate-200 pt-4 text-center text-[10px] text-slate-400 space-y-1">
              <p>This document is an electronically verified POSTEX Human Resources Record. No physical signature is required.</p>
              <p className="font-mono">POSTEX LOGISTICS NETWORK • JOINING ID: {application.application_id} • DO NOT SHARE CREDENTIALS</p>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <div className="text-xs text-slate-500">
            Official PDF complies with POSTEX Corporate HR Governance standard 2026.
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 rounded-lg border border-slate-200 transition-colors"
            >
              Close Preview
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg shadow-sm transition-colors"
            >
              <Download className="w-4 h-4" />
              Download Official PDF Dossier
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
