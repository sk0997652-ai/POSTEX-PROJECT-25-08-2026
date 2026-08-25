import React, { useState, useEffect } from 'react';
import {
  User,
  Heart,
  GraduationCap,
  Briefcase,
  PhoneCall,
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
  AlertCircle,
  Clock,
  Sparkles,
  Info,
  Plus,
  Trash2,
  FileText,
  Building2,
  MapPin,
  Calendar,
  Languages,
  DollarSign,
  Compass,
  Award,
  Eye
} from 'lucide-react';
import { OnboardingApplication, DocumentEntity, BiometricRecord } from '../../types.js';
import { SignaturePad } from './SignaturePad.js';
import { ThumbImpressionCapture } from './ThumbImpressionCapture.js';
import { BiometricScanner } from './BiometricScanner.js';
import { DocumentUploader } from './DocumentUploader.js';

interface ExecutiveFormWizardProps {
  application: OnboardingApplication;
  onSaveDraft: (formData: Record<string, any>, sig?: string, thumb?: string, biometrics?: any, facialPhoto?: string) => Promise<void>;
  onUploadDocument: (doc: any) => Promise<void>;
  onSubmit: () => Promise<void>;
  readOnly?: boolean;
}

const STEPS = [
  { id: 1, title: 'Employee Info & Dependents', icon: User, page: 'Page 1 & 2' },
  { id: 2, title: 'Health Details', icon: Heart, page: 'Page 3' },
  { id: 3, title: 'Academics & Languages', icon: GraduationCap, page: 'Page 3' },
  { id: 4, title: 'Employment & Pay Package', icon: Briefcase, page: 'Page 4' },
  { id: 5, title: 'Mobility, Emergency & References', icon: PhoneCall, page: 'Page 5' },
  { id: 6, title: 'Career Choice & Declaration', icon: ShieldAlert, page: 'Page 6' },
  { id: 7, title: 'Required Documents', icon: FileCheck, page: 'Attachments' },
  { id: 8, title: 'Biometrics & Signature', icon: Fingerprint, page: 'Verification' },
  { id: 9, title: 'Review & Submit Dossier', icon: Send, page: 'Final Dossier' },
];

export const ExecutiveFormWizard: React.FC<ExecutiveFormWizardProps> = ({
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
      // Step 1: Personal & Dependents
      title: fd.title || 'Mr.',
      full_name: fd.full_name || application.employee_name || '',
      father_husband_name: fd.father_husband_name || '',
      gender: fd.gender || '',
      religion: fd.religion || '',
      marital_status: fd.marital_status || '',
      spouse_contact: fd.spouse_contact || '',
      spouse_name: fd.spouse_name || '',
      dob: fd.dob || '',
      place_of_birth: fd.place_of_birth || '',
      nationality: fd.nationality || 'Pakistani',
      domicile: fd.domicile || '',
      cnic: fd.cnic || application.cnic || '',
      permanent_address: fd.permanent_address || '',
      permanent_phone: fd.permanent_phone || '',
      current_address: fd.current_address || '',
      mobile_number: fd.mobile_number || application.mobile_number || '',
      email: fd.email || application.email || '',
      housing_status: fd.housing_status || 'Own a house',
      dependents: fd.dependents && fd.dependents.length > 0 ? fd.dependents : [
        { relationship: 'Husband/Wife', name: '', cnic: '', marriage_date: '', dob: '' },
        { relationship: 'Son/Daughter', name: '', cnic: '', marriage_date: '', dob: '' },
        { relationship: 'Son/Daughter', name: '', cnic: '', marriage_date: '', dob: '' },
        { relationship: 'Son/Daughter', name: '', cnic: '', marriage_date: '', dob: '' },
      ],

      // Step 2: Health Details
      blood_group: fd.blood_group || '',
      last_medical_exam_date: fd.last_medical_exam_date || '',
      last_medical_exam_occasion: fd.last_medical_exam_occasion || '',
      last_medical_exam_result: fd.last_medical_exam_result || '',
      hospitalization_or_disability: fd.hospitalization_or_disability || 'No',
      hospitalization_details: fd.hospitalization_details || '',

      // Step 3: Academic Details & Languages
      academic_records: fd.academic_records && fd.academic_records.length > 0 ? fd.academic_records : [
        { exam_passed: 'Matriculation / O Levels', year: '', division_grade: '', institution: '', major_subjects: '' },
        { exam_passed: 'Intermediate / A Levels', year: '', division_grade: '', institution: '', major_subjects: '' },
        { exam_passed: 'Graduation (B.A/B.E/B.Com/B.B.A/B.Sc)', year: '', division_grade: '', institution: '', major_subjects: '' },
        { exam_passed: 'Post-Graduation (M.A/M.Sc/M.Com/M.E/M.B.A/C.A)', year: '', division_grade: '', institution: '', major_subjects: '' },
        { exam_passed: 'Any other Specialized Degree', year: '', division_grade: '', institution: '', major_subjects: '' },
        { exam_passed: 'Diploma or Short Course', year: '', division_grade: '', institution: '', major_subjects: '' }
      ],
      special_training_courses: fd.special_training_courses || '',
      honors_awards_scholarships: fd.honors_awards_scholarships || '',
      foreign_degree_distinction: fd.foreign_degree_distinction || '',
      other_academic_mention: fd.other_academic_mention || '',
      language_proficiencies: fd.language_proficiencies && fd.language_proficiencies.length > 0 ? fd.language_proficiencies : [
        { language: 'English', spoken: 'Proficient', read: 'Proficient', written: 'Proficient', proficiency: 'Proficient' },
        { language: 'Urdu', spoken: 'Proficient', read: 'Proficient', written: 'Proficient', proficiency: 'Proficient' },
        { language: 'Regional (Punjabi/Sindhi/Pashto/Balochi)', spoken: 'Moderate', read: 'Moderate', written: 'Moderate', proficiency: 'Moderate' },
      ],

      // Step 4: Employment & Pay Package
      employment_records: fd.employment_records && fd.employment_records.length > 0 ? fd.employment_records : [
        { from_date: '', to_date: '', employer_name_address: '', position_held: '', gross_salary_start: '', gross_salary_last: '', reason_for_leaving: '' },
        { from_date: '', to_date: '', employer_name_address: '', position_held: '', gross_salary_start: '', gross_salary_last: '', reason_for_leaving: '' }
      ],
      last_pay_basic: fd.last_pay_basic || '',
      last_pay_utilities: fd.last_pay_utilities || '',
      last_pay_transport: fd.last_pay_transport || '',
      last_pay_house_rent: fd.last_pay_house_rent || '',
      last_pay_entertainment: fd.last_pay_entertainment || '',
      last_pay_bonus: fd.last_pay_bonus || '',
      last_pay_provident_fund: fd.last_pay_provident_fund || '',
      last_pay_others_specify: fd.last_pay_others_specify || '',
      last_pay_others_amount: fd.last_pay_others_amount || '',
      last_pay_total: fd.last_pay_total || '',
      other_benefits_details: fd.other_benefits_details || '',
      incentives_rewards_received: fd.incentives_rewards_received || 'No',
      incentives_rewards_details: fd.incentives_rewards_details || '',
      under_service_bond: fd.under_service_bond || 'No',
      present_job_position: fd.present_job_position || application.position || '',
      present_job_emp_id: fd.present_job_emp_id || application.application_id || '',
      present_job_joining_date: fd.present_job_joining_date || application.expected_joining_date || '',
      present_job_salary: fd.present_job_salary || '',
      present_job_work_location: fd.present_job_work_location || application.branch_name || application.branch || '',

      // Step 5: Mobility, Emergency & References
      prepared_work_anywhere: fd.prepared_work_anywhere || 'Yes',
      prepared_extensive_travel: fd.prepared_extensive_travel || 'Yes',
      have_own_transport: fd.have_own_transport || 'Yes',
      have_driving_license: fd.have_driving_license || 'Yes',
      emergency_full_name: fd.emergency_full_name || '',
      emergency_address: fd.emergency_address || '',
      emergency_city: fd.emergency_city || '',
      emergency_relationship: fd.emergency_relationship || '',
      emergency_contact_number: fd.emergency_contact_number || '',
      references: fd.references && fd.references.length >= 4 ? fd.references : [
        { type: 'Personal (1)', name: '', position: '', address: '', contact_no: '' },
        { type: 'Personal (2)', name: '', position: '', address: '', contact_no: '' },
        { type: 'Business (1)', name: '', position: '', address: '', contact_no: '' },
        { type: 'Business (2)', name: '', position: '', address: '', contact_no: '' },
      ],
      relative_friend_working: fd.relative_friend_working || 'No',
      relative_friend_details: fd.relative_friend_details || '',
      interests_pursuits_membership: fd.interests_pursuits_membership || '',

      // Step 6: Career Choice & Declaration
      reasons_selecting_organization: fd.reasons_selecting_organization || '',
      why_suitable_for_position: fd.why_suitable_for_position || '',
      declaration_place: fd.declaration_place || 'Lahore',
      declaration_date: fd.declaration_date || new Date().toISOString().split('T')[0],
      declaration_accepted: fd.declaration_accepted !== undefined ? fd.declaration_accepted : true,
    };
  });

  const [signature, setSignature] = useState<string>(application.employee_signature || '');
  const [thumb, setThumb] = useState<string>(application.thumb_impression || '');
  const [biometrics, setBiometrics] = useState<BiometricRecord | undefined>(application.biometric_data);
  const [facialPhoto, setFacialPhoto] = useState<string>(application.facial_photo || application.biometric_data?.facial_recognition?.photo_data || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [viewPaperMode, setViewPaperMode] = useState(false);

  const updateField = (key: string, value: any) => {
    if (readOnly) return;
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  // Calculate Pay Package Total dynamically
  useEffect(() => {
    const basic = parseFloat(formData.last_pay_basic || '0') || 0;
    const util = parseFloat(formData.last_pay_utilities || '0') || 0;
    const transport = parseFloat(formData.last_pay_transport || '0') || 0;
    const houseRent = parseFloat(formData.last_pay_house_rent || '0') || 0;
    const entertainment = parseFloat(formData.last_pay_entertainment || '0') || 0;
    const bonus = parseFloat(formData.last_pay_bonus || '0') || 0;
    const pf = parseFloat(formData.last_pay_provident_fund || '0') || 0;
    const others = parseFloat(formData.last_pay_others_amount || '0') || 0;
    const total = basic + util + transport + houseRent + entertainment + bonus + pf + others;
    if (total > 0 && !formData.last_pay_total) {
      updateField('last_pay_total', total.toString());
    }
  }, [
    formData.last_pay_basic,
    formData.last_pay_utilities,
    formData.last_pay_transport,
    formData.last_pay_house_rent,
    formData.last_pay_entertainment,
    formData.last_pay_bonus,
    formData.last_pay_provident_fund,
    formData.last_pay_others_amount
  ]);

  const handleManualSave = async () => {
    try {
      setIsSaving(true);
      await onSaveDraft(formData, signature, thumb, biometrics, facialPhoto);
      setSaveMessage('Draft successfully saved at ' + new Date().toLocaleTimeString());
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
        console.warn('Auto save draft on step next failed', e);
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

    if (!formData.declaration_accepted) {
      alert('You must accept the Call Courier / PostEx Employment Declaration on Step 6 before submitting.');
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
      'Are you sure you want to submit your Call Courier Application for Employment for Branch Manager verification? You will not be able to edit fields after submission.'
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

  // Helper to handle Dependent Rows
  const updateDependent = (index: number, field: string, value: string) => {
    const list = [...(formData.dependents || [])];
    list[index] = { ...list[index], [field]: value };
    updateField('dependents', list);
  };

  const addDependentRow = () => {
    const list = [...(formData.dependents || [])];
    list.push({ relationship: 'Son/Daughter', name: '', cnic: '', marriage_date: '', dob: '' });
    updateField('dependents', list);
  };

  const removeDependentRow = (index: number) => {
    const list = [...(formData.dependents || [])];
    list.splice(index, 1);
    updateField('dependents', list);
  };

  // Helper for Academic Records
  const updateAcademic = (index: number, field: string, value: string) => {
    const list = [...(formData.academic_records || [])];
    list[index] = { ...list[index], [field]: value };
    updateField('academic_records', list);
  };

  // Helper for Languages
  const updateLanguage = (index: number, field: string, value: string) => {
    const list = [...(formData.language_proficiencies || [])];
    list[index] = { ...list[index], [field]: value };
    updateField('language_proficiencies', list);
  };

  const addLanguageRow = () => {
    const list = [...(formData.language_proficiencies || [])];
    list.push({ language: '', spoken: 'Moderate', read: 'Moderate', written: 'Moderate', proficiency: 'Moderate' });
    updateField('language_proficiencies', list);
  };

  // Helper for Employment Records
  const updateEmploymentRecord = (index: number, field: string, value: string) => {
    const list = [...(formData.employment_records || [])];
    list[index] = { ...list[index], [field]: value };
    updateField('employment_records', list);
  };

  const addEmploymentRow = () => {
    const list = [...(formData.employment_records || [])];
    list.push({ from_date: '', to_date: '', employer_name_address: '', position_held: '', gross_salary_start: '', gross_salary_last: '', reason_for_leaving: '' });
    updateField('employment_records', list);
  };

  const removeEmploymentRow = (index: number) => {
    const list = [...(formData.employment_records || [])];
    list.splice(index, 1);
    updateField('employment_records', list);
  };

  // Helper for References
  const updateReference = (index: number, field: string, value: string) => {
    const list = [...(formData.references || [])];
    list[index] = { ...list[index], [field]: value };
    updateField('references', list);
  };

  return (
    <div className="space-y-6">
      {/* Top Corporate Branding Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-lg bg-slate-900 text-white flex flex-col items-center justify-center font-black leading-none border border-slate-800">
              <span className="text-emerald-400 text-xs tracking-tighter">CALL</span>
              <span className="text-[10px] text-red-500 font-bold">COURIER</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">
                  {application.employee_name}
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase">
                  Executive / Corporate Form
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                  {application.position}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-mono mt-0.5">
                Joining ID: <strong className="text-emerald-700 font-bold">{application.application_id}</strong> • Branch: {application.branch_name || application.branch_id} • CNIC: {application.cnic}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {saveMessage && (
              <span className="text-xs text-emerald-600 font-medium flex items-center gap-1 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200 animate-in fade-in">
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
              <span className="text-sm font-black text-emerald-600">
                {application.form_progress}%
              </span>
            </div>
          </div>
        </div>

        {/* Wizard Step Navigation Strip */}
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
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : isPassed
                      ? 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100 border border-emerald-200'
                      : 'bg-slate-50 text-slate-500 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-1">
                    {isPassed ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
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

      {/* Official Top Notice Banner (Matching Document Page 1) */}
      <div className="bg-slate-900 text-white rounded-xl p-4 shadow-sm border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-lg border border-emerald-500/30 shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-white tracking-wide">
              CALL COURIER SERVICES — APPLICATION FOR EMPLOYMENT
            </h4>
            <p className="text-xs text-slate-300 mt-0.5">
              Please reply to all questions in this application. Questions not related to you should be marked 'Not Applicable' or 'N/A'. All details will be treated as strictly confidential.
            </p>
          </div>
        </div>
        <div className="text-right text-[11px] bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700 text-slate-300 shrink-0">
          <span className="text-emerald-400 font-bold block">Required Attachments:</span>
          4x Photos • 2x CNIC Copies • Credentials
        </div>
      </div>

      {/* Step Content Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        
        {/* =========================================================================
            STEP 1: EMPLOYEE INFORMATION & DEPENDENTS (Document Page 2)
           ========================================================================= */}
        {currentStep === 1 && (
          <div className="space-y-6">
            <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wide">
                  <User className="w-4 h-4 text-emerald-600" />
                  EMPLOYEE INFORMATION (Page 2 of 6)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Complete candidate demographic records, marital status, residential addresses, and family dependents.
                </p>
              </div>
              <span className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded border border-slate-200">
                Official Format 100%
              </span>
            </div>

            {/* Candidate Identity Grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Title *</label>
                <select
                  value={formData.title || 'Mr.'}
                  onChange={(e) => updateField('title', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 bg-white"
                >
                  <option value="Mr.">Mr.</option>
                  <option value="Ms.">Ms.</option>
                  <option value="Mrs.">Mrs.</option>
                </select>
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name in Capital *</label>
                <input
                  type="text"
                  value={formData.full_name || application.employee_name || ''}
                  onChange={(e) => updateField('full_name', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 bg-white uppercase font-semibold"
                  placeholder="e.g. MUHAMMAD USMAN ALI"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Date of Birth *</label>
                <input
                  type="date"
                  value={formData.dob || ''}
                  onChange={(e) => updateField('dob', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Place of Birth *</label>
                <input
                  type="text"
                  value={formData.place_of_birth || ''}
                  onChange={(e) => updateField('place_of_birth', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 bg-white"
                  placeholder="e.g. Lahore, Karachi"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nationality *</label>
                <input
                  type="text"
                  value={formData.nationality || 'Pakistani'}
                  onChange={(e) => updateField('nationality', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 bg-white"
                  placeholder="Pakistani"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Domicile *</label>
                <input
                  type="text"
                  value={formData.domicile || ''}
                  onChange={(e) => updateField('domicile', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 bg-white"
                  placeholder="e.g. Lahore / Punjab"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">National Identity Card No. (CNIC) *</label>
                <input
                  type="text"
                  value={formData.cnic || application.cnic || ''}
                  onChange={(e) => updateField('cnic', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 bg-slate-50 font-mono font-bold"
                  placeholder="42101-1234567-1"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Gender *</label>
                <select
                  value={formData.gender || ''}
                  onChange={(e) => updateField('gender', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 bg-white"
                >
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Religion *</label>
                <input
                  type="text"
                  value={formData.religion || ''}
                  onChange={(e) => updateField('religion', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 bg-white"
                  placeholder="e.g. Islam / Christianity"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Marital Status *</label>
                <select
                  value={formData.marital_status || ''}
                  onChange={(e) => updateField('marital_status', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 bg-white"
                >
                  <option value="">Select Status</option>
                  <option value="Single">Single</option>
                  <option value="Married">Married</option>
                  <option value="Divorced">Divorced</option>
                  <option value="Widowed">Widowed</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Father's / Husband's Name *</label>
                <input
                  type="text"
                  value={formData.father_husband_name || ''}
                  onChange={(e) => updateField('father_husband_name', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 bg-white"
                  placeholder="e.g. Muhammad Tariq"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">NAME OF SPOUSE (IF APPLICABLE)</label>
                <input
                  type="text"
                  value={formData.spouse_name || ''}
                  onChange={(e) => updateField('spouse_name', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 bg-white"
                  placeholder="N/A or Spouse Name"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Spouse Contact Number</label>
                <input
                  type="text"
                  value={formData.spouse_contact || ''}
                  onChange={(e) => updateField('spouse_contact', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 bg-white font-mono"
                  placeholder="03001234567 or N/A"
                />
              </div>
            </div>

            {/* Address & Communication Rows */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">Permanent Address (as on CNIC) *</label>
                <textarea
                  rows={2}
                  value={formData.permanent_address || ''}
                  onChange={(e) => updateField('permanent_address', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 bg-white"
                  placeholder="House #, Street, Mohalla, Tehsil, District, City..."
                />
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Permanent Phone #</label>
                  <input
                    type="text"
                    value={formData.permanent_phone || ''}
                    onChange={(e) => updateField('permanent_phone', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 bg-white font-mono"
                    placeholder="e.g. 042-35123456"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">Current / Present Address *</label>
                <textarea
                  rows={2}
                  value={formData.current_address || ''}
                  onChange={(e) => updateField('current_address', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 bg-white"
                  placeholder="Current residence address..."
                />
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Mobile # *</label>
                    <input
                      type="text"
                      value={formData.mobile_number || application.mobile_number || ''}
                      onChange={(e) => updateField('mobile_number', e.target.value)}
                      disabled={readOnly}
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 bg-white font-mono"
                      placeholder="03001234567"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Personal Email</label>
                    <input
                      type="email"
                      value={formData.email || application.email || ''}
                      onChange={(e) => updateField('email', e.target.value)}
                      disabled={readOnly}
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 bg-white"
                      placeholder="user@example.com"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Housing Status Option (Page 2 Exact Match) */}
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
              <label className="block text-xs font-bold text-slate-800 mb-2">
                Do you: (Housing Status as per Call Courier Form)
              </label>
              <div className="flex flex-wrap items-center gap-6 text-xs text-slate-700">
                {['Own a house', 'Rent it', 'Live with relatives'].map((option) => (
                  <label key={option} className="flex items-center gap-2 cursor-pointer font-medium">
                    <input
                      type="radio"
                      name="housing_status"
                      value={option}
                      checked={formData.housing_status === option}
                      onChange={(e) => updateField('housing_status', e.target.value)}
                      disabled={readOnly}
                      className="text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                    />
                    <span>{option}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* DEPENDENT DETAILS Table (Page 2 Exact Match) */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                    DEPENDENT DETAILS
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Spouse, children or immediate dependents for medical coverage and official records.
                  </p>
                </div>
                {!readOnly && (
                  <button
                    type="button"
                    onClick={addDependentRow}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 rounded-md transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                    Add Dependent Row
                  </button>
                )}
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                      <th className="p-2.5 w-36">Relationship</th>
                      <th className="p-2.5">Name</th>
                      <th className="p-2.5 w-44">CNIC / B-Form #</th>
                      <th className="p-2.5 w-36">Marriage Date</th>
                      <th className="p-2.5 w-36">DOB</th>
                      {!readOnly && <th className="p-2.5 w-10 text-center">Action</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {(formData.dependents || []).map((dep: any, idx: number) => (
                      <tr key={`dep-${idx}`} className="hover:bg-slate-50/80">
                        <td className="p-2">
                          <input
                            type="text"
                            value={dep.relationship || ''}
                            onChange={(e) => updateDependent(idx, 'relationship', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-emerald-500 bg-white"
                            placeholder="e.g. Son/Daughter"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={dep.name || ''}
                            onChange={(e) => updateDependent(idx, 'name', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-emerald-500 bg-white"
                            placeholder="Full Name"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={dep.cnic || ''}
                            onChange={(e) => updateDependent(idx, 'cnic', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-emerald-500 bg-white font-mono"
                            placeholder="CNIC / B-Form"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="date"
                            value={dep.marriage_date || ''}
                            onChange={(e) => updateDependent(idx, 'marriage_date', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-emerald-500 bg-white"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="date"
                            value={dep.dob || ''}
                            onChange={(e) => updateDependent(idx, 'dob', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-emerald-500 bg-white"
                          />
                        </td>
                        {!readOnly && (
                          <td className="p-2 text-center">
                            <button
                              type="button"
                              onClick={() => removeDependentRow(idx)}
                              className="text-slate-400 hover:text-rose-600 p-1"
                              title="Delete row"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            STEP 2: HEALTH DETAILS (Document Page 3)
           ========================================================================= */}
        {currentStep === 2 && (
          <div className="space-y-6">
            <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wide">
                  <Heart className="w-4 h-4 text-rose-600" />
                  HEALTH DETAILS (Page 3 of 6)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Medical fitness declaration and examination records for corporate safety and insurance policies.
                </p>
              </div>
              <span className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded border border-slate-200">
                Call Courier Standard
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Blood Group *</label>
                <select
                  value={formData.blood_group || ''}
                  onChange={(e) => updateField('blood_group', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 bg-white font-bold"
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">When medically examined last?</label>
                <input
                  type="date"
                  value={formData.last_medical_exam_date || ''}
                  onChange={(e) => updateField('last_medical_exam_date', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Occasion</label>
                <input
                  type="text"
                  value={formData.last_medical_exam_occasion || ''}
                  onChange={(e) => updateField('last_medical_exam_occasion', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 bg-white"
                  placeholder="e.g. Annual, Pre-employment, Routine"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Result</label>
                <input
                  type="text"
                  value={formData.last_medical_exam_result || ''}
                  onChange={(e) => updateField('last_medical_exam_result', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 bg-white"
                  placeholder="e.g. Fit / Normal / Clear"
                />
              </div>
            </div>

            {/* Hospitalization / Disability Clause */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
              <label className="block text-xs font-bold text-slate-800">
                Have you had any illness requiring hospitalization? Or do you have any physical disability? *
              </label>
              <div className="flex items-center gap-6 text-xs font-medium text-slate-700">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="hospitalization_or_disability"
                    value="No"
                    checked={formData.hospitalization_or_disability === 'No'}
                    onChange={(e) => updateField('hospitalization_or_disability', e.target.value)}
                    disabled={readOnly}
                    className="text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                  />
                  <span>No (Completely Fit)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="hospitalization_or_disability"
                    value="Yes"
                    checked={formData.hospitalization_or_disability === 'Yes'}
                    onChange={(e) => updateField('hospitalization_or_disability', e.target.value)}
                    disabled={readOnly}
                    className="text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                  />
                  <span>Yes (Please provide details below)</span>
                </label>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  If yes, please share the details:
                </label>
                <textarea
                  rows={2}
                  value={formData.hospitalization_details || ''}
                  onChange={(e) => updateField('hospitalization_details', e.target.value)}
                  disabled={readOnly || formData.hospitalization_or_disability === 'No'}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 bg-white disabled:bg-slate-100"
                  placeholder="Details of surgery, chronic condition, or hospitalization..."
                />
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            STEP 3: ACADEMIC DETAILS & LANGUAGE PROFICIENCY (Document Page 3)
           ========================================================================= */}
        {currentStep === 3 && (
          <div className="space-y-6">
            <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wide">
                  <GraduationCap className="w-4 h-4 text-emerald-600" />
                  ACADEMIC DETAILS & LANGUAGE PROFICIENCY (Page 3 of 6)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Educational history, special courses, awards, and language proficiency matrix.
                </p>
              </div>
              <span className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded border border-slate-200">
                Call Courier Standard
              </span>
            </div>

            {/* Academic Details Table */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                1. Educational History
              </h4>
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                      <th className="p-2.5 w-64">Examination Passed</th>
                      <th className="p-2.5 w-24">Year</th>
                      <th className="p-2.5 w-32">Division / Grade</th>
                      <th className="p-2.5">Name of Institution</th>
                      <th className="p-2.5">Major Subjects</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {(formData.academic_records || []).map((acad: any, idx: number) => (
                      <tr key={`acad-${idx}`} className="hover:bg-slate-50/80">
                        <td className="p-2 font-medium text-slate-900">
                          {acad.exam_passed}
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={acad.year || ''}
                            onChange={(e) => updateAcademic(idx, 'year', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-emerald-500 bg-white font-mono"
                            placeholder="e.g. 2018"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={acad.division_grade || ''}
                            onChange={(e) => updateAcademic(idx, 'division_grade', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-emerald-500 bg-white"
                            placeholder="1st Div / 3.5 CGPA"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={acad.institution || ''}
                            onChange={(e) => updateAcademic(idx, 'institution', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-emerald-500 bg-white"
                            placeholder="School / College / University"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={acad.major_subjects || ''}
                            onChange={(e) => updateAcademic(idx, 'major_subjects', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-emerald-500 bg-white"
                            placeholder="Science / CS / Supply Chain"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Special Courses, Awards & Honors */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">Special Training or Courses</label>
                <textarea
                  rows={2}
                  value={formData.special_training_courses || ''}
                  onChange={(e) => updateField('special_training_courses', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 bg-white"
                  placeholder="Certificates, workshops, professional training..."
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">Any Honors, Awards or Scholarships Won</label>
                <input
                  type="text"
                  value={formData.honors_awards_scholarships || ''}
                  onChange={(e) => updateField('honors_awards_scholarships', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 bg-white"
                  placeholder="Merit scholarship, Employee of Month, distinction..."
                />
                <div className="pt-2">
                  <label className="block text-xs font-semibold text-slate-700">Any Foreign Degree or Distinction</label>
                  <input
                    type="text"
                    value={formData.foreign_degree_distinction || ''}
                    onChange={(e) => updateField('foreign_degree_distinction', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-emerald-500 bg-white"
                    placeholder="Foreign university certification or distinction..."
                  />
                </div>
              </div>
            </div>

            {/* LANGUAGE PROFICIENCY Table (Page 3 Exact Match) */}
            <div className="space-y-2 pt-3 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                  2. LANGUAGE PROFICIENCY (Indicate whether Slight / Moderate / Proficient)
                </h4>
                {!readOnly && (
                  <button
                    type="button"
                    onClick={addLanguageRow}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-md border border-slate-300"
                  >
                    <Plus className="w-3 h-3" />
                    Add Language
                  </button>
                )}
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                      <th className="p-2.5 w-48">LANGUAGES</th>
                      <th className="p-2.5">Spoken</th>
                      <th className="p-2.5">Read</th>
                      <th className="p-2.5">Written</th>
                      <th className="p-2.5">Overall Proficiency</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {(formData.language_proficiencies || []).map((lang: any, idx: number) => (
                      <tr key={`lang-${idx}`} className="hover:bg-slate-50/80">
                        <td className="p-2">
                          <input
                            type="text"
                            value={lang.language || ''}
                            onChange={(e) => updateLanguage(idx, 'language', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-emerald-500 bg-white font-medium"
                            placeholder="Language Name"
                          />
                        </td>
                        {['spoken', 'read', 'written', 'proficiency'].map((skill) => (
                          <td key={skill} className="p-2">
                            <select
                              value={lang[skill] || 'Proficient'}
                              onChange={(e) => updateLanguage(idx, skill, e.target.value)}
                              disabled={readOnly}
                              className="w-full px-2 py-1 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-emerald-500 bg-white"
                            >
                              <option value="Slight">Slight</option>
                              <option value="Moderate">Moderate</option>
                              <option value="Proficient">Proficient</option>
                            </select>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            STEP 4: EMPLOYMENT DETAILS & LAST PAY PACKAGE (Document Page 4)
           ========================================================================= */}
        {currentStep === 4 && (
          <div className="space-y-6">
            <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wide">
                  <Briefcase className="w-4 h-4 text-emerald-600" />
                  EMPLOYMENT DETAILS & LAST PAY PACKAGE (Page 4 of 6)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Employment record in descending order, monthly salary breakup, benefits, and present job posting.
                </p>
              </div>
              <span className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded border border-slate-200">
                Call Courier Standard
              </span>
            </div>

            {/* Employment Record Table */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                  1. Employment Record (In Chronological / Descending Order)
                </h4>
                {!readOnly && (
                  <button
                    type="button"
                    onClick={addEmploymentRow}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 rounded-md"
                  >
                    <Plus className="w-3 h-3" />
                    Add Company Record
                  </button>
                )}
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                      <th className="p-2.5 w-44">Dates (From - To)</th>
                      <th className="p-2.5">Employer's Name & Address</th>
                      <th className="p-2.5 w-40">Position(s) Held</th>
                      <th className="p-2.5 w-32">Gross Salary (Start/Last)</th>
                      <th className="p-2.5 w-40">Reasons for Leaving</th>
                      {!readOnly && <th className="p-2.5 w-10 text-center">Action</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {(formData.employment_records || []).map((emp: any, idx: number) => (
                      <tr key={`emp-${idx}`} className="hover:bg-slate-50/80">
                        <td className="p-2 space-y-1">
                          <input
                            type="text"
                            value={emp.from_date || ''}
                            onChange={(e) => updateEmploymentRecord(idx, 'from_date', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-[11px] border border-slate-300 rounded focus:ring-1 focus:ring-emerald-500 bg-white"
                            placeholder="From (e.g. Jan 2021)"
                          />
                          <input
                            type="text"
                            value={emp.to_date || ''}
                            onChange={(e) => updateEmploymentRecord(idx, 'to_date', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-[11px] border border-slate-300 rounded focus:ring-1 focus:ring-emerald-500 bg-white"
                            placeholder="To (e.g. Present)"
                          />
                        </td>
                        <td className="p-2">
                          <textarea
                            rows={2}
                            value={emp.employer_name_address || ''}
                            onChange={(e) => updateEmploymentRecord(idx, 'employer_name_address', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-emerald-500 bg-white"
                            placeholder="Company Name, City, Address..."
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={emp.position_held || ''}
                            onChange={(e) => updateEmploymentRecord(idx, 'position_held', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-emerald-500 bg-white"
                            placeholder="e.g. Assistant Manager"
                          />
                        </td>
                        <td className="p-2 space-y-1">
                          <input
                            type="text"
                            value={emp.gross_salary_start || ''}
                            onChange={(e) => updateEmploymentRecord(idx, 'gross_salary_start', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-[11px] border border-slate-300 rounded focus:ring-1 focus:ring-emerald-500 bg-white font-mono"
                            placeholder="Start: PKR 60k"
                          />
                          <input
                            type="text"
                            value={emp.gross_salary_last || ''}
                            onChange={(e) => updateEmploymentRecord(idx, 'gross_salary_last', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-[11px] border border-slate-300 rounded focus:ring-1 focus:ring-emerald-500 bg-white font-mono"
                            placeholder="Last: PKR 95k"
                          />
                        </td>
                        <td className="p-2">
                          <textarea
                            rows={2}
                            value={emp.reason_for_leaving || ''}
                            onChange={(e) => updateEmploymentRecord(idx, 'reason_for_leaving', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-emerald-500 bg-white"
                            placeholder="Career Growth / Relocation"
                          />
                        </td>
                        {!readOnly && (
                          <td className="p-2 text-center">
                            <button
                              type="button"
                              onClick={() => removeEmploymentRow(idx)}
                              className="text-slate-400 hover:text-rose-600 p-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* LAST PAY PACKAGE DETAILS (Page 4 Exact Breakup Box) */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                  2. LAST PAY PACKAGE DETAILS (Please Give Breakup of Present/Last Pay Drawn Monthly)
                </h4>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-700">Total Gross (PKR):</span>
                  <input
                    type="text"
                    value={formData.last_pay_total || ''}
                    onChange={(e) => updateField('last_pay_total', e.target.value)}
                    disabled={readOnly}
                    className="w-28 px-2 py-1 text-xs border border-emerald-500 rounded bg-white font-mono font-bold text-emerald-700 text-right"
                    placeholder="Total"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-2.5 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Basic</label>
                  <input
                    type="number"
                    value={formData.last_pay_basic || ''}
                    onChange={(e) => updateField('last_pay_basic', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-mono"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Utilities Allow.</label>
                  <input
                    type="number"
                    value={formData.last_pay_utilities || ''}
                    onChange={(e) => updateField('last_pay_utilities', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-mono"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Transport</label>
                  <input
                    type="number"
                    value={formData.last_pay_transport || ''}
                    onChange={(e) => updateField('last_pay_transport', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-mono"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">House Rent</label>
                  <input
                    type="number"
                    value={formData.last_pay_house_rent || ''}
                    onChange={(e) => updateField('last_pay_house_rent', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-mono"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Entertainment</label>
                  <input
                    type="number"
                    value={formData.last_pay_entertainment || ''}
                    onChange={(e) => updateField('last_pay_entertainment', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-mono"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Bonus</label>
                  <input
                    type="number"
                    value={formData.last_pay_bonus || ''}
                    onChange={(e) => updateField('last_pay_bonus', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-mono"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Provident Fund</label>
                  <input
                    type="number"
                    value={formData.last_pay_provident_fund || ''}
                    onChange={(e) => updateField('last_pay_provident_fund', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-mono"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Others (PKR)</label>
                  <input
                    type="number"
                    value={formData.last_pay_others_amount || ''}
                    onChange={(e) => updateField('last_pay_others_amount', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-mono"
                    placeholder="0"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  List here details of any other benefits offered by your present/last employer and their approximate monthly value:
                </label>
                <textarea
                  rows={2}
                  value={formData.other_benefits_details || ''}
                  onChange={(e) => updateField('other_benefits_details', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  placeholder="Medical OPD/IPD, Company Car / Fuel, Gratuity, Performance incentives..."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                <div className="p-3 bg-white border border-slate-200 rounded-lg">
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">
                    Any Incentive, Reward or any other allowance received?
                  </label>
                  <div className="flex items-center gap-4 text-xs font-medium text-slate-700 mb-2">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="incentives_rewards_received"
                        value="No"
                        checked={formData.incentives_rewards_received === 'No'}
                        onChange={(e) => updateField('incentives_rewards_received', e.target.value)}
                        disabled={readOnly}
                      />
                      <span>No</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="incentives_rewards_received"
                        value="Yes"
                        checked={formData.incentives_rewards_received === 'Yes'}
                        onChange={(e) => updateField('incentives_rewards_received', e.target.value)}
                        disabled={readOnly}
                      />
                      <span>Yes</span>
                    </label>
                  </div>
                  <input
                    type="text"
                    value={formData.incentives_rewards_details || ''}
                    onChange={(e) => updateField('incentives_rewards_details', e.target.value)}
                    disabled={readOnly || formData.incentives_rewards_received === 'No'}
                    className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white disabled:bg-slate-100"
                    placeholder="If yes, please share details"
                  />
                </div>

                <div className="p-3 bg-white border border-slate-200 rounded-lg">
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">
                    Are you under any service bond with your present employer?
                  </label>
                  <div className="flex items-center gap-4 text-xs font-medium text-slate-700">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="under_service_bond"
                        value="No"
                        checked={formData.under_service_bond === 'No'}
                        onChange={(e) => updateField('under_service_bond', e.target.value)}
                        disabled={readOnly}
                      />
                      <span>No</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="under_service_bond"
                        value="Yes"
                        checked={formData.under_service_bond === 'Yes'}
                        onChange={(e) => updateField('under_service_bond', e.target.value)}
                        disabled={readOnly}
                      />
                      <span>Yes</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* PRESENT JOB INFORMATION (Page 4 Exact Match) */}
            <div className="p-4 bg-slate-900 text-white rounded-xl space-y-3">
              <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wide">
                3. PRESENT JOB INFORMATION (Call Courier PostEx Designation & Facility)
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] text-slate-300 mb-1">Position Applied for</label>
                  <input
                    type="text"
                    value={formData.present_job_position || application.position || ''}
                    onChange={(e) => updateField('present_job_position', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-800 border border-slate-700 rounded text-white font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-300 mb-1">Employee ID (if applicable)</label>
                  <input
                    type="text"
                    value={formData.present_job_emp_id || application.application_id || ''}
                    onChange={(e) => updateField('present_job_emp_id', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-800 border border-slate-700 rounded text-emerald-400 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-300 mb-1">Date of Joining</label>
                  <input
                    type="date"
                    value={formData.present_job_joining_date || application.expected_joining_date || ''}
                    onChange={(e) => updateField('present_job_joining_date', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-800 border border-slate-700 rounded text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-300 mb-1">Salary (Gross PKR)</label>
                  <input
                    type="text"
                    value={formData.present_job_salary || ''}
                    onChange={(e) => updateField('present_job_salary', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-800 border border-slate-700 rounded text-white font-mono font-bold"
                    placeholder="e.g. 120,000"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-300 mb-1">Work Location</label>
                  <input
                    type="text"
                    value={formData.present_job_work_location || application.branch_name || application.branch || ''}
                    onChange={(e) => updateField('present_job_work_location', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-800 border border-slate-700 rounded text-white font-bold"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            STEP 5: MOBILITY, EMERGENCY & REFERENCES (Document Page 5)
           ========================================================================= */}
        {currentStep === 5 && (
          <div className="space-y-6">
            <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wide">
                  <Compass className="w-4 h-4 text-emerald-600" />
                  MOBILITY, EMERGENCY CONTACT & REFERENCES (Page 5 of 6)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Mobility verification, emergency contact person, professional & personal references, and pursuits.
                </p>
              </div>
              <span className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded border border-slate-200">
                Call Courier Standard
              </span>
            </div>

            {/* Mobility 4 Toggle Boxes (Page 5 Exact Format) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { key: 'prepared_work_anywhere', label: 'Are you prepared to work Anywhere in Pakistan?' },
                { key: 'prepared_extensive_travel', label: 'Are you prepared for Extensive travel?' },
                { key: 'have_own_transport', label: 'Do you have your Own transport?' },
                { key: 'have_driving_license', label: 'Do you have a Driving License?' },
              ].map((q) => (
                <div key={q.key} className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg flex flex-col justify-between">
                  <span className="text-xs font-bold text-slate-800 mb-2">{q.label}</span>
                  <div className="flex items-center gap-4 text-xs font-semibold text-slate-700 pt-1 border-t border-slate-200">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name={q.key}
                        value="Yes"
                        checked={formData[q.key] === 'Yes'}
                        onChange={(e) => updateField(q.key, e.target.value)}
                        disabled={readOnly}
                        className="text-emerald-600 focus:ring-emerald-500"
                      />
                      <span>Yes</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name={q.key}
                        value="No"
                        checked={formData[q.key] === 'No'}
                        onChange={(e) => updateField(q.key, e.target.value)}
                        disabled={readOnly}
                        className="text-emerald-600 focus:ring-emerald-500"
                      />
                      <span>No</span>
                    </label>
                  </div>
                </div>
              ))}
            </div>

            {/* EMERGENCY CONTACT DETAILS (Page 5 Exact Match) */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide flex items-center gap-2">
                <PhoneCall className="w-3.5 h-3.5 text-red-600" />
                EMERGENCY CONTACT DETAILS
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    value={formData.emergency_full_name || ''}
                    onChange={(e) => updateField('emergency_full_name', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    placeholder="Contact Name"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Relationship *</label>
                  <input
                    type="text"
                    value={formData.emergency_relationship || ''}
                    onChange={(e) => updateField('emergency_relationship', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    placeholder="Father / Brother / Spouse"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Number *</label>
                  <input
                    type="text"
                    value={formData.emergency_contact_number || ''}
                    onChange={(e) => updateField('emergency_contact_number', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white font-mono font-bold"
                    placeholder="03001234567"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                  <input
                    type="text"
                    value={formData.emergency_city || ''}
                    onChange={(e) => updateField('emergency_city', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    placeholder="e.g. Lahore"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
                  <input
                    type="text"
                    value={formData.emergency_address || ''}
                    onChange={(e) => updateField('emergency_address', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    placeholder="House, Street, City"
                  />
                </div>
              </div>
            </div>

            {/* REFERENCES Table (Page 5 Exact Format: Personal 1, Personal 2, Business 1, Business 2) */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                REFERENCES (Please give names of acquaintances that have some years of knowledge of you)
              </h4>
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                      <th className="p-2.5 w-36">Reference Type</th>
                      <th className="p-2.5 w-48">Name</th>
                      <th className="p-2.5 w-44">Position / Designation</th>
                      <th className="p-2.5">Address</th>
                      <th className="p-2.5 w-40">Contact No.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {(formData.references || []).map((ref: any, idx: number) => (
                      <tr key={`ref-${idx}`} className="hover:bg-slate-50/80">
                        <td className="p-2 font-bold text-slate-800">
                          {ref.type}
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={ref.name || ''}
                            onChange={(e) => updateReference(idx, 'name', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-medium"
                            placeholder="Full Name"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={ref.position || ''}
                            onChange={(e) => updateReference(idx, 'position', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                            placeholder="e.g. Senior Manager / Business Owner"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={ref.address || ''}
                            onChange={(e) => updateReference(idx, 'address', e.target.value)}
                            disabled={readOnly}
                            className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                            placeholder="Address, City"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={ref.contact_no || ''}
                            onChange={(e) => updateReference(idx, 'contact_no', e.target.value)}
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

            {/* Relative/Friend working & Interests/Pursuits (Page 5 Exact Match) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                <label className="block text-xs font-bold text-slate-800">
                  Whether any relative or friend working in this organization?
                </label>
                <div className="flex items-center gap-4 text-xs font-semibold text-slate-700">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="relative_friend_working"
                      value="No"
                      checked={formData.relative_friend_working === 'No'}
                      onChange={(e) => updateField('relative_friend_working', e.target.value)}
                      disabled={readOnly}
                    />
                    <span>No</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="relative_friend_working"
                      value="Yes"
                      checked={formData.relative_friend_working === 'Yes'}
                      onChange={(e) => updateField('relative_friend_working', e.target.value)}
                      disabled={readOnly}
                    />
                    <span>Yes</span>
                  </label>
                </div>
                <input
                  type="text"
                  value={formData.relative_friend_details || ''}
                  onChange={(e) => updateField('relative_friend_details', e.target.value)}
                  disabled={readOnly || formData.relative_friend_working === 'No'}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white disabled:bg-slate-100"
                  placeholder="If yes, specify name, designation and branch"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-800">
                  INTERESTS AND PURSUITS
                </label>
                <textarea
                  rows={3}
                  value={formData.interests_pursuits_membership || ''}
                  onChange={(e) => updateField('interests_pursuits_membership', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  placeholder="Membership of Professional, Social, Cultural Organization and Clubs..."
                />
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            STEP 6: CAREER CHOICE & SOLEMN DECLARATION (Document Page 6)
           ========================================================================= */}
        {currentStep === 6 && (
          <div className="space-y-6">
            <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wide">
                  <Award className="w-4 h-4 text-emerald-600" />
                  CAREER CHOICE & SOLEMN DECLARATION (Page 6 of 6)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Statement of motivation, role suitability, and legally binding solemn declaration of truthfulness.
                </p>
              </div>
              <span className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded border border-slate-200">
                Call Courier Standard
              </span>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Reasons for selecting this organization:
                </label>
                <textarea
                  rows={3}
                  value={formData.reasons_selecting_organization || ''}
                  onChange={(e) => updateField('reasons_selecting_organization', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-1 focus:ring-emerald-500"
                  placeholder="Why do you wish to join Call Courier / PostEx Logistics..."
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Why do you consider yourself suitable for the position applied?
                </label>
                <textarea
                  rows={3}
                  value={formData.why_suitable_for_position || ''}
                  onChange={(e) => updateField('why_suitable_for_position', e.target.value)}
                  disabled={readOnly}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-1 focus:ring-emerald-500"
                  placeholder="Relevant skills, track record, leadership or operational capabilities..."
                />
              </div>
            </div>

            {/* Solemn Declaration Box (Page 6 Exact Legal Verbiage) */}
            <div className="p-5 bg-emerald-50/60 border-2 border-emerald-600/30 rounded-xl space-y-4">
              <div className="flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                    SOLEMN DECLARATION OF APPLICANT
                  </h4>
                  <p className="text-xs text-slate-800 font-serif leading-relaxed mt-1 italic">
                    "I solemnly declare that the facts stated in this application are true. I understand that my misrepresentation or suppression of material information will render me liable to be dismissed by the company."
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2 border-t border-emerald-200">
                <input
                  type="checkbox"
                  id="declaration_checkbox"
                  checked={formData.declaration_accepted}
                  onChange={(e) => updateField('declaration_accepted', e.target.checked)}
                  disabled={readOnly}
                  className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 cursor-pointer"
                />
                <label htmlFor="declaration_checkbox" className="text-xs font-bold text-slate-900 cursor-pointer">
                  I hereby confirm and execute this Solemn Declaration under full legal responsibility.
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Place *</label>
                  <input
                    type="text"
                    value={formData.declaration_place || 'Lahore'}
                    onChange={(e) => updateField('declaration_place', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded bg-white font-medium"
                    placeholder="e.g. Lahore, Karachi, Islamabad"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Date *</label>
                  <input
                    type="date"
                    value={formData.declaration_date || new Date().toISOString().split('T')[0]}
                    onChange={(e) => updateField('declaration_date', e.target.value)}
                    disabled={readOnly}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded bg-white font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Official Use Preview Notice */}
            <div className="p-3 bg-slate-100 border border-slate-200 rounded-lg flex items-center justify-between text-xs text-slate-600">
              <span className="font-semibold uppercase tracking-wider text-[11px]">
                (FOR OFFICIAL USE ONLY)
              </span>
              <div className="flex gap-8 text-[11px] font-mono">
                <span>HOD Signature: [Pending Approval]</span>
                <span>HR Signature: [Pending Verification]</span>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            STEP 7: REQUIRED DOCUMENTS UPLOADER
           ========================================================================= */}
        {currentStep === 7 && (
          <div className="space-y-6">
            <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wide">
                  <FileCheck className="w-4 h-4 text-emerald-600" />
                  MANDATORY RECORD ATTACHMENTS (Page 1 Checklist)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Attach recent photographs, CNIC copies, and verified educational/employment credentials.
                </p>
              </div>
              <span className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded border border-slate-200">
                Record Checklist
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
            STEP 8: BIOMETRIC VERIFICATION & SIGNATURE
           ========================================================================= */}
        {currentStep === 8 && (
          <div className="space-y-6">
            <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wide">
                  <Fingerprint className="w-4 h-4 text-emerald-600" />
                  BIOMETRICS & APPLICANT DIGITAL SIGNATURE
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Candidate digital signing, thumb impression capture, and facial verification.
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
                  <PenTool className="w-3.5 h-3.5 text-emerald-600" />
                  Candidate Digital Signature *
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
                  <Fingerprint className="w-3.5 h-3.5 text-emerald-600" />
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
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                Facial Photo & Liveness Capture (4x Passport Photo Requirement)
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
                  <Send className="w-4 h-4 text-emerald-600" />
                  COMPLETE DOSSIER REVIEW & SUBMISSION
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Verify all 6 pages of the Call Courier Application for Employment before final submission for Branch Manager verification.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setViewPaperMode(!viewPaperMode)}
                  className="px-3 py-1 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors flex items-center gap-1.5"
                >
                  <Eye className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{viewPaperMode ? 'Interactive View' : 'Official Document Paper Mode'}</span>
                </button>
              </div>
            </div>

            {/* Summary Review Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <h4 className="font-bold text-slate-900 uppercase border-b border-slate-200 pb-1">
                  1. Candidate Profile
                </h4>
                <p><strong>Name:</strong> {formData.full_name || application.employee_name}</p>
                <p><strong>Father/Spouse:</strong> {formData.father_husband_name || '—'}</p>
                <p><strong>CNIC:</strong> {formData.cnic || application.cnic}</p>
                <p><strong>DOB:</strong> {formData.dob || '—'} ({formData.gender || '—'})</p>
                <p><strong>Housing:</strong> {formData.housing_status}</p>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <h4 className="font-bold text-slate-900 uppercase border-b border-slate-200 pb-1">
                  2. Posting & Health
                </h4>
                <p><strong>Position:</strong> {formData.present_job_position || application.position}</p>
                <p><strong>Branch:</strong> {formData.present_job_work_location || application.branch_name}</p>
                <p><strong>Blood Group:</strong> {formData.blood_group || '—'}</p>
                <p><strong>Last Exam:</strong> {formData.last_medical_exam_result || 'Fit'}</p>
                <p><strong>Total Pay Draw:</strong> PKR {formData.last_pay_total || '0'}</p>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <h4 className="font-bold text-slate-900 uppercase border-b border-slate-200 pb-1">
                  3. Verification Status
                </h4>
                <p><strong>Declaration:</strong> {formData.declaration_accepted ? '✓ Confirmed' : '❌ Pending'}</p>
                <p><strong>Signature:</strong> {signature ? '✓ Provided' : '❌ Missing'}</p>
                <p><strong>Thumb Impression:</strong> {thumb ? '✓ Captured' : '❌ Missing'}</p>
                <p><strong>Attached Documents:</strong> {(application.documents || []).length} uploaded</p>
              </div>
            </div>

            {/* Submission CTA Box */}
            {!readOnly && (
              <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-xl flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-emerald-900">
                    Ready to Submit Application?
                  </h4>
                  <p className="text-xs text-emerald-700">
                    Once submitted, your dossier will be routed directly to your Branch Manager ({application.branch_name}) for identity and field verification.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleFinalSubmit}
                  disabled={isSubmitting}
                  className="px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold shadow-md hover:shadow-lg transition-all flex items-center gap-2 cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                  <span>{isSubmitting ? 'Submitting...' : 'Submit Application for BM Review'}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Wizard Footer Navigation Controls */}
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
                className="px-5 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-xs"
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
                  className="px-6 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-md"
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
