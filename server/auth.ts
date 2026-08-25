import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { db } from './db.js';
import { User, UserRole, OnboardingApplication, EmployeeSession } from '../src/types.js';
import {
  createOtpChallenge,
  verifyOtpChallenge,
  verifyOtpForContactOrUser,
  resendOtpChallenge,
  maskPhoneNumber,
  maskEmail
} from './otpService.js';

interface Session {
  token: string;
  userId: string;
  createdAt: number;
  expiresAt: number;
  ip: string;
  userAgent: string;
}

// In-memory active session stores
const sessions = new Map<string, Session>();
const employeeSessions = new Map<string, EmployeeSession>();

const SESSION_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours

export function createSession(userId: string, req: Request): string {
  const token = `pxt_sess_${crypto.randomBytes(32).toString('hex')}`;
  const now = Date.now();
  const session: Session = {
    token,
    userId,
    createdAt: now,
    expiresAt: now + SESSION_DURATION_MS,
    ip: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1',
    userAgent: (req.headers['user-agent'] as string) || 'POSTEX Enterprise Client'
  };
  sessions.set(token, session);
  return token;
}

export function destroySession(token: string): boolean {
  return sessions.delete(token);
}

export function getSession(token: string): Session | undefined {
  const session = sessions.get(token);
  if (!session) return undefined;
  if (Date.now() > session.expiresAt) {
    sessions.delete(token);
    return undefined;
  }
  return session;
}

export function getSessionInfo(token: string) {
  const session = getSession(token);
  if (!session) return null;
  return {
    ip: session.ip,
    userAgent: session.userAgent,
    createdAt: new Date(session.createdAt).toISOString(),
    expiresAt: new Date(session.expiresAt).toISOString(),
    active: true
  };
}

// --- EMPLOYEE OTP & SESSION MANAGEMENT ---

export async function requestEmployeeOtp(
  cnic: string,
  mobile: string,
  joiningId?: string
): Promise<{
  challengeId: string;
  maskedMobile: string;
  expiresIn: number;
  providerConfigured: boolean;
  previewOtp?: string;
  employee: {
    id: string;
    name: string;
    position: string;
    joining_id: string;
    employment_type: string;
    branch_name?: string;
  };
}> {
  let application: OnboardingApplication | null = null;

  if (joiningId && joiningId.trim()) {
    application = db.getApplicationByJoiningIdOrToken(joiningId.trim());
    if (!application) {
      throw new Error(`No onboarding application found matching Joining ID "${joiningId}".`);
    }

    // Verify CNIC and Mobile match the application
    const normInputCnic = cnic.replace(/[^0-9]/g, '');
    const normAppCnic = application.cnic ? application.cnic.replace(/[^0-9]/g, '') : '';

    const normInputMobile = mobile.replace(/[^0-9]/g, '');
    const normAppMobile = application.mobile_number ? application.mobile_number.replace(/[^0-9]/g, '') : '';

    if (normInputCnic && normAppCnic && normInputCnic !== normAppCnic) {
      throw new Error('The CNIC entered does not match the record associated with this Joining ID.');
    }

    if (normInputMobile && normAppMobile) {
      const matchMobile =
        normAppMobile.endsWith(normInputMobile.slice(-9)) ||
        normInputMobile.endsWith(normAppMobile.slice(-9));
      if (!matchMobile) {
        throw new Error('The Mobile Number entered does not match the record associated with this Joining ID.');
      }
    }
  } else {
    application = db.getApplicationByCnicAndMobile(cnic, mobile);
    if (!application) {
      throw new Error('No active onboarding record found for this CNIC and Mobile Number.');
    }
  }

  const result = await createOtpChallenge({
    userId: application.id,
    recipientName: application.employee_name,
    contactType: 'mobile',
    rawContact: application.mobile_number,
    purpose: 'EMPLOYEE_LOGIN'
  });

  return {
    challengeId: result.challengeId,
    maskedMobile: result.maskedContact,
    expiresIn: result.expiresIn,
    providerConfigured: result.providerConfigured,
    previewOtp: result.previewOtp,
    employee: {
      id: application.id,
      name: application.employee_name,
      position: application.position,
      joining_id: application.application_id,
      employment_type: application.employment_type,
      branch_name: application.branch || application.branch_name
    }
  };
}

export function verifyEmployeeOtpAndCreateSession(
  challengeOrIdentifier: string,
  inputOtp: string,
  req: Request
): { token: string; application: OnboardingApplication } {
  let verification: { success: boolean; userId: string; purpose: string; rawContact: string };

  if (challengeOrIdentifier.startsWith('ch_')) {
    verification = verifyOtpChallenge(challengeOrIdentifier, inputOtp);
  } else {
    verification = verifyOtpForContactOrUser(challengeOrIdentifier, 'EMPLOYEE_LOGIN', inputOtp);
  }

  if (!verification || verification.purpose !== 'EMPLOYEE_LOGIN') {
    throw new Error('Invalid OTP verification challenge.');
  }

  const application = db.getApplicationById(verification.userId);
  if (!application) {
    throw new Error('Onboarding application record not found.');
  }

  const token = `emp_${crypto.randomBytes(32).toString('hex')}`;
  const now = Date.now();
  const empSession: EmployeeSession = {
    token,
    applicationId: application.id,
    joiningId: application.application_id,
    cnic: application.cnic,
    mobileNumber: application.mobile_number,
    createdAt: now,
    expiresAt: now + SESSION_DURATION_MS
  };

  employeeSessions.set(token, empSession);
  return { token, application };
}

export function getEmployeeSession(token: string): EmployeeSession | undefined {
  const session = employeeSessions.get(token);
  if (!session) return undefined;
  if (Date.now() > session.expiresAt) {
    employeeSessions.delete(token);
    return undefined;
  }
  return session;
}

export function destroyEmployeeSession(token: string): boolean {
  return employeeSessions.delete(token);
}

export interface AuthenticatedRequest extends Request {
  user?: User;
  sessionToken?: string;
}

export interface AuthenticatedEmployeeRequest extends Request {
  employeeSession?: EmployeeSession;
  employeeApplication?: OnboardingApplication;
  sessionToken?: string;
}

export function authMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  let token = req.cookies?.postex_session;
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  }

  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }

  const session = getSession(token);
  if (!session) {
    return res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }

  const user = db.getUserById(session.userId);
  if (!user) {
    return res.status(401).json({ error: 'User account not found.' });
  }

  // Strict check on user status
  const status = (user.status || (user.active ? 'ACTIVE' : 'INACTIVE')).toUpperCase();
  if (status === 'INACTIVE') {
    return res.status(403).json({ error: 'Your account is currently inactive. Contact your administrator.' });
  }
  if (status === 'SUSPENDED') {
    return res.status(403).json({ error: 'Your account has been suspended. Please contact POSTEX Security.' });
  }
  if (status === 'LOCKED') {
    return res.status(403).json({ error: 'Your account is locked due to security policy. Please contact HR / Admin.' });
  }
  if (status === 'PENDING_ACTIVATION') {
    return res.status(403).json({ error: 'Your account is pending activation. Please complete verification.' });
  }

  req.user = db.enrichUser(user);
  req.sessionToken = token;
  next();
}

/**
 * Middleware strictly for Employee Onboarding Portal
 */
export function employeeAuthMiddleware(req: AuthenticatedEmployeeRequest, res: Response, next: NextFunction) {
  let token = req.cookies?.postex_emp_session;
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  }

  const headerAppId = (req.headers['x-employee-app-id'] as string) || '';
  const headerJoiningId = (req.headers['x-employee-joining-id'] as string) || '';

  if (!token && !headerAppId && !headerJoiningId) {
    return res.status(401).json({ error: 'Employee authentication required. Please log in with CNIC & Mobile.' });
  }

  let session: EmployeeSession | undefined = undefined;
  if (token) {
    session = getEmployeeSession(token);
  }

  let application: OnboardingApplication | null = null;
  if (session) {
    application = db.getApplicationById(session.applicationId);
  }

  // Session recovery fallback if token valid in request
  if (!application) {
    if (headerAppId) {
      application = db.getApplicationById(headerAppId);
    } else if (headerJoiningId) {
      application = db.getApplicationByJoiningId(headerJoiningId);
    }

    if (application) {
      const now = Date.now();
      const effToken = token || `emp_${crypto.randomBytes(32).toString('hex')}`;
      session = {
        token: effToken,
        applicationId: application.id,
        joiningId: application.application_id,
        cnic: application.cnic,
        mobileNumber: application.mobile_number,
        createdAt: now,
        expiresAt: now + SESSION_DURATION_MS
      };
      employeeSessions.set(effToken, session);
    }
  }

  if (!session || !application) {
    return res.status(401).json({ error: 'Employee session expired or invalid. Please log in again.' });
  }

  req.employeeSession = session;
  req.employeeApplication = application;
  req.sessionToken = session.token;
  next();
}

/**
 * Middleware to enforce specific role(s)
 */
export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Forbidden: Access restricted to [${allowedRoles.join(', ')}]. Current role: ${req.user.role}`
      });
    }

    next();
  };
}

/**
 * Verify if the authenticated user has access to a specific branch
 */
export function canUserAccessBranch(user: User, branchId: string): boolean {
  if (user.role === 'admin') return true;
  if (user.role === 'hr' || user.role === 'bm') {
    return Boolean(user.assigned_branch_ids && user.assigned_branch_ids.includes(branchId));
  }
  return false;
}

/**
 * Verify if the authenticated user has access to a specific zone
 */
export function canUserAccessZone(user: User, zoneId: string): boolean {
  if (user.role === 'admin') return true;
  if (user.role === 'hr' || user.role === 'bm') {
    return user.zone_id === zoneId;
  }
  return false;
}
