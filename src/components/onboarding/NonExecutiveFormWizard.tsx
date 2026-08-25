import React, { useState, useEffect } from 'react';
import {
  User,
  GraduationCap,
  Briefcase,
  Users,
  FileCheck,
  ShieldAlert,
  PenTool,
  Fingerprint,
  Send,
  Save,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  FileText,
  Building2,
  PhoneCall,
  Heart,
  Shield,
  Eye,
  Sparkles,
  Award,
  AlertCircle
} from 'lucide-react';
import { OnboardingApplication, DocumentEntity, BiometricRecord } from '../../types.js';
import { SignaturePad } from './SignaturePad.js';
import { ThumbImpressionCapture } from './ThumbImpressionCapture.js';
import { BiometricScanner } from './BiometricScanner.js';
import { DocumentUploader } from './DocumentUploader.js';

interface NonExecutiveFormWizardProps {
  application: OnboardingApplication;
  onSaveDraft: (formData: Record<string, any>, sig?: string, thumb?: string, biometrics?: any, facialPhoto?: string) => Promise<void>;
  onUploadDocument: (doc: any) => Promise<void>;
  onSubmit: () => Promise<void>;
  readOnly?: boolean;
}

const STEPS = [
  { id: 1, title: 'Employee Info & Demographics', icon: User, page: 'Page 2' },
  { id: 2, title: 'Academics, Experience & References', icon: GraduationCap, page: 'Page 3' },
  { id: 3, title: 'Current Job & Declarations', icon: Briefcase, page: 'Page 4' },
  { id: 4, title: 'Police Verification Form', icon: Shield, page: 'Page 5' },
  { id: 5, title: 'Urdu Affidavit (بیان حلفی)', icon: FileText, page: 'Page 6 & 7' },
  { id: 6, title: 'Medical Data & Dependent Register', icon: Heart, page: 'Page 8' },
  { id: 7, title: 'Required Documents', icon: FileCheck, page: 'Attachments' },
  { id: 8, title: 'Biometrics & Signatures', icon: Fingerprint, page: 'Verification' },
  { id: 9, title: 'Review & Submit Dossier', icon: Send, page: 'Final Dossier' },
];

export const NonExecutiveFormWizard: React.FC<NonExecutiveFormWizardProps> = ({
  application,
  onSaveDraft,
  onUploadDocument,
  onSubmit,
  readOnly = false,
}) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<Record<string, any>>(() => {
    const fd = application.form_data || {};
    return {
      // Step 1: Employee Information (Page 2)
      submission_date: fd.submission_date || new Date().toISOString().split('T')[0],
      designation_applied: fd.designation_applied || application.position || '',
      name_as_per_cnic: fd.name_as_per_cnic || application.employee_name || '',
      employee_cnic: fd.employee_cnic || application.cnic || '',
      dob: fd.dob || '',
      contact_number: fd.contact_number || application.mobile_number || '',
      cnic_issuance_date: fd.cnic_issuance_date || '',
      cnic_expiry_date: fd.cnic_expiry_date || '',
      marital_status: fd.marital_status || 'Single',
      place_of_birth: fd.place_of_birth || '',
      gender: fd.gender || 'Male',
      blood_group: fd.blood_group || '',
      father_name: fd.father_name || '',
      religion: fd.religion || 'Islam',
      father_cnic: fd.father_cnic || '',
      mother_name: fd.mother_name || '',
      permanent_address: fd.permanent_address || '',
      current_address: fd.current_address || '',
      next_of_kin_name: fd.next_of_kin_name || '',
      next_of_kin_relationship: fd.next_of_kin_relationship || '',
      next_of_kin_contact: fd.next_of_kin_contact || '',
      relative_working_in_company: fd.relative_working_in_company || 'No',
      relative_details: fd.relative_details || '',
      total_experience_in_position: fd.total_experience_in_position || '1 Year',
      willing_work_anywhere: fd.willing_work_anywhere || 'Yes',

      // Step 2: Academics, Experience & 4 References (Page 3)
      academics: fd.academics && fd.academics.length > 0 ? fd.academics : [
        { degree: 'Masters', subjects: '', institute: '', passing_year: '' },
        { degree: 'Graduation', subjects: '', institute: '', passing_year: '' },
        { degree: 'Professional', subjects: '', institute: '', passing_year: '' },
        { degree: 'Intermediate', subjects: '', institute: '', passing_year: '' },
        { degree: 'Matriculation', subjects: '', institute: '', passing_year: '' },
        { degree: 'Other', subjects: '', institute: '', passing_year: '' },
      ],
      employment_history: fd.employment_history && fd.employment_history.length > 0 ? fd.employment_history : [
        { company_name: '', position: '', responsibilities: '', duration_from_to: '', achievements: '' },
        { company_name: '', position: '', responsibilities: '', duration_from_to: '', achievements: '' },
      ],
      references: fd.references && fd.references.length >= 4 ? fd.references : [
        { type: 'Personal (1)', name: '', position_relation: '', contact_number: '' },
        { type: 'Personal (2)', name: '', position_relation: '', contact_number: '' },
        { type: 'Business (1)', name: '', position_relation: '', contact_number: '' },
        { type: 'Business (2)', name: '', position_relation: '', contact_number: '' },
      ],

      // Step 3: Current Job Info & Declarations (Page 4)
      job_division: fd.job_division || 'Operations',
      job_zone: fd.job_zone || application.zone_name || 'Central Zone',
      job_branch: fd.job_branch || application.branch_name || application.branch || '',
      job_area: fd.job_area || 'Hub Operations',
      job_department: fd.job_department || application.department || 'Operations',
      job_sub_department: fd.job_sub_department || 'Delivery Fleet',
      job_function: fd.job_function || 'Last-Mile Delivery',
      job_current_designation: fd.job_current_designation || application.position || 'Courier / Rider',
      job_hiring_type: fd.job_hiring_type || 'Additional',
      job_joining_date: fd.job_joining_date || application.expected_joining_date || '',
      job_gross_salary: fd.job_gross_salary || '',
      job_shift_details: fd.job_shift_details || 'Morning (8:00 AM - 5:00 PM)',
      declaration_financial_docs: fd.declaration_financial_docs !== undefined ? fd.declaration_financial_docs : true,
      declaration_truthfulness: fd.declaration_truthfulness !== undefined ? fd.declaration_truthfulness : true,
      declaration_no_blood_relation: fd.declaration_no_blood_relation !== undefined ? fd.declaration_no_blood_relation : true,
      declaration_place: fd.declaration_place || 'Lahore',
      declaration_date: fd.declaration_date || new Date().toISOString().split('T')[0],

      // Step 4: Police Verification Form (Page 5)
      police_station_name: fd.police_station_name || '',
      police_station_sho: fd.police_station_sho || 'The SHO, Police Station',
      police_village: fd.police_village || '',
      police_post_office: fd.police_post_office || '',
      police_tehsil: fd.police_tehsil || '',
      police_district: fd.police_district || '',
      police_token_number: fd.police_token_number || '',
      police_verification_status: fd.police_verification_status || 'Applied / In-Process',

      // Step 5: Urdu Affidavits (Page 6 & 7)
      affidavit_type: fd.affidavit_type || 'not_employee_cheque', // 'not_employee_cheque' or 'employee_own_cheque'
      affidavit_guarantor_name: fd.affidavit_guarantor_name || '',
      affidavit_guarantor_father: fd.affidavit_guarantor_father || '',
      affidavit_guarantor_cnic: fd.affidavit_guarantor_cnic || '',
      affidavit_guarantor_address: fd.affidavit_guarantor_address || '',
      affidavit_guarantor_relationship: fd.affidavit_guarantor_relationship || 'Brother / Friend',
      affidavit_bank_name: fd.affidavit_bank_name || 'HBL / Meezan Bank',
      affidavit_cheque_number: fd.affidavit_cheque_number || '',
      affidavit_account_title: fd.affidavit_account_title || '',
      affidavit_witness1_name: fd.affidavit_witness1_name || '',
      affidavit_witness1_cnic: fd.affidavit_witness1_cnic || '',
      affidavit_witness2_name: fd.affidavit_witness2_name || '',
      affidavit_witness2_cnic: fd.affidavit_witness2_cnic || '',

      // Step 6: Medical Data & Dependents (Page 8)
      med_emp_name: fd.med_emp_name || application.employee_name || '',
      med_emp_cnic: fd.med_emp_cnic || application.cnic || '',
      med_emp_dob: fd.med_emp_dob || '',
      med_emp_age: fd.med_emp_age || '',
      med_mother_name: fd.med_mother_name || '',
      med_mother_cnic: fd.med_mother_cnic || '',
      med_mother_dob: fd.med_mother_dob || '',
      med_mother_age: fd.med_mother_age || '',
      med_father_name: fd.med_father_name || '',
      med_father_cnic: fd.med_father_cnic || '',
      med_father_dob: fd.med_father_dob || '',
      med_father_age: fd.med_father_age || '',
      med_spouse_name: fd.med_spouse_name || '',
      med_spouse_cnic: fd.med_spouse_cnic || '',
      med_spouse_dob: fd.med_spouse_dob || '',
      med_spouse_age: fd.med_spouse_age || '',
      med_children: fd.med_children && fd.med_children.length > 0 ? fd.med_children : [
        { name: '', cnic_bform: '', dob: '', age: '' },
        { name: '', cnic_bform: '', dob: '', age: '' },
        { name: '', cnic_bform: '', dob: '', age: '' },
      ],
      med_ref1_name: fd.med_ref1_name || '',
      med_ref1_designation: fd.med_ref1_designation || '',
      med_ref1_address: fd.med_ref1_address || '',
      med_ref1_mobile: fd.med_ref1_mobile || '',
      med_ref2_name: fd.med_ref2_name || '',
      med_ref2_designation: fd.med_ref2_designation || '',
      med_ref2_address: fd.med_ref2_address || '',
      med_ref2_mobile: fd.med_ref2_mobile || '',
      med_ref3_name: fd.med_ref3_name || '',
      med_ref3_designation: fd.med_ref3_designation || '',
      med_ref3_address: fd.med_ref3_address || '',
      med_ref3_mobile: fd.med_ref3_mobile || '',
    };
  });

  const [signature, setSignature] = useState<string>(application.employee_signature || '');
  const [thumb, setThumb] = useState<string>(application.thumb_impression || '');
  const [biometrics, setBiometrics] = useState<BiometricRecord | undefined>(application.biometric_data);
  const [facialPhoto, setFacialPhoto] = useState<string>(application.facial_photo || application.biometric_data?.facial_recognition?.photo_data || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const updateField = (key: string, value: any) => {
    if (readOnly) return;
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleManualSave = async () => {
    try {
      setIsSaving(true);
      await onSaveDraft(formData, signature, thumb, biometrics, facialPhoto);
      setSaveMessage('Draft saved successfully at ' + new Date().toLocaleTimeString());
      setTimeout(() => setSaveMessage(null), 3500);
    } catch (err: any) {
      alert('Failed to save draft: ' + (err.message || 'Error'));
    } finally {
      setIsSaving(false);
    }
  };

  const nextStep = async () => {
    if (!readOnly) {
      try {
        await onSaveDraft(formData, signature, thumb, biometrics, facialPhoto);
      } catch (e) {
        console.warn('Auto save draft failed', e);
      }
    }
    if (currentStep < STEPS.length) {
      setCurrentStep((prev) => prev + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleFinalSubmit = async () => {
    if (readOnly) return;

    if (!formData.declaration_truthfulness || !formData.declaration_no_blood_relation) {
      alert('Please accept all mandatory undertakings on Step 3 before submitting.');
      return;
    }

    if (!signature) {
      alert('Please provide your digital signature on Step 8 before submitting.');
      return;
    }

    const uploadedDocs = (application.documents || []).filter(
      (d) => d.status === 'uploaded' || d.status === 'verified'
    );
    if (uploadedDocs.length < 2) {
      alert('Please upload mandatory identity documents (CNIC copy & Passport Photograph) before submitting.');
      return;
    }

    const confirmed = window.confirm(
      'Are you sure you want to submit your Call Courier Non-Executive Employment Application for Branch Manager review?'
    );
    if (!confirmed) return;

    try {
      setIsSubmitting(true);
      await onSaveDraft(formData, signature, thumb, biometrics, facialPhoto);
      await onSubmit();
    } catch (error: any) {
      alert('Submission failed: ' + (error.message || 'Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateAcademic = (index: number, field: string, value: string) => {
    const list = [...(formData.academics || [])];
    list[index] = { ...list[index], [field]: value };
    updateField('academics', list);
  };

  const updateEmployment = (index: number, field: string, value: string) => {
    const list = [...(formData.employment_history || [])];
    list[index] = { ...list[index], [field]: value };
    updateField('employment_history', list);
  };

  const updateReference = (index: number, field: string, value: string) => {
    const list = [...(formData.references || [])];
    list[index] = { ...list[index], [field]: value };
    updateField('references', list);
  };

  const updateChild = (index: number, field: string, value: string) => {
    const list = [...(formData.med_children || [])];
    list[index] = { ...list[index], [field]: value };
    updateField('med_children', list);
  };

  const addChildRow = () => {
    const list = [...(formData.med_children || [])];
    list.push({ name: '', cnic_bform: '', dob: '', age: '' });
    updateField('med_children', list);
  };

  return (
    <div className="space-y-6">
      {/* Top Branding Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-lg bg-red-700 text-white flex flex-col items-center justify-center font-black leading-none border border-red-800">
              <span className="text-white text-xs tracking-tighter">CALL</span>
              <span className="text-[10px] text-amber-300 font-bold">COURIER</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">
                  {application.employee_name}
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-50 text-red-700 border border-red-200 uppercase">
                  Non-Executive / Operations Form
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                  {application.position}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-mono mt-0.5">
                Joining ID: <strong className="text-red-700 font-bold">{application.application_id}</strong> • Branch: {application.branch_name || application.branch_id} • CNIC: {application.cnic}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {saveMessage && (
              <span className="text-xs text-emerald-600 font-medium flex items-center gap-1 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {saveMessage}
              </span>
            )}

            {!readOnly && (
              <button
                type="button"
                onClick={handleManualSave}
                disabled={isSaving}
                className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
              >
                <Save className="w-3.5 h-3.5 text-slate-500" />
                <span>{isSaving ? 'Saving...' : 'Save Draft'}</span>
              </button>
            )}

            <div className="text-right pl-3 border-l border-slate-200">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Completion
              </span>
              <span className="text-sm font-black text-red-600">
                {application.form_progress}%
              </span>
            </div>
          </div>
        </div>

        {/* Navigation Step Strip */}
        <div className="mt-5 pt-4 border-t border-slate-100 overflow-x-auto pb-1 scrollbar-thin">
          <div className="flex items-center gap-1.5 min-w-[840px]">
            {STEPS.map((step) => {
              const Icon = step.icon;
              const isActive = currentStep === step.id;
              const isPassed = currentStep > step.id;

              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setCurrentStep(step.id)}
                  className={`flex-1 py-2 px-2 rounded-lg flex flex-col items-center gap-0.5 text-center transition-all cursor-pointer ${
                    isActive
                      ? 'bg-red-700 text-white shadow-xs'
                      : isPassed
                      ? 'bg-red-50 text-red-900 hover:bg-red-100 border border-red-200'
                      : 'bg-slate-50 text-slate-500 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-1">
                    {isPassed ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-red-600" />
                    ) : (
                      <Icon className="w-3.5 h-3.5" />
                    )}
                    <span className="text-[10px] font-mono font-bold">0{step.id}</span>
                  </div>
                  <span className="text-[11px] font-bold leading-tight truncate max-w-full">
                    {step.title}
                  </span>
                  <span className="text-[9px] opacity-75 font-mono">
                    {step.page}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Top Banner Matching Scanned Document 2 */}
      <div className="bg-slate-900 text-white rounded-xl p-4 shadow-sm border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-red-500/20 text-red-400 rounded-lg border border-red-500/30 shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-white tracking-wide">
              CALL COURIER PVT. LTD. — EMPLOYMENT APPLICATION FORM
            </h4>
            <p className="text-xs text-slate-300 mt-0.5">
              Official Non-Executive / Rider / Field Operations Dossier including Police Verification & Urdu Affidavits.
            </p>
          </div>
        </div>
        <div className="text-right text-[11px] bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700 text-slate-300 shrink-0">
          <span className="text-red-400 font-bold block">Document Requirements:</span>
          4x Photos • 2x CNIC Copies • Reference CNIC Copies • Driving License
        </div>
      </div>

      {/* Step Content Container */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        
        {/* =========================================================================
            STEP 1: EMPLOYEE INFORMATION & DEMOGRAPHICS (Document Page 2)
           ========================================================================= */}
        {currentStep === 1 && (
          <div className="space-y-6">
            <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wide">
                  <User className="w-4 h-4 text-red-600" />
                  EMPLOYEE INFORMATION (Page 2 of 8)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Complete candidate demographic records, CNIC validity dates, parents' information, and next of kin.
                </p>
              </div>
              <span className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded border border-slate-200">
                Non-Executive Standard
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Submission Date *</label>
                <input
                  type="date"
                  value={formData.submission_date || ''}
                  onChange={(e) => updateField('submission_date', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-red-500 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Designation Applied for *</label>
                <input
                  type="text"
                  value={formData.designation_applied || application.position || ''}
                  onChange={(e) => updateField('designation_applied', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-red-500 bg-white font-bold"
                  placeholder="e.g. Courier / Rider / Sorter"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Name (As per CNIC) *</label>
                <input
                  type="text"
                  value={formData.name_as_per_cnic || application.employee_name || ''}
                  onChange={(e) => updateField('name_as_per_cnic', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-red-500 bg-white font-bold uppercase"
                  placeholder="Full Name as on CNIC"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Employee CNIC Number *</label>
                <input
                  type="text"
                  value={formData.employee_cnic || application.cnic || ''}
                  onChange={(e) => updateField('employee_cnic', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-red-500 bg-slate-50 font-mono font-bold"
                  placeholder="35201-1234567-1"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Date of Birth *</label>
                <input
                  type="date"
                  value={formData.dob || ''}
                  onChange={(e) => updateField('dob', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-red-500 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">CNIC Issuance Date</label>
                <input
                  type="date"
                  value={formData.cnic_issuance_date || ''}
                  onChange={(e) => updateField('cnic_issuance_date', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-red-500 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">CNIC Expiry Date</label>
                <input
                  type="date"
                  value={formData.cnic_expiry_date || ''}
                  onChange={(e) => updateField('cnic_expiry_date', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-red-500 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Number *</label>
                <input
                  type="text"
                  value={formData.contact_number || application.mobile_number || ''}
                  onChange={(e) => updateField('contact_number', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-red-500 bg-white font-mono font-bold"
                  placeholder="03001234567"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Marital Status *</label>
                <select
                  value={formData.marital_status || 'Single'}
                  onChange={(e) => updateField('marital_status', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-red-500 bg-white"
                >
                  <option value="Single">Single</option>
                  <option value="Married">Married</option>
                  <option value="Divorced">Divorced</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Place Of Birth *</label>
                <input
                  type="text"
                  value={formData.place_of_birth || ''}
                  onChange={(e) => updateField('place_of_birth', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-red-500 bg-white"
                  placeholder="e.g. Lahore / Sialkot"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Blood Group *</label>
                <select
                  value={formData.blood_group || ''}
                  onChange={(e) => updateField('blood_group', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-red-500 bg-white font-bold"
                >
                  <option value="">Select Blood Group</option>
                  <option value="A+">A+</option>
                  <option value="A-">A-</option>
                  <option value="B+">B+</option>
                  <option value="B-">B-</option>
                  <option value="AB+">AB+</option>
                  <option value="AB-">AB-</option>
                  <option value="O+">O+</option>
                  <option value="O-">O-</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Father's Name (As per CNIC) *</label>
                <input
                  type="text"
                  value={formData.father_name || ''}
                  onChange={(e) => updateField('father_name', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-red-500 bg-white"
                  placeholder="Father's Name"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Father CNIC Number</label>
                <input
                  type="text"
                  value={formData.father_cnic || ''}
                  onChange={(e) => updateField('father_cnic', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-red-500 bg-white font-mono"
                  placeholder="35201-XXXXXXX-X"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mother's Name (As per CNIC)</label>
                <input
                  type="text"
                  value={formData.mother_name || ''}
                  onChange={(e) => updateField('mother_name', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-red-500 bg-white"
                  placeholder="Mother's Name"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Religion *</label>
                <input
                  type="text"
                  value={formData.religion || 'Islam'}
                  onChange={(e) => updateField('religion', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-red-500 bg-white"
                />
              </div>
            </div>

            {/* Address Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Permanent Address (as on CNIC) *</label>
                <textarea
                  rows={2}
                  value={formData.permanent_address || ''}
                  onChange={(e) => updateField('permanent_address', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-red-500 bg-white"
                  placeholder="Permanent village, street, tehsil, district..."
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Current Address *</label>
                <textarea
                  rows={2}
                  value={formData.current_address || ''}
                  onChange={(e) => updateField('current_address', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-red-500 bg-white"
                  placeholder="Current residence address in city..."
                />
              </div>
            </div>

            {/* Next to Kin Details */}
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                NEXT OF KIN INFORMATION
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Next of Kin Name *</label>
                  <input
                    type="text"
                    value={formData.next_of_kin_name || ''}
                    onChange={(e) => updateField('next_of_kin_name', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    placeholder="Kin Full Name"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Relationship *</label>
                  <input
                    type="text"
                    value={formData.next_of_kin_relationship || ''}
                    onChange={(e) => updateField('next_of_kin_relationship', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    placeholder="Brother / Father / Mother / Wife"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kin Contact Number *</label>
                  <input
                    type="text"
                    value={formData.next_of_kin_contact || ''}
                    onChange={(e) => updateField('next_of_kin_contact', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white font-mono font-bold"
                    placeholder="03001234567"
                  />
                </div>
              </div>
            </div>

            {/* Experience & Logistics Questions */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Total Experience in Position Applied</label>
                <input
                  type="text"
                  value={formData.total_experience_in_position || '1 Year'}
                  onChange={(e) => updateField('total_experience_in_position', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  placeholder="e.g. 2 Years in Courier"
                />
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Willing to work anywhere in Pakistan?
                </label>
                <div className="flex items-center gap-4 text-xs font-semibold text-slate-700">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="willing_work_anywhere"
                      value="Yes"
                      checked={formData.willing_work_anywhere === 'Yes'}
                      onChange={(e) => updateField('willing_work_anywhere', e.target.value)}
                      disabled={readOnly}
                    />
                    <span>Yes</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="willing_work_anywhere"
                      value="No"
                      checked={formData.willing_work_anywhere === 'No'}
                      onChange={(e) => updateField('willing_work_anywhere', e.target.value)}
                      disabled={readOnly}
                    />
                    <span>No</span>
                  </label>
                </div>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Any relative working within Company?
                </label>
                <div className="flex items-center gap-4 text-xs font-semibold text-slate-700 mb-1">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="relative_working_in_company"
                      value="No"
                      checked={formData.relative_working_in_company === 'No'}
                      onChange={(e) => updateField('relative_working_in_company', e.target.value)}
                      disabled={readOnly}
                    />
                    <span>No</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="relative_working_in_company"
                      value="Yes"
                      checked={formData.relative_working_in_company === 'Yes'}
                      onChange={(e) => updateField('relative_working_in_company', e.target.value)}
                      disabled={readOnly}
                    />
                    <span>Yes</span>
                  </label>
                </div>
                <input
                  type="text"
                  value={formData.relative_details || ''}
                  onChange={(e) => updateField('relative_details', e.target.value)}
                  disabled={readOnly || formData.relative_working_in_company === 'No'}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white disabled:bg-slate-100"
                  placeholder="If yes, provide Name & Designation"
                />
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            STEP 2: ACADEMICS, EMPLOYMENT & 4 REFERENCES (Document Page 3)
           ========================================================================= */}
        {currentStep === 2 && (
          <div className="space-y-6">
            <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wide">
                  <GraduationCap className="w-4 h-4 text-red-600" />
                  ACADEMICS, EMPLOYMENT RECORD & REFERENCES (Page 3 of 8)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Academic qualifications, past work experience records, and 4 verified references (Personal & Business).
                </p>
              </div>
              <span className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded border border-slate-200">
                Non-Executive Standard
              </span>
            </div>

            {/* Academic Details Table */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                1. ACADEMIC DETAILS
              </h4>
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                      <th className="p-2.5 w-36">Degree / Level</th>
                      <th className="p-2.5">Subjects</th>
                      <th className="p-2.5">Institute</th>
                      <th className="p-2.5 w-28">Passing Year</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {(formData.academics || []).map((acad: any, idx: number) => (
                      <tr key={`acad-non-${idx}`} className="hover:bg-slate-50/80">
                        <td className="p-2 font-semibold text-slate-900">
                          {acad.degree}
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={acad.subjects || ''}
                            onChange={(e) => updateAcademic(idx, 'subjects', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-red-500 bg-white"
                            placeholder="Arts / Science / Commerce / General"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={acad.institute || ''}
                            onChange={(e) => updateAcademic(idx, 'institute', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-red-500 bg-white"
                            placeholder="School / College / Board"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={acad.passing_year || ''}
                            onChange={(e) => updateAcademic(idx, 'passing_year', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-red-500 bg-white font-mono"
                            placeholder="e.g. 2019"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Employment Record Table */}
            <div className="space-y-2 pt-2">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                2. EMPLOYMENT RECORD
              </h4>
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                      <th className="p-2.5 w-48">Company Name</th>
                      <th className="p-2.5 w-36">Position</th>
                      <th className="p-2.5">Major Responsibilities</th>
                      <th className="p-2.5 w-36">Duration From - To</th>
                      <th className="p-2.5 w-36">Achievements</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {(formData.employment_history || []).map((emp: any, idx: number) => (
                      <tr key={`emp-non-${idx}`} className="hover:bg-slate-50/80">
                        <td className="p-2">
                          <input
                            type="text"
                            value={emp.company_name || ''}
                            onChange={(e) => updateEmployment(idx, 'company_name', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-medium"
                            placeholder="Previous Employer"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={emp.position || ''}
                            onChange={(e) => updateEmployment(idx, 'position', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                            placeholder="Rider / Courier"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={emp.responsibilities || ''}
                            onChange={(e) => updateEmployment(idx, 'responsibilities', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                            placeholder="Parcel delivery & cash handling"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={emp.duration_from_to || ''}
                            onChange={(e) => updateEmployment(idx, 'duration_from_to', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-mono text-[11px]"
                            placeholder="2022 – 2024"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={emp.achievements || ''}
                            onChange={(e) => updateEmployment(idx, 'achievements', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                            placeholder="Best Delivery Rate"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 4 References Table (Page 3 Exact Match) */}
            <div className="space-y-2 pt-2">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                3. REFERENCES (Personal & Business)
              </h4>
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                      <th className="p-2.5 w-36">Type</th>
                      <th className="p-2.5">Name</th>
                      <th className="p-2.5">Position / Relationship</th>
                      <th className="p-2.5 w-44">Contact Number</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {(formData.references || []).map((ref: any, idx: number) => (
                      <tr key={`ref-non-${idx}`} className="hover:bg-slate-50/80">
                        <td className="p-2 font-bold text-slate-900">
                          {ref.type}
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={ref.name || ''}
                            onChange={(e) => updateReference(idx, 'name', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                            placeholder="Full Name"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={ref.position_relation || ''}
                            onChange={(e) => updateReference(idx, 'position_relation', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                            placeholder="Supervisor / Neighborhood Elder"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={ref.contact_number || ''}
                            onChange={(e) => updateReference(idx, 'contact_number', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-mono font-bold"
                            placeholder="03001234567"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            STEP 3: CURRENT JOB INFO & DECLARATIONS (Document Page 4)
           ========================================================================= */}
        {currentStep === 3 && (
          <div className="space-y-6">
            <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wide">
                  <Briefcase className="w-4 h-4 text-red-600" />
                  CURRENT JOB INFORMATION & UNDERTAKINGS (Page 4 of 8)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Designation, zone, branch, shift hours, and 3 mandatory official declarations.
                </p>
              </div>
              <span className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded border border-slate-200">
                Non-Executive Standard
              </span>
            </div>

            {/* Current Job Information Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 p-4 bg-slate-50 border border-slate-200 rounded-xl">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Division</label>
                <input
                  type="text"
                  value={formData.job_division || 'Operations'}
                  onChange={(e) => updateField('job_division', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white font-semibold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Zone</label>
                <input
                  type="text"
                  value={formData.job_zone || application.zone_name || ''}
                  onChange={(e) => updateField('job_zone', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white font-semibold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Branch</label>
                <input
                  type="text"
                  value={formData.job_branch || application.branch_name || application.branch || ''}
                  onChange={(e) => updateField('job_branch', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white font-bold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Area (Work Location)</label>
                <input
                  type="text"
                  value={formData.job_area || 'Hub Operations'}
                  onChange={(e) => updateField('job_area', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Department</label>
                <input
                  type="text"
                  value={formData.job_department || application.department || ''}
                  onChange={(e) => updateField('job_department', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Sub Department</label>
                <input
                  type="text"
                  value={formData.job_sub_department || 'Delivery Fleet'}
                  onChange={(e) => updateField('job_sub_department', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Current Designation</label>
                <input
                  type="text"
                  value={formData.job_current_designation || application.position || ''}
                  onChange={(e) => updateField('job_current_designation', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white font-bold text-red-700"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Additional / Replacement</label>
                <select
                  value={formData.job_hiring_type || 'Additional'}
                  onChange={(e) => updateField('job_hiring_type', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                >
                  <option value="Additional">Additional</option>
                  <option value="Replacement">Replacement</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Date of Joining</label>
                <input
                  type="date"
                  value={formData.job_joining_date || application.expected_joining_date || ''}
                  onChange={(e) => updateField('job_joining_date', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Monthly Gross Salary (PKR)</label>
                <input
                  type="text"
                  value={formData.job_gross_salary || ''}
                  onChange={(e) => updateField('job_gross_salary', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white font-mono font-bold"
                  placeholder="e.g. 45,000"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Shift Details</label>
                <input
                  type="text"
                  value={formData.job_shift_details || 'Morning (8:00 AM - 5:00 PM)'}
                  onChange={(e) => updateField('job_shift_details', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                />
              </div>
            </div>

            {/* 3 Legally Binding Declarations (Page 4 Exact Matches) */}
            <div className="space-y-3.5">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                MANDATORY UNDERTAKINGS & DECLARATIONS
              </h4>

              {/* 1. Financial document submission */}
              <div className="p-3 bg-red-50/50 border border-red-200 rounded-lg flex items-start gap-2.5">
                <input
                  type="checkbox"
                  id="decl_fin"
                  checked={formData.declaration_financial_docs}
                  onChange={(e) => updateField('declaration_financial_docs', e.target.checked)}
                  disabled={readOnly}
                  className="mt-0.5 h-4 w-4 text-red-600 rounded"
                />
                <label htmlFor="decl_fin" className="text-xs text-slate-800 font-medium cursor-pointer">
                  <strong>Financial Document Submission:</strong> "I do not have any issue in submitting the financial document as per company policy."
                </label>
              </div>

              {/* 2. Truthfulness & Misrepresentation */}
              <div className="p-3 bg-red-50/50 border border-red-200 rounded-lg flex items-start gap-2.5">
                <input
                  type="checkbox"
                  id="decl_truth"
                  checked={formData.declaration_truthfulness}
                  onChange={(e) => updateField('declaration_truthfulness', e.target.checked)}
                  disabled={readOnly}
                  className="mt-0.5 h-4 w-4 text-red-600 rounded"
                />
                <label htmlFor="decl_truth" className="text-xs text-slate-800 font-medium cursor-pointer">
                  <strong>Truthfulness of Statement:</strong> "I solemnly declare that the facts stated in this application are true. I understand that my misrepresentation or suppression of material information will render me liable to be dismissed by the company."
                </label>
              </div>

              {/* 3. Blood Relative Declaration */}
              <div className="p-3 bg-red-50/50 border border-red-200 rounded-lg flex items-start gap-2.5">
                <input
                  type="checkbox"
                  id="decl_blood"
                  checked={formData.declaration_no_blood_relation}
                  onChange={(e) => updateField('declaration_no_blood_relation', e.target.checked)}
                  disabled={readOnly}
                  className="mt-0.5 h-4 w-4 text-red-600 rounded"
                />
                <label htmlFor="decl_blood" className="text-xs text-slate-800 font-medium cursor-pointer">
                  <strong>Blood Relative Undertaking:</strong> "I solemnly declare that I have no blood relative working in this organization otherwise organization has full right to take any disciplinary action against me if any of my blood relation found working in this organization."
                </label>
              </div>
            </div>

            {/* Place and Date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Place *</label>
                <input
                  type="text"
                  value={formData.declaration_place || 'Lahore'}
                  onChange={(e) => updateField('declaration_place', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Date *</label>
                <input
                  type="date"
                  value={formData.declaration_date || new Date().toISOString().split('T')[0]}
                  onChange={(e) => updateField('declaration_date', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded bg-white font-mono"
                />
              </div>
            </div>

            {/* Office Use Preview Box (Page 4 Exact Match) */}
            <div className="p-3.5 bg-slate-100 border border-slate-300 rounded-lg text-xs space-y-2">
              <div className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                (FOR OFFICE USE ONLY — RECOMMENDATIONS & VERIFICATIONS)
              </div>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-[11px] font-mono text-slate-600">
                <div>BM Recommendation: [Pending]</div>
                <div>HOD Approval: [Pending]</div>
                <div>Zonal HR Verification: [Pending]</div>
                <div>HR Manager Approval: [Pending]</div>
                <div>Security & Legal: [RECOMMENDED]</div>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            STEP 4: POLICE VERIFICATION FORM (Document Page 5)
           ========================================================================= */}
        {currentStep === 4 && (
          <div className="space-y-6">
            <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wide">
                  <Shield className="w-4 h-4 text-red-600" />
                  POLICE VERIFICATION FORM (Page 5 of 8)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Official dispatch format addressed to The SHO Police Station for character verification of rider / operations staff.
                </p>
              </div>
              <span className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded border border-slate-200">
                SHO Verification
              </span>
            </div>

            {/* Official Police Letter Layout */}
            <div className="p-5 bg-slate-50 border-2 border-slate-300 rounded-xl space-y-4 font-serif text-slate-800 text-xs">
              <div className="flex justify-between items-start border-b border-slate-300 pb-3">
                <div>
                  <p><strong>To:</strong> The SHO, Police Station</p>
                  <p><strong>Subject:</strong> Police Verification of Staff</p>
                </div>
                <div className="text-right">
                  <p><strong>Date:</strong> {new Date().toLocaleDateString()}</p>
                  <p><strong>Ref:</strong> CC-PV-{application.application_id}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-sans text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Police Station Name *</label>
                  <input
                    type="text"
                    value={formData.police_station_name || ''}
                    onChange={(e) => updateField('police_station_name', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                    placeholder="e.g. Police Station Gulberg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Village / Mohalla *</label>
                  <input
                    type="text"
                    value={formData.police_village || ''}
                    onChange={(e) => updateField('police_village', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                    placeholder="Village / Area"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Post Office *</label>
                  <input
                    type="text"
                    value={formData.police_post_office || ''}
                    onChange={(e) => updateField('police_post_office', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                    placeholder="Post Office"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Tehsil *</label>
                  <input
                    type="text"
                    value={formData.police_tehsil || ''}
                    onChange={(e) => updateField('police_tehsil', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                    placeholder="Tehsil"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">District *</label>
                  <input
                    type="text"
                    value={formData.police_district || ''}
                    onChange={(e) => updateField('police_district', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                    placeholder="District"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Token / Certificate #</label>
                  <input
                    type="text"
                    value={formData.police_token_number || ''}
                    onChange={(e) => updateField('police_token_number', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white font-mono"
                    placeholder="Token / Receipt #"
                  />
                </div>
              </div>

              <div className="p-3 bg-white border border-slate-200 rounded-lg text-xs leading-relaxed italic text-slate-700">
                "Mr. <strong>{formData.name_as_per_cnic || application.employee_name}</strong> S/O <strong>{formData.father_name || '—'}</strong> holding CNIC # <strong>{formData.employee_cnic || application.cnic}</strong> has applied for employment as <strong>{formData.designation_applied || application.position}</strong> with this company. It is requested that proper verification of character of the above named individual may kindly be carried out and result intimated to this office at your earliest."
              </div>

              <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-[11px] text-slate-500 font-mono">
                <span>Verification Authority: Call Courier Security & Legal Wing</span>
                <span>Stamp & Official Signatures Required Upon Joining</span>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            STEP 5: URDU AFFIDAVITS / BAYAN-E-HALFI (Document Pages 6 & 7)
           ========================================================================= */}
        {currentStep === 5 && (
          <div className="space-y-6">
            <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wide">
                  <FileText className="w-4 h-4 text-red-600" />
                  URDU AFFIDAVIT & GUARANTOR CHEQUE / بیان حلفی (Pages 6 & 7)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Authentic Urdu Bayan-e-Halfi with third-party guarantor or employee own cheque undertaking.
                </p>
              </div>
              <span className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded border border-slate-200">
                Urdu Legal Text
              </span>
            </div>

            {/* Affidavit Mode Selector */}
            <div className="flex items-center gap-4 p-3 bg-slate-100 rounded-xl border border-slate-300">
              <span className="text-xs font-bold text-slate-900">نوعیت بیان حلفی (Affidavit Type):</span>
              <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                <input
                  type="radio"
                  name="affidavit_type"
                  value="not_employee_cheque"
                  checked={formData.affidavit_type === 'not_employee_cheque'}
                  onChange={(e) => updateField('affidavit_type', e.target.value)}
                  disabled={readOnly}
                  className="text-red-600 focus:ring-red-500 h-4 w-4"
                />
                <span>اگر چیک ملازم کا نہیں ہے (ضامن کا چیک - Page 6)</span>
              </label>

              <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                <input
                  type="radio"
                  name="affidavit_type"
                  value="employee_own_cheque"
                  checked={formData.affidavit_type === 'employee_own_cheque'}
                  onChange={(e) => updateField('affidavit_type', e.target.value)}
                  disabled={readOnly}
                  className="text-red-600 focus:ring-red-500 h-4 w-4"
                />
                <span>اگر چیک خود ملازم کا ہے (ملازم کا چیک - Page 7)</span>
              </label>
            </div>

            {/* Full Urdu Legal Card (Page 6 & 7 Exact Match) */}
            <div className="p-6 bg-amber-50/40 border-2 border-amber-300/80 rounded-xl space-y-4 text-right dir-rtl font-serif">
              <h4 className="text-center font-bold text-base text-slate-900 border-b border-amber-300 pb-2">
                {formData.affidavit_type === 'not_employee_cheque'
                  ? 'بیان حلفی برائے ضمانت (اگر چیک ملازم کا نہیں ہے)'
                  : 'بیان حلفی برائے ذمہ داری و چیک (اگر چیک خود ملازم کا ہے)'}
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-right">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    {formData.affidavit_type === 'not_employee_cheque' ? 'ضامن کا نام' : 'ملازم کا نام'}
                  </label>
                  <input
                    type="text"
                    value={formData.affidavit_guarantor_name || (formData.affidavit_type === 'employee_own_cheque' ? formData.name_as_per_cnic : '')}
                    onChange={(e) => updateField('affidavit_guarantor_name', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded bg-white text-right"
                    placeholder="نام"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">ولد (والد کا نام)</label>
                  <input
                    type="text"
                    value={formData.affidavit_guarantor_father || (formData.affidavit_type === 'employee_own_cheque' ? formData.father_name : '')}
                    onChange={(e) => updateField('affidavit_guarantor_father', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded bg-white text-right"
                    placeholder="والد کا نام"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">شناختی کارڈ نمبر</label>
                  <input
                    type="text"
                    value={formData.affidavit_guarantor_cnic || (formData.affidavit_type === 'employee_own_cheque' ? formData.employee_cnic : '')}
                    onChange={(e) => updateField('affidavit_guarantor_cnic', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded bg-white text-right font-mono"
                    placeholder="35201-XXXXXXX-X"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">رہائشی پتہ (سکنہ)</label>
                  <input
                    type="text"
                    value={formData.affidavit_guarantor_address || formData.permanent_address || ''}
                    onChange={(e) => updateField('affidavit_guarantor_address', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded bg-white text-right"
                    placeholder="مکمل پتہ"
                  />
                </div>
              </div>

              {/* Legal Undertaking Text */}
              <div className="p-3 bg-white border border-amber-200 rounded-lg text-xs leading-relaxed text-slate-800">
                {formData.affidavit_type === 'not_employee_cheque' ? (
                  <p>
                    میں حلفا بیان دیتا ھوں کہ <strong>{formData.name_as_per_cnic || application.employee_name}</strong> ولد <strong>{formData.father_name || '—'}</strong> میرا <strong>{formData.affidavit_guarantor_relationship || 'بھائی/عزیز'}</strong> ہے اور میں بطور ضمانت ایک عدد بینک چیک بنام کال کورئیر پرائیویٹ لمیٹڈ کمپنی کی انتظامیہ کے حوالے کر رہا ھوں۔ اگر مذکورہ ملازم کسی قسم کی غفلت، بدعنوانی، نقصان یا چوری کا مرتکب پایا گیا تو کمپنی کو یہ حق حاصل ہوگا کہ وہ یہ چیک کیش کروا کر نقصان پورا کرے۔
                  </p>
                ) : (
                  <p>
                    میں حلفا بیان دیتا ھوں کہ میں کال کورئیر پرائیویٹ لمیٹڈ میں اپنی ذمہ داریاں مکمل دیانتداری اور ایمانداری کے ساتھ سرانجام دوں گا۔ کمپنی کے تمام اصول و ضوابط کا پابند رہوں گا اور بطور سیکیورٹی ایک عدد بینک چیک کمپنی انتظامیہ کو جمع کروا رہا ھوں۔
                  </p>
                )}
              </div>

              {/* Bank & Cheque Details */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 text-right">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">بینک کا نام (Bank Name)</label>
                  <input
                    type="text"
                    value={formData.affidavit_bank_name || ''}
                    onChange={(e) => updateField('affidavit_bank_name', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded bg-white text-right font-semibold"
                    placeholder="HBL / Meezan / MCB"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">چیک نمبر (Cheque Number)</label>
                  <input
                    type="text"
                    value={formData.affidavit_cheque_number || ''}
                    onChange={(e) => updateField('affidavit_cheque_number', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded bg-white text-right font-mono font-bold"
                    placeholder="0012345678"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">نام برائے چیک (Account Title)</label>
                  <input
                    type="text"
                    value={formData.affidavit_account_title || ''}
                    onChange={(e) => updateField('affidavit_account_title', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded bg-white text-right"
                    placeholder="Account Title"
                  />
                </div>
              </div>

              {/* Witnesses Table */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                <div className="p-3 bg-white border border-slate-200 rounded-lg text-right">
                  <h5 className="text-xs font-bold text-slate-900 mb-2">گواہ نمبر 1 (Witness 1)</h5>
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={formData.affidavit_witness1_name || ''}
                      onChange={(e) => updateField('affidavit_witness1_name', e.target.value)}
                      disabled={readOnly}
                      className="w-full px-2.5 py-1 text-xs border border-slate-300 rounded text-right"
                      placeholder="گواہ کا نام"
                    />
                    <input
                      type="text"
                      value={formData.affidavit_witness1_cnic || ''}
                      onChange={(e) => updateField('affidavit_witness1_cnic', e.target.value)}
                      disabled={readOnly}
                      className="w-full px-2.5 py-1 text-xs border border-slate-300 rounded text-right font-mono"
                      placeholder="شناختی کارڈ نمبر"
                    />
                  </div>
                </div>

                <div className="p-3 bg-white border border-slate-200 rounded-lg text-right">
                  <h5 className="text-xs font-bold text-slate-900 mb-2">گواہ نمبر 2 (Witness 2)</h5>
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={formData.affidavit_witness2_name || ''}
                      onChange={(e) => updateField('affidavit_witness2_name', e.target.value)}
                      disabled={readOnly}
                      className="w-full px-2.5 py-1 text-xs border border-slate-300 rounded text-right"
                      placeholder="گواہ کا نام"
                    />
                    <input
                      type="text"
                      value={formData.affidavit_witness2_cnic || ''}
                      onChange={(e) => updateField('affidavit_witness2_cnic', e.target.value)}
                      disabled={readOnly}
                      className="w-full px-2.5 py-1 text-xs border border-slate-300 rounded text-right font-mono"
                      placeholder="شناختی کارڈ نمبر"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            STEP 6: MEDICAL DATA & DEPENDENT REGISTER (Document Page 8)
           ========================================================================= */}
        {currentStep === 6 && (
          <div className="space-y-6">
            <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wide">
                  <Heart className="w-4 h-4 text-red-600" />
                  EMPLOYEE MEDICAL DATA FORM & DEPENDENTS (Page 8 of 8)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Official health register for employee, parents, spouse, and children for company insurance.
                </p>
              </div>
              <span className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded border border-slate-200">
                Medical Register
              </span>
            </div>

            {/* Primary Family Medical Details Table */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                1. EMPLOYEE & PARENTS MEDICAL DATA
              </h4>
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                      <th className="p-2.5 w-32">Relation</th>
                      <th className="p-2.5">Full Name</th>
                      <th className="p-2.5 w-44">CNIC No.</th>
                      <th className="p-2.5 w-36">Date of Birth</th>
                      <th className="p-2.5 w-20">Age</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {/* Employee */}
                    <tr>
                      <td className="p-2.5 font-bold text-slate-900">Employee</td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={formData.med_emp_name || application.employee_name}
                          onChange={(e) => updateField('med_emp_name', e.target.value)}
                          disabled={readOnly}
                          className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-medium"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={formData.med_emp_cnic || application.cnic}
                          onChange={(e) => updateField('med_emp_cnic', e.target.value)}
                          disabled={readOnly}
                          className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-mono"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="date"
                          value={formData.med_emp_dob || formData.dob || ''}
                          onChange={(e) => updateField('med_emp_dob', e.target.value)}
                          disabled={readOnly}
                          className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={formData.med_emp_age || ''}
                          onChange={(e) => updateField('med_emp_age', e.target.value)}
                          disabled={readOnly}
                          className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                          placeholder="Age"
                        />
                      </td>
                    </tr>

                    {/* Mother */}
                    <tr>
                      <td className="p-2.5 font-bold text-slate-900">Mother</td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={formData.med_mother_name || formData.mother_name || ''}
                          onChange={(e) => updateField('med_mother_name', e.target.value)}
                          disabled={readOnly}
                          className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-medium"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={formData.med_mother_cnic || ''}
                          onChange={(e) => updateField('med_mother_cnic', e.target.value)}
                          disabled={readOnly}
                          className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-mono"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="date"
                          value={formData.med_mother_dob || ''}
                          onChange={(e) => updateField('med_mother_dob', e.target.value)}
                          disabled={readOnly}
                          className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={formData.med_mother_age || ''}
                          onChange={(e) => updateField('med_mother_age', e.target.value)}
                          disabled={readOnly}
                          className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                          placeholder="Age"
                        />
                      </td>
                    </tr>

                    {/* Father */}
                    <tr>
                      <td className="p-2.5 font-bold text-slate-900">Father</td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={formData.med_father_name || formData.father_name || ''}
                          onChange={(e) => updateField('med_father_name', e.target.value)}
                          disabled={readOnly}
                          className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-medium"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={formData.med_father_cnic || formData.father_cnic || ''}
                          onChange={(e) => updateField('med_father_cnic', e.target.value)}
                          disabled={readOnly}
                          className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-mono"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="date"
                          value={formData.med_father_dob || ''}
                          onChange={(e) => updateField('med_father_dob', e.target.value)}
                          disabled={readOnly}
                          className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={formData.med_father_age || ''}
                          onChange={(e) => updateField('med_father_age', e.target.value)}
                          disabled={readOnly}
                          className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                          placeholder="Age"
                        />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Spouse & Children Table */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                  2. SPOUSE & CHILDREN REGISTER
                </h4>
                {!readOnly && (
                  <button
                    type="button"
                    onClick={addChildRow}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 rounded-md"
                  >
                    <Plus className="w-3 h-3" />
                    Add Child
                  </button>
                )}
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                      <th className="p-2.5 w-32">Relation</th>
                      <th className="p-2.5">Name</th>
                      <th className="p-2.5 w-44">CNIC / B-Form No</th>
                      <th className="p-2.5 w-36">DOB</th>
                      <th className="p-2.5 w-20">Age</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {/* Spouse */}
                    <tr>
                      <td className="p-2.5 font-bold text-slate-900">Spouse / Wife</td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={formData.med_spouse_name || ''}
                          onChange={(e) => updateField('med_spouse_name', e.target.value)}
                          disabled={readOnly}
                          className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                          placeholder="Spouse Name or N/A"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={formData.med_spouse_cnic || ''}
                          onChange={(e) => updateField('med_spouse_cnic', e.target.value)}
                          disabled={readOnly}
                          className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-mono"
                          placeholder="CNIC"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="date"
                          value={formData.med_spouse_dob || ''}
                          onChange={(e) => updateField('med_spouse_dob', e.target.value)}
                          disabled={readOnly}
                          className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={formData.med_spouse_age || ''}
                          onChange={(e) => updateField('med_spouse_age', e.target.value)}
                          disabled={readOnly}
                          className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                          placeholder="Age"
                        />
                      </td>
                    </tr>

                    {/* Children */}
                    {(formData.med_children || []).map((ch: any, idx: number) => (
                      <tr key={`ch-${idx}`} className="hover:bg-slate-50/80">
                        <td className="p-2.5 font-medium text-slate-700">Child {idx + 1}</td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={ch.name || ''}
                            onChange={(e) => updateChild(idx, 'name', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                            placeholder="Child Name"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={ch.cnic_bform || ''}
                            onChange={(e) => updateChild(idx, 'cnic_bform', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-mono"
                            placeholder="B-Form #"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="date"
                            value={ch.dob || ''}
                            onChange={(e) => updateChild(idx, 'dob', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={ch.age || ''}
                            onChange={(e) => updateChild(idx, 'age', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                            placeholder="Age"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Note banner */}
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs font-bold text-red-900 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>NOTE: It is Compulsory to fill all required details for Call Courier health and group insurance registration.</span>
            </div>
          </div>
        )}

        {/* =========================================================================
            STEP 7: REQUIRED DOCUMENTS
           ========================================================================= */}
        {currentStep === 7 && (
          <div className="space-y-6">
            <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wide">
                  <FileCheck className="w-4 h-4 text-red-600" />
                  MANDATORY RECORD ATTACHMENTS (Page 1 Checklist)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Upload candidate CNIC, 4x photos, reference CNIC copies, driving license, and bank cheque copy.
                </p>
              </div>
              <span className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded border border-slate-200">
                Attachments
              </span>
            </div>

            <DocumentUploader
              applicationId={application.id}
              documents={application.documents || []}
              onUploadSuccess={onUploadDocument}
              readOnly={readOnly}
            />
          </div>
        )}

        {/* =========================================================================
            STEP 8: BIOMETRICS & SIGNATURES
           ========================================================================= */}
        {currentStep === 8 && (
          <div className="space-y-6">
            <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wide">
                  <Fingerprint className="w-4 h-4 text-red-600" />
                  BIOMETRIC VERIFICATION & DIGITAL SIGNATURE
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Capture applicant digital signature, right thumb impression, and facial liveness verification.
                </p>
              </div>
              <span className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded border border-slate-200">
                Security Assurance
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Signature Pad */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <h4 className="text-xs font-bold text-slate-900 mb-2 flex items-center gap-2">
                  <PenTool className="w-3.5 h-3.5 text-red-600" />
                  Applicant Digital Signature *
                </h4>
                <SignaturePad
                  initialSignature={signature}
                  onSave={(sig) => setSignature(sig)}
                  readOnly={readOnly}
                />
              </div>

              {/* Thumb Impression Capture */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <h4 className="text-xs font-bold text-slate-900 mb-2 flex items-center gap-2">
                  <Fingerprint className="w-3.5 h-3.5 text-red-600" />
                  Thumb Impression Record *
                </h4>
                <ThumbImpressionCapture
                  initialThumb={thumb}
                  onSave={(t) => setThumb(t)}
                  readOnly={readOnly}
                />
              </div>
            </div>

            {/* Facial Recognition & Liveness */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
              <h4 className="text-xs font-bold text-slate-900 mb-2 flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-red-600" />
                Facial Photo & Liveness Capture (4x Passport Photos Requirement)
              </h4>
              <BiometricScanner
                initialBiometrics={biometrics}
                initialPhoto={facialPhoto}
                onSave={(bio, photo) => {
                  setBiometrics(bio);
                  setFacialPhoto(photo);
                }}
                readOnly={readOnly}
              />
            </div>
          </div>
        )}

        {/* =========================================================================
            STEP 9: REVIEW & SUBMIT DOSSIER
           ========================================================================= */}
        {currentStep === 9 && (
          <div className="space-y-6">
            <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wide">
                  <Send className="w-4 h-4 text-red-600" />
                  COMPLETE DOSSIER REVIEW & SUBMISSION
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Verify all 8 pages of Call Courier Non-Executive Application Dossier before submitting for Branch Manager review.
                </p>
              </div>
            </div>

            {/* Review summary cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <h4 className="font-bold text-slate-900 uppercase border-b border-slate-200 pb-1">
                  1. Candidate Demographics
                </h4>
                <p><strong>Name:</strong> {formData.name_as_per_cnic || application.employee_name}</p>
                <p><strong>Father:</strong> {formData.father_name || '—'}</p>
                <p><strong>CNIC:</strong> {formData.employee_cnic || application.cnic}</p>
                <p><strong>Mobile:</strong> {formData.contact_number || application.mobile_number}</p>
                <p><strong>Blood Group:</strong> {formData.blood_group || '—'}</p>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <h4 className="font-bold text-slate-900 uppercase border-b border-slate-200 pb-1">
                  2. Operations & Affidavits
                </h4>
                <p><strong>Designation:</strong> {formData.job_current_designation || application.position}</p>
                <p><strong>Branch:</strong> {formData.job_branch || application.branch_name}</p>
                <p><strong>Police Station:</strong> {formData.police_station_name || 'Pending'}</p>
                <p><strong>Affidavit Type:</strong> {formData.affidavit_type === 'not_employee_cheque' ? 'ضامن کا چیک' : 'ملازم کا چیک'}</p>
                <p><strong>Bank & Cheque #:</strong> {formData.affidavit_bank_name || 'HBL'} ({formData.affidavit_cheque_number || 'N/A'})</p>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <h4 className="font-bold text-slate-900 uppercase border-b border-slate-200 pb-1">
                  3. Verification Status
                </h4>
                <p><strong>Declarations:</strong> ✓ 3 Undertakings Accepted</p>
                <p><strong>Signature:</strong> {signature ? '✓ Provided' : '❌ Missing'}</p>
                <p><strong>Thumb Impression:</strong> {thumb ? '✓ Captured' : '❌ Missing'}</p>
                <p><strong>Medical Register:</strong> Complete</p>
              </div>
            </div>

            {/* Submit Action Box */}
            {!readOnly && (
              <div className="p-5 bg-red-50 border border-red-200 rounded-xl flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-red-900">
                    Submit Non-Executive Application Dossier?
                  </h4>
                  <p className="text-xs text-red-700">
                    Your complete 8-page dossier will be submitted to the Branch Manager at {application.branch_name} for formal verification.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleFinalSubmit}
                  disabled={isSubmitting}
                  className="px-6 py-2.5 bg-red-700 hover:bg-red-800 text-white rounded-lg text-xs font-bold shadow-md hover:shadow-lg transition-all flex items-center gap-2 cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                  <span>{isSubmitting ? 'Submitting...' : 'Submit Application for BM Review'}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Navigation Controls Footer */}
        <div className="flex items-center justify-between pt-6 mt-6 border-t border-slate-200">
          <button
            type="button"
            onClick={prevStep}
            disabled={currentStep === 1}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous Step
          </button>

          <div className="flex items-center gap-2">
            {!readOnly && (
              <button
                type="button"
                onClick={handleManualSave}
                disabled={isSaving}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <Save className="w-3.5 h-3.5 text-slate-500" />
                <span>Save Draft</span>
              </button>
            )}

            {currentStep < STEPS.length ? (
              <button
                type="button"
                onClick={nextStep}
                className="px-5 py-2 text-xs font-bold text-white bg-red-700 hover:bg-red-800 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                Next Step
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              !readOnly && (
                <button
                  type="button"
                  onClick={handleFinalSubmit}
                  disabled={isSubmitting}
                  className="px-6 py-2 text-xs font-bold text-white bg-red-700 hover:bg-red-800 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-md"
                >
                  <Send className="w-4 h-4" />
                  <span>{isSubmitting ? 'Submitting...' : 'Submit Application'}</span>
                </button>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
