import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import {
  User,
  Zone,
  Branch,
  Department,
  Designation,
  OrganizationSettings,
  AuditLog,
  LoginHistoryItem,
  DashboardKPIs,
  ZoneSummaryItem,
  OnboardingApplication,
  DocumentEntity,
  CreateNewJoinerInput,
  HrDashboardStats,
  BmDashboardStats,
  CorrectionHistoryItem,
  AppNotification,
  DigitalEmployeeRecord,
  ReportMetrics,
  ReportFilter
} from '../src/types.js';

interface DatabaseSchema {
  users: (User & { password_hash: string })[];
  zones: Zone[];
  branches: Branch[];
  departments: Department[];
  designations: Designation[];
  settings: OrganizationSettings;
  auditLogs: AuditLog[];
  loginHistory: LoginHistoryItem[];
  applications: OnboardingApplication[];
  notifications: AppNotification[];
  digital_employee_records: DigitalEmployeeRecord[];
}

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DEFAULT_SETTINGS: OrganizationSettings = {
  id: 'org_postex',
  company_name: 'POSTEX',
  logo: '',
  email: 'info@postex.pk',
  phone: '+92 21 111 767 839',
  address: 'Building 7C, Shahrah-e-Faisal, Karachi, Pakistan',
  website: 'https://postex.pk',
  updated_by: 'Muhammad Usman (Admin)',
  updated_date: new Date().toISOString()
};

function getInitialData(): DatabaseSchema {
  return {
    users: [],
    zones: [],
    branches: [],
    departments: [],
    designations: [],
    settings: DEFAULT_SETTINGS,
    auditLogs: [],
    loginHistory: [],
    applications: [],
    notifications: [],
    digital_employee_records: []
  };
}

class Database {
  private data: DatabaseSchema;

  constructor() {
    this.data = this.loadData();
  }

  private loadData(): DatabaseSchema {
    try {
      if (fs.existsSync(DB_FILE)) {
        const fileContent = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed: DatabaseSchema = JSON.parse(fileContent);

        let modified = false;
        if (!parsed.users) { parsed.users = []; modified = true; }
        if (!parsed.zones) { parsed.zones = []; modified = true; }
        if (!parsed.branches) { parsed.branches = []; modified = true; }
        if (!parsed.departments) { parsed.departments = []; modified = true; }
        if (!parsed.designations) { parsed.designations = []; modified = true; }
        if (!parsed.auditLogs) { parsed.auditLogs = []; modified = true; }
        if (!parsed.loginHistory) { parsed.loginHistory = []; modified = true; }
        if (!parsed.applications) { parsed.applications = []; modified = true; }
        if (!parsed.notifications) { parsed.notifications = []; modified = true; }
        if (!parsed.digital_employee_records) { parsed.digital_employee_records = []; modified = true; }
        if (!parsed.settings) { parsed.settings = DEFAULT_SETTINGS; modified = true; }

        // Normalize users to ensure login_id, status, and permissions exist
        parsed.users.forEach((u) => {
          if (!u.login_id) {
            u.login_id = u.username || `PXT-${u.role.toUpperCase()}-${u.employee_id || Math.floor(10000 + Math.random() * 90000)}`;
            modified = true;
          }
          if (!u.status) {
            u.status = u.active !== false ? 'ACTIVE' : 'INACTIVE';
            modified = true;
          }
          if (!u.permissions) {
            u.permissions = this.getDefaultPermissions(u.role);
            modified = true;
          }
        });

        if (modified) {
          this.saveDataDirect(parsed);
        }
        return parsed;
      }
    } catch (e) {
      console.error('Error loading database file, initializing default:', e);
    }
    const initial = getInitialData();
    this.saveDataDirect(initial);
    return initial;
  }

  private saveDataDirect(data: DatabaseSchema) {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
  }

  private persist() {
    this.saveDataDirect(this.data);
  }

  // --- USER AUTH & CRUD ---

  public getDefaultPermissions(role: string): string[] {
    switch (role) {
      case 'admin':
        return [
          'ALL_PERMISSIONS',
          'MANAGE_USERS',
          'MANAGE_BRANCHES',
          'MANAGE_ZONES',
          'VIEW_ALL_APPLICATIONS',
          'APPROVE_APPLICATIONS',
          'SYSTEM_CONFIG',
          'AUDIT_VIEW'
        ];
      case 'hr':
        return [
          'VIEW_APPLICATIONS',
          'CREATE_JOINER',
          'VERIFY_DOCUMENTS',
          'APPROVE_STAGE_1',
          'SEND_OFFER_LETTER',
          'GENERATE_REPORTS',
          'VIEW_BRANCH_APPLICATIONS'
        ];
      case 'bm':
        return [
          'VIEW_BRANCH_APPLICATIONS',
          'BRANCH_VERIFICATION',
          'SUBMIT_BRANCH_APPROVAL',
          'VIEW_BRANCH_JOINERS'
        ];
      case 'employee':
        return ['VIEW_OWN_APPLICATION', 'SUBMIT_JOINER_FORM', 'UPLOAD_OWN_DOCUMENTS'];
      default:
        return ['VIEW_BASIC'];
    }
  }

  public getUsers(filter?: {
    search?: string;
    role?: string;
    zone_id?: string;
    status?: string;
  }): User[] {
    let users = this.data.users.map((u) => this.sanitizeUser(u));

    if (filter) {
      if (filter.search) {
        const q = filter.search.toLowerCase();
        users = users.filter(
          (u) =>
            u.name.toLowerCase().includes(q) ||
            u.full_name?.toLowerCase().includes(q) ||
            (u.employee_id && u.employee_id.toLowerCase().includes(q)) ||
            (u.login_id && u.login_id.toLowerCase().includes(q)) ||
            u.email.toLowerCase().includes(q) ||
            u.username.toLowerCase().includes(q)
        );
      }
      if (filter.role && filter.role !== 'all') {
        users = users.filter((u) => u.role === filter.role);
      }
      if (filter.zone_id && filter.zone_id !== 'all') {
        users = users.filter((u) => u.zone_id === filter.zone_id);
      }
      if (filter.status && filter.status !== 'all') {
        const targetStatus = filter.status.toUpperCase();
        users = users.filter((u) => (u.status || (u.active ? 'ACTIVE' : 'INACTIVE')) === targetStatus);
      }
    }

    return users;
  }

  public getUserById(id: string): (User & { password_hash: string }) | undefined {
    return this.data.users.find((u) => u.id === id);
  }

  public getUserByLoginIdOrIdentifier(identifier: string, excludeUserId?: string): (User & { password_hash: string }) | undefined {
    if (!identifier) return undefined;
    const q = identifier.trim().toLowerCase();

    // Match strictly by Login ID, Username, Email, or Employee ID in database
    return this.data.users.find(
      (u) =>
        (!excludeUserId || u.id !== excludeUserId) &&
        ((u.login_id && u.login_id.toLowerCase() === q) ||
         u.username.toLowerCase() === q ||
         u.email.toLowerCase() === q ||
         (u.employee_id && u.employee_id.toLowerCase() === q))
    );
  }

  public getUserByUsername(username: string, excludeUserId?: string): (User & { password_hash: string }) | undefined {
    return this.getUserByLoginIdOrIdentifier(username, excludeUserId);
  }

  public getUserByEmailOrUsername(identifier: string, excludeUserId?: string): (User & { password_hash: string }) | undefined {
    return this.getUserByLoginIdOrIdentifier(identifier, excludeUserId);
  }

  public getUserByEmployeeId(employee_id: string, excludeUserId?: string): (User & { password_hash: string }) | undefined {
    if (!employee_id) return undefined;
    return this.data.users.find(
      (u) => (!excludeUserId || u.id !== excludeUserId) && u.employee_id?.toUpperCase() === employee_id.trim().toUpperCase()
    );
  }

  public getUserByEmail(email: string, excludeUserId?: string): (User & { password_hash: string }) | undefined {
    if (!email) return undefined;
    return this.data.users.find(
      (u) => (!excludeUserId || u.id !== excludeUserId) && u.email.toLowerCase() === email.trim().toLowerCase()
    );
  }

  public getUserAuthById(id: string): (User & { password_hash: string }) | undefined {
    return this.getUserById(id);
  }

  public setUserStatus(id: string, active: boolean): User | undefined {
    return this.updateUser(id, { active });
  }

  public updateUserPasswordHash(id: string, password_hash: string): boolean {
    const idx = this.data.users.findIndex((u) => u.id === id);
    if (idx === -1) return false;
    this.data.users[idx].password_hash = password_hash;
    this.data.users[idx].updated_date = new Date().toISOString();
    this.persist();
    return true;
  }

  public updatePassword(id: string, newPassword: string): boolean {
    const idx = this.data.users.findIndex((u) => u.id === id);
    if (idx === -1) return false;
    const salt = bcrypt.genSaltSync(10);
    this.data.users[idx].password_hash = bcrypt.hashSync(newPassword, salt);
    this.data.users[idx].updated_date = new Date().toISOString();
    this.persist();
    return true;
  }

  public updateLastLogin(userId: string, ip?: string, userAgent?: string): void {
    const user = this.getUserById(userId);
    this.data.loginHistory.unshift({
      id: `lh_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toISOString(),
      ip: ip || '127.0.0.1',
      userAgent: userAgent || 'Web Browser',
      status: 'SUCCESS',
      identifier: user?.username || userId
    });
    if (this.data.loginHistory.length > 100) {
      this.data.loginHistory = this.data.loginHistory.slice(0, 100);
    }
    this.persist();
  }

  public sanitizeUser(user: User & { password_hash?: string }): User {
    const { password_hash, ...sanitized } = user;
    return this.enrichUser(sanitized);
  }

  public enrichUser(user: User): User {
    let zone_name: string | undefined = undefined;
    let zone_code: string | undefined = undefined;
    let assigned_branches: Branch[] = [];
    let department_name: string | undefined = user.department_name;
    let designation_name: string | undefined = user.designation;

    if (user.zone_id) {
      const z = this.data.zones.find((zone) => zone.id === user.zone_id);
      if (z) {
        zone_name = z.name;
        zone_code = z.code;
      }
    }

    if (user.assigned_branch_ids && user.assigned_branch_ids.length > 0) {
      assigned_branches = this.data.branches.filter((b) => user.assigned_branch_ids!.includes(b.id));
    }

    if (user.department_id) {
      const dept = this.data.departments.find((d) => d.id === user.department_id);
      if (dept) {
        department_name = dept.name;
      }
    }

    if (user.designation_id) {
      const desg = this.data.designations.find((d) => d.id === user.designation_id);
      if (desg) {
        designation_name = desg.name;
      }
    }

    return {
      ...user,
      zone_name,
      zone_code,
      assigned_branches,
      department_name: department_name || user.department,
      department: department_name || user.department,
      designation: designation_name || user.designation
    };
  }

  public createUser(input: {
    full_name?: string;
    name?: string;
    employee_id: string;
    login_id?: string;
    department_id?: string;
    department?: string;
    designation_id?: string;
    designation: string;
    cnic?: string;
    mobile?: string;
    phone?: string;
    email: string;
    username?: string;
    password?: string;
    password_hash?: string;
    role: 'admin' | 'hr' | 'bm' | 'employee';
    zone_id?: string;
    assigned_branch_ids?: string[];
    status?: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'LOCKED' | 'PENDING_ACTIVATION';
    active?: boolean;
    permissions?: string[];
  }): User {
    let passwordHash = input.password_hash;
    if (!passwordHash) {
      const salt = bcrypt.genSaltSync(10);
      passwordHash = bcrypt.hashSync(input.password || 'Password@123', salt);
    }
    const now = new Date().toISOString();
    const displayName = input.full_name || input.name || 'User';
    const empId = input.employee_id.trim().toUpperCase();

    // Auto-generate unique login_id if not explicitly provided
    const resolvedLoginId = input.login_id
      ? input.login_id.trim()
      : input.username
      ? input.username.trim()
      : `PXT-${input.role.toUpperCase()}-${empId}`;

    const resolvedStatus = input.status || (input.active !== false ? 'ACTIVE' : 'INACTIVE');
    const resolvedActive = resolvedStatus === 'ACTIVE';
    const resolvedPermissions = input.permissions || this.getDefaultPermissions(input.role);

    const newUser: User & { password_hash: string } = {
      id: `usr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: displayName,
      full_name: displayName,
      employee_id: empId,
      login_id: resolvedLoginId,
      department_id: input.department_id,
      department: input.department ? input.department.trim() : undefined,
      department_name: input.department ? input.department.trim() : undefined,
      designation_id: input.designation_id,
      designation: input.designation.trim(),
      cnic: input.cnic ? input.cnic.trim() : undefined,
      phone: input.phone || input.mobile ? (input.phone || input.mobile)!.trim() : undefined,
      mobile: input.mobile || input.phone ? (input.mobile || input.phone)!.trim() : undefined,
      email: input.email.trim().toLowerCase(),
      username: (input.username || resolvedLoginId).trim().toLowerCase(),
      password_hash: passwordHash,
      role: input.role,
      zone_id: input.zone_id,
      assigned_branch_ids: input.assigned_branch_ids || [],
      status: resolvedStatus,
      active: resolvedActive,
      permissions: resolvedPermissions,
      created_date: now,
      updated_date: now
    };

    this.data.users.push(newUser);
    this.persist();
    return this.sanitizeUser(newUser);
  }

  public updateUser(
    id: string,
    updates: {
      name?: string;
      full_name?: string;
      employee_id?: string;
      login_id?: string;
      department_id?: string;
      department?: string;
      designation_id?: string;
      designation?: string;
      cnic?: string;
      mobile?: string;
      phone?: string;
      email?: string;
      username?: string;
      role?: 'admin' | 'hr' | 'bm' | 'employee';
      zone_id?: string;
      assigned_branch_ids?: string[];
      status?: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'LOCKED' | 'PENDING_ACTIVATION';
      active?: boolean;
      permissions?: string[];
      password?: string;
    }
  ): User | undefined {
    const idx = this.data.users.findIndex((u) => u.id === id);
    if (idx === -1) return undefined;

    const current = this.data.users[idx];
    let passwordHash = current.password_hash;
    if (updates.password) {
      const salt = bcrypt.genSaltSync(10);
      passwordHash = bcrypt.hashSync(updates.password, salt);
    }

    const resolvedFullName = updates.full_name || updates.name;
    const resolvedStatus = updates.status !== undefined
      ? updates.status
      : updates.active !== undefined
      ? (updates.active ? 'ACTIVE' : 'INACTIVE')
      : current.status;
    const resolvedActive = resolvedStatus === 'ACTIVE';

    this.data.users[idx] = {
      ...current,
      ...(resolvedFullName !== undefined ? { full_name: resolvedFullName, name: resolvedFullName } : {}),
      ...(updates.employee_id !== undefined ? { employee_id: updates.employee_id.trim().toUpperCase() } : {}),
      ...(updates.login_id !== undefined ? { login_id: updates.login_id.trim() } : {}),
      ...(updates.department_id !== undefined ? { department_id: updates.department_id } : {}),
      ...(updates.department !== undefined ? { department: updates.department.trim(), department_name: updates.department.trim() } : {}),
      ...(updates.designation_id !== undefined ? { designation_id: updates.designation_id } : {}),
      ...(updates.designation !== undefined ? { designation: updates.designation.trim() } : {}),
      ...(updates.cnic !== undefined ? { cnic: updates.cnic.trim() } : {}),
      ...(updates.mobile !== undefined || updates.phone !== undefined
        ? {
            mobile: (updates.mobile || updates.phone || '').trim(),
            phone: (updates.phone || updates.mobile || '').trim()
          }
        : {}),
      ...(updates.email !== undefined ? { email: updates.email.trim().toLowerCase() } : {}),
      ...(updates.username !== undefined ? { username: updates.username.trim().toLowerCase() } : {}),
      ...(updates.role !== undefined ? { role: updates.role } : {}),
      ...(updates.zone_id !== undefined ? { zone_id: updates.zone_id } : {}),
      ...(updates.assigned_branch_ids !== undefined ? { assigned_branch_ids: updates.assigned_branch_ids } : {}),
      ...(updates.permissions !== undefined ? { permissions: updates.permissions } : {}),
      status: resolvedStatus,
      active: resolvedActive,
      password_hash: passwordHash,
      updated_date: new Date().toISOString()
    };

    this.persist();
    return this.sanitizeUser(this.data.users[idx]);
  }

  public deleteUser(id: string): boolean {
    const idx = this.data.users.findIndex((u) => u.id === id);
    if (idx === -1) return false;
    this.data.users.splice(idx, 1);
    this.persist();
    return true;
  }

  // --- ZONES ---

  public getZones(): (Zone & { branch_count: number; active_branch_count: number; branches: Branch[] })[] {
    return this.data.zones.map((zone) => {
      const branches = this.data.branches.filter((b) => b.zone_id === zone.id);
      return {
        ...zone,
        branch_count: branches.length,
        active_branch_count: branches.filter((b) => b.active).length,
        branches
      };
    });
  }

  public getZoneById(id: string): Zone | undefined {
    return this.data.zones.find((z) => z.id === id);
  }

  public getZoneByCode(code: string, excludeZoneId?: string): Zone | undefined {
    return this.data.zones.find(
      (z) => (!excludeZoneId || z.id !== excludeZoneId) && z.code.toUpperCase() === code.trim().toUpperCase()
    );
  }

  public createZone(input: { name: string; code: string; description: string; active?: boolean }): Zone {
    const now = new Date().toISOString();
    const newZone: Zone = {
      id: `zone_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: input.name.trim(),
      code: input.code.trim().toUpperCase(),
      description: input.description ? input.description.trim() : '',
      active: input.active !== undefined ? input.active : true,
      created_date: now,
      updated_date: now
    };
    this.data.zones.push(newZone);
    this.persist();
    return newZone;
  }

  public updateZone(id: string, updates: { name?: string; code?: string; description?: string; active?: boolean }): Zone | undefined {
    const idx = this.data.zones.findIndex((z) => z.id === id);
    if (idx === -1) return undefined;
    const current = this.data.zones[idx];
    this.data.zones[idx] = {
      ...current,
      ...(updates.name !== undefined ? { name: updates.name.trim() } : {}),
      ...(updates.code !== undefined ? { code: updates.code.trim().toUpperCase() } : {}),
      ...(updates.description !== undefined ? { description: updates.description.trim() } : {}),
      ...(updates.active !== undefined ? { active: updates.active } : {}),
      updated_date: new Date().toISOString()
    };
    this.persist();
    return this.data.zones[idx];
  }

  // --- BRANCHES ---

  public getBranches(): (Branch & { zone_name: string; zone_code: string })[] {
    return this.data.branches.map((b) => {
      const zone = this.data.zones.find((z) => z.id === b.zone_id);
      return {
        ...b,
        zone_name: zone ? zone.name : '',
        zone_code: zone ? zone.code : ''
      };
    });
  }

  public getBranchById(id: string): Branch | undefined {
    return this.data.branches.find((b) => b.id === id);
  }

  public getBranchByCode(code: string, excludeBranchId?: string): Branch | undefined {
    return this.data.branches.find(
      (b) => (!excludeBranchId || b.id !== excludeBranchId) && b.code.toUpperCase() === code.trim().toUpperCase()
    );
  }

  public createBranch(input: {
    name: string;
    code: string;
    zone_id: string;
    address: string;
    city?: string;
    contact_number?: string;
    active?: boolean;
  }): Branch {
    const now = new Date().toISOString();
    const newBranch: Branch = {
      id: `branch_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: input.name.trim(),
      code: input.code.trim().toUpperCase(),
      zone_id: input.zone_id,
      address: input.address.trim(),
      city: input.city ? input.city.trim() : '',
      contact_number: input.contact_number ? input.contact_number.trim() : '',
      active: input.active !== undefined ? input.active : true,
      created_date: now,
      updated_date: now
    };
    this.data.branches.push(newBranch);
    this.persist();

    const zone = this.data.zones.find((z) => z.id === newBranch.zone_id);
    return {
      ...newBranch,
      zone_name: zone ? zone.name : '',
      zone_code: zone ? zone.code : ''
    };
  }

  public updateBranch(
    id: string,
    updates: {
      name?: string;
      code?: string;
      zone_id?: string;
      address?: string;
      city?: string;
      contact_number?: string;
      active?: boolean;
    }
  ): Branch | undefined {
    const idx = this.data.branches.findIndex((b) => b.id === id);
    if (idx === -1) return undefined;

    const current = this.data.branches[idx];
    this.data.branches[idx] = {
      ...current,
      ...(updates.name !== undefined ? { name: updates.name.trim() } : {}),
      ...(updates.code !== undefined ? { code: updates.code.trim().toUpperCase() } : {}),
      ...(updates.zone_id !== undefined ? { zone_id: updates.zone_id } : {}),
      ...(updates.address !== undefined ? { address: updates.address.trim() } : {}),
      ...(updates.city !== undefined ? { city: updates.city.trim() } : {}),
      ...(updates.contact_number !== undefined ? { contact_number: updates.contact_number.trim() } : {}),
      ...(updates.active !== undefined ? { active: updates.active } : {}),
      updated_date: new Date().toISOString()
    };
    this.persist();

    const updated = this.data.branches[idx];
    const zone = this.data.zones.find((z) => z.id === updated.zone_id);
    return {
      ...updated,
      zone_name: zone ? zone.name : '',
      zone_code: zone ? zone.code : ''
    };
  }

  // --- DEPARTMENTS ---

  public getDepartments(): Department[] {
    return this.data.departments.map((dept) => {
      const relatedDesignations = this.data.designations.filter((d) => d.department_id === dept.id);
      return {
        ...dept,
        designation_count: relatedDesignations.length,
        active_designation_count: relatedDesignations.filter((d) => d.active).length,
        designations: relatedDesignations
      };
    });
  }

  public getDepartmentById(id: string): Department | undefined {
    const dept = this.data.departments.find((d) => d.id === id);
    if (!dept) return undefined;
    const relatedDesignations = this.data.designations.filter((d) => d.department_id === dept.id);
    return {
      ...dept,
      designation_count: relatedDesignations.length,
      active_designation_count: relatedDesignations.filter((d) => d.active).length,
      designations: relatedDesignations
    };
  }

  public getDepartmentByCode(code: string, excludeId?: string): Department | undefined {
    return this.data.departments.find(
      (d) => (!excludeId || d.id !== excludeId) && d.code.toUpperCase() === code.trim().toUpperCase()
    );
  }

  public getDepartmentByName(name: string, excludeId?: string): Department | undefined {
    return this.data.departments.find(
      (d) => (!excludeId || d.id !== excludeId) && d.name.toLowerCase() === name.trim().toLowerCase()
    );
  }

  public createDepartment(input: {
    name: string;
    code: string;
    description?: string;
    active?: boolean;
  }): Department {
    const now = new Date().toISOString();
    const newDept: Department = {
      id: `dept_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: input.name.trim(),
      code: input.code.trim().toUpperCase(),
      description: input.description ? input.description.trim() : '',
      active: input.active !== undefined ? input.active : true,
      created_date: now,
      updated_date: now
    };
    this.data.departments.push(newDept);
    this.persist();
    return {
      ...newDept,
      designation_count: 0,
      active_designation_count: 0,
      designations: []
    };
  }

  public updateDepartment(
    id: string,
    updates: {
      name?: string;
      code?: string;
      description?: string;
      active?: boolean;
    }
  ): Department | undefined {
    const idx = this.data.departments.findIndex((d) => d.id === id);
    if (idx === -1) return undefined;

    const current = this.data.departments[idx];
    this.data.departments[idx] = {
      ...current,
      ...(updates.name !== undefined ? { name: updates.name.trim() } : {}),
      ...(updates.code !== undefined ? { code: updates.code.trim().toUpperCase() } : {}),
      ...(updates.description !== undefined ? { description: updates.description.trim() } : {}),
      ...(updates.active !== undefined ? { active: updates.active } : {}),
      updated_date: new Date().toISOString()
    };
    this.persist();

    return this.getDepartmentById(id);
  }

  public setDepartmentStatus(id: string, active: boolean): Department | undefined {
    return this.updateDepartment(id, { active });
  }

  public deleteDepartment(id: string): boolean {
    const idx = this.data.departments.findIndex((d) => d.id === id);
    if (idx === -1) return false;
    this.data.departments.splice(idx, 1);
    this.persist();
    return true;
  }

  // --- DESIGNATIONS ---

  public getDesignations(departmentId?: string, activeOnly?: boolean): Designation[] {
    let list = this.data.designations;
    if (departmentId) {
      list = list.filter((d) => d.department_id === departmentId);
    }
    if (activeOnly) {
      list = list.filter((d) => d.active);
    }

    return list.map((desg) => {
      const dept = this.data.departments.find((d) => d.id === desg.department_id);
      return {
        ...desg,
        department_name: dept ? dept.name : '',
        department_code: dept ? dept.code : '',
        department_active: dept ? dept.active : false
      };
    });
  }

  public getDesignationById(id: string): Designation | undefined {
    const desg = this.data.designations.find((d) => d.id === id);
    if (!desg) return undefined;
    const dept = this.data.departments.find((d) => d.id === desg.department_id);
    return {
      ...desg,
      department_name: dept ? dept.name : '',
      department_code: dept ? dept.code : '',
      department_active: dept ? dept.active : false
    };
  }

  public getDesignationByName(name: string, departmentId?: string, excludeId?: string): Designation | undefined {
    return this.data.designations.find(
      (d) =>
        (!excludeId || d.id !== excludeId) &&
        (!departmentId || d.department_id === departmentId) &&
        d.name.toLowerCase() === name.trim().toLowerCase()
    );
  }

  public createDesignation(input: {
    name: string;
    department_id: string;
    description?: string;
    active?: boolean;
  }): Designation {
    const now = new Date().toISOString();
    const newDesg: Designation = {
      id: `desg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: input.name.trim(),
      department_id: input.department_id,
      description: input.description ? input.description.trim() : '',
      active: input.active !== undefined ? input.active : true,
      created_date: now,
      updated_date: now
    };
    this.data.designations.push(newDesg);
    this.persist();

    const dept = this.data.departments.find((d) => d.id === newDesg.department_id);
    return {
      ...newDesg,
      department_name: dept ? dept.name : '',
      department_code: dept ? dept.code : '',
      department_active: dept ? dept.active : false
    };
  }

  public updateDesignation(
    id: string,
    updates: {
      name?: string;
      department_id?: string;
      description?: string;
      active?: boolean;
    }
  ): Designation | undefined {
    const idx = this.data.designations.findIndex((d) => d.id === id);
    if (idx === -1) return undefined;

    const current = this.data.designations[idx];
    this.data.designations[idx] = {
      ...current,
      ...(updates.name !== undefined ? { name: updates.name.trim() } : {}),
      ...(updates.department_id !== undefined ? { department_id: updates.department_id } : {}),
      ...(updates.description !== undefined ? { description: updates.description.trim() } : {}),
      ...(updates.active !== undefined ? { active: updates.active } : {}),
      updated_date: new Date().toISOString()
    };
    this.persist();

    return this.getDesignationById(id);
  }

  public setDesignationStatus(id: string, active: boolean): Designation | undefined {
    return this.updateDesignation(id, { active });
  }

  public deleteDesignation(id: string): boolean {
    const idx = this.data.designations.findIndex((d) => d.id === id);
    if (idx === -1) return false;
    this.data.designations.splice(idx, 1);
    this.persist();
    return true;
  }

  // --- HR SCOPED DATA ---

  public getHrDashboardData(hrUserId: string): any {
    const rawUser = this.data.users.find((u) => u.id === hrUserId);
    if (!rawUser) return null;

    const hrUser = this.enrichUser(rawUser);
    const zone = hrUser.zone_id ? this.data.zones.find((z) => z.id === hrUser.zone_id) || null : null;
    const assignedBranches = hrUser.assigned_branches || [];
    const activeBranchesCount = assignedBranches.filter((b) => b.active).length;
    const assignedBranchIds = assignedBranches.map((b) => b.id);

    const scopedApplications = (this.data.applications || []).filter((app) =>
      assignedBranchIds.includes(app.branch_id)
    );

    const stats: HrDashboardStats = {
      total: scopedApplications.length,
      total_joiners: scopedApplications.length,
      draft: scopedApplications.filter((a) => a.status === 'draft').length,
      in_progress: scopedApplications.filter((a) => a.status === 'in_progress').length,
      submitted: scopedApplications.filter((a) => a.status === 'submitted' || a.status === 'bm_review').length,
      bm_review: scopedApplications.filter((a) => a.status === 'bm_review').length,
      bm_approved: scopedApplications.filter((a) => a.status === 'bm_approved' || a.status === 'hr_review').length,
      returned_to_employee: scopedApplications.filter((a) => a.status === 'returned_to_employee' || a.status === 'correction_required').length,
      correction_required: scopedApplications.filter((a) => a.status === 'correction_required' || a.status === 'returned_to_employee').length,
      hr_review: scopedApplications.filter((a) => a.status === 'hr_review').length,
      hr_approved: scopedApplications.filter((a) => a.status === 'hr_approved' || a.status === 'completed').length,
      completed: scopedApplications.filter((a) => a.status === 'completed' || a.status === 'hr_approved').length,
      rejected: scopedApplications.filter((a) => a.status === 'rejected' || a.status === 'bm_rejected' || a.status === 'hr_rejected').length
    };

    const branchCodes = assignedBranches.map((b) => b.code);
    const branchIds = assignedBranches.map((b) => b.id);
    const recentActivity = this.data.auditLogs.filter((log) => {
      if (branchIds.includes(log.entity_id)) return true;
      if (typeof log.details === 'object') {
        const str = JSON.stringify(log.details);
        return branchCodes.some((code) => str.includes(code));
      }
      return false;
    }).slice(0, 10);

    const recentJoiners = [...scopedApplications]
      .sort((a, b) => new Date(b.updated_date || b.created_date).getTime() - new Date(a.updated_date || a.created_date).getTime())
      .slice(0, 8);

    return {
      hr_user: hrUser,
      zone,
      assigned_branches: assignedBranches,
      active_branches_count: activeBranchesCount,
      total_assigned_branches: assignedBranches.length,
      stats,
      recent_joiners: recentJoiners,
      recent_activity: recentActivity
    };
  }

  // --- BM SCOPED DATA ---

  public getBmDashboardData(bmUserId: string): any {
    const rawUser = this.data.users.find((u) => u.id === bmUserId);
    if (!rawUser) return null;

    const bmUser = this.enrichUser(rawUser);
    const zone = bmUser.zone_id ? this.data.zones.find((z) => z.id === bmUser.zone_id) || null : null;
    const assignedBranch = bmUser.assigned_branches && bmUser.assigned_branches.length > 0 ? bmUser.assigned_branches[0] : null;

    const branchApps = assignedBranch
      ? (this.data.applications || []).filter((a) => a.branch_id === assignedBranch.id)
      : [];

    const stats: BmDashboardStats = {
      total: branchApps.length,
      awaiting_review: branchApps.filter((a) => a.status === 'bm_review' || a.status === 'submitted').length,
      approved: branchApps.filter((a) => a.status === 'bm_approved' || a.status === 'hr_review' || a.status === 'hr_approved' || a.status === 'completed').length,
      correction_required: branchApps.filter((a) => a.status === 'returned_to_employee' || a.status === 'correction_required').length,
      rejected: branchApps.filter((a) => a.status === 'bm_rejected' || a.status === 'rejected').length,
      completed: branchApps.filter((a) => a.status === 'hr_approved' || a.status === 'completed').length
    };

    const recentActivity = assignedBranch
      ? this.data.auditLogs.filter((log) => {
          if (log.entity_id === assignedBranch.id) return true;
          if (typeof log.details === 'object') {
            const str = JSON.stringify(log.details);
            return str.includes(assignedBranch.code) || str.includes(assignedBranch.name);
          }
          return false;
        }).slice(0, 10)
      : [];

    const recentApplications = [...branchApps]
      .sort((a, b) => new Date(b.updated_date || b.created_date).getTime() - new Date(a.updated_date || a.created_date).getTime())
      .slice(0, 8);

    return {
      bm_user: bmUser,
      zone,
      assigned_branch: assignedBranch,
      stats,
      branch_stats: {
        active_staff: 18,
        pending_onboarding: stats.awaiting_review,
        document_approvals: stats.approved,
        operational_status: assignedBranch?.active ? 'OPERATIONAL' : 'INACTIVE'
      },
      recent_applications: recentApplications,
      recent_activity: recentActivity
    };
  }

  // --- ONBOARDING APPLICATIONS ---

  public generateJoiningId(): string {
    const year = new Date().getFullYear();
    const prefix = `POSTEX-JOIN-${year}-`;
    const existing = (this.data.applications || [])
      .filter((a) => a.application_id && a.application_id.startsWith(prefix))
      .map((a) => {
        const parts = a.application_id.split('-');
        const num = parseInt(parts[parts.length - 1], 10);
        return isNaN(num) ? 0 : num;
      });

    const nextSeq = existing.length > 0 ? Math.max(...existing) + 1 : 1293;
    return `POSTEX-JOIN-${year}-${nextSeq.toString().padStart(6, '0')}`;
  }

  public getDefaultDocuments(employmentType: 'Executive' | 'Non-Executive'): DocumentEntity[] {
    if (employmentType === 'Executive') {
      return [
        {
          id: `doc_req_${Date.now()}_1`,
          application_id: '',
          document_type: 'cnic_front',
          document_label: 'CNIC Front Copy',
          file_url: '',
          status: 'pending'
        },
        {
          id: `doc_req_${Date.now()}_2`,
          application_id: '',
          document_type: 'cnic_back',
          document_label: 'CNIC Back Copy',
          file_url: '',
          status: 'pending'
        },
        {
          id: `doc_req_${Date.now()}_3`,
          application_id: '',
          document_type: 'photograph',
          document_label: 'Passport Size Photograph',
          file_url: '',
          status: 'pending'
        },
        {
          id: `doc_req_${Date.now()}_4`,
          application_id: '',
          document_type: 'academic_degree',
          document_label: 'Educational Degree / Transcript',
          file_url: '',
          status: 'pending'
        },
        {
          id: `doc_req_${Date.now()}_5`,
          application_id: '',
          document_type: 'experience_letter',
          document_label: 'Experience Letter / Pay Slip',
          file_url: '',
          status: 'pending'
        },
        {
          id: `doc_req_${Date.now()}_6`,
          application_id: '',
          document_type: 'resume',
          document_label: 'Resume / Curriculum Vitae',
          file_url: '',
          status: 'pending'
        }
      ];
    } else {
      return [
        {
          id: `doc_req_${Date.now()}_1`,
          application_id: '',
          document_type: 'cnic_front',
          document_label: 'CNIC Front Copy',
          file_url: '',
          status: 'pending'
        },
        {
          id: `doc_req_${Date.now()}_2`,
          application_id: '',
          document_type: 'cnic_back',
          document_label: 'CNIC Back Copy',
          file_url: '',
          status: 'pending'
        },
        {
          id: `doc_req_${Date.now()}_3`,
          application_id: '',
          document_type: 'photograph',
          document_label: 'Passport Size Photograph',
          file_url: '',
          status: 'pending'
        },
        {
          id: `doc_req_${Date.now()}_4`,
          application_id: '',
          document_type: 'police_verification',
          document_label: 'Police Character Certificate / Token',
          file_url: '',
          status: 'pending'
        },
        {
          id: `doc_req_${Date.now()}_5`,
          application_id: '',
          document_type: 'driving_license',
          document_label: 'Valid Driving License (Riders/Drivers)',
          file_url: '',
          status: 'pending'
        },
        {
          id: `doc_req_${Date.now()}_6`,
          application_id: '',
          document_type: 'utility_bill',
          document_label: 'Utility Bill (Address Proof)',
          file_url: '',
          status: 'pending'
        },
        {
          id: `doc_req_${Date.now()}_7`,
          application_id: '',
          document_type: 'guarantor_cnic_1',
          document_label: 'Guarantor 1 CNIC Copy',
          file_url: '',
          status: 'pending'
        },
        {
          id: `doc_req_${Date.now()}_8`,
          application_id: '',
          document_type: 'guarantor_cnic_2',
          document_label: 'Guarantor 2 CNIC Copy',
          file_url: '',
          status: 'pending'
        }
      ];
    }
  }

  public calculateProgress(application: OnboardingApplication): number {
    const isExec = application.employment_type === 'Executive';
    const fd = application.form_data || {};
    let score = 0;

    if (isExec) {
      if (fd.personal_info && fd.personal_info.father_spouse_name && fd.personal_info.dob && fd.personal_info.current_address) {
        score += 15;
      }
      if (fd.health_info && fd.health_info.blood_group) {
        score += 10;
      }
      if (fd.academic_info && Array.isArray(fd.academic_info) && fd.academic_info.length > 0) {
        score += 10;
      }
      if (fd.employment_info) {
        score += 10;
      }
      if (fd.emergency_contact && fd.emergency_contact.primary_name && fd.emergency_contact.primary_phone) {
        score += 10;
      }
      if (fd.references && Array.isArray(fd.references) && fd.references.length >= 1) {
        score += 10;
      }
      const uploadedDocs = (application.documents || []).filter((d) => d.status === 'uploaded' || d.status === 'verified').length;
      if (uploadedDocs >= 2) score += 15;
      else if (uploadedDocs >= 1) score += 8;

      if (fd.declaration && fd.declaration.agreed) {
        score += 5;
      }
      if (application.employee_signature) {
        score += 10;
      }
      if (application.thumb_impression || application.biometric_data?.fingerprint?.captured) {
        score += 5;
      }
      if (application.facial_photo || application.biometric_data?.facial_recognition?.captured) {
        score += 5;
      }
    } else {
      if (fd.employee_info && fd.employee_info.father_husband_name && fd.employee_info.dob && fd.employee_info.current_address) {
        score += 15;
      }
      if (fd.experience) {
        score += 10;
      }
      if (fd.academic_info) {
        score += 5;
      }
      if (fd.employment_record) {
        score += 10;
      }
      if (fd.references && Array.isArray(fd.references) && fd.references.length >= 1) {
        score += 10;
      }
      if (fd.medical) {
        score += 5;
      }
      if (fd.police_verification) {
        score += 10;
      }
      if (fd.guarantor && fd.guarantor.guarantor1_name) {
        score += 10;
      }
      const uploadedDocs = (application.documents || []).filter((d) => d.status === 'uploaded' || d.status === 'verified').length;
      if (uploadedDocs >= 2) score += 10;
      else if (uploadedDocs >= 1) score += 5;

      if (fd.declaration && fd.declaration.agreed) {
        score += 5;
      }
      if (application.employee_signature) {
        score += 5;
      }
      if (application.thumb_impression || application.biometric_data?.fingerprint?.captured) {
        score += 5;
      }
      if (application.facial_photo || application.biometric_data?.facial_recognition?.captured) {
        score += 5;
      }
    }

    return Math.min(100, Math.max(0, score));
  }

  public getApplications(
    params?: {
      search?: string;
      status?: string;
      branch_id?: string;
      employment_type?: string;
      sort_by?: 'created_date' | 'employee_name' | 'status' | 'form_progress' | 'submitted_date';
      sort_dir?: 'asc' | 'desc';
    },
    user?: User
  ): OnboardingApplication[] {
    let list = [...(this.data.applications || [])];

    // Authorization scoping
    if (user && user.role === 'hr') {
      const allowedBranchIds = user.assigned_branch_ids || [];
      list = list.filter((a) => allowedBranchIds.includes(a.branch_id));
    } else if (user && user.role === 'bm') {
      const allowedBranchIds = user.assigned_branch_ids || [];
      list = list.filter((a) => allowedBranchIds.includes(a.branch_id));
    }

    // Filter by branch_id
    if (params?.branch_id && params.branch_id !== 'all') {
      list = list.filter((a) => a.branch_id === params.branch_id);
    }

    // Filter by status with workflow groupings
    if (params?.status && params.status !== 'all') {
      if (params.status === 'submitted' || params.status === 'bm_review') {
        list = list.filter((a) => a.status === 'submitted' || a.status === 'bm_review');
      } else if (params.status === 'bm_approved') {
        list = list.filter((a) => a.status === 'bm_approved' || a.status === 'hr_review');
      } else if (params.status === 'returned_to_employee' || params.status === 'correction_required') {
        list = list.filter((a) => a.status === 'returned_to_employee' || a.status === 'correction_required');
      } else if (params.status === 'rejected') {
        list = list.filter((a) => a.status === 'rejected' || a.status === 'bm_rejected' || a.status === 'hr_rejected');
      } else {
        list = list.filter((a) => a.status === params.status);
      }
    }

    // Filter by employment_type
    if (params?.employment_type && params.employment_type !== 'all') {
      list = list.filter((a) => a.employment_type === params.employment_type);
    }

    // Search
    if (params?.search) {
      const q = params.search.toLowerCase().trim();
      list = list.filter((a) =>
        a.employee_name.toLowerCase().includes(q) ||
        a.application_id.toLowerCase().includes(q) ||
        a.cnic.toLowerCase().includes(q) ||
        a.mobile_number.toLowerCase().includes(q) ||
        a.position.toLowerCase().includes(q) ||
        a.department.toLowerCase().includes(q) ||
        (a.branch && a.branch.toLowerCase().includes(q))
      );
    }

    // Sorting
    const sortBy = params?.sort_by || 'created_date';
    const sortDir = params?.sort_dir || 'desc';

    list.sort((a, b) => {
      let valA: any = a[sortBy] || '';
      let valB: any = b[sortBy] || '';
      if (sortBy === 'created_date' || sortBy === 'submitted_date') {
        valA = new Date(a[sortBy] || 0).getTime();
        valB = new Date(b[sortBy] || 0).getTime();
      }
      if (valA < valB) return sortDir === 'asc' ? -1 : 1;
      if (valA > valB) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

    return list;
  }

  public getApplicationById(id: string, user?: User): OnboardingApplication | null {
    const app = (this.data.applications || []).find((a) => a.id === id || a.application_id === id);
    if (!app) return null;

    if (user && user.role === 'hr') {
      const allowedBranchIds = user.assigned_branch_ids || [];
      if (!allowedBranchIds.includes(app.branch_id)) return null;
    } else if (user && user.role === 'bm') {
      const allowedBranchIds = user.assigned_branch_ids || [];
      if (!allowedBranchIds.includes(app.branch_id)) return null;
    }

    return app;
  }

  public getApplicationByJoiningId(joiningId: string): OnboardingApplication | null {
    if (!joiningId || !joiningId.trim()) return null;
    const clean = joiningId.trim().toUpperCase();
    const app = (this.data.applications || []).find(
      (a) =>
        (a.application_id && a.application_id.toUpperCase().trim() === clean) ||
        (a.id && a.id.toUpperCase().trim() === clean)
    );
    return app || null;
  }

  public getApplicationByJoiningIdOrToken(identifier: string): OnboardingApplication | null {
    if (!identifier || !identifier.trim()) return null;
    const clean = identifier.trim().toUpperCase();
    const cleanDigits = identifier.replace(/[^0-9]/g, '');

    const app = (this.data.applications || []).find((a) => {
      const matchAppId = a.application_id && a.application_id.toUpperCase().trim() === clean;
      const matchId = a.id && a.id.toUpperCase().trim() === clean;
      const matchCnic =
        cleanDigits.length >= 11 &&
        a.cnic &&
        a.cnic.replace(/[^0-9]/g, '') === cleanDigits;
      return matchAppId || matchId || matchCnic;
    });
    return app || null;
  }

  public getApplicationByCnicAndMobile(cnic: string, mobile: string): OnboardingApplication | null {
    const normCnic = cnic.replace(/[^0-9]/g, '');
    const normMobile = mobile.replace(/[^0-9]/g, '');

    const app = (this.data.applications || []).find((a) => {
      const aCnic = a.cnic.replace(/[^0-9]/g, '');
      const aMobile = a.mobile_number.replace(/[^0-9]/g, '');
      const cnicMatch = aCnic === normCnic;
      const mobileMatch = aMobile.endsWith(normMobile.slice(-9)) || normMobile.endsWith(aMobile.slice(-9));
      return cnicMatch && mobileMatch;
    });

    return app || null;
  }

  public createApplication(input: CreateNewJoinerInput, hrUser: User): OnboardingApplication {
    const branch = this.data.branches.find((b) => b.id === input.branch_id);
    if (!branch) {
      throw new Error('Selected branch does not exist.');
    }
    if (!branch.active) {
      throw new Error('Cannot create a joiner in an inactive branch.');
    }

    if (hrUser.role === 'hr') {
      const allowedBranchIds = hrUser.assigned_branch_ids || [];
      if (!allowedBranchIds.includes(input.branch_id)) {
        throw new Error('You are not authorized to create joiners in this branch.');
      }
    }

    const zone = this.data.zones.find((z) => z.id === branch.zone_id);
    const joiningId = this.generateJoiningId();
    const now = new Date().toISOString();

    const initialDocs = this.getDefaultDocuments(input.employment_type).map((d) => ({
      ...d,
      application_id: joiningId
    }));

    const newApp: OnboardingApplication = {
      id: `app_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      application_id: joiningId,
      employee_name: input.employee_name.trim(),
      cnic: input.cnic.trim(),
      mobile_number: input.mobile_number.trim(),
      email: input.email ? input.email.trim() : '',
      position: input.position.trim(),
      department: input.department.trim(),
      branch_id: branch.id,
      branch: branch.code || branch.name,
      branch_name: branch.name,
      zone_id: branch.zone_id,
      zone: zone ? zone.name : '',
      zone_name: zone ? zone.name : '',
      employment_type: input.employment_type,
      expected_joining_date: input.expected_joining_date,
      status: 'draft',
      form_data: {},
      form_progress: 0,
      documents: initialDocs,
      created_by_hr_id: hrUser.id,
      created_by_hr_name: hrUser.full_name || hrUser.name,
      created_date: now,
      updated_date: now
    };

    if (!this.data.applications) {
      this.data.applications = [];
    }
    this.data.applications.unshift(newApp);
    this.persist();

    this.addAuditLog({
      user_id: hrUser.id,
      user_name: hrUser.full_name || hrUser.name,
      username: hrUser.username,
      user_role: hrUser.role,
      action: 'JOINER_CREATED',
      entity_type: 'APPLICATION',
      entity_id: newApp.id,
      details: {
        joining_id: newApp.application_id,
        employee_name: newApp.employee_name,
        position: newApp.position,
        branch: branch.code,
        employment_type: newApp.employment_type
      }
    });

    return newApp;
  }

  public updateApplicationDraft(
    id: string,
    formData: any,
    signature?: string,
    thumb?: string,
    biometricData?: any,
    facialPhoto?: string
  ): OnboardingApplication {
    const idx = (this.data.applications || []).findIndex((a) => a.id === id || a.application_id === id);
    if (idx === -1) {
      throw new Error('Onboarding application not found.');
    }

    const app = this.data.applications[idx];
    if (app.status === 'bm_review' || app.status === 'hr_review' || app.status === 'completed' || app.status === 'hr_approved') {
      throw new Error('Application is locked for review and cannot be edited until returned for correction.');
    }

    const updatedFormData = {
      ...(app.form_data || {}),
      ...(formData || {})
    };

    const updatedApp: OnboardingApplication = {
      ...app,
      form_data: updatedFormData,
      ...(signature !== undefined ? { employee_signature: signature } : {}),
      ...(thumb !== undefined ? { thumb_impression: thumb } : {}),
      ...(biometricData !== undefined ? { biometric_data: biometricData } : {}),
      ...(facialPhoto !== undefined ? { facial_photo: facialPhoto } : {}),
      status: app.status === 'draft' ? 'in_progress' : app.status,
      updated_date: new Date().toISOString()
    };

    updatedApp.form_progress = this.calculateProgress(updatedApp);

    this.data.applications[idx] = updatedApp;
    this.persist();

    return updatedApp;
  }

  public uploadDocument(
    applicationId: string,
    docData: {
      document_type: string;
      document_label: string;
      file_url: string;
      file_name?: string;
      file_size?: number;
      file_type?: string;
    }
  ): DocumentEntity {
    const idx = (this.data.applications || []).findIndex(
      (a) => a.id === applicationId || a.application_id === applicationId
    );
    if (idx === -1) {
      throw new Error('Application not found.');
    }

    const app = this.data.applications[idx];
    const now = new Date().toISOString();

    const existingDocIdx = (app.documents || []).findIndex((d) => d.document_type === docData.document_type);

    const docEntity: DocumentEntity = {
      id: existingDocIdx >= 0 ? app.documents[existingDocIdx].id : `doc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      application_id: app.application_id,
      document_type: docData.document_type,
      document_label: docData.document_label,
      file_url: docData.file_url,
      file_name: docData.file_name || 'document',
      file_size: docData.file_size || 0,
      file_type: docData.file_type || 'image/jpeg',
      status: 'uploaded',
      uploaded_date: now
    };

    if (!app.documents) app.documents = [];
    if (existingDocIdx >= 0) {
      app.documents[existingDocIdx] = docEntity;
    } else {
      app.documents.push(docEntity);
    }

    app.updated_date = now;
    app.form_progress = this.calculateProgress(app);
    this.data.applications[idx] = app;
    this.persist();

    return docEntity;
  }

  public submitApplication(id: string): OnboardingApplication {
    const idx = (this.data.applications || []).findIndex((a) => a.id === id || a.application_id === id);
    if (idx === -1) {
      throw new Error('Application not found.');
    }

    const app = this.data.applications[idx];
    const now = new Date().toISOString();

    app.status = 'bm_review';
    app.submitted_date = now;
    app.updated_date = now;
    app.form_progress = 100;

    this.data.applications[idx] = app;
    this.persist();

    this.addAuditLog({
      user_id: `emp_${app.id}`,
      user_name: app.employee_name,
      username: app.application_id,
      user_role: 'EMPLOYEE',
      action: 'APPLICATION_SUBMITTED',
      entity_type: 'APPLICATION',
      entity_id: app.id,
      details: {
        joining_id: app.application_id,
        employee_name: app.employee_name,
        branch: app.branch,
        submitted_date: now
      }
    });

    // Notify Branch Manager
    this.addNotification({
      recipient_role: 'bm',
      branch_id: app.branch_id,
      application_id: app.id,
      joining_id: app.application_id,
      title: 'New Application Submitted for Review',
      message: `${app.employee_name} has submitted digital onboarding dossier (${app.application_id}) for ${app.branch}.`,
      type: 'info'
    });

    return app;
  }

  // =========================================================================
  // PHASE 4: REVIEW, FIELD EDITS, CORRECTION & WORKFLOW ACTIONS
  // =========================================================================

  // 1. EDIT AUTHORIZED FIELDS (BM & HR CRITICAL PERMISSION)
  public editApplicationFields(
    appId: string,
    updates: {
      employee_name?: string;
      position?: string;
      department?: string;
      cnic?: string;
      mobile_number?: string;
      email?: string;
      expected_joining_date?: string;
      form_data?: any;
      field_changes: { field_path: string; field_label: string; old_value: any; new_value: any }[];
    },
    user: User
  ): OnboardingApplication {
    const idx = (this.data.applications || []).findIndex((a) => a.id === appId || a.application_id === appId);
    if (idx === -1) {
      throw new Error('Application not found.');
    }

    const app = this.data.applications[idx];
    const now = new Date().toISOString();

    // Check authorization
    if (user.role === 'bm') {
      const allowedBranchIds = user.assigned_branch_ids || [];
      if (!allowedBranchIds.includes(app.branch_id)) {
        throw new Error('You are not authorized to edit applications outside your assigned branch.');
      }
    } else if (user.role === 'hr') {
      const allowedBranchIds = user.assigned_branch_ids || [];
      if (!allowedBranchIds.includes(app.branch_id)) {
        throw new Error('You are not authorized to edit applications outside your assigned branches.');
      }
    }

    // Apply primary fields
    if (updates.employee_name !== undefined) app.employee_name = updates.employee_name.trim();
    if (updates.position !== undefined) app.position = updates.position.trim();
    if (updates.department !== undefined) app.department = updates.department.trim();
    if (updates.cnic !== undefined) app.cnic = updates.cnic.trim();
    if (updates.mobile_number !== undefined) app.mobile_number = updates.mobile_number.trim();
    if (updates.email !== undefined) app.email = updates.email.trim();
    if (updates.expected_joining_date !== undefined) app.expected_joining_date = updates.expected_joining_date;

    // Apply nested form data updates
    if (updates.form_data) {
      app.form_data = {
        ...(app.form_data || {}),
        ...updates.form_data
      };
    }

    app.updated_date = now;
    app.form_progress = this.calculateProgress(app);
    this.data.applications[idx] = app;
    this.persist();

    // Audit every individual changed field
    const actionType = user.role === 'bm' ? 'BM_FIELD_EDIT' : 'HR_FIELD_EDIT';
    const fieldChanges = updates.field_changes || [];

    if (fieldChanges.length > 0) {
      for (const change of fieldChanges) {
        this.addAuditLog({
          user_id: user.id,
          user_name: user.full_name || user.name,
          username: user.username,
          user_role: user.role,
          action: actionType,
          entity_type: 'APPLICATION',
          entity_id: app.id,
          old_value: change.old_value,
          new_value: change.new_value,
          details: {
            joining_id: app.application_id,
            field: change.field_label || change.field_path,
            old_value: change.old_value,
            new_value: change.new_value,
            editor: `${user.full_name || user.name} (${user.role.toUpperCase()})`,
            timestamp: now
          }
        });
      }
    } else {
      this.addAuditLog({
        user_id: user.id,
        user_name: user.full_name || user.name,
        username: user.username,
        user_role: user.role,
        action: actionType,
        entity_type: 'APPLICATION',
        entity_id: app.id,
        details: {
          joining_id: app.application_id,
          message: 'Updated application candidate details during review',
          editor: `${user.full_name || user.name} (${user.role.toUpperCase()})`,
          timestamp: now
        }
      });
    }

    return app;
  }

  // 2. BM REVIEW ACTION (APPROVE / RETURN FOR CORRECTION / REJECT)
  public bmReviewApplication(
    appId: string,
    review: {
      action: 'approve' | 'return_for_correction' | 'reject';
      comment?: string;
      signature?: string;
      section?: string;
      field?: string;
      reason?: string;
      rejection_reason?: string;
    },
    user: User
  ): OnboardingApplication {
    const idx = (this.data.applications || []).findIndex((a) => a.id === appId || a.application_id === appId);
    if (idx === -1) {
      throw new Error('Application not found.');
    }

    const app = this.data.applications[idx];
    const now = new Date().toISOString();

    // Verify BM branch authorization
    if (user.role === 'bm') {
      const allowedBranchIds = user.assigned_branch_ids || [];
      if (!allowedBranchIds.includes(app.branch_id)) {
        throw new Error('You can only review applications belonging to your assigned branch.');
      }
    }

    if (review.action === 'approve') {
      // Transition: bm_review -> hr_review (bm_approved)
      app.status = 'hr_review';
      app.bm_decision = {
        approved: true,
        bm_id: user.id,
        bm_name: user.full_name || user.name,
        bm_comment: review.comment || 'Verified and approved by Branch Manager.',
        bm_signature: review.signature || '',
        review_date: now
      };
      app.updated_date = now;

      this.data.applications[idx] = app;
      this.persist();

      this.addAuditLog({
        user_id: user.id,
        user_name: user.full_name || user.name,
        username: user.username,
        user_role: 'bm',
        action: 'BM_APPROVAL',
        entity_type: 'APPLICATION',
        entity_id: app.id,
        details: {
          joining_id: app.application_id,
          employee_name: app.employee_name,
          bm_comment: review.comment,
          next_stage: 'HR Final Review'
        }
      });

      // Notify HR
      this.addNotification({
        recipient_role: 'hr',
        branch_id: app.branch_id,
        application_id: app.id,
        joining_id: app.application_id,
        title: `BM Approved: ${app.employee_name}`,
        message: `Branch Manager ${user.full_name || user.name} approved onboarding dossier for ${app.employee_name} (${app.application_id}). Ready for HR review.`,
        type: 'success'
      });
    } else if (review.action === 'return_for_correction') {
      if (!review.section || !review.reason || !review.comment) {
        throw new Error('Correction Section, Reason, and Comment are required.');
      }

      app.status = 'returned_to_employee';
      app.updated_date = now;

      const correctionItem: CorrectionHistoryItem = {
        id: `corr_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
        section: review.section,
        field: review.field || '',
        reason: review.reason,
        comment: review.comment,
        requested_by_id: user.id,
        requested_by_name: user.full_name || user.name,
        requested_by_role: 'bm',
        requested_date: now,
        status: 'pending'
      };

      if (!app.correction_history) app.correction_history = [];
      app.correction_history.unshift(correctionItem);

      this.data.applications[idx] = app;
      this.persist();

      this.addAuditLog({
        user_id: user.id,
        user_name: user.full_name || user.name,
        username: user.username,
        user_role: 'bm',
        action: 'BM_CORRECTION_REQUESTED',
        entity_type: 'APPLICATION',
        entity_id: app.id,
        details: {
          joining_id: app.application_id,
          section: review.section,
          field: review.field,
          reason: review.reason,
          comment: review.comment
        }
      });

      // Notify Employee
      this.addNotification({
        recipient_id: app.id,
        recipient_role: 'employee',
        application_id: app.id,
        joining_id: app.application_id,
        title: 'Correction Required for your Application',
        message: `Branch Manager requested correction in section "${review.section}": ${review.reason}. Please update and resubmit.`,
        type: 'warning'
      });
    } else if (review.action === 'reject') {
      if (!review.rejection_reason) {
        throw new Error('Rejection reason is required.');
      }

      app.status = 'bm_rejected';
      app.rejection_reason = review.rejection_reason;
      app.rejection_comment = review.comment || review.rejection_reason;
      app.updated_date = now;

      this.data.applications[idx] = app;
      this.persist();

      this.addAuditLog({
        user_id: user.id,
        user_name: user.full_name || user.name,
        username: user.username,
        user_role: 'bm',
        action: 'BM_REJECTED',
        entity_type: 'APPLICATION',
        entity_id: app.id,
        details: {
          joining_id: app.application_id,
          reason: review.rejection_reason,
          comment: review.comment
        }
      });

      // Notify Employee
      this.addNotification({
        recipient_id: app.id,
        recipient_role: 'employee',
        application_id: app.id,
        joining_id: app.application_id,
        title: 'Application Rejected by Branch Manager',
        message: `Your application has been rejected: ${review.rejection_reason}`,
        type: 'error'
      });
    } else {
      throw new Error('Invalid BM review action.');
    }

    return app;
  }

  // 3. HR REVIEW ACTION (APPROVE / RETURN FOR CORRECTION / REJECT)
  public hrReviewApplication(
    appId: string,
    review: {
      action: 'approve' | 'return_for_correction' | 'reject';
      comment?: string;
      section?: string;
      field?: string;
      reason?: string;
      rejection_reason?: string;
    },
    user: User
  ): OnboardingApplication {
    const idx = (this.data.applications || []).findIndex((a) => a.id === appId || a.application_id === appId);
    if (idx === -1) {
      throw new Error('Application not found.');
    }

    const app = this.data.applications[idx];
    const now = new Date().toISOString();

    // Verify HR scope
    if (user.role === 'hr') {
      const allowedBranchIds = user.assigned_branch_ids || [];
      if (!allowedBranchIds.includes(app.branch_id)) {
        throw new Error('You are not authorized to review applications outside your assigned branches.');
      }
    }

    if (review.action === 'approve') {
      // Step 1: HR Approval
      app.status = 'hr_approved';
      app.hr_decision = {
        approved: true,
        hr_id: user.id,
        hr_name: user.full_name || user.name,
        hr_comment: review.comment || 'Verified and approved by HR.',
        review_date: now
      };
      app.updated_date = now;

      this.data.applications[idx] = app;
      this.persist();

      this.addAuditLog({
        user_id: user.id,
        user_name: user.full_name || user.name,
        username: user.username,
        user_role: 'hr',
        action: 'HR_APPROVAL',
        entity_type: 'APPLICATION',
        entity_id: app.id,
        details: {
          joining_id: app.application_id,
          employee_name: app.employee_name,
          hr_comment: review.comment,
          status: 'hr_approved'
        }
      });

      // Step 2: Auto-trigger Finalization (PDF Generation + Digital Employee Record + onboarding_completed)
      return this.finalizeApplication(app.id, user);
    } else if (review.action === 'return_for_correction') {
      if (!review.section || !review.reason || !review.comment) {
        throw new Error('Correction Section, Reason, and Comment are required.');
      }

      app.status = 'returned_to_employee';
      app.updated_date = now;

      const correctionItem: CorrectionHistoryItem = {
        id: `corr_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
        section: review.section,
        field: review.field || '',
        reason: review.reason,
        comment: review.comment,
        requested_by_id: user.id,
        requested_by_name: user.full_name || user.name,
        requested_by_role: 'hr',
        requested_date: now,
        status: 'pending'
      };

      if (!app.correction_history) app.correction_history = [];
      app.correction_history.unshift(correctionItem);

      this.data.applications[idx] = app;
      this.persist();

      this.addAuditLog({
        user_id: user.id,
        user_name: user.full_name || user.name,
        username: user.username,
        user_role: 'hr',
        action: 'HR_CORRECTION_REQUESTED',
        entity_type: 'APPLICATION',
        entity_id: app.id,
        details: {
          joining_id: app.application_id,
          section: review.section,
          field: review.field,
          reason: review.reason,
          comment: review.comment
        }
      });

      // Notify Employee
      this.addNotification({
        recipient_id: app.id,
        recipient_role: 'employee',
        application_id: app.id,
        joining_id: app.application_id,
        title: 'Correction Required from HR',
        message: `HR requested correction in section "${review.section}": ${review.reason}. Please update and resubmit.`,
        type: 'warning'
      });
    } else if (review.action === 'reject') {
      if (!review.rejection_reason) {
        throw new Error('Rejection reason is required.');
      }

      app.status = 'hr_rejected';
      app.rejection_reason = review.rejection_reason;
      app.rejection_comment = review.comment || review.rejection_reason;
      app.updated_date = now;

      this.data.applications[idx] = app;
      this.persist();

      this.addAuditLog({
        user_id: user.id,
        user_name: user.full_name || user.name,
        username: user.username,
        user_role: 'hr',
        action: 'HR_REJECTED',
        entity_type: 'APPLICATION',
        entity_id: app.id,
        details: {
          joining_id: app.application_id,
          reason: review.rejection_reason,
          comment: review.comment
        }
      });

      // Notify Employee & BM
      this.addNotification({
        recipient_id: app.id,
        recipient_role: 'employee',
        application_id: app.id,
        joining_id: app.application_id,
        title: 'Application Rejected by HR',
        message: `Your application has been rejected by HR: ${review.rejection_reason}`,
        type: 'error'
      });
    } else {
      throw new Error('Invalid HR review action.');
    }

    return app;
  }

  // 4. VERIFY DOCUMENT (BM & HR)
  public verifyDocument(
    appId: string,
    docId: string,
    statusData: { status: 'verified' | 'rejected' | 'reupload_required'; comments?: string },
    user: User
  ): { document: DocumentEntity; application: OnboardingApplication } {
    const idx = (this.data.applications || []).findIndex((a) => a.id === appId || a.application_id === appId);
    if (idx === -1) {
      throw new Error('Application not found.');
    }

    const app = this.data.applications[idx];
    const docIdx = (app.documents || []).findIndex((d) => d.id === docId);
    if (docIdx === -1) {
      throw new Error('Document not found in application.');
    }

    if ((statusData.status === 'rejected' || statusData.status === 'reupload_required') && !statusData.comments) {
      throw new Error('Comment is mandatory when rejecting or requesting re-upload of a document.');
    }

    const now = new Date().toISOString();
    const currentDoc = app.documents[docIdx];

    const updatedDoc: DocumentEntity = {
      ...currentDoc,
      status: statusData.status,
      comments: statusData.comments || '',
      verified_by: user.id,
      verified_by_name: user.full_name || user.name,
      verified_date: now
    };

    app.documents[docIdx] = updatedDoc;
    app.updated_date = now;
    this.data.applications[idx] = app;
    this.persist();

    this.addAuditLog({
      user_id: user.id,
      user_name: user.full_name || user.name,
      username: user.username,
      user_role: user.role,
      action: 'DOCUMENT_STATUS_UPDATED',
      entity_type: 'DOCUMENT',
      entity_id: updatedDoc.id,
      details: {
        joining_id: app.application_id,
        document_label: updatedDoc.document_label,
        status: statusData.status,
        comments: statusData.comments,
        reviewer: `${user.full_name || user.name} (${user.role.toUpperCase()})`
      }
    });

    if (statusData.status === 'reupload_required' || statusData.status === 'rejected') {
      this.addNotification({
        recipient_id: app.id,
        recipient_role: 'employee',
        application_id: app.id,
        joining_id: app.application_id,
        title: `Document ${statusData.status === 'reupload_required' ? 'Re-upload Required' : 'Rejected'}`,
        message: `${updatedDoc.document_label}: ${statusData.comments}`,
        type: 'warning'
      });
    }

    return { document: updatedDoc, application: app };
  }

  // 5. EMPLOYEE RESUBMIT APPLICATION AFTER CORRECTION
  public resubmitApplication(appId: string): OnboardingApplication {
    const idx = (this.data.applications || []).findIndex((a) => a.id === appId || a.application_id === appId);
    if (idx === -1) {
      throw new Error('Application not found.');
    }

    const app = this.data.applications[idx];
    const now = new Date().toISOString();

    // Mark pending corrections as resolved
    if (app.correction_history && app.correction_history.length > 0) {
      app.correction_history = app.correction_history.map((item) => {
        if (item.status === 'pending') {
          return {
            ...item,
            status: 'resolved',
            resolved_date: now
          };
        }
        return item;
      });
    }

    // Return to BM review
    app.status = 'bm_review';
    app.submitted_date = now;
    app.updated_date = now;
    app.form_progress = 100;

    this.data.applications[idx] = app;
    this.persist();

    this.addAuditLog({
      user_id: `emp_${app.id}`,
      user_name: app.employee_name,
      username: app.application_id,
      user_role: 'EMPLOYEE',
      action: 'EMPLOYEE_RESUBMITTED',
      entity_type: 'APPLICATION',
      entity_id: app.id,
      details: {
        joining_id: app.application_id,
        employee_name: app.employee_name,
        branch: app.branch,
        resubmitted_date: now
      }
    });

    // Notify BM
    this.addNotification({
      recipient_role: 'bm',
      branch_id: app.branch_id,
      application_id: app.id,
      joining_id: app.application_id,
      title: 'Application Resubmitted with Corrections',
      message: `${app.employee_name} (${app.application_id}) has completed requested corrections and resubmitted for BM review.`,
      type: 'info'
    });

    // Notify HR
    this.addNotification({
      recipient_role: 'hr',
      branch_id: app.branch_id,
      application_id: app.id,
      joining_id: app.application_id,
      title: 'Correction Resubmitted by Candidate',
      message: `${app.employee_name} (${app.application_id}) has resubmitted their onboarding application.`,
      type: 'info'
    });

    return app;
  }

  // =========================================================================
  // PHASE 5: FINALIZATION, DIGITAL EMPLOYEE RECORD, & PDF GENERATION
  // =========================================================================

  public finalizeApplication(appId: string, user: User): OnboardingApplication {
    const idx = (this.data.applications || []).findIndex((a) => a.id === appId || a.application_id === appId);
    if (idx === -1) {
      throw new Error('Application not found.');
    }

    const app = this.data.applications[idx];
    const now = new Date().toISOString();

    // Verify user authorization for finalization
    if (user.role === 'hr') {
      const allowedBranchIds = user.assigned_branch_ids || [];
      if (!allowedBranchIds.includes(app.branch_id)) {
        throw new Error('You are not authorized to finalize applications outside your assigned branches.');
      }
    } else if (user.role !== 'admin') {
      throw new Error('Only HR Specialists and Main Administrators can finalize onboarding.');
    }

    // Generate Digital Employee Record ID
    const digitalRecordId = `der_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const auditRef = `aud_final_${Date.now()}`;

    // Get verified documents
    const verifiedDocuments = (app.documents || []).filter((d) => d.status === 'verified');

    // Create Digital Employee Record
    // CRITICAL: NO Employee Code is generated. Joining ID remains the permanent onboarding identifier!
    const digitalRecord: DigitalEmployeeRecord = {
      id: digitalRecordId,
      joining_id: app.application_id, // E.g. POSTEX-JOIN-2026-001293
      employee_name: app.employee_name,
      cnic: app.cnic,
      mobile: app.mobile_number,
      email: app.email,
      position: app.position,
      department: app.department,
      branch: app.branch || app.branch_name || 'Assigned Branch',
      branch_id: app.branch_id,
      zone: app.zone || app.zone_name || 'Assigned Zone',
      zone_id: app.zone_id,
      employment_type: app.employment_type,
      joining_date: app.expected_joining_date,
      status: 'onboarding_completed',
      final_documents: verifiedDocuments.length > 0 ? verifiedDocuments : (app.documents || []),
      biometric_data: app.biometric_data,
      approval_details: {
        bm_approver_id: app.bm_decision?.bm_id,
        bm_approver_name: app.bm_decision?.bm_name,
        bm_approval_date: app.bm_decision?.review_date,
        bm_comment: app.bm_decision?.bm_comment,
        hr_approver_id: user.id,
        hr_approver_name: user.full_name || user.name,
        hr_approval_date: now,
        hr_comment: app.hr_decision?.hr_comment || 'Verified and approved by HR.'
      },
      audit_reference: auditRef,
      pdf_generated: true,
      pdf_url: `/api/applications/${app.id}/pdf`,
      created_date: now
    };

    if (!this.data.digital_employee_records) {
      this.data.digital_employee_records = [];
    }

    // Avoid duplicate record if previously created
    const existingDerIdx = this.data.digital_employee_records.findIndex(
      (r) => r.joining_id === app.application_id || r.id === app.digital_record_id
    );
    if (existingDerIdx >= 0) {
      this.data.digital_employee_records[existingDerIdx] = digitalRecord;
    } else {
      this.data.digital_employee_records.unshift(digitalRecord);
    }

    // Update application status to onboarding_completed
    app.status = 'onboarding_completed';
    app.digital_record_id = digitalRecord.id;
    app.finalized_date = now;
    app.updated_date = now;
    this.data.applications[idx] = app;
    this.persist();

    // 1. Audit Log: PDF_GENERATED
    this.addAuditLog({
      user_id: user.id,
      user_name: user.full_name || user.name,
      username: user.username,
      user_role: user.role,
      action: 'PDF_GENERATED',
      entity_type: 'APPLICATION',
      entity_id: app.id,
      details: {
        joining_id: app.application_id,
        employee_name: app.employee_name,
        pdf_title: `POSTEX Official Joining Dossier - ${app.application_id}`,
        timestamp: now
      }
    });

    // 2. Audit Log: DIGITAL_RECORD_CREATED
    this.addAuditLog({
      user_id: user.id,
      user_name: user.full_name || user.name,
      username: user.username,
      user_role: user.role,
      action: 'DIGITAL_RECORD_CREATED',
      entity_type: 'DIGITAL_RECORD',
      entity_id: digitalRecord.id,
      details: {
        joining_id: app.application_id,
        employee_name: app.employee_name,
        position: app.position,
        department: app.department,
        branch: app.branch,
        zone: app.zone
      }
    });

    // 3. Audit Log: ONBOARDING_COMPLETED
    this.addAuditLog({
      user_id: user.id,
      user_name: user.full_name || user.name,
      username: user.username,
      user_role: user.role,
      action: 'ONBOARDING_COMPLETED',
      entity_type: 'APPLICATION',
      entity_id: app.id,
      details: {
        joining_id: app.application_id,
        employee_name: app.employee_name,
        status: 'onboarding_completed',
        audit_reference: auditRef,
        finalized_by: `${user.full_name || user.name} (${user.role.toUpperCase()})`
      }
    });

    // Notify Employee
    this.addNotification({
      recipient_id: app.id,
      recipient_role: 'employee',
      application_id: app.id,
      joining_id: app.application_id,
      title: 'Onboarding Completed & Joining Dossier Ready!',
      message: `Congratulations ${app.employee_name}! Your onboarding is completed. Your official POSTEX Joining Dossier PDF is now available for download.`,
      type: 'success'
    });

    // Notify Branch Manager
    this.addNotification({
      recipient_role: 'bm',
      branch_id: app.branch_id,
      application_id: app.id,
      joining_id: app.application_id,
      title: `Onboarding Finalized: ${app.employee_name}`,
      message: `Onboarding process completed for ${app.employee_name} (${app.application_id}). Digital record created for ${app.branch}.`,
      type: 'success'
    });

    // Notify HR
    this.addNotification({
      recipient_role: 'hr',
      branch_id: app.branch_id,
      application_id: app.id,
      joining_id: app.application_id,
      title: `Digital Record Created: ${app.employee_name}`,
      message: `Final dossier archived under Joining ID ${app.application_id} with complete BM and HR approval audit logs.`,
      type: 'info'
    });

    return app;
  }

  // GET DIGITAL EMPLOYEE RECORDS (Respects RBAC permissions)
  public getDigitalEmployeeRecords(
    filters: {
      search?: string;
      zone_id?: string;
      branch_id?: string;
      employment_type?: string;
    } = {},
    user: User
  ): DigitalEmployeeRecord[] {
    let list = this.data.digital_employee_records || [];

    // Role-based filtering
    if (user.role === 'hr') {
      const allowedBranchIds = user.assigned_branch_ids || [];
      list = list.filter((r) => allowedBranchIds.includes(r.branch_id));
    } else if (user.role === 'bm') {
      const allowedBranchIds = user.assigned_branch_ids || [];
      list = list.filter((r) => allowedBranchIds.includes(r.branch_id));
    } else if (user.role !== 'admin') {
      return [];
    }

    if (filters.search) {
      const s = filters.search.toLowerCase().trim();
      list = list.filter(
        (r) =>
          r.employee_name.toLowerCase().includes(s) ||
          r.joining_id.toLowerCase().includes(s) ||
          r.cnic.includes(s) ||
          r.mobile.includes(s) ||
          r.position.toLowerCase().includes(s) ||
          r.department.toLowerCase().includes(s) ||
          r.branch.toLowerCase().includes(s) ||
          r.zone.toLowerCase().includes(s)
      );
    }

    if (filters.zone_id) {
      list = list.filter((r) => r.zone_id === filters.zone_id);
    }

    if (filters.branch_id) {
      list = list.filter((r) => r.branch_id === filters.branch_id);
    }

    if (filters.employment_type) {
      list = list.filter((r) => r.employment_type === filters.employment_type);
    }

    return list;
  }

  public getDigitalEmployeeRecordById(idOrJoiningId: string, user: User): DigitalEmployeeRecord | null {
    const record = (this.data.digital_employee_records || []).find(
      (r) => r.id === idOrJoiningId || r.joining_id === idOrJoiningId
    );
    if (!record) return null;

    if (user.role === 'hr' || user.role === 'bm') {
      const allowedBranchIds = user.assigned_branch_ids || [];
      if (!allowedBranchIds.includes(record.branch_id)) {
        return null;
      }
    } else if (user.role !== 'admin') {
      return null;
    }

    return record;
  }

  // =========================================================================
  // REPORTING & ANALYTICS ENGINE
  // =========================================================================

  public getReportMetrics(filters: ReportFilter = {}, user: User): ReportMetrics {
    // 1. Fetch authorized applications
    const apps = this.getApplications(
      {
        branch_id: filters.branch_id,
        employment_type: filters.employment_type,
        status: filters.status
      },
      user
    );

    // Apply zone filter if provided
    let filteredApps = apps;
    if (filters.zone_id) {
      filteredApps = filteredApps.filter((a) => a.zone_id === filters.zone_id);
    }

    // Apply date range filters if provided
    if (filters.start_date) {
      const start = new Date(filters.start_date).getTime();
      filteredApps = filteredApps.filter((a) => new Date(a.created_date).getTime() >= start);
    }
    if (filters.end_date) {
      const end = new Date(filters.end_date).getTime() + 86400000;
      filteredApps = filteredApps.filter((a) => new Date(a.created_date).getTime() <= end);
    }

    // 2. Compute status KPIs
    const total_joiners = filteredApps.length;
    const completed = filteredApps.filter(
      (a) => a.status === 'onboarding_completed' || a.status === 'completed' || a.status === 'hr_approved'
    ).length;
    const pending_bm_review = filteredApps.filter(
      (a) => a.status === 'bm_review' || a.status === 'submitted'
    ).length;
    const pending_hr_review = filteredApps.filter(
      (a) => a.status === 'hr_review' || a.status === 'bm_approved'
    ).length;
    const correction_cases = filteredApps.filter(
      (a) => a.status === 'returned_to_employee' || a.status === 'correction_required'
    ).length;
    const rejected = filteredApps.filter(
      (a) => a.status === 'bm_rejected' || a.status === 'hr_rejected' || a.status === 'rejected'
    ).length;

    // 3. Document Metrics
    let pending_documents = 0;
    let rejected_documents = 0;
    let verified_documents = 0;

    filteredApps.forEach((a) => {
      (a.documents || []).forEach((doc) => {
        if (doc.status === 'verified') verified_documents++;
        else if (doc.status === 'rejected' || doc.status === 'reupload_required') rejected_documents++;
        else pending_documents++;
      });
    });

    // 4. Breakdown By Zone
    const zones = this.getZones();
    const by_zone = zones.map((z) => {
      const zApps = filteredApps.filter((a) => a.zone_id === z.id);
      return {
        zone_id: z.id,
        zone_name: z.name,
        count: zApps.length,
        completed: zApps.filter(
          (a) => a.status === 'onboarding_completed' || a.status === 'completed' || a.status === 'hr_approved'
        ).length
      };
    });

    // 5. Breakdown By Branch
    const branches = this.getBranches();
    const by_branch = branches.map((b) => {
      const bApps = filteredApps.filter((a) => a.branch_id === b.id);
      return {
        branch_id: b.id,
        branch_name: b.name,
        zone_name: b.zone_name || 'Zone',
        count: bApps.length,
        completed: bApps.filter(
          (a) => a.status === 'onboarding_completed' || a.status === 'completed' || a.status === 'hr_approved'
        ).length
      };
    });

    // 6. Breakdown By Employment Type
    const execCount = filteredApps.filter((a) => a.employment_type === 'Executive').length;
    const nonExecCount = filteredApps.filter((a) => a.employment_type === 'Non-Executive').length;
    const by_employment_type = [
      { type: 'Executive (Staff & Corporate)', count: execCount },
      { type: 'Non-Executive (Riders & Warehouse)', count: nonExecCount }
    ];

    // 7. Date-wise Onboarding Trend (Past 14 Days)
    const dateMap = new Map<string, number>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      dateMap.set(dateStr, 0);
    }

    filteredApps.forEach((a) => {
      const d = (a.created_date || '').split('T')[0];
      if (dateMap.has(d)) {
        dateMap.set(d, (dateMap.get(d) || 0) + 1);
      }
    });

    const date_wise = Array.from(dateMap.entries()).map(([date, count]) => ({ date, count }));

    // 8. Recent Completions
    const recent_completions = this.getDigitalEmployeeRecords({}, user).slice(0, 10);

    return {
      total_joiners,
      completed,
      pending_bm_review,
      pending_hr_review,
      correction_cases,
      rejected,
      pending_documents,
      rejected_documents,
      verified_documents,
      by_zone,
      by_branch,
      by_employment_type,
      date_wise,
      recent_completions
    };
  }

  // EXPORT CSV REPORT (Strictly authorized data)
  public exportReportCsv(filters: ReportFilter = {}, user: User): string {
    const apps = this.getApplications(
      {
        branch_id: filters.branch_id,
        employment_type: filters.employment_type,
        status: filters.status
      },
      user
    );

    const headers = [
      'Joining ID',
      'Employee Name',
      'CNIC',
      'Mobile',
      'Email',
      'Position',
      'Department',
      'Zone',
      'Branch',
      'Employment Track',
      'Status',
      'Expected Joining Date',
      'Created Date',
      'BM Approver',
      'HR Approver'
    ];

    const escapeCsv = (val: any) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = apps.map((a) => [
      escapeCsv(a.application_id),
      escapeCsv(a.employee_name),
      escapeCsv(a.cnic),
      escapeCsv(a.mobile_number),
      escapeCsv(a.email || 'N/A'),
      escapeCsv(a.position),
      escapeCsv(a.department),
      escapeCsv(a.zone || a.zone_name || 'N/A'),
      escapeCsv(a.branch || a.branch_name || 'N/A'),
      escapeCsv(a.employment_type),
      escapeCsv(a.status),
      escapeCsv(a.expected_joining_date),
      escapeCsv(a.created_date ? a.created_date.split('T')[0] : 'N/A'),
      escapeCsv(a.bm_decision?.bm_name || 'N/A'),
      escapeCsv(a.hr_decision?.hr_name || 'N/A')
    ]);

    this.addAuditLog({
      user_id: user.id,
      user_name: user.full_name || user.name,
      username: user.username,
      user_role: user.role,
      action: 'REPORTS_EXPORTED',
      entity_type: 'REPORT',
      entity_id: `export_${Date.now()}`,
      details: {
        record_count: apps.length,
        format: 'CSV',
        filters
      }
    });

    return [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  }

  // =========================================================================
  // NOTIFICATIONS ENGINE
  // =========================================================================

  public addNotification(notif: Omit<AppNotification, 'id' | 'created_date' | 'read'>): AppNotification {
    const newNotif: AppNotification = {
      ...notif,
      id: `notif_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      read: false,
      created_date: new Date().toISOString()
    };

    if (!this.data.notifications) this.data.notifications = [];
    this.data.notifications.unshift(newNotif);

    if (this.data.notifications.length > 200) {
      this.data.notifications = this.data.notifications.slice(0, 200);
    }
    this.persist();
    return newNotif;
  }

  public getStaffNotifications(user: User): AppNotification[] {
    const list = this.data.notifications || [];
    if (user.role === 'admin') {
      return list;
    }
    if (user.role === 'hr') {
      const allowedBranchIds = user.assigned_branch_ids || [];
      return list.filter((n) =>
        n.recipient_role === 'hr' ||
        n.recipient_role === 'all' ||
        (n.branch_id && allowedBranchIds.includes(n.branch_id))
      );
    }
    if (user.role === 'bm') {
      const allowedBranchIds = user.assigned_branch_ids || [];
      return list.filter((n) =>
        n.recipient_role === 'bm' ||
        n.recipient_role === 'all' ||
        (n.branch_id && allowedBranchIds.includes(n.branch_id))
      );
    }
    return [];
  }

  public getEmployeeNotifications(applicationId: string): AppNotification[] {
    const list = this.data.notifications || [];
    return list.filter((n) => n.recipient_id === applicationId || n.application_id === applicationId);
  }

  public markNotificationRead(id: string): boolean {
    const notif = (this.data.notifications || []).find((n) => n.id === id);
    if (!notif) return false;
    notif.read = true;
    this.persist();
    return true;
  }

  public markAllStaffNotificationsRead(user: User): void {
    const notifs = this.getStaffNotifications(user);
    notifs.forEach((n) => (n.read = true));
    this.persist();
  }

  public markAllEmployeeNotificationsRead(applicationId: string): void {
    const notifs = this.getEmployeeNotifications(applicationId);
    notifs.forEach((n) => (n.read = true));
    this.persist();
  }

  // --- SETTINGS ---
  public getSettings(): OrganizationSettings {
    return this.data.settings || DEFAULT_SETTINGS;
  }

  public updateSettings(updates: Partial<OrganizationSettings>, user: User): OrganizationSettings {
    this.data.settings = {
      ...this.getSettings(),
      ...updates,
      updated_by: `${user.name} (${user.role})`,
      updated_date: new Date().toISOString()
    };
    this.persist();
    return this.data.settings;
  }

  // --- AUDIT LOGS ---
  public addAuditLog(log: Omit<AuditLog, 'id' | 'created_date'>): AuditLog {
    const newLog: AuditLog = {
      ...log,
      id: `aud_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      created_date: new Date().toISOString()
    };
    this.data.auditLogs.unshift(newLog);
    if (this.data.auditLogs.length > 500) {
      this.data.auditLogs = this.data.auditLogs.slice(0, 500);
    }
    this.persist();
    return newLog;
  }

  public getAuditLogs(): AuditLog[] {
    return this.data.auditLogs;
  }

  // --- LOGIN HISTORY ---
  public recordLoginHistory(item: Omit<LoginHistoryItem, 'id' | 'timestamp'>) {
    const newItem: LoginHistoryItem = {
      ...item,
      id: `lh_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toISOString()
    };
    this.data.loginHistory.unshift(newItem);
    if (this.data.loginHistory.length > 100) {
      this.data.loginHistory = this.data.loginHistory.slice(0, 100);
    }
    this.persist();
  }

  public getLoginHistory(): LoginHistoryItem[] {
    return this.data.loginHistory;
  }

  // --- STATS ---
  public getStats(): { kpis: DashboardKPIs; zoneSummary: ZoneSummaryItem[] } {
    const total_zones = this.data.zones.length;
    const active_zones = this.data.zones.filter((z) => z.active).length;
    const total_branches = this.data.branches.length;
    const active_branches = this.data.branches.filter((b) => b.active).length;
    const inactive_branches = total_branches - active_branches;

    const zoneSummary: ZoneSummaryItem[] = this.data.zones.map((z) => {
      const branches = this.data.branches.filter((b) => b.zone_id === z.id);
      return {
        zone_id: z.id,
        zone_name: z.name,
        zone_code: z.code,
        active: z.active,
        total_branches: branches.length,
        active_branches: branches.filter((b) => b.active).length
      };
    });

    return {
      kpis: {
        total_zones,
        active_zones,
        total_branches,
        active_branches,
        inactive_branches
      },
      zoneSummary
    };
  }

  // --- ORGANIZATION TREE ---
  public getOrganizationTree() {
    const settings = this.getSettings();
    const zones = this.data.zones.map((zone) => {
      const branches = this.data.branches.filter((b) => b.zone_id === zone.id);
      return {
        ...zone,
        branch_count: branches.length,
        active_branch_count: branches.filter((b) => b.active).length,
        branches
      };
    });

    return {
      company: {
        name: settings.company_name,
        logo: settings.logo,
        email: settings.email,
        phone: settings.phone,
        address: settings.address,
        website: settings.website,
        total_zones: zones.length,
        active_zones: zones.filter((z) => z.active).length,
        total_branches: this.data.branches.length,
        active_branches: this.data.branches.filter((b) => b.active).length
      },
      zones
    };
  }
}

export const db = new Database();
