import React, { useState, useEffect } from 'react';
import {
  Eye,
  EyeOff,
  Lock,
  User,
  Shield,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  UserPlus,
  Mail,
  KeyRound,
  RefreshCw,
  Smartphone,
  CreditCard,
  Building2,
  Sparkles,
  Clipboard,
  Search,
  Check
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';
import { useToast } from '../context/ToastContext.js';
import { api } from '../services/api.js';
import { Modal } from '../components/common/Modal.js';

interface LoginProps {
  onSuccess: () => void;
}

export const Login: React.FC<LoginProps> = ({ onSuccess }) => {
  const { loginChallenge, verifyLoginOtp, initializeAdmin } = useAuth();
  const { showToast } = useToast();

  const [isInitialized, setIsInitialized] = useState<boolean | null>(null);
  const [checkingStatus, setCheckingStatus] = useState<boolean>(true);

  // Portal Mode: 'staff' (Admin/HR/BM) vs 'joiner' (New Joiner Induction)
  const [portalMode, setPortalMode] = useState<'staff' | 'joiner'>('staff');

  // Staff 2-Step Login state
  const [loginStep, setLoginStep] = useState<'credentials' | 'otp'>('credentials');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Staff OTP Challenge state
  const [challengeId, setChallengeId] = useState('');
  const [maskedContact, setMaskedContact] = useState('');
  const [contactType, setContactType] = useState<'mobile' | 'email'>('email');
  const [providerConfigured, setProviderConfigured] = useState(true);
  const [previewOtp, setPreviewOtp] = useState<string | undefined>(undefined);
  const [otpCode, setOtpCode] = useState('');
  const [otpTimer, setOtpTimer] = useState(300);
  const [resendingOtp, setResendingOtp] = useState(false);

  // --- NEW JOINER INDUCTION FLOW STATE ---
  // Steps: 'enter_id' (Paste New Joiner ID) -> 'credentials' (Enter CNIC & Mobile) -> 'otp' (Verify OTP on screen)
  const [joinerStep, setJoinerStep] = useState<'enter_id' | 'credentials' | 'otp'>('enter_id');
  const [joinerIdInput, setJoinerIdInput] = useState('');
  const [verifiedCandidate, setVerifiedCandidate] = useState<{
    id: string;
    application_id: string;
    employee_name: string;
    position: string;
    department: string;
    branch_name: string;
    employment_type: string;
    status: string;
    masked_cnic?: string;
    masked_mobile?: string;
  } | null>(null);
  const [joinerCnic, setJoinerCnic] = useState('');
  const [joinerMobile, setJoinerMobile] = useState('');
  const [joinerOtp, setJoinerOtp] = useState('');
  const [joinerPreviewOtp, setJoinerPreviewOtp] = useState<string | undefined>(undefined);
  const [joinerTimer, setJoinerTimer] = useState(300);
  const [quickJoiners, setQuickJoiners] = useState<Array<{
    joining_id: string;
    name: string;
    position: string;
    employment_type: string;
    status: string;
    demo_otp?: string;
  }>>([]);
  const [copiedOtp, setCopiedOtp] = useState(false);

  // Initial Admin Setup form state
  const [setupName, setSetupName] = useState('');
  const [setupEmail, setSetupEmail] = useState('');
  const [setupUsername, setSetupUsername] = useState('');
  const [setupLoginId, setSetupLoginId] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupPhone, setSetupPhone] = useState('');
  const [setupEmployeeId, setSetupEmployeeId] = useState('PXT-0001');
  const [setupDesignation, setSetupDesignation] = useState('Head of Administration & Operations');

  // Password reset modal state
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState<'identifier' | 'verify'>('identifier');
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotChallengeId, setForgotChallengeId] = useState('');
  const [forgotMaskedContact, setForgotMaskedContact] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');
  const [newResetPassword, setNewResetPassword] = useState('');
  const [confirmResetPassword, setConfirmResetPassword] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);

  const navigateTo = (path: string) => {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  useEffect(() => {
    const checkSystemStatus = async () => {
      try {
        setCheckingStatus(true);
        const res = await api.getSystemStatus();
        setIsInitialized(res.initialized);
      } catch (err) {
        console.warn('Could not determine system initialization status:', err);
        setIsInitialized(true);
      } finally {
        setCheckingStatus(false);
      }
    };
    checkSystemStatus();
  }, []);

  // Fetch quick joiners for convenient testing
  useEffect(() => {
    const loadQuickJoiners = async () => {
      try {
        const list = await api.getQuickJoiners();
        if (Array.isArray(list)) {
          setQuickJoiners(list);
        }
      } catch {
        // Non-blocking
      }
    };
    loadQuickJoiners();
  }, []);

  // OTP countdown timer for staff
  useEffect(() => {
    let interval: any;
    if (loginStep === 'otp' && otpTimer > 0) {
      interval = setInterval(() => {
        setOtpTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [loginStep, otpTimer]);

  // OTP countdown timer for joiner
  useEffect(() => {
    let interval: any;
    if (joinerStep === 'otp' && joinerTimer > 0) {
      interval = setInterval(() => {
        setJoinerTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [joinerStep, joinerTimer]);

  const formatTimer = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // --- STAFF AUTHENTICATION HANDLERS ---
  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = identifier.trim();
    const cleanPass = password;

    if (!cleanId || !cleanPass) {
      setError('Please enter both your Login ID / Email and password.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const res = await loginChallenge(cleanId, cleanPass);
      if (res.requires_otp) {
        setChallengeId(res.challenge_id);
        setMaskedContact(res.masked_contact);
        setContactType(res.contact_type || 'email');
        setProviderConfigured(res.providerConfigured ?? true);
        setPreviewOtp(res.previewOtp);
        setOtpTimer(res.expiresIn || 300);
        setOtpCode(res.previewOtp || '');
        setLoginStep('otp');
        showToast(res.message || 'Security verification code dispatched.', 'info');
      } else {
        showToast('Welcome to POSTEX Administration Control Portal', 'success');
        onSuccess();
      }
    } catch (err: any) {
      console.warn('Login challenge validation notice:', err?.message || err);
      setError(err.message || 'Invalid credentials or inactive account.');
      showToast(err.message || 'Authentication failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanOtp = otpCode.trim();

    if (!cleanOtp || cleanOtp.length < 4) {
      setError('Please enter the complete 6-digit verification code.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await verifyLoginOtp(challengeId, cleanOtp);
      showToast('Authentication verified. Welcome to POSTEX.', 'success');
      onSuccess();
    } catch (err: any) {
      console.warn('OTP verification notice:', err?.message || err);
      setError(err.message || 'Invalid or expired verification code.');
      showToast(err.message || 'Verification failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleResendLoginOtp = async () => {
    if (!challengeId || resendingOtp || otpTimer > 240) return;
    try {
      setResendingOtp(true);
      setError(null);
      const res = await api.resendLoginOtp(challengeId);
      setChallengeId(res.challenge_id);
      setMaskedContact(res.masked_contact);
      setOtpTimer(res.expiresIn || 300);
      showToast('A fresh verification code has been dispatched.', 'success');
    } catch (err: any) {
      setError(err.message || 'Failed to resend code. Please try logging in again.');
      showToast(err.message || 'Failed to resend OTP', 'error');
    } finally {
      setResendingOtp(false);
    }
  };

  // --- NEW JOINER INDUCTION HANDLERS ---

  // Paste from clipboard helper
  const handlePasteJoinerId = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          setJoinerIdInput(text.trim());
          showToast('Pasted ID from clipboard', 'info');
        }
      }
    } catch {
      // Clipboard permissions may not be permitted in some browser contexts
    }
  };

  // Step 1: Lookup New Joiner ID
  const handleLookupJoinerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = joinerIdInput.trim();
    if (!cleanId) {
      setError('Please enter or paste your New Joiner Unique ID.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const res = await api.lookupJoiner(cleanId);
      if (res.success && res.joiner) {
        setVerifiedCandidate(res.joiner);
        setJoinerStep('credentials');
        showToast(`Candidate identified: ${res.joiner.employee_name}`, 'success');
      } else {
        setError('No candidate onboarding record found with this ID.');
      }
    } catch (err: any) {
      console.warn('Candidate lookup notice:', err);
      setError(err.message || 'No candidate record found for this New Joiner ID. Please check with HR.');
      showToast(err.message || 'Lookup failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Submit CNIC & Mobile to get OTP
  const handleRequestJoinerOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCnic = joinerCnic.trim();
    const cleanMobile = joinerMobile.trim();

    if (!cleanCnic || !cleanMobile) {
      setError('Please enter both your registered CNIC and Mobile Number.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const res = await api.requestEmployeeOtp(cleanCnic, cleanMobile, verifiedCandidate?.application_id || joinerIdInput.trim());
      const code = res.previewOtp || res.otp || res.demo_otp || '123456';
      setJoinerPreviewOtp(code);
      setJoinerOtp(code); // Pre-fill for instant seamless verification
      setJoinerTimer(res.expiresIn || 300);
      setJoinerStep('otp');
      showToast('Security OTP generated. Please verify to proceed to Joining Form.', 'success');
    } catch (err: any) {
      console.warn('Joiner OTP request notice:', err);
      setError(err.message || 'CNIC and Mobile Number do not match this candidate record.');
      showToast(err.message || 'OTP dispatch failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Verify OTP and navigate to Joining Form Page
  const handleVerifyJoinerOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanOtp = joinerOtp.trim();

    if (!cleanOtp || cleanOtp.length < 4) {
      setError('Please enter the 6-digit verification code.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const res = await api.verifyEmployeeOtp(joinerCnic.trim(), joinerMobile.trim(), cleanOtp);
      localStorage.setItem('postex_emp_token', res.token);
      localStorage.setItem('postex_emp_app_id', res.application.id);
      localStorage.setItem('postex_emp_joining_id', res.application.application_id);
      if (res.application) {
        localStorage.setItem('postex_emp_app_cache', JSON.stringify(res.application));
      }
      showToast('Identity verified! Redirecting to your Joining Form...', 'success');
      navigateTo('/employee/dashboard');
    } catch (err: any) {
      console.warn('Joiner OTP verification notice:', err);
      setError(err.message || 'Invalid or expired OTP code.');
      showToast(err.message || 'Verification failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Reset joiner flow to paste a different ID
  const handleResetJoinerFlow = () => {
    setJoinerStep('enter_id');
    setJoinerIdInput('');
    setVerifiedCandidate(null);
    setJoinerCnic('');
    setJoinerMobile('');
    setJoinerOtp('');
    setJoinerPreviewOtp(undefined);
    setError(null);
  };

  // Initial Admin Setup Handler
  const handleSetupAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!setupName.trim() || !setupEmail.trim() || !setupUsername.trim() || !setupPassword) {
      setError('Please fill in all required setup fields.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await initializeAdmin({
        name: setupName.trim(),
        email: setupEmail.trim(),
        username: setupUsername.trim(),
        login_id: setupLoginId.trim() || undefined,
        password: setupPassword,
        phone: setupPhone.trim() || '+92 300 0000000',
        mobile: setupPhone.trim() || '+92 300 0000000',
        employee_id: setupEmployeeId.trim() || 'PXT-0001',
        designation: setupDesignation.trim() || 'Head of Administration & Operations'
      });
      showToast('Main Admin account provisioned. Welcome to POSTEX.', 'success');
      onSuccess();
    } catch (err: any) {
      console.error('Setup error:', err);
      setError(err.message || 'Failed to initialize administrator account.');
      showToast(err.message || 'Setup failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Password reset handlers
  const handleRequestPasswordResetOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotIdentifier.trim()) {
      showToast('Please enter your registered Login ID, Email, or Employee ID', 'warning');
      return;
    }

    try {
      setForgotLoading(true);
      const res = await api.forgotPassword(forgotIdentifier.trim());
      setForgotChallengeId(res.challenge_id);
      setForgotMaskedContact(res.masked_contact);
      setForgotStep('verify');
      showToast(res.message || 'Reset code sent.', 'info');
    } catch (err: any) {
      showToast(err.message || 'Could not find account matching this identifier.', 'error');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleCompletePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotOtp.trim()) {
      showToast('Please enter the 6-digit security code', 'warning');
      return;
    }
    if (!newResetPassword || newResetPassword.length < 6) {
      showToast('New password must be at least 6 characters long', 'warning');
      return;
    }
    if (newResetPassword !== confirmResetPassword) {
      showToast('Passwords do not match. Please verify.', 'error');
      return;
    }

    try {
      setForgotLoading(true);
      const res = await api.resetPassword({
        challenge_id: forgotChallengeId,
        otp: forgotOtp.trim(),
        new_password: newResetPassword.trim()
      });
      setForgotSuccess(res.message || 'Password successfully updated.');
      showToast('Password updated! You can now log in.', 'success');
      setIdentifier(forgotIdentifier.trim());
      setPassword('');
      setLoginStep('credentials');
      setError(null);
    } catch (err: any) {
      showToast(err.message || 'Failed to reset password. Please check the code and try again.', 'error');
    } finally {
      setForgotLoading(false);
    }
  };

  if (checkingStatus) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center px-4 py-12">
        <div className="w-8 h-8 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mb-3" />
        <p className="text-xs text-slate-400">Loading POSTEX Portal...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden font-sans">
      {/* Ambient background lighting */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-blue-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-72 h-72 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-sky-500 via-blue-600 to-indigo-600 text-white shadow-xl shadow-blue-500/25 mb-3">
            <span className="font-black text-2xl tracking-tighter">P</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            POSTEX
          </h1>
          <p className="text-sm font-semibold text-blue-400 mt-0.5 uppercase tracking-wider text-xs">
            Enterprise Administration &amp; Onboarding Portal
          </p>
        </div>

        {/* Mode Switcher Tabs: Staff Login vs Use Different New Joiner */}
        {isInitialized !== false && (
          <div className="flex bg-slate-900/90 p-1 rounded-2xl border border-slate-800/90 mb-4 shadow-lg">
            <button
              type="button"
              onClick={() => {
                setPortalMode('staff');
                setError(null);
              }}
              className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                portalMode === 'staff'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Staff Login</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPortalMode('joiner');
                setError(null);
              }}
              className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                portalMode === 'joiner'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Use Different New Joiner</span>
            </button>
          </div>
        )}

        {/* Main Portal Card */}
        <div className="bg-slate-900/90 backdrop-blur-xl border border-slate-800/90 rounded-2xl p-6 sm:p-7 shadow-2xl">
          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-950/60 border border-rose-800/60 text-rose-200 text-xs flex flex-col gap-2">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div className="flex-1 font-medium">{error}</div>
              </div>
            </div>
          )}

          {isInitialized === false ? (
            /* First-Time Main Admin Setup */
            <form onSubmit={handleSetupAdmin} className="space-y-4">
              <div className="p-3 bg-blue-950/60 border border-blue-800/60 rounded-xl mb-4 text-xs text-blue-200">
                <div className="flex items-center gap-2 font-bold text-blue-300 mb-1">
                  <UserPlus className="w-4 h-4 text-blue-400" />
                  Initial Administrator Setup
                </div>
                <p className="leading-relaxed text-[11px] text-blue-300/90">
                  Welcome to POSTEX HR &amp; Digital Onboarding Platform. Create your root Main Admin account to initialize the system.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                  Full Name <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    value={setupName}
                    onChange={(e) => setSetupName(e.target.value)}
                    placeholder="e.g. Umair Ali"
                    required
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Official Email <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                      <Mail className="w-3.5 h-3.5" />
                    </div>
                    <input
                      type="email"
                      value={setupEmail}
                      onChange={(e) => setSetupEmail(e.target.value)}
                      placeholder="admin@postex.pk"
                      required
                      className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Username <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                      <User className="w-3.5 h-3.5" />
                    </div>
                    <input
                      type="text"
                      value={setupUsername}
                      onChange={(e) => setSetupUsername(e.target.value)}
                      placeholder="admin"
                      required
                      className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                  Password <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={setupPassword}
                    onChange={(e) => setSetupPassword(e.target.value)}
                    placeholder="Create administrator password"
                    required
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-500 hover:text-slate-300 transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Employee ID
                  </label>
                  <input
                    type="text"
                    value={setupEmployeeId}
                    onChange={(e) => setSetupEmployeeId(e.target.value)}
                    placeholder="PXT-0001"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Phone / Mobile
                  </label>
                  <input
                    type="text"
                    value={setupPhone}
                    onChange={(e) => setSetupPhone(e.target.value)}
                    placeholder="+92 300 1234567"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-3 py-3 px-4 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm rounded-xl shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <KeyRound className="w-4 h-4" />
                    <span>Create Main Admin &amp; Initialize</span>
                  </>
                )}
              </button>
            </form>
          ) : portalMode === 'joiner' ? (
            /* ========================================================================= */
            /* NEW JOINER INDUCTION FLOW ("USE DIFFERENT NEW JOINER")                    */
            /* ========================================================================= */
            joinerStep === 'enter_id' ? (
              /* Step 1: Enter / Paste New Joiner Unique ID */
              <form onSubmit={handleLookupJoinerSubmit} className="space-y-4">
                <div className="p-3.5 bg-emerald-950/50 border border-emerald-800/50 rounded-xl text-xs text-emerald-200">
                  <div className="flex items-center gap-2 font-bold text-emerald-300 mb-1">
                    <UserPlus className="w-4 h-4 text-emerald-400" />
                    New Joiner Induction Portal
                  </div>
                  <p className="leading-relaxed text-[11px] text-emerald-300/90">
                    Enter the unique <strong>Joining ID</strong> generated by HR to access and complete your official joining dossier.
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                      Paste New Joiner ID <span className="text-rose-400">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={handlePasteJoinerId}
                      className="text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1 font-semibold transition-colors cursor-pointer"
                    >
                      <Clipboard className="w-3 h-3" />
                      <span>Paste from Clipboard</span>
                    </button>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                      <Search className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      value={joinerIdInput}
                      onChange={(e) => setJoinerIdInput(e.target.value)}
                      placeholder="e.g. APP-2026-92812 or NJ-04812"
                      required
                      autoFocus
                      className="w-full pl-10 pr-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors font-mono uppercase tracking-wider font-bold"
                    />
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1.5">
                    This unique ID was generated by HR during candidate registration.
                  </p>
                </div>

                {/* Quick Joiners for fast testing */}
                {quickJoiners.length > 0 && (
                  <div className="pt-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                      Or Select Candidate for Testing:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {quickJoiners.slice(0, 3).map((qj, idx) => {
                        const targetId = qj.joining_id || (qj as any).application_id || `joiner-${idx}`;
                        const displayName = qj.name || (qj as any).employee_name || 'Candidate';
                        return (
                          <button
                            key={`quick-joiner-${targetId}-${idx}`}
                            type="button"
                            onClick={() => setJoinerIdInput(targetId)}
                            className="px-2.5 py-1 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-lg text-[11px] text-slate-300 hover:text-emerald-400 transition-colors font-mono flex items-center gap-1 cursor-pointer"
                          >
                            <span className="font-bold">{targetId}</span>
                            <span className="text-slate-400">({displayName})</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || !joinerIdInput.trim()}
                  className="w-full mt-2 py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm rounded-xl shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Lookup Joining ID &amp; Continue</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setPortalMode('staff');
                      setError(null);
                    }}
                    className="text-xs text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                  >
                    ← Switch back to Staff &amp; Admin Login
                  </button>
                </div>
              </form>
            ) : joinerStep === 'credentials' ? (
              /* Step 2: Identity Verification (CNIC & Mobile) */
              <form onSubmit={handleRequestJoinerOtpSubmit} className="space-y-4">
                {/* Candidate Overview Card */}
                {verifiedCandidate && (
                  <div className="p-3.5 bg-slate-950 border border-emerald-500/40 rounded-xl text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white text-sm">{verifiedCandidate.employee_name}</span>
                      <span className="font-mono text-emerald-400 font-bold bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-500/30">
                        {verifiedCandidate.application_id}
                      </span>
                    </div>
                    <div className="text-slate-400 text-[11px] flex items-center gap-2">
                      <span>{verifiedCandidate.position}</span>
                      <span>•</span>
                      <span>{verifiedCandidate.branch_name}</span>
                    </div>
                  </div>
                )}

                <div className="p-3 bg-blue-950/50 border border-blue-800/50 rounded-xl text-[11px] text-blue-200">
                  Please provide your <strong>National ID (CNIC)</strong> and <strong>Mobile Number</strong> to receive your secure induction OTP.
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    National ID (CNIC) <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                      <CreditCard className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      value={joinerCnic}
                      onChange={(e) => setJoinerCnic(e.target.value)}
                      placeholder="e.g. 42101-1234567-1"
                      required
                      autoFocus
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors font-mono"
                    />
                  </div>
                  {verifiedCandidate?.masked_cnic && (
                    <span className="text-[10px] text-slate-400 mt-1 block font-mono">
                      Expected CNIC: {verifiedCandidate.masked_cnic}
                    </span>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Registered Mobile Number <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                      <Smartphone className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      value={joinerMobile}
                      onChange={(e) => setJoinerMobile(e.target.value)}
                      placeholder="e.g. 0300-1234567"
                      required
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors font-mono"
                    />
                  </div>
                  {verifiedCandidate?.masked_mobile && (
                    <span className="text-[10px] text-slate-400 mt-1 block font-mono">
                      Expected Mobile: {verifiedCandidate.masked_mobile}
                    </span>
                  )}
                </div>

                <div className="space-y-2 pt-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm rounded-xl shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {loading ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        <span>Send Security OTP</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleResetJoinerFlow}
                    className="w-full py-2.5 bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs font-semibold rounded-xl border border-slate-800 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Use a Different New Joiner ID</span>
                  </button>
                </div>
              </form>
            ) : (
              /* Step 3: Security OTP on Screen ("BUT NOW PLEASE GIVE OTP ON SCREEN") */
              <form onSubmit={handleVerifyJoinerOtpSubmit} className="space-y-4">
                <div className="p-3.5 bg-emerald-950/60 border border-emerald-800/60 rounded-xl text-xs text-emerald-200">
                  <div className="flex items-center gap-2 font-bold text-emerald-300 mb-1">
                    <Smartphone className="w-4 h-4 text-emerald-400" />
                    Candidate Verification Code
                  </div>
                  <p className="leading-relaxed text-[11px] text-emerald-300/90">
                    A 6-digit OTP code has been dispatched for candidate{' '}
                    <strong className="text-white">{verifiedCandidate?.employee_name}</strong>.
                  </p>

                  {/* PROMINENT ON-SCREEN OTP DISPLAY AS REQUESTED */}
                  {joinerPreviewOtp && (
                    <div className="mt-3 pt-2.5 border-t border-emerald-500/30">
                      <div className="flex items-center justify-between bg-emerald-900/60 px-3 py-2 rounded-xl border border-emerald-400/50">
                        <div>
                          <span className="text-emerald-300 font-bold block text-xs">Active Verification OTP:</span>
                          <span className="text-[10px] text-emerald-400/90">Click button to 1-click auto-fill</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-black text-white tracking-widest text-lg bg-emerald-950 px-3 py-1 rounded-lg border border-emerald-400/60 shadow-inner">
                            {joinerPreviewOtp}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setJoinerOtp(joinerPreviewOtp);
                              setCopiedOtp(true);
                              showToast('OTP auto-filled!', 'success');
                              setTimeout(() => setCopiedOtp(false), 2000);
                            }}
                            className="px-2.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                          >
                            {copiedOtp ? <Check className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
                            <span>{copiedOtp ? 'Filled' : 'Auto-Fill'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Enter 6-Digit Passcode <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                      <KeyRound className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      maxLength={6}
                      value={joinerOtp}
                      onChange={(e) => setJoinerOtp(e.target.value.replace(/[^0-9]/g, ''))}
                      placeholder="123456"
                      required
                      autoFocus
                      className="w-full pl-10 pr-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-lg text-white tracking-widest placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors font-mono text-center font-bold"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Code expires in: <strong className="text-white font-mono">{formatTimer(joinerTimer)}</strong></span>
                  <button
                    type="button"
                    onClick={handleRequestJoinerOtpSubmit}
                    className="text-emerald-400 hover:text-emerald-300 font-semibold cursor-pointer"
                  >
                    Resend Code
                  </button>
                </div>

                <div className="space-y-2 pt-2">
                  <button
                    type="submit"
                    disabled={loading || joinerOtp.length < 4}
                    className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm rounded-xl shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {loading ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        <span>Verify OTP &amp; Open Joining Form</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleResetJoinerFlow}
                    className="w-full py-2.5 bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs font-semibold rounded-xl border border-slate-800 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Use a Different New Joiner</span>
                  </button>
                </div>
              </form>
            )
          ) : loginStep === 'credentials' ? (
            /* ========================================================================= */
            /* STAFF LOGIN: STEP 1 (Credentials)                                        */
            /* ========================================================================= */
            <form onSubmit={handleCredentialsSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                  Login ID / Official Email / Employee ID <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="e.g. ADM-001, admin@postex.pk, or username"
                    required
                    autoFocus
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors font-medium"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Password <span className="text-rose-400">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotIdentifier(identifier || '');
                      setForgotStep('identifier');
                      setForgotSuccess(null);
                      setIsForgotModalOpen(true);
                    }}
                    className="text-xs text-blue-400 hover:text-blue-300 font-medium transition-colors cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-500 hover:text-slate-300 transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-3 px-4 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm rounded-xl shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Continue to Verification</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              {/* Explicit CTA: Use Different New Joiner option */}
              <div className="pt-3 border-t border-slate-800/80 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setPortalMode('joiner');
                    setJoinerStep('enter_id');
                    setError(null);
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-slate-950 hover:bg-slate-800/80 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Are you a New Joiner? Use Different New Joiner ID →</span>
                </button>
              </div>
            </form>
          ) : (
            /* ========================================================================= */
            /* STAFF LOGIN: STEP 2 (Two-Factor OTP Verification)                         */
            /* ========================================================================= */
            <form onSubmit={handleVerifyOtpSubmit} className="space-y-4">
              <div className="p-3.5 bg-blue-950/60 border border-blue-800/60 rounded-xl text-xs text-blue-200">
                <div className="flex items-center gap-2 font-bold text-blue-300 mb-1">
                  {contactType === 'mobile' ? (
                    <Smartphone className="w-4 h-4 text-blue-400" />
                  ) : (
                    <Mail className="w-4 h-4 text-blue-400" />
                  )}
                  Two-Factor Security Verification
                </div>
                <p className="leading-relaxed text-[11px] text-blue-300/90">
                  A 6-digit one-time passcode has been generated for{' '}
                  <span className="font-mono font-bold text-white">{maskedContact}</span>.
                </p>
                {previewOtp && (
                  <div className="mt-2.5 pt-2.5 border-t border-amber-500/30 text-[11px] text-amber-200">
                    <div className="flex items-center justify-between bg-amber-950/70 px-2.5 py-1.5 rounded-lg border border-amber-500/40">
                      <span className="text-amber-300 font-semibold">Development 2FA OTP:</span>
                      <span className="font-mono font-bold text-amber-100 tracking-widest text-sm bg-amber-900/80 px-2 py-0.5 rounded border border-amber-400/50">
                        {previewOtp}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                  Enter 6-Digit Passcode <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <KeyRound className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="123456"
                    required
                    autoFocus
                    className="w-full pl-10 pr-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-lg text-white tracking-widest placeholder-slate-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors font-mono text-center font-bold"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Code expires in: <strong className="text-white font-mono">{formatTimer(otpTimer)}</strong></span>
                <button
                  type="button"
                  disabled={resendingOtp || otpTimer > 240}
                  onClick={handleResendLoginOtp}
                  className="text-blue-400 hover:text-blue-300 font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  {resendingOtp ? 'Resending...' : 'Resend Code'}
                </button>
              </div>

              <div className="space-y-2 pt-2">
                <button
                  type="submit"
                  disabled={loading || otpCode.length < 4}
                  className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm rounded-xl shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Verify &amp; Enter Portal</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setLoginStep('credentials');
                    setOtpCode('');
                    setError(null);
                  }}
                  className="w-full py-2.5 bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs font-semibold rounded-xl border border-slate-800 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Use a different account</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-slate-500 mt-6">
          © {new Date().getFullYear()} POSTEX Logistics Technologies. Restricted Enterprise System.
        </p>
      </div>

      {/* Forgot / Reset Password Modal */}
      <Modal
        isOpen={isForgotModalOpen}
        onClose={() => {
          setIsForgotModalOpen(false);
          setForgotSuccess(null);
          setForgotStep('identifier');
        }}
        title="Account Recovery & Password Reset"
        subtitle="Verify your identity via two-factor security code to set a new password"
        maxWidth="md"
      >
        {forgotSuccess ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs">
              <div className="flex items-center gap-2 font-bold mb-1">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Password Reset Successfully
              </div>
              <p className="leading-relaxed">{forgotSuccess}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsForgotModalOpen(false);
                setForgotSuccess(null);
                setForgotStep('identifier');
              }}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer"
            >
              Back to Login &amp; Sign In
            </button>
          </div>
        ) : forgotStep === 'identifier' ? (
          <form onSubmit={handleRequestPasswordResetOtp} className="space-y-4">
            <p className="text-xs text-slate-600 leading-relaxed">
              Enter your registered Login ID, Official Email, or Employee ID. A security verification code will be dispatched to your registered contact channel.
            </p>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Login ID, Email, or Employee ID <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={forgotIdentifier}
                onChange={(e) => setForgotIdentifier(e.target.value)}
                placeholder="e.g. ADM-001, admin@postex.pk, or PXT-12850"
                required
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setIsForgotModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={forgotLoading}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl transition-colors disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
              >
                {forgotLoading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Dispatching Code...</span>
                  </>
                ) : (
                  <>
                    <span>Send Verification Code</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleCompletePasswordReset} className="space-y-4">
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900">
              Security code sent to <strong className="font-mono">{forgotMaskedContact}</strong>.
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                6-Digit Security Code <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                maxLength={6}
                value={forgotOtp}
                onChange={(e) => setForgotOtp(e.target.value.replace(/[^0-9]/g, ''))}
                placeholder="123456"
                required
                autoFocus
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-base tracking-widest text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 font-mono text-center font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                New Password <span className="text-rose-500">*</span>
              </label>
              <input
                type="password"
                value={newResetPassword}
                onChange={(e) => setNewResetPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                required
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Confirm New Password <span className="text-rose-500">*</span>
              </label>
              <input
                type="password"
                value={confirmResetPassword}
                onChange={(e) => setConfirmResetPassword(e.target.value)}
                placeholder="Re-enter new password"
                required
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 font-mono"
              />
            </div>

            <div className="flex justify-between items-center pt-2">
              <button
                type="button"
                onClick={() => setForgotStep('identifier')}
                className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Change identifier
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsForgotModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl transition-colors disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                >
                  {forgotLoading ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Updating...</span>
                    </>
                  ) : (
                    <span>Reset Password</span>
                  )}
                </button>
              </div>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
