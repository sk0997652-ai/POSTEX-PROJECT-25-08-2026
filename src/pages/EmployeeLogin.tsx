import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Smartphone,
  CreditCard,
  KeyRound,
  ArrowRight,
  RefreshCw,
  AlertCircle,
  Lock,
  ArrowLeft,
  Building2,
  UserPlus,
  Clipboard,
  Search,
  Sparkles,
  Check
} from 'lucide-react';
import { api } from '../services/api.js';

export const EmployeeLogin: React.FC = () => {
  const navigate = (path: string) => {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  // Steps: 'enter_id' (Paste New Joiner ID) -> 'credentials' (CNIC & Mobile) -> 'otp' (Verify on-screen OTP)
  const [step, setStep] = useState<'enter_id' | 'credentials' | 'otp'>('enter_id');
  const [joiningId, setJoiningId] = useState('');
  const [cnic, setCnic] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [previewOtp, setPreviewOtp] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timer, setTimer] = useState(300);
  const [copiedOtp, setCopiedOtp] = useState(false);

  const [verifiedJoiner, setVerifiedJoiner] = useState<{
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

  const [quickJoiners, setQuickJoiners] = useState<Array<{
    joining_id: string;
    name: string;
    position: string;
    employment_type: string;
    status: string;
    demo_otp?: string;
  }>>([]);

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

  useEffect(() => {
    let interval: any;
    if (step === 'otp' && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [step, timer]);

  const handlePasteId = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          setJoiningId(text.trim());
        }
      }
    } catch {
      // Ignore clipboard read error
    }
  };

  // Step 1: Lookup Candidate Record by Joining ID
  const handleLookupJoiner = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanId = joiningId.trim();
    if (!cleanId) {
      setError('Please enter or paste your New Joiner Unique ID.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const res = await api.lookupJoiner(cleanId);
      if (res.success && res.joiner) {
        setVerifiedJoiner(res.joiner);
        setStep('credentials');
      } else {
        setError('No candidate record found matching this Joining ID.');
      }
    } catch (err: any) {
      setError(err.message || 'No candidate record found. Please verify the ID provided by HR.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Request OTP with CNIC & Mobile
  const handleRequestOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);

    const cleanCnic = cnic.trim();
    const cleanMobile = mobileNumber.trim();

    if (!cleanCnic || !cleanMobile) {
      setError('Please provide both your registered CNIC and Mobile Number.');
      return;
    }

    try {
      setLoading(true);
      const res = await api.requestEmployeeOtp(cleanCnic, cleanMobile, verifiedJoiner?.application_id || joiningId.trim());
      const code = res.previewOtp || res.otp || res.demo_otp || '123456';
      setPreviewOtp(code);
      setOtp(code);
      setTimer(res.expiresIn || 300);
      setStep('otp');
    } catch (err: any) {
      setError(err.message || 'Verification failed. CNIC and Mobile do not match candidate record.');
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Verify OTP & Navigate to Joining Form
  const handleVerifyOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);

    const codeToVerify = otp.trim();

    if (!codeToVerify || codeToVerify.length < 4) {
      setError('Please enter the 6-digit OTP code.');
      return;
    }

    try {
      setLoading(true);
      const res = await api.verifyEmployeeOtp(cnic.trim(), mobileNumber.trim(), codeToVerify);
      localStorage.setItem('postex_emp_token', res.token);
      localStorage.setItem('postex_emp_app_id', res.application.id);
      localStorage.setItem('postex_emp_joining_id', res.application.application_id);
      if (res.application) {
        localStorage.setItem('postex_emp_app_cache', JSON.stringify(res.application));
      }
      navigate('/employee/dashboard');
    } catch (err: any) {
      setError(err.message || 'Invalid or expired OTP code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetToEnterId = () => {
    setStep('enter_id');
    setJoiningId('');
    setVerifiedJoiner(null);
    setCnic('');
    setMobileNumber('');
    setOtp('');
    setPreviewOtp(undefined);
    setError(null);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 font-sans relative overflow-hidden">
      {/* Ambient background lights */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-emerald-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-72 h-72 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md mx-auto relative z-10">
        {/* Brand Logo & Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-500 via-teal-600 to-sky-600 text-white font-black text-2xl shadow-xl shadow-emerald-500/25 mb-3">
            P
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            POSTEX
          </h1>
          <p className="text-sm font-semibold text-emerald-400 mt-0.5 uppercase tracking-wider text-xs">
            New Joiner Induction &amp; Verification Portal
          </p>
        </div>

        {/* Card Box */}
        <div className="bg-slate-900/90 backdrop-blur-xl border border-slate-800/90 rounded-2xl p-6 sm:p-7 shadow-2xl">
          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-950/60 border border-rose-800/60 text-rose-200 text-xs flex flex-col gap-2">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span className="font-medium">{error}</span>
              </div>
            </div>
          )}

          {step === 'enter_id' ? (
            /* STEP 1: Paste / Enter New Joiner Unique ID */
            <form onSubmit={handleLookupJoiner} className="space-y-4">
              <div className="p-3.5 bg-emerald-950/50 border border-emerald-800/50 rounded-xl text-xs text-emerald-200">
                <div className="flex items-center gap-2 font-bold text-emerald-300 mb-1">
                  <UserPlus className="w-4 h-4 text-emerald-400" />
                  Enter New Joiner Unique ID
                </div>
                <p className="leading-relaxed text-[11px] text-emerald-300/90">
                  Please paste the unique <strong>Joining ID</strong> generated by HR during candidate registration.
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                    New Joiner Unique ID <span className="text-rose-400">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={handlePasteId}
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
                    required
                    value={joiningId}
                    onChange={(e) => setJoiningId(e.target.value)}
                    placeholder="e.g. APP-2026-92812 or NJ-04812"
                    autoFocus
                    className="w-full pl-10 pr-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors font-mono uppercase tracking-wider font-bold"
                  />
                </div>
              </div>

              {/* Quick candidate suggestions for test mode */}
              {quickJoiners.length > 0 && (
                <div className="pt-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                    Available Candidate Profiles:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {quickJoiners.slice(0, 3).map((qj, idx) => {
                      const targetId = qj.joining_id || (qj as any).application_id || `emp-joiner-${idx}`;
                      const displayName = qj.name || (qj as any).employee_name || 'Candidate';
                      return (
                        <button
                          key={`emp-quick-joiner-${targetId}-${idx}`}
                          type="button"
                          onClick={() => setJoiningId(targetId)}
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
                disabled={loading || !joiningId.trim()}
                className="w-full mt-2 py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm rounded-xl shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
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
            </form>
          ) : step === 'credentials' ? (
            /* STEP 2: Identity Verification (CNIC & Mobile Number) */
            <form onSubmit={handleRequestOtp} className="space-y-4">
              {verifiedJoiner && (
                <div className="p-3.5 bg-slate-950 border border-emerald-500/40 rounded-xl text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white text-sm">{verifiedJoiner.employee_name}</span>
                    <span className="font-mono text-emerald-400 font-bold bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-500/30">
                      {verifiedJoiner.application_id}
                    </span>
                  </div>
                  <div className="text-slate-400 text-[11px] flex items-center gap-2">
                    <span>{verifiedJoiner.position}</span>
                    <span>•</span>
                    <span>{verifiedJoiner.branch_name}</span>
                  </div>
                </div>
              )}

              <div className="p-3 bg-blue-950/50 border border-blue-800/50 rounded-xl text-[11px] text-blue-200">
                Please enter your registered <strong>CNIC</strong> and <strong>Mobile Number</strong> to receive your 6-digit OTP code.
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
                    required
                    value={cnic}
                    onChange={(e) => setCnic(e.target.value)}
                    placeholder="e.g. 42101-1234567-1"
                    autoFocus
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors font-mono"
                  />
                </div>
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
                    required
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    placeholder="e.g. 03001234567"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors font-mono"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm rounded-xl shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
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
                  onClick={handleResetToEnterId}
                  className="w-full py-2.5 bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs font-semibold rounded-xl border border-slate-800 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Use a Different New Joiner ID</span>
                </button>
              </div>
            </form>
          ) : (
            /* STEP 3: OTP Verification with ON-SCREEN OTP BADGE */
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="p-3.5 bg-emerald-950/60 border border-emerald-800/60 rounded-xl text-xs text-emerald-200">
                <div className="flex items-center gap-2 font-bold text-emerald-300 mb-1">
                  <Smartphone className="w-4 h-4 text-emerald-400" />
                  Security Passcode Verification
                </div>
                <p className="leading-relaxed text-[11px] text-emerald-300/90">
                  A 6-digit OTP code has been dispatched for{' '}
                  <strong className="text-white">{verifiedJoiner?.employee_name}</strong>.
                </p>

                {previewOtp && (
                  <div className="mt-3 pt-2.5 border-t border-emerald-500/30">
                    <div className="flex items-center justify-between bg-emerald-900/60 px-3 py-2 rounded-xl border border-emerald-400/50">
                      <div>
                        <span className="text-emerald-300 font-bold block text-xs">Active Verification OTP:</span>
                        <span className="text-[10px] text-emerald-400/90">Click button to 1-click auto-fill</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-black text-white tracking-widest text-lg bg-emerald-950 px-3 py-1 rounded-lg border border-emerald-400/60 shadow-inner">
                          {previewOtp}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setOtp(previewOtp);
                            setCopiedOtp(true);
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
                    required
                    maxLength={6}
                    autoFocus
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="123456"
                    className="w-full pl-10 pr-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-lg text-white tracking-widest placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors font-mono text-center font-bold"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Code expires in: <strong className="text-white font-mono">{formatTime(timer)}</strong></span>
                <button
                  type="button"
                  onClick={() => handleRequestOtp()}
                  className="text-emerald-400 hover:text-emerald-300 font-semibold cursor-pointer"
                >
                  Resend Code
                </button>
              </div>

              <div className="space-y-2 pt-2">
                <button
                  type="submit"
                  disabled={loading || otp.length < 4}
                  className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm rounded-xl shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>Verify &amp; Open Joining Form</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleResetToEnterId}
                  className="w-full py-2.5 bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs font-semibold rounded-xl border border-slate-800 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Use a Different New Joiner</span>
                </button>
              </div>
            </form>
          )}

          {/* Bottom Switch back to Staff Login */}
          <div className="mt-6 pt-4 border-t border-slate-800 text-center">
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="text-xs font-semibold text-slate-400 hover:text-blue-400 inline-flex items-center justify-center gap-1.5 transition-colors mx-auto cursor-pointer"
            >
              <Building2 className="w-3.5 h-3.5 text-slate-500" />
              <span>Are you HR, Branch Manager, or Admin? Staff Login</span>
            </button>
          </div>
        </div>

        {/* Security Footer */}
        <p className="mt-6 text-center text-xs text-slate-500 flex items-center justify-center gap-1">
          <Lock className="w-3 h-3 text-slate-500" />
          <span>PostEx Enterprise Security • Encrypted Session</span>
        </p>
      </div>
    </div>
  );
};
