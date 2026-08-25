import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { db } from './db.js';
import {
  authMiddleware,
  createSession,
  destroySession,
  getSessionInfo,
  AuthenticatedRequest,
  AuthenticatedEmployeeRequest,
  employeeAuthMiddleware,
  requestEmployeeOtp,
  verifyEmployeeOtpAndCreateSession,
  destroyEmployeeSession,
  requireRole,
  canUserAccessBranch,
  canUserAccessZone
} from './auth.js';
import {
  createOtpChallenge,
  verifyOtpChallenge,
  resendOtpChallenge
} from './otpService.js';
import { AuditAction, CreateNewJoinerInput, UserRole } from '../src/types.js';

export const apiRouter = Router();

// ============================================================================
// AUTHENTICATION ROUTES
// ============================================================================

// GET /api/auth/system-status
apiRouter.get('/auth/system-status', (req: Request, res: Response) => {
  const users = db.getUsers();
  return res.json({
    initialized: users.length > 0,
    userCount: users.length
  });
});

// POST /api/auth/initialize-admin
apiRouter.post('/auth/initialize-admin', async (req: Request, res: Response) => {
  try {
    const existingUsers = db.getUsers();
    if (existingUsers.length > 0) {
      return res.status(400).json({ error: 'System is already initialized with an administrator account.' });
    }

    const { name, email, username, login_id, password, phone, mobile, employee_id, designation } = req.body;

    const cleanName = name ? name.toString().trim() : '';
    const cleanEmail = email ? email.toString().trim().toLowerCase() : '';
    const cleanUsername = username ? username.toString().trim().toLowerCase() : '';
    const cleanPassword = password ? password.toString().trim() : '';
    const cleanPhone = (mobile || phone || '+92 300 0000000').toString().trim();
    const cleanEmpId = employee_id ? employee_id.toString().trim() : 'PXT-0001';
    const cleanLoginId = login_id ? login_id.toString().trim() : cleanUsername || `PXT-ADMIN-${cleanEmpId}`;

    if (!cleanName || !cleanEmail || !cleanUsername || !cleanPassword) {
      return res.status(400).json({ error: 'Full Name, Email, Username, and Password are required.' });
    }

    const password_hash = await bcrypt.hash(cleanPassword, 10);
    const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
    const userAgent = req.headers['user-agent'] || 'Unknown Client';

    const newAdmin = db.createUser({
      name: cleanName,
      full_name: cleanName,
      email: cleanEmail,
      username: cleanUsername,
      login_id: cleanLoginId,
      employee_id: cleanEmpId,
      designation: designation ? designation.toString().trim() : 'Chief Operating Officer & Head of Administration',
      phone: cleanPhone,
      mobile: cleanPhone,
      role: 'admin',
      status: 'ACTIVE',
      active: true,
      password_hash
    });

    const token = createSession(newAdmin.id, req);

    res.cookie('postex_session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000
    });

    db.addAuditLog({
      user_id: newAdmin.id,
      user_name: newAdmin.name,
      user_role: 'admin',
      action: 'ADMIN_REGISTER',
      details: {
        message: `System Initialized: Root Main Admin account created for ${newAdmin.name} (${newAdmin.email})`,
        ip,
        userAgent
      },
      entity_type: 'USER',
      entity_id: newAdmin.id
    });

    return res.json({
      success: true,
      message: 'System successfully initialized with Main Admin.',
      token,
      user: newAdmin
    });
  } catch (error: any) {
    console.error('Initialize admin error:', error);
    return res.status(500).json({ error: error.message || 'Failed to initialize administrator account.' });
  }
});

// POST /api/auth/login-challenge - Step 1: Verify credentials and send real OTP
apiRouter.post('/api/auth/login-challenge', async (req: Request, res: Response) => {
  return handleLoginChallenge(req, res);
});
apiRouter.post('/auth/login-challenge', async (req: Request, res: Response) => {
  return handleLoginChallenge(req, res);
});

// Also support POST /api/auth/login as alias for login challenge
apiRouter.post('/auth/login', async (req: Request, res: Response) => {
  return handleLoginChallenge(req, res);
});

async function handleLoginChallenge(req: Request, res: Response) {
  try {
    const { identifier, password } = req.body;
    const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
    const userAgent = req.headers['user-agent'] || 'Unknown Client';

    const cleanIdentifier = identifier ? identifier.toString().trim() : '';
    const cleanPassword = password ? password.toString().trim() : '';

    if (!cleanIdentifier || !cleanPassword) {
      return res.status(400).json({ error: 'Login ID / Employee ID / Email and password are required.' });
    }

    const userWithAuth = db.getUserByLoginIdOrIdentifier(cleanIdentifier);

    if (!userWithAuth) {
      db.recordLoginHistory({
        ip,
        userAgent,
        status: 'FAILED',
        identifier: cleanIdentifier.substring(0, 50)
      });
      return res.status(401).json({ error: 'Invalid credentials. Please verify your Login ID and password.' });
    }

    // Check account status
    const status = (userWithAuth.status || (userWithAuth.active ? 'ACTIVE' : 'INACTIVE')).toUpperCase();
    if (status === 'INACTIVE') {
      db.recordLoginHistory({ ip, userAgent, status: 'FAILED', identifier: cleanIdentifier.substring(0, 50) });
      return res.status(403).json({ error: 'Your account is inactive. Please contact your system administrator.' });
    }
    if (status === 'SUSPENDED') {
      db.recordLoginHistory({ ip, userAgent, status: 'FAILED', identifier: cleanIdentifier.substring(0, 50) });
      return res.status(403).json({ error: 'Your account has been suspended. Please contact POSTEX Security.' });
    }
    if (status === 'LOCKED') {
      db.recordLoginHistory({ ip, userAgent, status: 'FAILED', identifier: cleanIdentifier.substring(0, 50) });
      return res.status(403).json({ error: 'Your account is locked due to security policy. Contact HR / Admin.' });
    }
    if (status === 'PENDING_ACTIVATION') {
      db.recordLoginHistory({ ip, userAgent, status: 'FAILED', identifier: cleanIdentifier.substring(0, 50) });
      return res.status(403).json({ error: 'Your account is pending activation. Please complete verification.' });
    }

    // Verify Password using bcrypt
    let isMatch = false;
    if (userWithAuth.password_hash) {
      try {
        isMatch = await bcrypt.compare(cleanPassword, userWithAuth.password_hash);
      } catch {
        isMatch = false;
      }
    }

    if (!isMatch) {
      db.recordLoginHistory({
        ip,
        userAgent,
        status: 'FAILED',
        identifier: cleanIdentifier.substring(0, 50)
      });
      return res.status(401).json({ error: 'Invalid credentials. Please check your password and try again.' });
    }

    // Determine target contact method (prefer registered mobile, fallback to email)
    const rawMobile = userWithAuth.mobile || userWithAuth.phone;
    const rawEmail = userWithAuth.email;
    const contactType: 'mobile' | 'email' = rawMobile && rawMobile.replace(/[^0-9]/g, '').length >= 7 ? 'mobile' : 'email';
    const targetContact = contactType === 'mobile' ? rawMobile! : rawEmail;

    // Issue real cryptographic OTP challenge and dispatch
    const challenge = await createOtpChallenge({
      userId: userWithAuth.id,
      recipientName: userWithAuth.full_name || userWithAuth.name,
      contactType,
      rawContact: targetContact,
      purpose: 'STAFF_LOGIN'
    });

    db.addAuditLog({
      user_id: userWithAuth.id,
      user_name: userWithAuth.name,
      user_role: userWithAuth.role,
      action: 'LOGIN_ATTEMPT',
      details: {
        message: `Credentials verified for ${userWithAuth.name}. Dispatched 2FA OTP challenge to ${challenge.maskedContact}`,
        contact_type: contactType,
        ip,
        userAgent
      },
      entity_type: 'SESSION',
      entity_id: userWithAuth.id
    });

    return res.json({
      success: true,
      requires_otp: true,
      challenge_id: challenge.challengeId,
      masked_contact: challenge.maskedContact,
      contact_type: challenge.contactType,
      providerConfigured: challenge.providerConfigured,
      previewOtp: challenge.previewOtp,
      expiresIn: challenge.expiresIn,
      message: challenge.message
    });
  } catch (error: any) {
    console.error('Login challenge error:', error);
    return res.status(500).json({ error: error.message || 'Internal authentication server error.' });
  }
}

// POST /api/auth/verify-login-otp - Step 2: Verify received OTP and establish session
apiRouter.post('/api/auth/verify-login-otp', async (req: Request, res: Response) => {
  return handleVerifyLoginOtp(req, res);
});
apiRouter.post('/auth/verify-login-otp', async (req: Request, res: Response) => {
  return handleVerifyLoginOtp(req, res);
});

async function handleVerifyLoginOtp(req: Request, res: Response) {
  try {
    const { challenge_id, otp } = req.body;
    const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
    const userAgent = req.headers['user-agent'] || 'Unknown Client';

    if (!challenge_id || !otp) {
      return res.status(400).json({ error: 'Challenge ID and 6-digit verification code are required.' });
    }

    const verification = verifyOtpChallenge(challenge_id, otp);
    if (!verification || !verification.userId) {
      return res.status(400).json({ error: 'Invalid or expired verification session.' });
    }

    const userWithAuth = db.getUserById(verification.userId);
    if (!userWithAuth) {
      return res.status(404).json({ error: 'User account not found.' });
    }

    // Check account status
    const status = (userWithAuth.status || (userWithAuth.active ? 'ACTIVE' : 'INACTIVE')).toUpperCase();
    if (status !== 'ACTIVE') {
      return res.status(403).json({ error: `Account status is ${status}. Access denied.` });
    }

    // Successful OTP verification -> Create session
    db.recordLoginHistory({
      ip,
      userAgent,
      status: 'SUCCESS',
      identifier: userWithAuth.username || userWithAuth.login_id || userWithAuth.id
    });

    db.updateLastLogin(userWithAuth.id);

    const token = createSession(userWithAuth.id, req);

    res.cookie('postex_session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000
    });

    const enriched = db.enrichUser(userWithAuth);
    const { password_hash, ...safeUser } = enriched as any;

    let loginAction: AuditAction = 'ADMIN_LOGIN';
    if (safeUser.role === 'hr') loginAction = 'HR_LOGIN';
    if (safeUser.role === 'bm') loginAction = 'BM_LOGIN';

    db.addAuditLog({
      user_id: safeUser.id,
      user_name: safeUser.name,
      user_role: safeUser.role,
      action: loginAction,
      details: {
        message: `${safeUser.role.toUpperCase()} User ${safeUser.name} (${safeUser.employee_id}) authenticated via OTP successfully`,
        ip,
        userAgent
      },
      entity_type: 'SESSION',
      entity_id: safeUser.id
    });

    return res.json({
      success: true,
      token,
      user: safeUser
    });
  } catch (error: any) {
    console.error('Verify login OTP error:', error);
    return res.status(400).json({ error: error.message || 'OTP verification failed.' });
  }
}

// POST /api/auth/resend-login-otp
apiRouter.post('/api/auth/resend-login-otp', async (req: Request, res: Response) => {
  return handleResendLoginOtp(req, res);
});
apiRouter.post('/auth/resend-login-otp', async (req: Request, res: Response) => {
  return handleResendLoginOtp(req, res);
});

async function handleResendLoginOtp(req: Request, res: Response) {
  try {
    const { challenge_id } = req.body;
    if (!challenge_id) {
      return res.status(400).json({ error: 'Challenge ID is required to resend OTP.' });
    }

    const nextChallenge = await resendOtpChallenge(challenge_id, 'POSTEX Authorized User');

    return res.json({
      success: true,
      challenge_id: nextChallenge.challengeId,
      masked_contact: nextChallenge.maskedContact,
      expiresIn: nextChallenge.expiresIn,
      message: `A new verification code has been dispatched to ${nextChallenge.maskedContact}.`
    });
  } catch (error: any) {
    console.error('Resend login OTP error:', error);
    return res.status(400).json({ error: error.message || 'Failed to resend verification code.' });
  }
}

// POST /api/auth/logout
apiRouter.post('/auth/logout', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  if (req.sessionToken) {
    destroySession(req.sessionToken);
  }
  res.clearCookie('postex_session');

  if (req.user) {
    let logoutAction: AuditAction = 'ADMIN_LOGOUT';
    if (req.user.role === 'hr') logoutAction = 'HR_LOGOUT';
    if (req.user.role === 'bm') logoutAction = 'BM_LOGOUT';

    db.addAuditLog({
      user_id: req.user.id,
      user_name: req.user.name,
      user_role: req.user.role,
      action: logoutAction,
      details: { message: `${req.user.role.toUpperCase()} User ${req.user.name} logged out` },
      entity_type: 'SESSION',
      entity_id: req.user.id
    });
  }

  return res.json({ success: true, message: 'Successfully logged out.' });
});

// GET /api/auth/me
apiRouter.get('/auth/me', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const sessionInfo = req.sessionToken ? getSessionInfo(req.sessionToken) : null;
  return res.json({
    user: req.user,
    session: sessionInfo
  });
});

// POST /api/auth/forgot-password
apiRouter.post('/auth/forgot-password', async (req: Request, res: Response) => {
  try {
    const { identifier } = req.body;
    if (!identifier) {
      return res.status(400).json({ error: 'Please provide your registered Login ID, Employee ID, or Email.' });
    }

    const userWithAuth = db.getUserByLoginIdOrIdentifier(identifier);
    if (!userWithAuth) {
      return res.status(404).json({ error: 'No matching user account found with this identifier.' });
    }

    const rawMobile = userWithAuth.mobile || userWithAuth.phone;
    const rawEmail = userWithAuth.email;
    const contactType: 'mobile' | 'email' = rawMobile && rawMobile.replace(/[^0-9]/g, '').length >= 7 ? 'mobile' : 'email';
    const targetContact = contactType === 'mobile' ? rawMobile! : rawEmail;

    const challenge = await createOtpChallenge({
      userId: userWithAuth.id,
      recipientName: userWithAuth.full_name || userWithAuth.name,
      contactType,
      rawContact: targetContact,
      purpose: 'PASSWORD_RESET'
    });

    db.addAuditLog({
      user_id: userWithAuth.id,
      user_name: userWithAuth.name,
      user_role: userWithAuth.role,
      action: 'PASSWORD_RESET_REQUEST',
      details: { message: `Password reset OTP dispatched to ${challenge.maskedContact}` },
      entity_type: 'USER',
      entity_id: userWithAuth.id
    });

    return res.json({
      success: true,
      challenge_id: challenge.challengeId,
      masked_contact: challenge.maskedContact,
      expiresIn: challenge.expiresIn,
      message: `Password reset security code sent to ${challenge.maskedContact}.`
    });
  } catch (err: any) {
    console.error('Forgot password error:', err);
    return res.status(500).json({ error: err.message || 'Failed to initiate password reset.' });
  }
});

// POST /api/auth/reset-password
apiRouter.post('/auth/reset-password', async (req: Request, res: Response) => {
  try {
    const { challenge_id, otp, new_password, identifier } = req.body;

    if (!new_password || new_password.toString().trim().length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
    }

    let targetUserId = '';

    if (challenge_id && otp) {
      const verification = verifyOtpChallenge(challenge_id, otp);
      if (!verification || verification.purpose !== 'PASSWORD_RESET') {
        return res.status(400).json({ error: 'Invalid or expired password reset challenge.' });
      }
      targetUserId = verification.userId;
    } else if (identifier) {
      const u = db.getUserByLoginIdOrIdentifier(identifier);
      if (!u) return res.status(404).json({ error: 'User account not found.' });
      targetUserId = u.id;
    } else {
      return res.status(400).json({ error: 'Challenge ID and OTP are required to reset password.' });
    }

    const updated = db.updatePassword(targetUserId, new_password.toString().trim());
    if (!updated) {
      return res.status(400).json({ error: 'Failed to update password.' });
    }

    const user = db.getUserById(targetUserId);
    db.addAuditLog({
      user_id: targetUserId,
      user_name: user?.name || 'User',
      user_role: user?.role || 'admin',
      action: 'PASSWORD_RESET',
      details: { message: `Password reset successfully completed for ${user?.email}` },
      entity_type: 'USER',
      entity_id: targetUserId
    });

    return res.json({ success: true, message: 'Password has been reset successfully. You may now log in.' });
  } catch (error: any) {
    console.error('Reset password error:', error);
    return res.status(400).json({ error: error.message || 'Failed to reset password.' });
  }
});

// ============================================================================
// ADMIN USER MANAGEMENT (Phase 2 - Main Admin only)
// ============================================================================

// GET /api/users - List users with search & filters
apiRouter.get('/users', authMiddleware, requireRole('admin'), (req: AuthenticatedRequest, res: Response) => {
  const { search, role, zone_id, status } = req.query;
  const users = db.getUsers({
    search: typeof search === 'string' ? search : undefined,
    role: typeof role === 'string' ? role : undefined,
    zone_id: typeof zone_id === 'string' ? zone_id : undefined,
    status: (status as any) || 'all'
  });
  return res.json(users);
});

// GET /api/users/:id - Get single user details with activity logs
apiRouter.get('/users/:id', authMiddleware, requireRole('admin'), (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const user = db.getUserById(id);
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }

  // Fetch audit logs for this user
  const userLogs = db.getAuditLogs().filter((l) => l.entity_id === id || l.user_id === id).slice(0, 20);

  return res.json({
    user,
    audit_logs: userLogs
  });
});

// POST /api/users/admin - Create Admin User
apiRouter.post('/users/admin', authMiddleware, requireRole('admin'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { full_name, employee_id, designation, designation_id, department_id, department, cnic, mobile, email, username, password, active } = req.body;

    if (!full_name || !full_name.trim()) return res.status(400).json({ error: 'Full Name is required.' });
    if (!employee_id || !employee_id.trim()) return res.status(400).json({ error: 'Employee ID is required.' });
    if (!designation || !designation.trim()) return res.status(400).json({ error: 'Designation is required.' });
    if (!email || !email.trim()) return res.status(400).json({ error: 'Email is required.' });
    if (!username || !username.trim()) return res.status(400).json({ error: 'Username is required.' });
    if (!password || password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters long.' });

    const existingEmpId = db.getUserByEmployeeId(employee_id);
    if (existingEmpId) return res.status(409).json({ error: `Employee ID "${employee_id.toUpperCase()}" is already assigned.` });

    const existingUsername = db.getUserByUsername(username);
    if (existingUsername) return res.status(409).json({ error: `Username "${username.toLowerCase()}" is already taken.` });

    const existingEmail = db.getUserByEmail(email);
    if (existingEmail) return res.status(409).json({ error: `Email "${email.toLowerCase()}" is already registered.` });

    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    const newUser = db.createUser({
      full_name: full_name.trim(),
      employee_id: employee_id.trim(),
      department_id,
      department: department ? department.trim() : undefined,
      designation_id,
      designation: designation.trim(),
      cnic: cnic ? cnic.trim() : '',
      mobile: mobile ? mobile.trim() : '',
      email: email.trim(),
      username: username.trim(),
      password_hash,
      role: 'admin',
      active: active !== undefined ? Boolean(active) : true
    });

    db.addAuditLog({
      user_id: req.user!.id,
      user_name: req.user!.name,
      user_role: req.user!.role,
      action: 'USER_CREATED',
      details: {
        message: `Created Admin User: ${newUser.name} (${newUser.employee_id})`,
        role: 'admin',
        email: newUser.email,
        username: newUser.username
      },
      entity_type: 'USER',
      entity_id: newUser.id
    });

    return res.status(201).json(newUser);
  } catch (error: any) {
    console.error('Create Admin error:', error);
    return res.status(500).json({ error: 'Internal server error while creating Admin user.' });
  }
});

// POST /api/users - Generic Create User
apiRouter.post('/users', authMiddleware, requireRole('admin'), async (req: AuthenticatedRequest, res: Response) => {
  const { role } = req.body;
  if (role === 'admin') {
    return (apiRouter as any).handle({ ...req, url: '/users/admin', method: 'POST' }, res);
  } else if (role === 'hr') {
    return (apiRouter as any).handle({ ...req, url: '/users/hr', method: 'POST' }, res);
  } else if (role === 'bm') {
    return (apiRouter as any).handle({ ...req, url: '/users/bm', method: 'POST' }, res);
  }
  return res.status(400).json({ error: 'Invalid or unsupported role specified.' });
});

// POST /api/users/hr - Create HR User
apiRouter.post('/users/hr', authMiddleware, requireRole('admin'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { full_name, employee_id, designation, designation_id, department_id, department, cnic, mobile, email, username, password, zone_id, assigned_branch_ids, active } = req.body;

    // 1. Mandatory Validations
    if (!full_name || !full_name.trim()) {
      return res.status(400).json({ error: 'Full Name is required.' });
    }
    if (!employee_id || !employee_id.trim()) {
      return res.status(400).json({ error: 'Employee ID is required.' });
    }
    if (!designation || !designation.trim()) {
      return res.status(400).json({ error: 'Designation is required.' });
    }
    if (!email || !email.trim()) {
      return res.status(400).json({ error: 'Email is required.' });
    }
    if (!username || !username.trim()) {
      return res.status(400).json({ error: 'Username is required.' });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }
    if (!zone_id) {
      return res.status(400).json({ error: 'Assigned Zone is required for HR users.' });
    }
    if (!assigned_branch_ids || !Array.isArray(assigned_branch_ids) || assigned_branch_ids.length === 0) {
      return res.status(400).json({ error: 'At least one assigned branch within the zone is required for HR users.' });
    }

    // 2. Uniqueness Checks
    const existingEmpId = db.getUserByEmployeeId(employee_id);
    if (existingEmpId) {
      return res.status(409).json({ error: `Employee ID "${employee_id.toUpperCase()}" is already assigned to ${existingEmpId.name}.` });
    }

    const existingUsername = db.getUserByUsername(username);
    if (existingUsername) {
      return res.status(409).json({ error: `Username "${username.toLowerCase()}" is already taken.` });
    }

    const existingEmail = db.getUserByEmail(email);
    if (existingEmail) {
      return res.status(409).json({ error: `Email "${email.toLowerCase()}" is already registered.` });
    }

    // 3. Zone & Branch Validation
    const zone = db.getZoneById(zone_id);
    if (!zone) {
      return res.status(400).json({ error: 'Selected Zone does not exist.' });
    }
    if (!zone.active) {
      return res.status(400).json({ error: `Cannot assign HR to inactive Zone "${zone.name}".` });
    }

    const zoneBranches = db.getBranches().filter((b) => b.zone_id === zone_id);
    const zoneBranchIds = new Set(zoneBranches.map((b) => b.id));

    for (const bId of assigned_branch_ids) {
      if (!zoneBranchIds.has(bId)) {
        return res.status(400).json({ error: `Branch with ID "${bId}" does not belong to Zone "${zone.name}".` });
      }
      const branchObj = zoneBranches.find((b) => b.id === bId);
      if (branchObj && !branchObj.active) {
        return res.status(400).json({ error: `Cannot assign inactive Branch "${branchObj.name}" to HR.` });
      }
    }

    // 4. Hash password & create user
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    const newUser = db.createUser({
      full_name: full_name.trim(),
      employee_id: employee_id.trim(),
      department_id,
      department: department ? department.trim() : undefined,
      designation_id,
      designation: designation.trim(),
      cnic: cnic ? cnic.trim() : '',
      mobile: mobile ? mobile.trim() : '',
      email: email.trim(),
      username: username.trim(),
      password_hash,
      role: 'hr',
      zone_id,
      assigned_branch_ids,
      active: active !== undefined ? Boolean(active) : true
    });

    // 5. Audit Logging
    const branchNames = (newUser.assigned_branches || []).map((b: any) => b.name || b).join(', ');
    db.addAuditLog({
      user_id: req.user!.id,
      user_name: req.user!.name,
      user_role: req.user!.role,
      action: 'USER_CREATED',
      details: {
        message: `Created HR User: ${newUser.name} (${newUser.employee_id})`,
        role: 'hr',
        zone: zone.name,
        assigned_branches: branchNames,
        email: newUser.email,
        username: newUser.username
      },
      entity_type: 'USER',
      entity_id: newUser.id
    });

    db.addAuditLog({
      user_id: req.user!.id,
      user_name: req.user!.name,
      user_role: req.user!.role,
      action: 'ROLE_ASSIGNED',
      details: {
        message: `Assigned role "HR" to ${newUser.name}`,
        target_user: newUser.name,
        role: 'hr'
      },
      entity_type: 'USER',
      entity_id: newUser.id
    });

    db.addAuditLog({
      user_id: req.user!.id,
      user_name: req.user!.name,
      user_role: req.user!.role,
      action: 'ZONE_ASSIGNED',
      details: {
        message: `Assigned Zone "${zone.name}" to HR ${newUser.name}`,
        zone_id: zone.id,
        zone_name: zone.name
      },
      entity_type: 'USER',
      entity_id: newUser.id
    });

    db.addAuditLog({
      user_id: req.user!.id,
      user_name: req.user!.name,
      user_role: req.user!.role,
      action: 'BRANCH_ASSIGNED',
      details: {
        message: `Assigned ${assigned_branch_ids.length} Branch(es) [${branchNames}] to HR ${newUser.name}`,
        branch_ids: assigned_branch_ids
      },
      entity_type: 'USER',
      entity_id: newUser.id
    });

    return res.status(201).json(newUser);
  } catch (error: any) {
    console.error('Create HR error:', error);
    return res.status(500).json({ error: 'Internal server error while creating HR user.' });
  }
});

// POST /api/users/bm - Create Branch Manager User
apiRouter.post('/users/bm', authMiddleware, requireRole('admin'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { full_name, employee_id, designation, designation_id, department_id, department, cnic, mobile, email, username, password, zone_id, assigned_branch_ids, active } = req.body;

    // 1. Mandatory Validations
    if (!full_name || !full_name.trim()) {
      return res.status(400).json({ error: 'Full Name is required.' });
    }
    if (!employee_id || !employee_id.trim()) {
      return res.status(400).json({ error: 'Employee ID is required.' });
    }
    if (!designation || !designation.trim()) {
      return res.status(400).json({ error: 'Designation is required.' });
    }
    if (!email || !email.trim()) {
      return res.status(400).json({ error: 'Email is required.' });
    }
    if (!username || !username.trim()) {
      return res.status(400).json({ error: 'Username is required.' });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }
    if (!zone_id) {
      return res.status(400).json({ error: 'Assigned Zone is required for Branch Manager.' });
    }

    // Branch Manager MUST have exactly ONE branch
    if (!assigned_branch_ids || !Array.isArray(assigned_branch_ids) || assigned_branch_ids.length !== 1) {
      return res.status(400).json({ error: 'A Branch Manager MUST be assigned to exactly ONE branch.' });
    }

    // 2. Uniqueness Checks
    const existingEmpId = db.getUserByEmployeeId(employee_id);
    if (existingEmpId) {
      return res.status(409).json({ error: `Employee ID "${employee_id.toUpperCase()}" is already assigned to ${existingEmpId.name}.` });
    }

    const existingUsername = db.getUserByUsername(username);
    if (existingUsername) {
      return res.status(409).json({ error: `Username "${username.toLowerCase()}" is already taken.` });
    }

    const existingEmail = db.getUserByEmail(email);
    if (existingEmail) {
      return res.status(409).json({ error: `Email "${email.toLowerCase()}" is already registered.` });
    }

    // 3. Zone & Branch Validation
    const zone = db.getZoneById(zone_id);
    if (!zone) {
      return res.status(400).json({ error: 'Selected Zone does not exist.' });
    }
    if (!zone.active) {
      return res.status(400).json({ error: `Cannot assign Branch Manager to inactive Zone "${zone.name}".` });
    }

    const branchId = assigned_branch_ids[0];
    const branch = db.getBranchById(branchId);
    if (!branch) {
      return res.status(400).json({ error: 'Selected Branch does not exist.' });
    }
    if (branch.zone_id !== zone_id) {
      return res.status(400).json({ error: `Branch "${branch.name}" does not belong to Zone "${zone.name}".` });
    }
    if (!branch.active) {
      return res.status(400).json({ error: `Cannot assign Branch Manager to inactive Branch "${branch.name}".` });
    }

    // 4. Hash password & create user
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    const newUser = db.createUser({
      full_name: full_name.trim(),
      employee_id: employee_id.trim(),
      department_id,
      department: department ? department.trim() : undefined,
      designation_id,
      designation: designation.trim(),
      cnic: cnic ? cnic.trim() : '',
      mobile: mobile ? mobile.trim() : '',
      email: email.trim(),
      username: username.trim(),
      password_hash,
      role: 'bm',
      zone_id,
      assigned_branch_ids: [branchId],
      active: active !== undefined ? Boolean(active) : true
    });

    // 5. Audit Logging
    db.addAuditLog({
      user_id: req.user!.id,
      user_name: req.user!.name,
      user_role: req.user!.role,
      action: 'USER_CREATED',
      details: {
        message: `Created Branch Manager User: ${newUser.name} (${newUser.employee_id})`,
        role: 'bm',
        zone: zone.name,
        assigned_branch: branch.name,
        email: newUser.email,
        username: newUser.username
      },
      entity_type: 'USER',
      entity_id: newUser.id
    });

    db.addAuditLog({
      user_id: req.user!.id,
      user_name: req.user!.name,
      user_role: req.user!.role,
      action: 'ROLE_ASSIGNED',
      details: {
        message: `Assigned role "Branch Manager" to ${newUser.name}`,
        target_user: newUser.name,
        role: 'bm'
      },
      entity_type: 'USER',
      entity_id: newUser.id
    });

    db.addAuditLog({
      user_id: req.user!.id,
      user_name: req.user!.name,
      user_role: req.user!.role,
      action: 'ZONE_ASSIGNED',
      details: {
        message: `Assigned Zone "${zone.name}" to Branch Manager ${newUser.name}`,
        zone_id: zone.id,
        zone_name: zone.name
      },
      entity_type: 'USER',
      entity_id: newUser.id
    });

    db.addAuditLog({
      user_id: req.user!.id,
      user_name: req.user!.name,
      user_role: req.user!.role,
      action: 'BRANCH_ASSIGNED',
      details: {
        message: `Assigned Branch "${branch.name}" (${branch.code}) to Branch Manager ${newUser.name}`,
        branch_id: branch.id,
        branch_name: branch.name
      },
      entity_type: 'USER',
      entity_id: newUser.id
    });

    return res.status(201).json(newUser);
  } catch (error: any) {
    console.error('Create BM error:', error);
    return res.status(500).json({ error: 'Internal server error while creating Branch Manager user.' });
  }
});

// PUT /api/users/:id - Update User
apiRouter.put('/users/:id', authMiddleware, requireRole('admin'), (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const current = db.getUserById(id);
  if (!current) {
    return res.status(404).json({ error: 'User not found.' });
  }

  const { full_name, employee_id, designation, designation_id, department_id, department, cnic, mobile, phone, email, username, zone_id, assigned_branch_ids, active } = req.body;

  // Uniqueness checks
  if (employee_id && employee_id.trim().toUpperCase() !== current.employee_id.toUpperCase()) {
    const existing = db.getUserByEmployeeId(employee_id, id);
    if (existing) {
      return res.status(409).json({ error: `Employee ID "${employee_id}" is already assigned to another user.` });
    }
  }

  if (username && username.trim().toLowerCase() !== current.username.toLowerCase()) {
    const existing = db.getUserByUsername(username, id);
    if (existing) {
      return res.status(409).json({ error: `Username "${username}" is already taken.` });
    }
  }

  if (email && email.trim().toLowerCase() !== current.email.toLowerCase()) {
    const existing = db.getUserByEmail(email, id);
    if (existing) {
      return res.status(409).json({ error: `Email "${email}" is already registered to another user.` });
    }
  }

  // Zone & Branch validation for HR & BM
  const targetZoneId = zone_id || current.zone_id;
  if (current.role === 'hr' || current.role === 'bm') {
    if (zone_id && zone_id !== current.zone_id) {
      const zone = db.getZoneById(zone_id);
      if (!zone) return res.status(400).json({ error: 'Assigned Zone does not exist.' });
      if (!zone.active) return res.status(400).json({ error: `Cannot assign to inactive Zone "${zone.name}".` });
    }

    if (assigned_branch_ids && Array.isArray(assigned_branch_ids)) {
      if (current.role === 'bm' && assigned_branch_ids.length !== 1) {
        return res.status(400).json({ error: 'Branch Manager must be assigned to exactly ONE branch.' });
      }
      if (current.role === 'hr' && assigned_branch_ids.length === 0) {
        return res.status(400).json({ error: 'HR user must be assigned to at least one branch.' });
      }

      const allBranches = db.getBranches();
      for (const bId of assigned_branch_ids) {
        const br = allBranches.find((b) => b.id === bId);
        if (!br) return res.status(400).json({ error: `Branch ${bId} does not exist.` });
        if (targetZoneId && br.zone_id !== targetZoneId) {
          return res.status(400).json({ error: `Branch "${br.name}" does not belong to the selected Zone.` });
        }
      }
    }
  }

  const updated = db.updateUser(id, {
    full_name,
    name: full_name,
    employee_id,
    department_id,
    department,
    designation_id,
    designation,
    cnic,
    mobile: mobile || phone,
    phone: mobile || phone,
    email,
    username,
    zone_id,
    assigned_branch_ids,
    active
  });

  if (!updated) {
    return res.status(500).json({ error: 'Failed to update user profile.' });
  }

  // Audit
  db.addAuditLog({
    user_id: req.user!.id,
    user_name: req.user!.name,
    user_role: req.user!.role,
    action: 'USER_UPDATED',
    details: {
      message: `Updated User: ${updated.name} (${updated.role.toUpperCase()} - ${updated.employee_id})`,
      changes: {
        full_name,
        designation,
        email,
        username,
        zone_id,
        assigned_branch_ids
      }
    },
    entity_type: 'USER',
    entity_id: updated.id
  });

  if (zone_id && zone_id !== current.zone_id) {
    const z = db.getZoneById(zone_id);
    db.addAuditLog({
      user_id: req.user!.id,
      user_name: req.user!.name,
      user_role: req.user!.role,
      action: 'ZONE_ASSIGNED',
      details: {
        message: `Reassigned Zone for ${updated.name} to "${z?.name || zone_id}"`,
        zone_id
      },
      entity_type: 'USER',
      entity_id: updated.id
    });
  }

  return res.json(updated);
});

// PATCH /api/users/:id/status - Activate or Deactivate User
apiRouter.patch('/users/:id/status', authMiddleware, requireRole('admin'), (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { active } = req.body;
  const current = db.getUserById(id);

  if (!current) {
    return res.status(404).json({ error: 'User not found.' });
  }

  if (active === undefined) {
    return res.status(400).json({ error: 'Status "active" boolean is required.' });
  }

  const targetActive = Boolean(active);

  // Safety check: Cannot deactivate oneself if admin
  if (current.id === req.user!.id && !targetActive) {
    return res.status(400).json({ error: 'Security constraint: You cannot deactivate your own active Administrator account.' });
  }

  const updated = db.setUserStatus(id, targetActive);
  if (!updated) {
    return res.status(500).json({ error: 'Failed to update user status.' });
  }

  const action: AuditAction = targetActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED';

  db.addAuditLog({
    user_id: req.user!.id,
    user_name: req.user!.name,
    user_role: req.user!.role,
    action,
    details: {
      message: `${targetActive ? 'Activated' : 'Deactivated'} User: ${current.name} (${current.role.toUpperCase()} - ${current.employee_id})`,
      changes: {
        status: {
          from: current.active ? 'Active' : 'Inactive',
          to: targetActive ? 'Active' : 'Inactive'
        }
      }
    },
    entity_type: 'USER',
    entity_id: id
  });

  return res.json(updated);
});

// POST /api/users/:id/reset-password - Admin Reset Password with temporary credentials
apiRouter.post('/api/users/:id/reset-password', authMiddleware, requireRole('admin'), async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { newPassword } = req.body;
  const current = db.getUserById(id);

  if (!current) {
    return res.status(404).json({ error: 'User not found.' });
  }

  // Generate temporary password if not provided
  const tempPassword = newPassword && newPassword.trim().length >= 6
    ? newPassword.trim()
    : `Postex@${crypto.randomBytes(3).toString('hex').toUpperCase()}!`;

  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash(tempPassword, salt);
  const success = db.updatePassword(id, hash);

  if (!success) {
    return res.status(500).json({ error: 'Failed to reset password.' });
  }

  db.addAuditLog({
    user_id: req.user!.id,
    user_name: req.user!.name,
    user_role: req.user!.role,
    action: 'PASSWORD_RESET',
    details: {
      message: `Admin ${req.user!.name} reset credentials for ${current.name} (${current.role.toUpperCase()} - ${current.employee_id})`,
      target_user_id: current.id,
      target_user_role: current.role
    },
    entity_type: 'USER',
    entity_id: current.id
  });

  return res.json({
    success: true,
    temporaryPassword: tempPassword,
    message: `Password for ${current.name} has been successfully reset.`
  });
});

// ============================================================================
// HR SCOPED ROUTES (Phase 2)
// ============================================================================

// GET /api/hr/dashboard - Scoped HR dashboard data
apiRouter.get('/hr/dashboard', authMiddleware, requireRole('hr', 'admin'), (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const data = db.getHrDashboardData(userId);
  if (!data) {
    return res.status(404).json({ error: 'HR profile or scope data not found.' });
  }
  return res.json(data);
});

// ============================================================================
// BRANCH MANAGER SCOPED ROUTES (Phase 2)
// ============================================================================

// GET /api/bm/dashboard - Scoped BM dashboard data
apiRouter.get('/bm/dashboard', authMiddleware, requireRole('bm', 'admin'), (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const data = db.getBmDashboardData(userId);
  if (!data) {
    return res.status(404).json({ error: 'Branch Manager profile or scope data not found.' });
  }
  return res.json(data);
});

// ============================================================================
// DASHBOARD & STATS ROUTES (Admin)
// ============================================================================

// GET /api/stats
apiRouter.get('/stats', authMiddleware, requireRole('admin'), (_req: AuthenticatedRequest, res: Response) => {
  const stats = db.getStats();
  const recentAudit = db.getAuditLogs().slice(0, 7);
  return res.json({
    ...stats,
    recentAudit
  });
});

// ============================================================================
// ZONE MANAGEMENT ROUTES (Scoped for HR/BM, Full for Admin)
// ============================================================================

// GET /api/zones
apiRouter.get('/zones', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  let zones = db.getZones();

  // Scope: HR and BM only see their assigned Zone
  if (user.role === 'hr' || user.role === 'bm') {
    if (user.zone_id) {
      zones = zones.filter((z) => z.id === user.zone_id);
    } else {
      zones = [];
    }
  }

  return res.json(zones);
});

// GET /api/zones/:id
apiRouter.get('/zones/:id', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const user = req.user!;

  if (!canUserAccessZone(user, id)) {
    return res.status(403).json({ error: 'Access denied: You do not have authorization to view this Zone.' });
  }

  const zone = db.getZoneById(id);
  if (!zone) {
    return res.status(404).json({ error: 'Zone not found.' });
  }

  // If HR/BM, filter the zone branches to only their assigned branches
  if (user.role === 'hr' || user.role === 'bm') {
    const allowedBranchIds = new Set(user.assigned_branch_ids || []);
    zone.branches = zone.branches.filter((b) => allowedBranchIds.has(b.id));
    zone.branch_count = zone.branches.length;
    zone.active_branch_count = zone.branches.filter((b) => b.active).length;
  }

  return res.json(zone);
});

// POST /api/zones (Create Zone - Admin only)
apiRouter.post('/zones', authMiddleware, requireRole('admin'), (req: AuthenticatedRequest, res: Response) => {
  const { name, code, description, active } = req.body;

  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: 'Zone Name is required.' });
  }

  if (!code || typeof code !== 'string' || !code.trim()) {
    return res.status(400).json({ error: 'Zone Code is required.' });
  }

  const cleanCode = code.trim().toUpperCase();
  const existing = db.getZoneByCode(cleanCode);
  if (existing) {
    return res.status(409).json({ error: `Zone Code "${cleanCode}" is already in use by "${existing.name}". Please choose a unique code.` });
  }

  const newZone = db.createZone({
    name: name.trim(),
    code: cleanCode,
    description: description ? description.trim() : '',
    active: active !== undefined ? Boolean(active) : true
  });

  db.addAuditLog({
    user_id: req.user!.id,
    user_name: req.user!.name,
    user_role: req.user!.role,
    action: 'ZONE_CREATED',
    details: {
      message: `Created Zone: ${newZone.name} (${newZone.code})`,
      new_value: { name: newZone.name, code: newZone.code, description: newZone.description, active: newZone.active }
    },
    entity_type: 'ZONE',
    entity_id: newZone.id
  });

  return res.status(201).json(newZone);
});

// PUT /api/zones/:id (Edit Zone - Admin only)
apiRouter.put('/zones/:id', authMiddleware, requireRole('admin'), (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const current = db.getZoneById(id);
  if (!current) {
    return res.status(404).json({ error: 'Zone not found.' });
  }

  const { name, code, description, active } = req.body;

  if (name !== undefined && (!name || !name.trim())) {
    return res.status(400).json({ error: 'Zone Name cannot be empty.' });
  }

  if (code !== undefined) {
    if (!code || !code.trim()) {
      return res.status(400).json({ error: 'Zone Code cannot be empty.' });
    }
    const cleanCode = code.trim().toUpperCase();
    const existing = db.getZoneByCode(cleanCode, id);
    if (existing) {
      return res.status(409).json({ error: `Zone Code "${cleanCode}" is already in use by "${existing.name}".` });
    }
  }

  const updated = db.updateZone(id, {
    name,
    code,
    description,
    active
  });

  if (!updated) {
    return res.status(404).json({ error: 'Failed to update zone.' });
  }

  db.addAuditLog({
    user_id: req.user!.id,
    user_name: req.user!.name,
    user_role: req.user!.role,
    action: 'ZONE_UPDATED',
    details: {
      message: `Updated Zone: ${updated.name} (${updated.code})`,
      old_value: { name: current.name, code: current.code, description: current.description, active: current.active },
      new_value: { name: updated.name, code: updated.code, description: updated.description, active: updated.active }
    },
    entity_type: 'ZONE',
    entity_id: updated.id
  });

  return res.json(updated);
});

// PATCH /api/zones/:id/status (Activate / Deactivate Zone - Admin only)
apiRouter.patch('/zones/:id/status', authMiddleware, requireRole('admin'), (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { active, force } = req.body;
  const current = db.getZoneById(id);

  if (!current) {
    return res.status(404).json({ error: 'Zone not found.' });
  }

  if (active === undefined) {
    return res.status(400).json({ error: 'Status "active" boolean is required.' });
  }

  const targetActive = Boolean(active);

  // Check active branches if deactivating
  if (!targetActive && current.active_branch_count && current.active_branch_count > 0 && !force) {
    return res.status(409).json({
      error: `Zone "${current.name}" contains ${current.active_branch_count} active branch(es). Please confirm deactivation.`,
      requires_confirmation: true,
      active_branch_count: current.active_branch_count
    });
  }

  const updated = db.updateZone(id, { active: targetActive });

  const action: AuditAction = targetActive ? 'ZONE_ACTIVATED' : 'ZONE_DEACTIVATED';

  db.addAuditLog({
    user_id: req.user!.id,
    user_name: req.user!.name,
    user_role: req.user!.role,
    action,
    details: {
      message: `${targetActive ? 'Activated' : 'Deactivated'} Zone: ${current.name} (${current.code})`,
      changes: {
        status: {
          from: current.active ? 'Active' : 'Inactive',
          to: targetActive ? 'Active' : 'Inactive'
        }
      }
    },
    entity_type: 'ZONE',
    entity_id: id
  });

  return res.json(updated);
});

// ============================================================================
// BRANCH MANAGEMENT ROUTES (Scoped for HR/BM, Full for Admin)
// ============================================================================

// GET /api/branches
apiRouter.get('/branches', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  let branches = db.getBranches();

  // Scope: HR and BM only see their assigned branches
  if (user.role === 'hr' || user.role === 'bm') {
    const allowed = new Set(user.assigned_branch_ids || []);
    branches = branches.filter((b) => allowed.has(b.id));
  }

  return res.json(branches);
});

// GET /api/branches/:id
apiRouter.get('/branches/:id', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const user = req.user!;

  if (!canUserAccessBranch(user, id)) {
    return res.status(403).json({ error: 'Access denied: You are not authorized to view this branch.' });
  }

  const branch = db.getBranchById(id);
  if (!branch) {
    return res.status(404).json({ error: 'Branch not found.' });
  }
  return res.json(branch);
});

// POST /api/branches (Create Branch - Admin only)
apiRouter.post('/branches', authMiddleware, requireRole('admin'), (req: AuthenticatedRequest, res: Response) => {
  const { name, code, zone_id, address, contact_number, active } = req.body;

  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: 'Branch Name is required.' });
  }

  if (!code || typeof code !== 'string' || !code.trim()) {
    return res.status(400).json({ error: 'Branch Code is required.' });
  }

  if (!zone_id) {
    return res.status(400).json({ error: 'Zone is required.' });
  }

  const targetZone = db.getZoneById(zone_id);
  if (!targetZone) {
    return res.status(400).json({ error: 'Selected Zone does not exist.' });
  }

  if (!targetZone.active) {
    return res.status(400).json({ error: `Cannot add branch to inactive Zone "${targetZone.name}". Please activate the Zone first.` });
  }

  const cleanCode = code.trim().toUpperCase();
  const existing = db.getBranchByCode(cleanCode);
  if (existing) {
    return res.status(409).json({ error: `Branch Code "${cleanCode}" is already in use by "${existing.name}". Please choose a unique code.` });
  }

  const newBranch = db.createBranch({
    name: name.trim(),
    code: cleanCode,
    zone_id,
    address: address ? address.trim() : '',
    contact_number: contact_number ? contact_number.trim() : '',
    active: active !== undefined ? Boolean(active) : true
  });

  db.addAuditLog({
    user_id: req.user!.id,
    user_name: req.user!.name,
    user_role: req.user!.role,
    action: 'BRANCH_CREATED',
    details: {
      message: `Created Branch: ${newBranch.name} (${newBranch.code}) in ${targetZone.name}`,
      new_value: {
        name: newBranch.name,
        code: newBranch.code,
        zone: targetZone.name,
        address: newBranch.address,
        contact: newBranch.contact_number,
        active: newBranch.active
      }
    },
    entity_type: 'BRANCH',
    entity_id: newBranch.id
  });

  return res.status(201).json(newBranch);
});

// PUT /api/branches/:id (Edit Branch - Admin only)
apiRouter.put('/branches/:id', authMiddleware, requireRole('admin'), (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const current = db.getBranchById(id);
  if (!current) {
    return res.status(404).json({ error: 'Branch not found.' });
  }

  const { name, code, zone_id, address, contact_number, active } = req.body;

  if (name !== undefined && (!name || !name.trim())) {
    return res.status(400).json({ error: 'Branch Name cannot be empty.' });
  }

  if (code !== undefined) {
    if (!code || !code.trim()) {
      return res.status(400).json({ error: 'Branch Code cannot be empty.' });
    }
    const cleanCode = code.trim().toUpperCase();
    const existing = db.getBranchByCode(cleanCode, id);
    if (existing) {
      return res.status(409).json({ error: `Branch Code "${cleanCode}" is already in use by "${existing.name}".` });
    }
  }

  if (zone_id !== undefined && zone_id !== current.zone_id) {
    const targetZone = db.getZoneById(zone_id);
    if (!targetZone) {
      return res.status(400).json({ error: 'Target Zone does not exist.' });
    }
    if (!targetZone.active) {
      return res.status(400).json({ error: `Cannot reassign to inactive Zone "${targetZone.name}". Destination Zone must be active.` });
    }
  }

  const updated = db.updateBranch(id, {
    name,
    code,
    zone_id,
    address,
    contact_number,
    active
  });

  if (!updated) {
    return res.status(404).json({ error: 'Failed to update branch.' });
  }

  db.addAuditLog({
    user_id: req.user!.id,
    user_name: req.user!.name,
    user_role: req.user!.role,
    action: 'BRANCH_UPDATED',
    details: {
      message: `Updated Branch: ${updated.name} (${updated.code})`,
      old_value: {
        name: current.name,
        code: current.code,
        zone: current.zone_name,
        address: current.address,
        contact: current.contact_number,
        active: current.active
      },
      new_value: {
        name: updated.name,
        code: updated.code,
        zone: updated.zone_name,
        address: updated.address,
        contact: updated.contact_number,
        active: updated.active
      }
    },
    entity_type: 'BRANCH',
    entity_id: updated.id
  });

  return res.json(updated);
});

// PATCH /api/branches/:id/status (Activate / Deactivate Branch - Admin only)
apiRouter.patch('/branches/:id/status', authMiddleware, requireRole('admin'), (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { active } = req.body;
  const current = db.getBranchById(id);

  if (!current) {
    return res.status(404).json({ error: 'Branch not found.' });
  }

  if (active === undefined) {
    return res.status(400).json({ error: 'Status "active" boolean is required.' });
  }

  const targetActive = Boolean(active);
  const updated = db.updateBranch(id, { active: targetActive });

  const action: AuditAction = targetActive ? 'BRANCH_ACTIVATED' : 'BRANCH_DEACTIVATED';

  db.addAuditLog({
    user_id: req.user!.id,
    user_name: req.user!.name,
    user_role: req.user!.role,
    action,
    details: {
      message: `${targetActive ? 'Activated' : 'Deactivated'} Branch: ${current.name} (${current.code}) in ${current.zone_name}`,
      changes: {
        status: {
          from: current.active ? 'Active' : 'Inactive',
          to: targetActive ? 'Active' : 'Inactive'
        }
      }
    },
    entity_type: 'BRANCH',
    entity_id: id
  });

  return res.json(updated);
});

// ============================================================================
// DEPARTMENT MANAGEMENT ROUTES (Admin only for modifications)
// ============================================================================

// GET /api/departments
apiRouter.get('/departments', authMiddleware, (_req: AuthenticatedRequest, res: Response) => {
  const departments = db.getDepartments();
  return res.json(departments);
});

// GET /api/departments/:id
apiRouter.get('/departments/:id', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const department = db.getDepartmentById(id);
  if (!department) {
    return res.status(404).json({ error: 'Department not found.' });
  }
  return res.json(department);
});

// POST /api/departments (Create Department - Admin only)
apiRouter.post('/departments', authMiddleware, requireRole('admin'), (req: AuthenticatedRequest, res: Response) => {
  const { name, code, description, active } = req.body;

  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: 'Department Name is required.' });
  }

  if (!code || typeof code !== 'string' || !code.trim()) {
    return res.status(400).json({ error: 'Department Code is required.' });
  }

  const cleanName = name.trim();
  const cleanCode = code.trim().toUpperCase();

  const existingCode = db.getDepartmentByCode(cleanCode);
  if (existingCode) {
    return res.status(409).json({ error: `Department Code "${cleanCode}" is already in use by "${existingCode.name}". Please choose a unique code.` });
  }

  const existingName = db.getDepartmentByName(cleanName);
  if (existingName) {
    return res.status(409).json({ error: `Department Name "${cleanName}" already exists. Please choose a unique name.` });
  }

  const newDept = db.createDepartment({
    name: cleanName,
    code: cleanCode,
    description: description ? description.trim() : '',
    active: active !== undefined ? Boolean(active) : true
  });

  db.addAuditLog({
    user_id: req.user!.id,
    user_name: req.user!.name,
    user_role: req.user!.role,
    action: 'DEPARTMENT_CREATED',
    details: {
      message: `Created Department: ${newDept.name} (${newDept.code})`,
      new_value: {
        name: newDept.name,
        code: newDept.code,
        description: newDept.description,
        active: newDept.active
      }
    },
    entity_type: 'DEPARTMENT',
    entity_id: newDept.id
  });

  return res.status(201).json(newDept);
});

// PUT /api/departments/:id (Edit Department - Admin only)
apiRouter.put('/departments/:id', authMiddleware, requireRole('admin'), (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const current = db.getDepartmentById(id);
  if (!current) {
    return res.status(404).json({ error: 'Department not found.' });
  }

  const { name, code, description, active } = req.body;

  if (name !== undefined) {
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Department Name cannot be empty.' });
    }
    const cleanName = name.trim();
    const existingName = db.getDepartmentByName(cleanName, id);
    if (existingName) {
      return res.status(409).json({ error: `Department Name "${cleanName}" is already in use.` });
    }
  }

  if (code !== undefined) {
    if (!code || !code.trim()) {
      return res.status(400).json({ error: 'Department Code cannot be empty.' });
    }
    const cleanCode = code.trim().toUpperCase();
    const existingCode = db.getDepartmentByCode(cleanCode, id);
    if (existingCode) {
      return res.status(409).json({ error: `Department Code "${cleanCode}" is already in use by "${existingCode.name}".` });
    }
  }

  const updated = db.updateDepartment(id, {
    name,
    code,
    description,
    active
  });

  if (!updated) {
    return res.status(500).json({ error: 'Failed to update department.' });
  }

  db.addAuditLog({
    user_id: req.user!.id,
    user_name: req.user!.name,
    user_role: req.user!.role,
    action: 'DEPARTMENT_UPDATED',
    details: {
      message: `Updated Department: ${updated.name} (${updated.code})`,
      old_value: { name: current.name, code: current.code, description: current.description, active: current.active },
      new_value: { name: updated.name, code: updated.code, description: updated.description, active: updated.active }
    },
    entity_type: 'DEPARTMENT',
    entity_id: updated.id
  });

  return res.json(updated);
});

// PATCH /api/departments/:id/status (Activate / Deactivate Department - Admin only)
apiRouter.patch('/departments/:id/status', authMiddleware, requireRole('admin'), (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { active } = req.body;
  const current = db.getDepartmentById(id);

  if (!current) {
    return res.status(404).json({ error: 'Department not found.' });
  }

  if (active === undefined) {
    return res.status(400).json({ error: 'Status "active" boolean is required.' });
  }

  const targetActive = Boolean(active);
  const updated = db.setDepartmentStatus(id, targetActive);

  const action: AuditAction = targetActive ? 'DEPARTMENT_ACTIVATED' : 'DEPARTMENT_DEACTIVATED';

  db.addAuditLog({
    user_id: req.user!.id,
    user_name: req.user!.name,
    user_role: req.user!.role,
    action,
    details: {
      message: `${targetActive ? 'Activated' : 'Deactivated'} Department: ${current.name} (${current.code})`,
      changes: {
        status: {
          from: current.active ? 'Active' : 'Inactive',
          to: targetActive ? 'Active' : 'Inactive'
        }
      }
    },
    entity_type: 'DEPARTMENT',
    entity_id: id
  });

  return res.json(updated);
});

// ============================================================================
// DESIGNATION MANAGEMENT ROUTES (Admin only for modifications)
// ============================================================================

// GET /api/designations
apiRouter.get('/designations', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const { department_id, active } = req.query;
  const activeOnly = active === 'true';
  const designations = db.getDesignations(
    department_id ? String(department_id) : undefined,
    active !== undefined ? activeOnly : undefined
  );
  return res.json(designations);
});

// GET /api/designations/:id
apiRouter.get('/designations/:id', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const designation = db.getDesignationById(id);
  if (!designation) {
    return res.status(404).json({ error: 'Designation not found.' });
  }
  return res.json(designation);
});

// POST /api/designations (Create Designation - Admin only)
apiRouter.post('/designations', authMiddleware, requireRole('admin'), (req: AuthenticatedRequest, res: Response) => {
  const { name, department_id, description, active } = req.body;

  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: 'Designation Name is required.' });
  }

  if (!department_id || typeof department_id !== 'string') {
    return res.status(400).json({ error: 'Department selection is required.' });
  }

  const dept = db.getDepartmentById(department_id);
  if (!dept) {
    return res.status(400).json({ error: 'Selected Department does not exist.' });
  }
  if (!dept.active) {
    return res.status(400).json({ error: `Cannot assign designation to inactive Department "${dept.name}". Please activate the Department first.` });
  }

  const cleanName = name.trim();
  const existing = db.getDesignationByName(cleanName, department_id);
  if (existing) {
    return res.status(409).json({ error: `Designation "${cleanName}" already exists in Department "${dept.name}".` });
  }

  const newDesg = db.createDesignation({
    name: cleanName,
    department_id,
    description: description ? description.trim() : '',
    active: active !== undefined ? Boolean(active) : true
  });

  db.addAuditLog({
    user_id: req.user!.id,
    user_name: req.user!.name,
    user_role: req.user!.role,
    action: 'DESIGNATION_CREATED',
    details: {
      message: `Created Designation: ${newDesg.name} in Department "${dept.name}"`,
      new_value: {
        name: newDesg.name,
        department: dept.name,
        description: newDesg.description,
        active: newDesg.active
      }
    },
    entity_type: 'DESIGNATION',
    entity_id: newDesg.id
  });

  return res.status(201).json(newDesg);
});

// PUT /api/designations/:id (Edit Designation - Admin only)
apiRouter.put('/designations/:id', authMiddleware, requireRole('admin'), (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const current = db.getDesignationById(id);
  if (!current) {
    return res.status(404).json({ error: 'Designation not found.' });
  }

  const { name, department_id, description, active } = req.body;

  if (name !== undefined && (!name || !name.trim())) {
    return res.status(400).json({ error: 'Designation Name cannot be empty.' });
  }

  const targetDeptId = department_id || current.department_id;
  if (department_id !== undefined) {
    const dept = db.getDepartmentById(department_id);
    if (!dept) {
      return res.status(400).json({ error: 'Selected Department does not exist.' });
    }
  }

  if (name !== undefined) {
    const cleanName = name.trim();
    const existing = db.getDesignationByName(cleanName, targetDeptId, id);
    if (existing) {
      return res.status(409).json({ error: `Designation "${cleanName}" already exists in the selected Department.` });
    }
  }

  const updated = db.updateDesignation(id, {
    name,
    department_id,
    description,
    active
  });

  if (!updated) {
    return res.status(500).json({ error: 'Failed to update designation.' });
  }

  db.addAuditLog({
    user_id: req.user!.id,
    user_name: req.user!.name,
    user_role: req.user!.role,
    action: 'DESIGNATION_UPDATED',
    details: {
      message: `Updated Designation: ${updated.name} (Department: ${updated.department_name})`,
      old_value: { name: current.name, department_id: current.department_id, description: current.description, active: current.active },
      new_value: { name: updated.name, department_id: updated.department_id, description: updated.description, active: updated.active }
    },
    entity_type: 'DESIGNATION',
    entity_id: updated.id
  });

  return res.json(updated);
});

// PATCH /api/designations/:id/status (Activate / Deactivate Designation - Admin only)
apiRouter.patch('/designations/:id/status', authMiddleware, requireRole('admin'), (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { active } = req.body;
  const current = db.getDesignationById(id);

  if (!current) {
    return res.status(404).json({ error: 'Designation not found.' });
  }

  if (active === undefined) {
    return res.status(400).json({ error: 'Status "active" boolean is required.' });
  }

  const targetActive = Boolean(active);
  const updated = db.setDesignationStatus(id, targetActive);

  const action: AuditAction = targetActive ? 'DESIGNATION_ACTIVATED' : 'DESIGNATION_DEACTIVATED';

  db.addAuditLog({
    user_id: req.user!.id,
    user_name: req.user!.name,
    user_role: req.user!.role,
    action,
    details: {
      message: `${targetActive ? 'Activated' : 'Deactivated'} Designation: ${current.name} (Department: ${current.department_name})`,
      changes: {
        status: {
          from: current.active ? 'Active' : 'Inactive',
          to: targetActive ? 'Active' : 'Inactive'
        }
      }
    },
    entity_type: 'DESIGNATION',
    entity_id: id
  });

  return res.json(updated);
});

// ============================================================================
// ORGANIZATION HIERARCHY
// ============================================================================

// GET /api/organization
apiRouter.get('/organization', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const tree = db.getOrganizationTree();
  const user = req.user!;

  if (user.role === 'hr' || user.role === 'bm') {
    if (user.zone_id) {
      tree.zones = tree.zones.filter((z) => z.id === user.zone_id);
      const allowed = new Set(user.assigned_branch_ids || []);
      tree.zones.forEach((z) => {
        z.branches = z.branches.filter((b) => allowed.has(b.id));
        z.branch_count = z.branches.length;
        z.active_branch_count = z.branches.filter((b) => b.active).length;
      });
    } else {
      tree.zones = [];
    }
  }

  return res.json(tree);
});

// ============================================================================
// ORGANIZATION SETTINGS (Admin only)
// ============================================================================

// GET /api/settings/organization
apiRouter.get('/settings/organization', authMiddleware, (_req: AuthenticatedRequest, res: Response) => {
  const settings = db.getSettings();
  return res.json(settings);
});

// PUT /api/settings/organization
apiRouter.put('/settings/organization', authMiddleware, requireRole('admin'), (req: AuthenticatedRequest, res: Response) => {
  const { company_name, logo, email, phone, address, website } = req.body;

  if (!company_name || !company_name.trim()) {
    return res.status(400).json({ error: 'Company Name is required.' });
  }

  if (logo && typeof logo === 'string' && logo.startsWith('data:image/')) {
    const sizeInBytes = Math.round((logo.length * 3) / 4);
    if (sizeInBytes > 3 * 1024 * 1024) {
      return res.status(400).json({ error: 'Logo file size exceeds 3MB limit.' });
    }
  }

  const oldSettings = db.getSettings();
  const updated = db.updateSettings(
    {
      company_name: company_name.trim(),
      logo: logo !== undefined ? logo : oldSettings.logo,
      email: email ? email.trim() : '',
      phone: phone ? phone.trim() : '',
      address: address ? address.trim() : '',
      website: website ? website.trim() : ''
    },
    req.user!
  );

  db.addAuditLog({
    user_id: req.user!.id,
    user_name: req.user!.name,
    user_role: req.user!.role,
    action: 'ORGANIZATION_SETTINGS_UPDATED',
    details: {
      message: 'Updated POSTEX organization global profile and operational metadata',
      old_value: oldSettings,
      new_value: updated
    },
    entity_type: 'ORGANIZATION_SETTINGS',
    entity_id: updated.id
  });

  return res.json(updated);
});

// ============================================================================
// PROFILE & SECURITY (All Authenticated Users)
// ============================================================================

// GET /api/profile
apiRouter.get('/profile', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  return res.json(req.user);
});

// PUT /api/profile
apiRouter.put('/profile', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const { name, full_name, phone, mobile, designation, profile_photo, email } = req.body;

  const current = req.user!;
  const updates: any = {};

  const cleanName = full_name || name;
  if (cleanName && cleanName.trim()) {
    updates.full_name = cleanName.trim();
    updates.name = cleanName.trim();
  }
  const cleanPhone = mobile || phone;
  if (cleanPhone !== undefined) {
    updates.phone = cleanPhone.trim();
    updates.mobile = cleanPhone.trim();
  }
  if (designation !== undefined) updates.designation = designation.trim();
  if (profile_photo !== undefined) updates.profile_photo = profile_photo;
  if (email && email.trim()) updates.email = email.trim().toLowerCase();

  const updated = db.updateUser(current.id, updates);

  db.addAuditLog({
    user_id: current.id,
    user_name: current.name,
    user_role: current.role,
    action: 'PROFILE_UPDATED',
    details: {
      message: `Profile updated for ${current.name} (${current.role.toUpperCase()})`,
      changes: updates
    },
    entity_type: 'USER',
    entity_id: current.id
  });

  return res.json(updated);
});

// POST /api/profile/change-password
apiRouter.post('/profile/change-password', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Both current password and new password are required.' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
  }

  const userWithAuth = db.getUserAuthById(req.user!.id);
  if (!userWithAuth) {
    return res.status(404).json({ error: 'User record not found.' });
  }

  const isMatch = await bcrypt.compare(currentPassword, userWithAuth.password_hash);
  if (!isMatch) {
    return res.status(400).json({ error: 'Current password verification failed.' });
  }

  const salt = await bcrypt.genSalt(10);
  const newHash = await bcrypt.hash(newPassword, salt);
  db.updatePassword(req.user!.id, newHash);

  db.addAuditLog({
    user_id: req.user!.id,
    user_name: req.user!.name,
    user_role: req.user!.role,
    action: 'PASSWORD_CHANGED',
    details: { message: `Password changed successfully for ${req.user!.name}` },
    entity_type: 'USER',
    entity_id: req.user!.id
  });

  return res.json({ success: true, message: 'Password updated successfully.' });
});

// GET /api/security
apiRouter.get('/security', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const currentSession = req.sessionToken ? getSessionInfo(req.sessionToken) : null;
  const loginHistory = db.getLoginHistory();

  return res.json({
    currentSession,
    lastLogin: req.user?.last_login,
    recentLogins: loginHistory.slice(0, 10)
  });
});

// ============================================================================
// AUDIT LOGS (Admin only)
// ============================================================================

// GET /api/audit
apiRouter.get('/audit', authMiddleware, requireRole('admin'), (req: AuthenticatedRequest, res: Response) => {
  const { action, entity_type, search } = req.query;
  let logs = db.getAuditLogs();

  if (action && typeof action === 'string' && action !== 'ALL') {
    logs = logs.filter((l) => l.action === action);
  }

  if (entity_type && typeof entity_type === 'string' && entity_type !== 'ALL') {
    logs = logs.filter((l) => l.entity_type === entity_type);
  }

  if (search && typeof search === 'string') {
    const q = search.toLowerCase();
    logs = logs.filter(
      (l) =>
        l.user_name.toLowerCase().includes(q) ||
        l.action.toLowerCase().includes(q) ||
        l.entity_type.toLowerCase().includes(q) ||
        (typeof l.details === 'string' ? l.details.toLowerCase().includes(q) : JSON.stringify(l.details).toLowerCase().includes(q))
    );
  }

  return res.json(logs);
});

// ============================================================================
// EMPLOYEE ONBOARDING AUTHENTICATION & PORTAL ROUTES
// ============================================================================

// GET /api/employee/auth/quick-joiners
apiRouter.get('/employee/auth/quick-joiners', (_req: Request, res: Response) => {
  try {
    const applications = db.getApplications({}, { role: 'admin' } as any);
    const quickList = (applications || []).slice(0, 6).map((app, index) => ({
      id: app.id || `app-${index}`,
      joining_id: app.application_id || `APP-${index}`,
      application_id: app.application_id || `APP-${index}`,
      name: app.employee_name || 'Candidate',
      employee_name: app.employee_name || 'Candidate',
      cnic: app.cnic,
      mobile_number: app.mobile_number,
      position: app.position,
      department: app.department,
      branch_name: app.branch_name || app.branch,
      employment_type: app.employment_type,
      status: app.status,
      demo_otp: '123456'
    }));
    return res.json(quickList);
  } catch (err: any) {
    return res.json([]);
  }
});

// POST /api/employee/auth/lookup-joiner (Step 1: Validate New Joiner ID)
apiRouter.post('/employee/auth/lookup-joiner', (req: Request, res: Response) => {
  try {
    const { joining_id } = req.body;
    if (!joining_id || typeof joining_id !== 'string' || !joining_id.trim()) {
      return res.status(400).json({ error: 'Please enter a valid New Joiner Unique ID.' });
    }

    const app = db.getApplicationByJoiningIdOrToken(joining_id.trim());
    if (!app) {
      return res.status(404).json({
        error: `No candidate onboarding record found for Unique ID "${joining_id.trim()}". Please verify the ID provided by your HR Department.`
      });
    }

    // Mask sensitive digits for safe preview
    const rawCnic = app.cnic || '';
    const maskedCnic = rawCnic.length >= 8
      ? `${rawCnic.substring(0, 5)}-*******-${rawCnic.slice(-1)}`
      : '*****';

    const rawMobile = app.mobile_number || '';
    const maskedMobile = rawMobile.length >= 6
      ? `${rawMobile.substring(0, 4)}****${rawMobile.slice(-2)}`
      : '*****';

    return res.json({
      success: true,
      joiner: {
        id: app.id,
        application_id: app.application_id,
        employee_name: app.employee_name,
        position: app.position,
        department: app.department,
        branch_name: app.branch || app.branch_name || 'Designated Branch',
        employment_type: app.employment_type,
        status: app.status,
        expected_joining_date: app.expected_joining_date,
        masked_cnic: maskedCnic,
        masked_mobile: maskedMobile
      }
    });
  } catch (error: any) {
    console.error('Error looking up new joiner:', error);
    return res.status(500).json({ error: 'Failed to look up candidate record.' });
  }
});

// POST /api/employee/auth/request-otp
apiRouter.post('/employee/auth/request-otp', async (req: Request, res: Response) => {
  try {
    const { cnic, mobile_number, joining_id } = req.body;
    if (!cnic || !mobile_number) {
      return res.status(400).json({ error: 'CNIC and Mobile Number are required.' });
    }

    const result = await requestEmployeeOtp(cnic.trim(), mobile_number.trim(), joining_id ? joining_id.trim() : undefined);

    // Audit log
    db.addAuditLog({
      user_id: `emp_${result.employee.id}`,
      user_name: result.employee.name,
      username: result.employee.joining_id,
      user_role: 'EMPLOYEE',
      action: 'OTP_REQUESTED',
      entity_type: 'APPLICATION',
      entity_id: result.employee.id,
      details: {
        joining_id: result.employee.joining_id,
        mobile: result.maskedMobile
      }
    });

    return res.json({
      success: true,
      challenge_id: result.challengeId,
      masked_contact: result.maskedMobile,
      providerConfigured: result.providerConfigured,
      previewOtp: result.previewOtp,
      message: `A 6-digit verification code has been dispatched to ${result.maskedMobile}.`,
      expiresIn: result.expiresIn,
      employee: result.employee
    });
  } catch (error: any) {
    console.error('Error requesting employee OTP:', error);
    return res.status(error.message?.includes('No active') || error.message?.includes('No onboarding') ? 404 : 400).json({
      error: error.message || 'Failed to request OTP.'
    });
  }
});

// POST /api/employee/auth/verify-otp
apiRouter.post('/employee/auth/verify-otp', async (req: Request, res: Response) => {
  try {
    const { cnic, mobile_number, challenge_id, otp } = req.body;
    const identifier = challenge_id || mobile_number || cnic;

    if (!identifier || !otp) {
      return res.status(400).json({ error: 'Verification identifier and OTP code are required.' });
    }

    const result = verifyEmployeeOtpAndCreateSession(identifier.trim(), otp.trim(), req);

    // Set cookie
    res.cookie('postex_emp_session', result.token, {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000
    });

    db.addAuditLog({
      user_id: `emp_${result.application.id}`,
      user_name: result.application.employee_name,
      username: result.application.application_id,
      user_role: 'EMPLOYEE',
      action: 'OTP_VERIFIED',
      entity_type: 'APPLICATION',
      entity_id: result.application.id,
      details: {
        joining_id: result.application.application_id
      }
    });

    return res.json({
      success: true,
      token: result.token,
      application: result.application
    });
  } catch (error: any) {
    console.error('Error verifying employee OTP:', error);
    return res.status(400).json({ error: error.message || 'OTP verification failed.' });
  }
});

// POST /api/employee/auth/logout
apiRouter.post('/employee/auth/logout', (req: Request, res: Response) => {
  const token = req.cookies?.postex_emp_session || req.headers.authorization?.replace('Bearer ', '');
  if (token) {
    destroyEmployeeSession(token);
  }
  res.clearCookie('postex_emp_session');
  return res.json({ success: true, message: 'Logged out from employee portal successfully.' });
});

// GET /api/employee/application/me
apiRouter.get('/employee/application/me', employeeAuthMiddleware, (req: AuthenticatedEmployeeRequest, res: Response) => {
  const freshApp = db.getApplicationById(req.employeeApplication!.id);
  if (!freshApp) {
    return res.status(404).json({ error: 'Application not found.' });
  }
  return res.json(freshApp);
});

// GET /api/employee/application (alias)
apiRouter.get('/employee/application', employeeAuthMiddleware, (req: AuthenticatedEmployeeRequest, res: Response) => {
  const freshApp = db.getApplicationById(req.employeeApplication!.id);
  if (!freshApp) {
    return res.status(404).json({ error: 'Application not found.' });
  }
  return res.json(freshApp);
});

// POST /api/employee/application/save-draft
apiRouter.post('/employee/application/save-draft', employeeAuthMiddleware, (req: AuthenticatedEmployeeRequest, res: Response) => {
  try {
    const { form_data, employee_signature, thumb_impression, biometric_data, facial_photo } = req.body;
    const updated = db.updateApplicationDraft(
      req.employeeApplication!.id,
      form_data,
      employee_signature,
      thumb_impression,
      biometric_data,
      facial_photo
    );

    if (biometric_data?.fingerprint?.captured || biometric_data?.facial_recognition?.captured) {
      db.addAuditLog({
        user_id: `emp_${updated.id}`,
        user_name: updated.employee_name,
        username: updated.application_id,
        user_role: 'EMPLOYEE',
        action: 'BIOMETRIC_CAPTURED',
        entity_type: 'APPLICATION',
        entity_id: updated.id,
        details: {
          fingerprint_captured: Boolean(biometric_data?.fingerprint?.captured),
          finger_type: biometric_data?.fingerprint?.finger_type,
          quality_score: biometric_data?.fingerprint?.quality_score,
          facial_captured: Boolean(biometric_data?.facial_recognition?.captured),
          liveness_verified: Boolean(biometric_data?.facial_recognition?.liveness_verified),
          confidence_score: biometric_data?.facial_recognition?.confidence_score,
          joining_id: updated.application_id
        }
      });
    }

    db.addAuditLog({
      user_id: `emp_${updated.id}`,
      user_name: updated.employee_name,
      username: updated.application_id,
      user_role: 'EMPLOYEE',
      action: 'APPLICATION_DRAFT_SAVED',
      entity_type: 'APPLICATION',
      entity_id: updated.id,
      details: {
        progress: updated.form_progress,
        joining_id: updated.application_id
      }
    });

    return res.json({ success: true, application: updated });
  } catch (error: any) {
    console.error('Error saving application draft:', error);
    return res.status(400).json({ error: error.message || 'Failed to save application draft.' });
  }
});

// POST /api/employee/application/documents/upload
apiRouter.post('/employee/application/documents/upload', employeeAuthMiddleware, (req: AuthenticatedEmployeeRequest, res: Response) => {
  try {
    const { document_type, document_label, file_url, file_name, file_size, file_type } = req.body;
    if (!document_type || !file_url) {
      return res.status(400).json({ error: 'Document type and file are required.' });
    }

    const doc = db.uploadDocument(req.employeeApplication!.id, {
      document_type,
      document_label: document_label || document_type,
      file_url,
      file_name,
      file_size,
      file_type
    });

    const updatedApp = db.getApplicationById(req.employeeApplication!.id);

    db.addAuditLog({
      user_id: `emp_${req.employeeApplication!.id}`,
      user_name: req.employeeApplication!.employee_name,
      username: req.employeeApplication!.application_id,
      user_role: 'EMPLOYEE',
      action: 'DOCUMENT_UPLOADED',
      entity_type: 'DOCUMENT',
      entity_id: doc.id,
      details: {
        document_type: doc.document_type,
        document_label: doc.document_label,
        joining_id: req.employeeApplication!.application_id
      }
    });

    return res.json({ success: true, document: doc, application: updatedApp });
  } catch (error: any) {
    console.error('Error uploading document:', error);
    return res.status(400).json({ error: error.message || 'Failed to upload document.' });
  }
});

// POST /api/employee/application/submit
apiRouter.post('/employee/application/submit', employeeAuthMiddleware, (req: AuthenticatedEmployeeRequest, res: Response) => {
  try {
    const submitted = db.submitApplication(req.employeeApplication!.id);
    return res.json({
      success: true,
      message: 'Application submitted successfully for Branch Manager review.',
      application: submitted
    });
  } catch (error: any) {
    console.error('Error submitting application:', error);
    return res.status(400).json({ error: error.message || 'Failed to submit application.' });
  }
});

// POST /api/employee/application/resubmit
apiRouter.post('/employee/application/resubmit', employeeAuthMiddleware, (req: AuthenticatedEmployeeRequest, res: Response) => {
  try {
    const submitted = db.submitApplication(req.employeeApplication!.id);
    return res.json({
      success: true,
      message: 'Corrected application resubmitted successfully for review.',
      application: submitted
    });
  } catch (error: any) {
    console.error('Error resubmitting application:', error);
    return res.status(400).json({ error: error.message || 'Failed to resubmit application.' });
  }
});

// ============================================================================
// HR & ADMIN APPLICATIONS MANAGEMENT ROUTES
// ============================================================================

// GET /api/hr/stats
apiRouter.get('/hr/stats', authMiddleware, requireRole('admin', 'hr'), (req: AuthenticatedRequest, res: Response) => {
  try {
    if (req.user!.role === 'hr') {
      const hrData = db.getHrDashboardData(req.user!.id);
      return res.json(hrData.stats);
    } else {
      // Admin: aggregate stats across all branches
      const allApps = db.getApplications({}, req.user!);
      const stats = {
        total_joiners: allApps.length,
        draft: allApps.filter((a) => a.status === 'draft').length,
        in_progress: allApps.filter((a) => a.status === 'in_progress').length,
        submitted: allApps.filter((a) => a.status === 'submitted' || a.status === 'bm_review').length,
        bm_review: allApps.filter((a) => a.status === 'bm_review').length,
        correction_required: allApps.filter((a) => a.status === 'correction_required').length,
        hr_review: allApps.filter((a) => a.status === 'hr_review').length,
        completed: allApps.filter((a) => a.status === 'completed').length,
        rejected: allApps.filter((a) => a.status === 'rejected').length
      };
      return res.json(stats);
    }
  } catch (error: any) {
    console.error('Error fetching HR stats:', error);
    return res.status(500).json({ error: 'Failed to load HR stats.' });
  }
});

// GET /api/applications
apiRouter.get('/applications', authMiddleware, requireRole('admin', 'hr', 'bm'), (req: AuthenticatedRequest, res: Response) => {
  try {
    const { search, status, branch_id, employment_type, sort_by, sort_dir } = req.query;
    const apps = db.getApplications(
      {
        search: search as string,
        status: status as string,
        branch_id: branch_id as string,
        employment_type: employment_type as string,
        sort_by: sort_by as any,
        sort_dir: sort_dir as any
      },
      req.user!
    );
    return res.json(apps);
  } catch (error: any) {
    console.error('Error fetching applications:', error);
    return res.status(500).json({ error: 'Failed to load applications list.' });
  }
});

// POST /api/applications (Create New Joiner)
apiRouter.post('/applications', authMiddleware, requireRole('admin', 'hr'), (req: AuthenticatedRequest, res: Response) => {
  try {
    const {
      employee_name,
      cnic,
      mobile_number,
      email,
      position,
      department,
      branch_id,
      expected_joining_date,
      employment_type
    } = req.body;

    if (!employee_name || !cnic || !mobile_number || !position || !department || !branch_id || !expected_joining_date || !employment_type) {
      return res.status(400).json({
        error: 'Missing required fields. Please provide Full Name, CNIC, Mobile, Position, Department, Branch, Expected Joining Date, and Employment Type.'
      });
    }

    if (employment_type !== 'Executive' && employment_type !== 'Non-Executive') {
      return res.status(400).json({ error: 'Employment Type must be either Executive or Non-Executive.' });
    }

    const newApp = db.createApplication(
      {
        employee_name,
        cnic,
        mobile_number,
        email,
        position,
        department,
        branch_id,
        expected_joining_date,
        employment_type
      },
      req.user!
    );

    return res.status(201).json(newApp);
  } catch (error: any) {
    console.error('Error creating new joiner:', error);
    return res.status(400).json({ error: error.message || 'Failed to create new joiner.' });
  }
});

// GET /api/applications/:id
apiRouter.get('/applications/:id', authMiddleware, requireRole('admin', 'hr', 'bm'), (req: AuthenticatedRequest, res: Response) => {
  try {
    const app = db.getApplicationById(req.params.id, req.user!);
    if (!app) {
      return res.status(404).json({ error: 'Application not found or unauthorized branch scope.' });
    }
    return res.json(app);
  } catch (error: any) {
    console.error('Error fetching application detail:', error);
    return res.status(500).json({ error: 'Failed to retrieve application details.' });
  }
});

// ============================================================================
// PHASE 4: BM & HR REVIEW WORKFLOW & ACTIONS
// ============================================================================

// GET /api/bm/stats
apiRouter.get('/bm/stats', authMiddleware, requireRole('admin', 'bm'), (req: AuthenticatedRequest, res: Response) => {
  try {
    const bmData = db.getBmDashboardData(req.user!.id);
    if (!bmData) {
      return res.status(404).json({ error: 'Branch Manager profile or assigned branch not found.' });
    }
    return res.json(bmData.stats);
  } catch (error: any) {
    console.error('Error fetching BM stats:', error);
    return res.status(500).json({ error: 'Failed to load Branch Manager statistics.' });
  }
});

// GET /api/bm/dashboard
apiRouter.get('/bm/dashboard', authMiddleware, requireRole('admin', 'bm'), (req: AuthenticatedRequest, res: Response) => {
  try {
    const bmData = db.getBmDashboardData(req.user!.id);
    if (!bmData) {
      return res.status(404).json({ error: 'Branch Manager workspace data not found.' });
    }
    return res.json(bmData);
  } catch (error: any) {
    console.error('Error fetching BM dashboard data:', error);
    return res.status(500).json({ error: 'Failed to load Branch Manager dashboard.' });
  }
});

// PUT /api/applications/:id/edit-fields (BM & HR Critical Edit Capability)
apiRouter.put('/applications/:id/edit-fields', authMiddleware, requireRole('admin', 'hr', 'bm'), (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { employee_name, position, department, cnic, mobile_number, email, expected_joining_date, form_data, field_changes } = req.body;

    const updated = db.editApplicationFields(
      id,
      {
        employee_name,
        position,
        department,
        cnic,
        mobile_number,
        email,
        expected_joining_date,
        form_data,
        field_changes: field_changes || []
      },
      req.user!
    );

    return res.json({ success: true, application: updated });
  } catch (error: any) {
    console.error('Error editing application fields:', error);
    return res.status(400).json({ error: error.message || 'Failed to update application fields.' });
  }
});

// POST /api/applications/:id/bm-review (BM Approval / Correction / Rejection)
apiRouter.post('/applications/:id/bm-review', authMiddleware, requireRole('admin', 'bm'), (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { action, comment, signature, section, field, reason, rejection_reason } = req.body;

    if (!action || !['approve', 'return_for_correction', 'reject'].includes(action)) {
      return res.status(400).json({ error: 'Valid review action (approve, return_for_correction, reject) is required.' });
    }

    const updated = db.bmReviewApplication(
      id,
      {
        action,
        comment,
        signature,
        section,
        field,
        reason,
        rejection_reason
      },
      req.user!
    );

    return res.json({
      success: true,
      message:
        action === 'approve'
          ? 'Application successfully approved and forwarded to HR for final review.'
          : action === 'return_for_correction'
          ? 'Application returned to employee for correction.'
          : 'Application rejected.',
      application: updated
    });
  } catch (error: any) {
    console.error('Error performing BM review action:', error);
    return res.status(400).json({ error: error.message || 'Failed to process BM review decision.' });
  }
});

// POST /api/applications/:id/hr-review (HR Final Approval / Correction / Rejection)
apiRouter.post('/applications/:id/hr-review', authMiddleware, requireRole('admin', 'hr'), (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { action, comment, section, field, reason, rejection_reason } = req.body;

    if (!action || !['approve', 'return_for_correction', 'reject'].includes(action)) {
      return res.status(400).json({ error: 'Valid review action (approve, return_for_correction, reject) is required.' });
    }

    const updated = db.hrReviewApplication(
      id,
      {
        action,
        comment,
        section,
        field,
        reason,
        rejection_reason
      },
      req.user!
    );

    return res.json({
      success: true,
      message:
        action === 'approve'
          ? 'Application received final HR approval.'
          : action === 'return_for_correction'
          ? 'Application returned to employee for correction.'
          : 'Application rejected by HR.',
      application: updated
    });
  } catch (error: any) {
    console.error('Error performing HR review action:', error);
    return res.status(400).json({ error: error.message || 'Failed to process HR review decision.' });
  }
});

// POST /api/applications/:id/documents/:docId/verify (Document verification with mandatory comment on rejection)
apiRouter.post('/applications/:id/documents/:docId/verify', authMiddleware, requireRole('admin', 'hr', 'bm'), (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id, docId } = req.params;
    const { status, comments } = req.body;

    if (!status || !['verified', 'rejected', 'reupload_required'].includes(status)) {
      return res.status(400).json({ error: 'Status must be verified, rejected, or reupload_required.' });
    }

    const result = db.verifyDocument(id, docId, { status, comments }, req.user!);
    return res.json({
      success: true,
      message: `Document status marked as ${status}.`,
      document: result.document,
      application: result.application
    });
  } catch (error: any) {
    console.error('Error verifying document:', error);
    return res.status(400).json({ error: error.message || 'Failed to update document verification status.' });
  }
});

// POST /api/employee/application/resubmit (Candidate Resubmission after Correction)
apiRouter.post('/employee/application/resubmit', employeeAuthMiddleware, (req: AuthenticatedEmployeeRequest, res: Response) => {
  try {
    const updated = db.resubmitApplication(req.employeeApplication!.id);
    return res.json({
      success: true,
      message: 'Your corrected application has been successfully resubmitted for Branch Manager review.',
      application: updated
    });
  } catch (error: any) {
    console.error('Error resubmitting application:', error);
    return res.status(400).json({ error: error.message || 'Failed to resubmit application.' });
  }
});

// ============================================================================
// NOTIFICATIONS API
// ============================================================================

// GET /api/notifications (Staff notifications)
apiRouter.get('/notifications', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  try {
    const notifs = db.getStaffNotifications(req.user!);
    return res.json(notifs);
  } catch (error: any) {
    console.error('Error fetching notifications:', error);
    return res.status(500).json({ error: 'Failed to load notifications.' });
  }
});

// POST /api/notifications/:id/read
apiRouter.post('/notifications/:id/read', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  try {
    db.markNotificationRead(req.params.id);
    return res.json({ success: true });
  } catch (error: any) {
    return res.status(400).json({ error: 'Failed to mark notification as read.' });
  }
});

// POST /api/notifications/mark-all-read
apiRouter.post('/notifications/mark-all-read', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  try {
    db.markAllStaffNotificationsRead(req.user!);
    return res.json({ success: true });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to mark all notifications as read.' });
  }
});

// GET /api/employee/notifications (Employee notifications)
apiRouter.get('/employee/notifications', employeeAuthMiddleware, (req: AuthenticatedEmployeeRequest, res: Response) => {
  try {
    const notifs = db.getEmployeeNotifications(req.employeeApplication!.id);
    return res.json(notifs);
  } catch (error: any) {
    console.error('Error fetching employee notifications:', error);
    return res.status(500).json({ error: 'Failed to load notifications.' });
  }
});

// POST /api/employee/notifications/:id/read
apiRouter.post('/employee/notifications/:id/read', employeeAuthMiddleware, (req: AuthenticatedEmployeeRequest, res: Response) => {
  try {
    db.markNotificationRead(req.params.id);
    return res.json({ success: true });
  } catch (error: any) {
    return res.status(400).json({ error: 'Failed to mark notification as read.' });
  }
});

// POST /api/employee/notifications/mark-all-read
apiRouter.post('/employee/notifications/mark-all-read', employeeAuthMiddleware, (req: AuthenticatedEmployeeRequest, res: Response) => {
  try {
    db.markAllEmployeeNotificationsRead(req.employeeApplication!.id);
    return res.json({ success: true });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to mark notifications as read.' });
  }
});

// ============================================================================
// PHASE 5: DIGITAL EMPLOYEE RECORDS, REPORTING & PDF DOSSIER ENDPOINTS
// ============================================================================

// GET /api/digital-records (List completed digital employee records - RBAC filtered)
apiRouter.get('/digital-records', authMiddleware, requireRole('admin', 'hr', 'bm'), (req: AuthenticatedRequest, res: Response) => {
  try {
    const { search, zone_id, branch_id, employment_type } = req.query;
    const records = db.getDigitalEmployeeRecords(
      {
        search: search as string,
        zone_id: zone_id as string,
        branch_id: branch_id as string,
        employment_type: employment_type as string
      },
      req.user!
    );
    return res.json(records);
  } catch (error: any) {
    console.error('Error fetching digital employee records:', error);
    return res.status(500).json({ error: 'Failed to load digital employee records.' });
  }
});

// GET /api/digital-records/:id
apiRouter.get('/digital-records/:id', authMiddleware, requireRole('admin', 'hr', 'bm'), (req: AuthenticatedRequest, res: Response) => {
  try {
    const record = db.getDigitalEmployeeRecordById(req.params.id, req.user!);
    if (!record) {
      return res.status(404).json({ error: 'Digital Employee Record not found or unauthorized branch scope.' });
    }
    return res.json(record);
  } catch (error: any) {
    console.error('Error fetching digital record detail:', error);
    return res.status(500).json({ error: 'Failed to retrieve digital employee record.' });
  }
});

// POST /api/applications/:id/finalize (Explicit finalization if in hr_approved status)
apiRouter.post('/api/applications/:id/finalize', authMiddleware, requireRole('admin', 'hr'), (req: AuthenticatedRequest, res: Response) => {
  try {
    const updated = db.finalizeApplication(req.params.id, req.user!);
    return res.json({
      success: true,
      message: 'Onboarding finalized. Digital Employee Record created successfully.',
      application: updated
    });
  } catch (error: any) {
    console.error('Error finalizing onboarding application:', error);
    return res.status(400).json({ error: error.message || 'Failed to finalize application.' });
  }
});

// GET /api/reports (Comprehensive metrics for Admin, HR & BM)
apiRouter.get('/reports', authMiddleware, requireRole('admin', 'hr', 'bm'), (req: AuthenticatedRequest, res: Response) => {
  try {
    const { start_date, end_date, zone_id, branch_id, status, employment_type } = req.query;
    const metrics = db.getReportMetrics(
      {
        start_date: start_date as string,
        end_date: end_date as string,
        zone_id: zone_id as string,
        branch_id: branch_id as string,
        status: status as string,
        employment_type: employment_type as string
      },
      req.user!
    );
    return res.json(metrics);
  } catch (error: any) {
    console.error('Error computing report metrics:', error);
    return res.status(500).json({ error: 'Failed to generate report metrics.' });
  }
});

// GET /api/reports/export-csv (CSV Export - RBAC authorized data only)
apiRouter.get('/reports/export-csv', authMiddleware, requireRole('admin', 'hr', 'bm'), (req: AuthenticatedRequest, res: Response) => {
  try {
    const { start_date, end_date, zone_id, branch_id, status, employment_type } = req.query;
    const csvData = db.exportReportCsv(
      {
        start_date: start_date as string,
        end_date: end_date as string,
        zone_id: zone_id as string,
        branch_id: branch_id as string,
        status: status as string,
        employment_type: employment_type as string
      },
      req.user!
    );

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="POSTEX_Onboarding_Report_${Date.now()}.csv"`);
    return res.send(csvData);
  } catch (error: any) {
    console.error('Error exporting CSV report:', error);
    return res.status(500).json({ error: 'Failed to export CSV report.' });
  }
});

// GET /api/applications/:id/pdf (Staff PDF data / payload endpoint)
apiRouter.get('/applications/:id/pdf', authMiddleware, requireRole('admin', 'hr', 'bm'), (req: AuthenticatedRequest, res: Response) => {
  try {
    const app = db.getApplicationById(req.params.id, req.user!);
    if (!app) {
      return res.status(404).json({ error: 'Application not found or unauthorized branch scope.' });
    }

    const digitalRecord = (db as any).data.digital_employee_records?.find(
      (r: any) => r.joining_id === app.application_id || r.id === app.digital_record_id
    );

    return res.json({
      success: true,
      joining_id: app.application_id,
      application: app,
      digital_record: digitalRecord,
      generated_date: new Date().toISOString()
    });
  } catch (error: any) {
    console.error('Error fetching application PDF data:', error);
    return res.status(500).json({ error: 'Failed to load PDF data.' });
  }
});

// GET /api/employee/application/pdf (Candidate self PDF download)
apiRouter.get('/employee/application/pdf', employeeAuthMiddleware, (req: AuthenticatedEmployeeRequest, res: Response) => {
  try {
    const app = req.employeeApplication!;
    const digitalRecord = (db as any).data.digital_employee_records?.find(
      (r: any) => r.joining_id === app.application_id || r.id === app.digital_record_id
    );

    return res.json({
      success: true,
      joining_id: app.application_id,
      application: app,
      digital_record: digitalRecord,
      generated_date: new Date().toISOString()
    });
  } catch (error: any) {
    console.error('Error fetching employee PDF data:', error);
    return res.status(500).json({ error: 'Failed to load employee PDF data.' });
  }
});


