import {
  User,
  Zone,
  Branch,
  Department,
  Designation,
  OrganizationSettings,
  AuditLog,
  DashboardKPIs,
  ZoneSummaryItem,
  LoginHistoryItem,
  OnboardingApplication,
  CreateNewJoinerInput,
  HrDashboardStats,
  BmDashboardStats,
  BmDashboardData,
  DocumentEntity,
  AppNotification,
  DigitalEmployeeRecord,
  ReportMetrics,
  ReportFilter
} from '../types.js';

const API_BASE = '/api';

export class ApiError extends Error {
  status: number;
  data: any;

  constructor(message: string, status: number, data?: any) {
    super(message);
    this.status = status;
    this.data = data;
    this.name = 'ApiError';
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const staffToken = localStorage.getItem('postex_token');
  const empToken = localStorage.getItem('postex_emp_token');
  const empAppId = localStorage.getItem('postex_emp_app_id');
  const empJoiningId = localStorage.getItem('postex_emp_joining_id');
  const token = endpoint.startsWith('/employee') ? (empToken || staffToken) : (staffToken || empToken);

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (endpoint.startsWith('/employee')) {
    if (empAppId) headers['x-employee-app-id'] = empAppId;
    if (empJoiningId) headers['x-employee-joining-id'] = empJoiningId;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
    credentials: 'same-origin'
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const errorMsg = data?.error || `Request failed with status ${response.status}`;
    throw new ApiError(errorMsg, response.status, data);
  }

  return data as T;
}

export const api = {
  // Auth
  getSystemStatus: () =>
    request<{ initialized: boolean; userCount: number }>('/auth/system-status'),

  initializeAdmin: (data: {
    name: string;
    email: string;
    username: string;
    login_id?: string;
    password: string;
    phone?: string;
    mobile?: string;
    employee_id?: string;
    designation?: string;
  }) =>
    request<{ success: boolean; token: string; user: User }>('/auth/initialize-admin', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  loginChallenge: (identifier: string, password: string) =>
    request<{
      success: boolean;
      requires_otp: boolean;
      challenge_id: string;
      masked_contact: string;
      contact_type: 'mobile' | 'email';
      providerConfigured?: boolean;
      previewOtp?: string;
      expiresIn: number;
      message: string;
    }>('/auth/login-challenge', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    }),

  verifyLoginOtp: (challenge_id: string, otp: string) =>
    request<{ success: boolean; token: string; user: User }>('/auth/verify-login-otp', {
      method: 'POST',
      body: JSON.stringify({ challenge_id, otp }),
    }),

  resendLoginOtp: (challenge_id: string) =>
    request<{
      success: boolean;
      challenge_id: string;
      masked_contact: string;
      expiresIn: number;
      message: string;
    }>('/auth/resend-login-otp', {
      method: 'POST',
      body: JSON.stringify({ challenge_id }),
    }),

  login: (identifier: string, password: string) =>
    request<{
      success: boolean;
      token?: string;
      user?: User;
      requires_otp?: boolean;
      challenge_id?: string;
      masked_contact?: string;
      contact_type?: 'mobile' | 'email';
      expiresIn?: number;
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    }),

  logout: () =>
    request<{ success: boolean; message: string }>('/auth/logout', {
      method: 'POST',
    }),

  getMe: () =>
    request<{ user: User; session: any }>('/auth/me'),

  forgotPassword: (identifier: string) =>
    request<{
      success: boolean;
      challenge_id: string;
      masked_contact: string;
      expiresIn: number;
      message: string;
    }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ identifier }),
    }),

  resetPassword: (data: { challenge_id?: string; otp?: string; new_password: string; identifier?: string }) =>
    request<{ success: boolean; message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Stats
  getStats: () =>
    request<{ kpis: DashboardKPIs; zoneSummary: ZoneSummaryItem[]; recentAudit: AuditLog[] }>('/stats'),

  // Zones
  getZones: () =>
    request<Zone[]>('/zones'),

  getZoneById: (id: string) =>
    request<Zone & { branches: Branch[] }>(`/zones/${id}`),

  createZone: (data: { name: string; code: string; description: string; active: boolean }) =>
    request<Zone>('/zones', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateZone: (id: string, data: { name?: string; code?: string; description?: string; active?: boolean }) =>
    request<Zone>(`/zones/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  setZoneStatus: (id: string, active: boolean, force: boolean = false) =>
    request<Zone>(`/zones/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ active, force }),
    }),

  // Branches
  getBranches: () =>
    request<Branch[]>('/branches'),

  getBranchById: (id: string) =>
    request<Branch>(`/branches/${id}`),

  createBranch: (data: { name: string; code: string; zone_id: string; address: string; contact_number: string; active: boolean }) =>
    request<Branch>('/branches', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateBranch: (id: string, data: { name?: string; code?: string; zone_id?: string; address?: string; contact_number?: string; active?: boolean }) =>
    request<Branch>(`/branches/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  setBranchStatus: (id: string, active: boolean) =>
    request<Branch>(`/branches/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ active }),
    }),

  // Departments (Admin)
  getDepartments: () =>
    request<Department[]>('/departments'),

  getDepartmentById: (id: string) =>
    request<Department>(`/departments/${id}`),

  createDepartment: (data: {
    name: string;
    code: string;
    description?: string;
    active?: boolean;
  }) =>
    request<Department>('/departments', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateDepartment: (
    id: string,
    data: {
      name?: string;
      code?: string;
      description?: string;
      active?: boolean;
    }
  ) =>
    request<Department>(`/departments/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  setDepartmentStatus: (id: string, active: boolean) =>
    request<Department>(`/departments/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ active }),
    }),

  // Designations (Admin)
  getDesignations: (params?: { department_id?: string; active?: boolean }) => {
    const query = new URLSearchParams();
    if (params?.department_id) query.set('department_id', params.department_id);
    if (params?.active !== undefined) query.set('active', String(params.active));
    const qs = query.toString() ? `?${query.toString()}` : '';
    return request<Designation[]>(`/designations${qs}`);
  },

  getDesignationById: (id: string) =>
    request<Designation>(`/designations/${id}`),

  createDesignation: (data: {
    name: string;
    department_id: string;
    description?: string;
    active?: boolean;
  }) =>
    request<Designation>('/designations', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateDesignation: (
    id: string,
    data: {
      name?: string;
      department_id?: string;
      description?: string;
      active?: boolean;
    }
  ) =>
    request<Designation>(`/designations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  setDesignationStatus: (id: string, active: boolean) =>
    request<Designation>(`/designations/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ active }),
    }),

  // Organization
  getOrganizationHierarchy: () =>
    request<{ company: any; zones: (Zone & { branches: Branch[] })[] }>('/organization'),

  // Settings
  getOrganizationSettings: () =>
    request<OrganizationSettings>('/settings/organization'),

  updateOrganizationSettings: (data: Partial<OrganizationSettings>) =>
    request<OrganizationSettings>('/settings/organization', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  // User Management (Admin Only)
  getUsers: (params?: { search?: string; role?: string; zone_id?: string; status?: string }) => {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.role) query.set('role', params.role);
    if (params?.zone_id) query.set('zone_id', params.zone_id);
    if (params?.status) query.set('status', params.status);
    const qs = query.toString() ? `?${query.toString()}` : '';
    return request<User[]>(`/users${qs}`);
  },

  getUserById: (id: string) =>
    request<{ user: User; audit_logs: AuditLog[] }>(`/users/${id}`),

  createAdminUser: (data: {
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
    password: string;
    active?: boolean;
  }) =>
    request<User>('/users/admin', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  createUser: (data: any) =>
    request<User>('/users', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  createHrUser: (data: {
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
    password: string;
    zone_id: string;
    assigned_branch_ids: string[];
    active?: boolean;
  }) =>
    request<User>('/users/hr', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  createBmUser: (data: {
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
    password: string;
    zone_id: string;
    assigned_branch_ids: string[];
    active?: boolean;
  }) =>
    request<User>('/users/bm', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateUser: (id: string, data: {
    full_name?: string;
    employee_id?: string;
    department_id?: string;
    department?: string;
    designation_id?: string;
    designation?: string;
    cnic?: string;
    mobile?: string;
    phone?: string;
    email?: string;
    username?: string;
    zone_id?: string;
    assigned_branch_ids?: string[];
    active?: boolean;
  }) =>
    request<User>(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  setUserStatus: (id: string, active: boolean) =>
    request<User>(`/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ active }),
    }),

  resetUserPassword: (id: string, newPassword?: string) =>
    request<{ success: boolean; temporaryPassword: string; message: string }>(`/api/users/${id}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ newPassword }),
    }),

  // HR Scoped
  getHrDashboard: () =>
    request<any>('/hr/dashboard'),

  // Profile & Security
  getProfile: () =>
    request<User>('/profile'),

  updateProfile: (data: {
    name?: string;
    full_name?: string;
    phone?: string;
    mobile?: string;
    designation?: string;
    profile_photo?: string;
    avatar?: string;
    email?: string;
  }) => {
    const payload = {
      name: data.full_name || data.name,
      phone: data.mobile || data.phone,
      designation: data.designation,
      profile_photo: data.avatar || data.profile_photo,
      email: data.email,
    };
    return request<User>('/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  changePassword: (
    arg1: string | { current_password?: string; currentPassword?: string; new_password?: string; newPassword?: string },
    arg2?: string
  ) => {
    let currentPassword = '';
    let newPassword = '';
    if (typeof arg1 === 'string') {
      currentPassword = arg1;
      newPassword = arg2 || '';
    } else {
      currentPassword = arg1.current_password || arg1.currentPassword || '';
      newPassword = arg1.new_password || arg1.newPassword || '';
    }
    return request<{ success: boolean; message: string }>('/profile/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  getSecurityInfo: () =>
    request<{ currentSession: any; lastLogin?: string; recentLogins: LoginHistoryItem[] }>('/security'),

  // Audit
  getAuditLogs: (params?: { action?: string; entity_type?: string; search?: string }) => {
    const query = new URLSearchParams();
    if (params?.action) query.set('action', params.action);
    if (params?.entity_type) query.set('entity_type', params.entity_type);
    if (params?.search) query.set('search', params.search);
    const queryString = query.toString() ? `?${query.toString()}` : '';
    return request<AuditLog[]>(`/audit${queryString}`).then((logs) =>
      logs.map((l) => ({
        ...l,
        username: l.user_name || (l as any).username,
        role: l.user_role || (l as any).role,
        timestamp: l.created_date || (l as any).timestamp,
        details: typeof l.details === 'object' ? l.details.message || JSON.stringify(l.details) : l.details,
        old_value: typeof l.details === 'object' ? l.details.old_value || l.details.changes : undefined,
        new_value: typeof l.details === 'object' ? l.details.new_value : undefined,
      }))
    );
  },

  // ============================================================================
  // EMPLOYEE ONBOARDING PORTAL APIS
  // ============================================================================

  getQuickJoiners: () =>
    request<{
      id: string;
      application_id: string;
      employee_name: string;
      cnic: string;
      mobile_number: string;
      position: string;
      department: string;
      branch_name: string;
      employment_type: string;
      status: string;
      demo_otp: string;
    }[]>('/employee/auth/quick-joiners'),

  lookupJoiner: (joining_id: string) =>
    request<{
      success: boolean;
      joiner: {
        id: string;
        application_id: string;
        employee_name: string;
        position: string;
        department: string;
        branch_name: string;
        employment_type: string;
        status: string;
        expected_joining_date?: string;
        masked_cnic: string;
        masked_mobile: string;
      };
    }>('/employee/auth/lookup-joiner', {
      method: 'POST',
      body: JSON.stringify({ joining_id }),
    }),

  requestEmployeeOtp: (cnic: string, mobile_number: string, joining_id?: string) =>
    request<{
      success: boolean;
      challenge_id: string;
      masked_contact: string;
      message: string;
      expiresIn: number;
      providerConfigured?: boolean;
      previewOtp?: string;
      otp?: string;
      demo_otp?: string;
      employee: {
        id?: string;
        name: string;
        position: string;
        joining_id: string;
        employment_type: string;
        branch_name?: string;
      };
    }>('/employee/auth/request-otp', {
      method: 'POST',
      body: JSON.stringify({ cnic, mobile_number, joining_id }),
    }),

  verifyEmployeeOtp: (cnic: string, mobile_number: string, otp: string) =>
    request<{
      success: boolean;
      token: string;
      application: OnboardingApplication;
    }>('/employee/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ cnic, mobile_number, otp }),
    }),

  logoutEmployee: () =>
    request<{ success: boolean; message: string }>('/employee/auth/logout', {
      method: 'POST',
    }),

  getEmployeeApplication: () =>
    request<OnboardingApplication>('/employee/application/me'),

  saveEmployeeDraft: (data: {
    form_data: Record<string, any>;
    employee_signature?: string;
    thumb_impression?: string;
    facial_photo?: string;
    biometric_data?: any;
  }) =>
    request<{ success: boolean; application: OnboardingApplication }>('/employee/application/save-draft', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  uploadEmployeeDocument: (doc: {
    document_type: string;
    document_label: string;
    file_url: string;
    file_name?: string;
    file_size?: number;
    file_type?: string;
  }) =>
    request<{ success: boolean; document: DocumentEntity; application: OnboardingApplication }>('/employee/application/documents/upload', {
      method: 'POST',
      body: JSON.stringify(doc),
    }),

  submitEmployeeApplication: () =>
    request<{ success: boolean; message: string; application: OnboardingApplication }>('/employee/application/submit', {
      method: 'POST',
    }),

  // ============================================================================
  // HR & ADMIN APPLICATIONS APIS
  // ============================================================================

  getHrStats: () =>
    request<HrDashboardStats>('/hr/stats'),

  getApplications: (params?: {
    search?: string;
    status?: string;
    branch_id?: string;
    employment_type?: string;
    sort_by?: string;
    sort_dir?: string;
    limit?: number;
  }) => {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.status) query.set('status', params.status);
    if (params?.branch_id) query.set('branch_id', params.branch_id);
    if (params?.employment_type) query.set('employment_type', params.employment_type);
    if (params?.sort_by) query.set('sort_by', params.sort_by);
    if (params?.sort_dir) query.set('sort_dir', params.sort_dir);
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString() ? `?${query.toString()}` : '';
    return request<OnboardingApplication[]>(`/applications${qs}`);
  },

  getApplicationById: (id: string) =>
    request<OnboardingApplication>(`/applications/${id}`),

  createJoiner: (data: CreateNewJoinerInput) =>
    request<OnboardingApplication>('/applications', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // ============================================================================
  // PHASE 4: REVIEW, EDIT & NOTIFICATION APIS
  // ============================================================================

  getBmStats: () =>
    request<BmDashboardStats>('/bm/stats'),

  getBmDashboard: () =>
    request<BmDashboardData>('/bm/dashboard'),

  editApplicationFields: (
    id: string,
    data: {
      employee_name?: string;
      position?: string;
      department?: string;
      cnic?: string;
      mobile_number?: string;
      email?: string;
      expected_joining_date?: string;
      form_data?: any;
      field_changes?: { field_path: string; field_label: string; old_value: any; new_value: any }[];
    }
  ) =>
    request<{ success: boolean; application: OnboardingApplication }>(`/applications/${id}/edit-fields`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  bmReviewApplication: (
    id: string,
    data: {
      action: 'approve' | 'return_for_correction' | 'reject';
      comment?: string;
      signature?: string;
      section?: string;
      field?: string;
      reason?: string;
      rejection_reason?: string;
    }
  ) =>
    request<{ success: boolean; message: string; application: OnboardingApplication }>(`/applications/${id}/bm-review`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  hrReviewApplication: (
    id: string,
    data: {
      action: 'approve' | 'return_for_correction' | 'reject';
      comment?: string;
      section?: string;
      field?: string;
      reason?: string;
      rejection_reason?: string;
    }
  ) =>
    request<{ success: boolean; message: string; application: OnboardingApplication }>(`/applications/${id}/hr-review`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  verifyDocument: (
    appId: string,
    docId: string,
    data: { status: 'verified' | 'rejected' | 'reupload_required'; comments?: string }
  ) =>
    request<{ success: boolean; message: string; document: DocumentEntity; application: OnboardingApplication }>(
      `/applications/${appId}/documents/${docId}/verify`,
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    ),

  resubmitEmployeeApplication: () =>
    request<{ success: boolean; message: string; application: OnboardingApplication }>('/employee/application/resubmit', {
      method: 'POST',
    }),

  // Notifications
  getNotifications: () =>
    request<AppNotification[]>('/notifications'),

  markNotificationRead: (id: string) =>
    request<{ success: boolean }>(`/notifications/${id}/read`, {
      method: 'POST',
    }),

  markAllNotificationsRead: () =>
    request<{ success: boolean }>('/notifications/mark-all-read', {
      method: 'POST',
    }),

  getEmployeeNotifications: () =>
    request<AppNotification[]>('/employee/notifications'),

  markEmployeeNotificationRead: (id: string) =>
    request<{ success: boolean }>(`/employee/notifications/${id}/read`, {
      method: 'POST',
    }),

  markAllEmployeeNotificationsRead: () =>
    request<{ success: boolean }>('/employee/notifications/mark-all-read', {
      method: 'POST',
    }),

  // ============================================================================
  // PHASE 5: DIGITAL RECORDS, REPORTING & PDF APIS
  // ============================================================================

  getDigitalRecords: (params?: { search?: string; zone_id?: string; branch_id?: string; employment_type?: string }) => {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.zone_id) query.set('zone_id', params.zone_id);
    if (params?.branch_id) query.set('branch_id', params.branch_id);
    if (params?.employment_type) query.set('employment_type', params.employment_type);
    const qs = query.toString() ? `?${query.toString()}` : '';
    return request<DigitalEmployeeRecord[]>(`/digital-records${qs}`);
  },

  getDigitalRecordById: (id: string) =>
    request<DigitalEmployeeRecord>(`/digital-records/${id}`),

  finalizeApplication: (appId: string) =>
    request<{ success: boolean; message: string; application: OnboardingApplication }>(`/applications/${appId}/finalize`, {
      method: 'POST',
    }),

  getReports: (params?: ReportFilter) => {
    const query = new URLSearchParams();
    if (params?.start_date) query.set('start_date', params.start_date);
    if (params?.end_date) query.set('end_date', params.end_date);
    if (params?.zone_id) query.set('zone_id', params.zone_id);
    if (params?.branch_id) query.set('branch_id', params.branch_id);
    if (params?.status) query.set('status', params.status);
    if (params?.employment_type) query.set('employment_type', params.employment_type);
    const qs = query.toString() ? `?${query.toString()}` : '';
    return request<ReportMetrics>(`/reports${qs}`);
  },

  getApplicationPdfData: (appId: string) =>
    request<{ success: boolean; joining_id: string; application: OnboardingApplication; digital_record?: DigitalEmployeeRecord; generated_date: string }>(
      `/applications/${appId}/pdf`
    ),

  getEmployeePdfData: () =>
    request<{ success: boolean; joining_id: string; application: OnboardingApplication; digital_record?: DigitalEmployeeRecord; generated_date: string }>(
      '/employee/application/pdf'
    ),
};
