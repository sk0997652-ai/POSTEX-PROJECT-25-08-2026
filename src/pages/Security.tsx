import React, { useState, useEffect } from 'react';
import {
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Clock,
  Laptop,
  Check,
  X,
  History,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';
import { useToast } from '../context/ToastContext.js';
import { api } from '../services/api.js';
import { AuditLog } from '../types.js';

export const Security: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  // Security logs
  const [recentSecurityLogs, setRecentSecurityLogs] = useState<AuditLog[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(true);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        setLoadingLogs(true);
        const logs = await api.getAuditLogs();
        const secLogs = logs.filter(
          (l) =>
            l.action === 'ADMIN_LOGIN' ||
            l.action === 'PASSWORD_CHANGED' ||
            l.action === 'PROFILE_UPDATED'
        );
        setRecentSecurityLogs(secLogs.slice(0, 5));
      } catch (e) {
        // ignore
      } finally {
        setLoadingLogs(false);
      }
    };
    fetchLogs();
  }, []);

  // Password validation checks
  const hasMinLength = newPassword.length >= 8;
  const hasNumber = /\d/.test(newPassword);
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(newPassword);
  const passwordsMatch = newPassword && newPassword === confirmPassword;

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      showToast('Current password is required', 'warning');
      return;
    }
    if (!hasMinLength) {
      showToast('New password must be at least 8 characters long', 'warning');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('New password and confirmation do not match', 'warning');
      return;
    }

    try {
      setSavingPassword(true);
      await api.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      showToast('Password updated securely. An audit entry has been recorded.', 'success');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      showToast(err.message || 'Failed to change password', 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 max-w-4xl">
      {/* Header */}
      <div>
        <h2 className="text-base font-bold text-slate-900 tracking-tight">Security &amp; Access Controls</h2>
        <p className="text-xs text-slate-500">
          Admin credential enforcement, password policies, and security audit log
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Change Password Form */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-blue-600" />
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700">
              Update Administrator Password
            </h3>
          </div>

          <form onSubmit={handleChangePassword} className="space-y-3 text-xs">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Current Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showCurrentPassword ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  className="w-full px-3 py-2 pr-9 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showCurrentPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                New Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  required
                  className="w-full px-3 py-2 pr-9 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showNewPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Confirm New Password <span className="text-red-500">*</span>
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat new password"
                required
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600 font-mono"
              />
            </div>

            {/* Checklist */}
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1 text-[11px]">
              <div className={`flex items-center gap-1.5 ${hasMinLength ? 'text-green-700' : 'text-slate-500'}`}>
                {hasMinLength ? <Check className="w-3 h-3 text-green-600" /> : <X className="w-3 h-3 text-slate-400" />}
                <span>8+ Characters</span>
              </div>
              <div className={`flex items-center gap-1.5 ${hasNumber ? 'text-green-700' : 'text-slate-500'}`}>
                {hasNumber ? <Check className="w-3 h-3 text-green-600" /> : <X className="w-3 h-3 text-slate-400" />}
                <span>At least one number</span>
              </div>
              <div className={`flex items-center gap-1.5 ${hasSpecial ? 'text-green-700' : 'text-slate-500'}`}>
                {hasSpecial ? <Check className="w-3 h-3 text-green-600" /> : <X className="w-3 h-3 text-slate-400" />}
                <span>Special character (@, $, !, %, etc.)</span>
              </div>
              <div className={`flex items-center gap-1.5 ${passwordsMatch ? 'text-green-700' : 'text-slate-500'}`}>
                {passwordsMatch ? <Check className="w-3 h-3 text-green-600" /> : <X className="w-3 h-3 text-slate-400" />}
                <span>Passwords match</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingPassword || !hasMinLength || !passwordsMatch}
              className="w-full py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold rounded transition-colors shadow-xs"
            >
              {savingPassword ? 'Updating Password...' : 'Save New Password'}
            </button>
          </form>
        </div>

        {/* Security Overview & Recent Auth Logs */}
        <div className="space-y-4">
          {/* Active Session Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
            <h3 className="font-bold text-[10px] uppercase tracking-wider text-slate-400">
              Active Admin Session
            </h3>

            <div className="flex items-center justify-between p-3 rounded-lg bg-green-50/50 border border-green-200">
              <div className="flex items-center gap-2.5">
                <Laptop className="w-4 h-4 text-green-600" />
                <div>
                  <div className="text-xs font-bold text-slate-900">Current Session (Browser)</div>
                  <div className="text-[10px] font-mono text-slate-500">Authorized: @{user?.username}</div>
                </div>
              </div>
              <span className="bg-green-100 text-green-800 text-[10px] font-bold px-2 py-0.5 rounded">
                Active
              </span>
            </div>
          </div>

          {/* Recent Security Logs */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-[10px] uppercase tracking-wider text-slate-400">
                Recent Security Events
              </h3>
              <History className="w-3.5 h-3.5 text-slate-400" />
            </div>

            <div className="space-y-2">
              {loadingLogs ? (
                <p className="text-xs text-slate-400 py-2">Loading security logs...</p>
              ) : recentSecurityLogs.length === 0 ? (
                <p className="text-xs text-slate-400 py-2">No security events found.</p>
              ) : (
                recentSecurityLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-xs flex items-center justify-between"
                  >
                    <div>
                      <div className="font-bold text-slate-800 text-[11px]">{log.action}</div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        {typeof log.details === 'string' ? log.details : JSON.stringify(log.details)}
                      </div>
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 text-right whitespace-nowrap ml-2">
                      {new Date(log.created_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
