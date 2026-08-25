// Domain Models & Types for POSTEX Enterprise HR & Digital Onboarding

export type UserRole = 'admin' | 'hr' | 'bm' | 'employee';

export type AccountStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'LOCKED' | 'PENDING_ACTIVATION';

export interface User {
  id: string;
  name: string;
  full_name?: string;
  email: string;
  username: string;
  login_id?: string;
  role: UserRole;
  employee_id: string;
  department_id?: string;
  department_name?: string;
  department?: string;
  designation_id?: string;
  designation?: string;
  cnic?: string;
  mobile?: string;
  phone?: string;
  profile_photo?: string;
  avatar?: string;
  zone_id?: string;
  zone_name?: string;
  zone_code?: string;
  assigned_branch_ids?: string[];
  assigned_branches?: any[];
  assigned_branch_id?: string;
  status?: AccountStatus;
  active: boolean;
  permissions?: string[];
  two_factor_enabled?: boolean;
  password_reset_required?: boolean;
  last_login?: string;
  created_date?: string;
  updated_date?: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  description?: string;
  active: boolean;
  designation_count?: number;
  active_designation_count?: number;
  designations?: Designation[];
  created_date?: string;
  updated_date?: string;
}

export interface Designation {
  id: string;
  name: string;
  department_id: string;
  department_name?: string;
  department_code?: string;
  department_active?: boolean;
  description?: string;
  active: boolean;
  created_date?: string;
  updated_date?: string;
}

export interface Zone {
  id: string;
  name: string;
  code: string;
  description: string;
  active: boolean;
  branch_count?: number;
  active_branch_count?: number;
  branches?: Branch[];
  created_date?: string;
  updated_date?: string;
}

export interface Branch {
  id: string;
  name: string;
  code: string;
  zone_id: string;
  zone_name?: string;
  zone_code?: string;
  address: string;
  city?: string;
  contact_number?: string;
  active: boolean;
  created_date?: string;
  updated_date?: string;
}

export interface OrganizationSettings {
  id: string;
  company_name: string;
  headquarters_address?: string;
  contact_email?: string;
  support_phone?: string;
  allow_branch_creation?: boolean;
  maintenance_mode?: boolean;
  logo?: string;
  email?: string;
  phone?: string;
  address?: string;
  website?: string;
  updated_date: string;
  updated_by?: string;
  updated_by_name?: string;
}

export type AuditAction =
  | 'ZONE_CREATED'
  | 'ZONE_UPDATED'
  | 'ZONE_ACTIVATED'
  | 'ZONE_DEACTIVATED'
  | 'BRANCH_CREATED'
  | 'BRANCH_UPDATED'
  | 'BRANCH_ACTIVATED'
  | 'BRANCH_DEACTIVATED'
  | 'DEPARTMENT_CREATED'
  | 'DEPARTMENT_UPDATED'
  | 'DEPARTMENT_ACTIVATED'
  | 'DEPARTMENT_DEACTIVATED'
  | 'DESIGNATION_CREATED'
  | 'DESIGNATION_UPDATED'
  | 'DESIGNATION_ACTIVATED'
  | 'DESIGNATION_DEACTIVATED'
  | 'ORGANIZATION_SETTINGS_UPDATED'
  | 'USER_CREATED'
  | 'ADMIN_REGISTER'
  | 'USER_UPDATED'
  | 'USER_ACTIVATED'
  | 'USER_DEACTIVATED'
  | 'USER_PASSWORD_RESET'
  | 'LOGIN_ATTEMPT'
  | 'USER_LOGIN'
  | 'USER_LOGOUT'
  | 'ADMIN_LOGIN'
  | 'HR_LOGIN'
  | 'BM_LOGIN'
  | 'ADMIN_LOGOUT'
  | 'HR_LOGOUT'
  | 'BM_LOGOUT'
  | 'ROLE_ASSIGNED'
  | 'ZONE_ASSIGNED'
  | 'BRANCH_ASSIGNED'
  | 'PASSWORD_RESET'
  | 'PASSWORD_CHANGE'
  | 'PASSWORD_CHANGED'
  | 'PASSWORD_RESET_REQUEST'
  | 'PROFILE_UPDATED'
  | 'JOINER_CREATED'
  | 'APPLICATION_DRAFT_SAVED'
  | 'APPLICATION_SUBMITTED'
  | 'DOCUMENT_UPLOADED'
  | 'OTP_REQUESTED'
  | 'OTP_VERIFIED'
  | 'BM_REVIEW_STARTED'
  | 'BM_APPROVAL'
  | 'BM_CORRECTION_REQUESTED'
  | 'BM_REJECTED'
  | 'BM_FIELD_EDIT'
  | 'HR_REVIEW_STARTED'
  | 'HR_APPROVAL'
  | 'HR_CORRECTION_REQUESTED'
  | 'HR_REJECTED'
  | 'HR_FIELD_EDIT'
  | 'EMPLOYEE_RESUBMITTED'
  | 'DOCUMENT_VERIFIED'
  | 'DOCUMENT_REJECTED'
  | 'DOCUMENT_REUPLOAD_REQUESTED'
  | 'DOCUMENT_STATUS_UPDATED'
  | 'NOTIFICATION_SENT'
  | 'PDF_GENERATED'
  | 'BIOMETRIC_CAPTURED'
  | 'BIOMETRIC_VERIFIED'
  | 'ONBOARDING_COMPLETED'
  | 'DIGITAL_RECORD_CREATED'
  | 'REPORTS_EXPORTED'
  | 'JOINING_ID_GENERATED';

export interface AuditLog {
  id: string;
  user_id: string;
  user_name: string;
  username?: string;
  user_role: string;
  role?: string;
  action: AuditAction;
  details: any;
  old_value?: any;
  new_value?: any;
  entity_type: 'ZONE' | 'BRANCH' | 'ORGANIZATION_SETTINGS' | 'USER' | 'SESSION' | 'APPLICATION' | 'DOCUMENT' | 'DIGITAL_RECORD' | 'REPORT' | 'DEPARTMENT' | 'DESIGNATION';
  entity_id: string;
  created_date: string;
  timestamp?: string;
}

export interface LoginHistoryItem {
  id: string;
  timestamp: string;
  ip: string;
  userAgent: string;
  status: 'SUCCESS' | 'FAILED';
  identifier: string;
}

export interface DashboardKPIs {
  total_zones: number;
  active_zones: number;
  total_branches: number;
  active_branches: number;
  inactive_branches: number;
}

export interface ZoneSummaryItem {
  zone_id: string;
  zone_name: string;
  zone_code: string;
  active: boolean;
  total_branches: number;
  active_branches: number;
}

export interface CreateUserInput {
  full_name: string;
  employee_id: string;
  department_id?: string;
  department?: string;
  designation_id?: string;
  designation: string;
  cnic?: string;
  mobile?: string;
  email: string;
  username: string;
  password?: string;
  role: 'hr' | 'bm';
  zone_id: string;
  assigned_branch_ids: string[];
  active?: boolean;
}

export interface UpdateUserInput {
  full_name?: string;
  employee_id?: string;
  department_id?: string;
  department?: string;
  designation_id?: string;
  designation?: string;
  cnic?: string;
  mobile?: string;
  email?: string;
  username?: string;
  zone_id?: string;
  assigned_branch_ids?: string[];
  active?: boolean;
}

export interface HrDashboardData {
  hr_user: User;
  zone: Zone | null;
  assigned_branches: Branch[];
  active_branches_count: number;
  total_assigned_branches: number;
  stats: HrDashboardStats;
  recent_joiners: OnboardingApplication[];
  recent_activity: AuditLog[];
}

export interface HrDashboardStats {
  total?: number;
  total_joiners: number;
  draft: number;
  in_progress: number;
  submitted: number;
  bm_review: number;
  bm_approved?: number;
  returned_to_employee?: number;
  correction_required: number;
  hr_review: number;
  hr_approved?: number;
  completed: number;
  rejected: number;
}

export type HrStats = HrDashboardStats;

export interface BmDashboardStats {
  total: number;
  awaiting_review: number;
  approved: number;
  correction_required: number;
  rejected: number;
  completed: number;
}

export type BmStats = BmDashboardStats;

export interface BmDashboardData {
  bm_user: User;
  zone: Zone | null;
  assigned_branch: Branch | null;
  stats: BmDashboardStats;
  branch_stats: {
    active_staff: number;
    pending_onboarding: number;
    document_approvals: number;
    operational_status: 'OPERATIONAL' | 'INACTIVE';
  };
  recent_applications: OnboardingApplication[];
  recent_activity: AuditLog[];
}

export type EmploymentType = 'Executive' | 'Non-Executive';

export type ApplicationStatus =
  | 'draft'
  | 'in_progress'
  | 'submitted'
  | 'bm_review'
  | 'bm_approved'
  | 'bm_rejected'
  | 'returned_to_employee'
  | 'correction_required'
  | 'hr_review'
  | 'hr_approved'
  | 'hr_rejected'
  | 'onboarding_completed'
  | 'completed'
  | 'rejected';

export type DocumentStatus =
  | 'pending'
  | 'uploaded'
  | 'verified'
  | 'rejected'
  | 'reupload_required';

export interface DocumentEntity {
  id: string;
  application_id: string;
  document_type: string;
  document_label: string;
  file_url: string;
  file_name?: string;
  file_size?: number;
  file_type?: string;
  status: DocumentStatus;
  verified_by?: string;
  verified_by_name?: string;
  verified_date?: string;
  comments?: string;
  uploaded_date?: string;
}

export interface CorrectionHistoryItem {
  id: string;
  section: string;
  field?: string;
  reason: string;
  comment: string;
  requested_by_id: string;
  requested_by_name: string;
  requested_by_role: 'bm' | 'hr' | 'admin';
  requested_date: string;
  status: 'pending' | 'resolved';
  resolved_date?: string;
}

export interface BmDecision {
  approved: boolean;
  bm_id: string;
  bm_name: string;
  bm_comment?: string;
  bm_signature?: string;
  review_date: string;
}

export interface HrDecision {
  approved: boolean;
  hr_id: string;
  hr_name: string;
  hr_comment?: string;
  review_date: string;
}

export interface BiometricFingerprint {
  captured: boolean;
  finger_type: 'RIGHT_THUMB' | 'LEFT_THUMB' | 'RIGHT_INDEX' | 'LEFT_INDEX';
  image_data?: string;
  minutiae_count?: number;
  quality_score?: number; // 0 - 100
  nfiq_score?: number; // 1 - 5 (NFIQ level)
  template_hash?: string;
  captured_at?: string;
  device_source?: string;
}

export interface BiometricFacialRecognition {
  captured: boolean;
  photo_data?: string;
  liveness_verified?: boolean;
  confidence_score?: number; // 0 - 100
  face_landmarks_detected?: number;
  lighting_quality?: 'OPTIMAL' | 'ACCEPTABLE' | 'POOR';
  template_hash?: string;
  captured_at?: string;
  device_source?: string;
}

export interface BiometricSecurityVerification {
  verified_status: 'VERIFIED' | 'PENDING' | 'MANUAL_REVIEW';
  encryption_algorithm: 'AES-256-GCM' | 'SHA-256-DIGEST';
  iso_standard_compliance: string;
  capture_timestamp: string;
  device_signature?: string;
  ip_address?: string;
}

export interface BiometricRecord {
  fingerprint?: BiometricFingerprint;
  facial_recognition?: BiometricFacialRecognition;
  security_verification?: BiometricSecurityVerification;
  last_updated?: string;
}

export interface OnboardingApplication {
  id: string;
  application_id: string; // The unique Joining ID e.g. "POSTEX-JOIN-2026-001293"
  employee_name: string;
  cnic: string;
  mobile_number: string;
  email: string;
  position: string;
  department: string;
  branch_id: string;
  branch?: string;
  branch_name?: string;
  zone_id: string;
  zone?: string;
  zone_name?: string;
  employment_type: EmploymentType;
  expected_joining_date: string;
  status: ApplicationStatus;
  form_data: Record<string, any>;
  form_progress: number;
  documents: DocumentEntity[];
  employee_signature?: string;
  thumb_impression?: string;
  facial_photo?: string;
  biometric_data?: BiometricRecord;
  submitted_date?: string;
  created_by_hr_id: string;
  created_by_hr_name: string;
  created_date: string;
  updated_date: string;
  // Phase 4 & 5 workflow additions
  bm_decision?: BmDecision;
  hr_decision?: HrDecision;
  correction_history?: CorrectionHistoryItem[];
  rejection_reason?: string;
  rejection_comment?: string;
  digital_record_id?: string;
  finalized_date?: string;
}

export interface DigitalEmployeeRecord {
  id: string;
  joining_id: string; // "POSTEX-JOIN-2026-001293" - NO Employee Code during onboarding
  employee_name: string;
  cnic: string;
  mobile: string;
  email: string;
  position: string;
  department: string;
  branch: string;
  branch_id: string;
  zone: string;
  zone_id: string;
  employment_type: EmploymentType;
  joining_date: string;
  status: 'onboarding_completed';
  final_documents: DocumentEntity[];
  biometric_data?: BiometricRecord;
  approval_details: {
    bm_approver_id?: string;
    bm_approver_name?: string;
    bm_approval_date?: string;
    bm_comment?: string;
    hr_approver_id: string;
    hr_approver_name: string;
    hr_approval_date: string;
    hr_comment?: string;
  };
  audit_reference: string;
  pdf_generated: boolean;
  pdf_url?: string;
  created_date: string;
}

export interface ReportMetrics {
  total_joiners: number;
  completed: number;
  pending_bm_review: number;
  pending_hr_review: number;
  correction_cases: number;
  rejected: number;
  pending_documents: number;
  rejected_documents: number;
  verified_documents: number;
  by_zone: { zone_id: string; zone_name: string; count: number; completed: number }[];
  by_branch: { branch_id: string; branch_name: string; zone_name: string; count: number; completed: number }[];
  by_employment_type: { type: string; count: number }[];
  date_wise: { date: string; count: number }[];
  recent_completions: DigitalEmployeeRecord[];
}

export interface ReportFilter {
  start_date?: string;
  end_date?: string;
  zone_id?: string;
  branch_id?: string;
  status?: string;
  employment_type?: string;
}

export interface AppNotification {
  id: string;
  recipient_role?: 'admin' | 'hr' | 'bm' | 'employee' | 'all';
  recipient_id?: string;
  branch_id?: string;
  application_id?: string;
  joining_id?: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  read: boolean;
  created_date: string;
}

export interface CreateNewJoinerInput {
  employee_name: string;
  cnic: string;
  mobile_number: string;
  email?: string;
  position: string;
  department: string;
  branch_id: string;
  expected_joining_date: string;
  employment_type: EmploymentType;
}

export interface EmployeeSession {
  token: string;
  applicationId: string;
  joiningId: string;
  cnic: string;
  mobileNumber: string;
  createdAt: number;
  expiresAt: number;
}
