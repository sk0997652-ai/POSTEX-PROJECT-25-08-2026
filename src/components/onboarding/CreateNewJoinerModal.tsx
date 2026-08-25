import React, { useState, useEffect } from 'react';
import {
  X,
  UserPlus,
  Building2,
  Calendar,
  CreditCard,
  Phone,
  Mail,
  Briefcase,
  Layers,
  CheckCircle2,
  Copy,
  Check,
  AlertCircle,
  RefreshCw,
  ExternalLink
} from 'lucide-react';
import { api } from '../../services/api.js';
import { Branch, CreateNewJoinerInput, EmploymentType, OnboardingApplication, User } from '../../types.js';

interface CreateNewJoinerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newApp: OnboardingApplication) => void;
  currentUser: User | null;
}

export const CreateNewJoinerModal: React.FC<CreateNewJoinerModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  currentUser,
}) => {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loadingBranches, setLoadingBranches] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdApplication, setCreatedApplication] = useState<OnboardingApplication | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  // Form Fields
  const [fullName, setFullName] = useState('');
  const [cnic, setCnic] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [position, setPosition] = useState('');
  const [department, setDepartment] = useState('Operations');
  const [branchId, setBranchId] = useState('');
  const [expectedJoiningDate, setExpectedJoiningDate] = useState(
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [employmentType, setEmploymentType] = useState<EmploymentType>('Executive');

  // Load authorized branches
  useEffect(() => {
    if (isOpen) {
      setLoadingBranches(true);
      setError(null);
      setCreatedApplication(null);

      api.getBranches()
        .then((allBranches) => {
          const safeBranches = Array.isArray(allBranches) ? allBranches : [];
          let activeBranches = safeBranches.filter((b) => b.active);
          // If HR user, filter strictly to authorized branches
          if (currentUser?.role === 'hr' && currentUser.assigned_branch_ids && Array.isArray(currentUser.assigned_branch_ids) && currentUser.assigned_branch_ids.length > 0) {
            activeBranches = activeBranches.filter((b) =>
              currentUser.assigned_branch_ids!.includes(b.id)
            );
          }
          setBranches(activeBranches);
          if (activeBranches.length > 0) {
            setBranchId(activeBranches[0].id);
          }
        })
        .catch((err) => {
          console.error('Failed to load branches:', err);
          setError('Failed to fetch authorized branches.');
        })
        .finally(() => setLoadingBranches(false));
    }
  }, [isOpen, currentUser]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim() || !cnic.trim() || !mobileNumber.trim() || !position.trim() || !branchId) {
      setError('Please fill in all mandatory fields (*).');
      return;
    }

    try {
      setSubmitting(true);
      const payload: CreateNewJoinerInput = {
        employee_name: fullName.trim(),
        cnic: cnic.trim(),
        mobile_number: mobileNumber.trim(),
        email: email.trim() || undefined,
        position: position.trim(),
        department: department.trim(),
        branch_id: branchId,
        expected_joining_date: expectedJoiningDate,
        employment_type: employmentType,
      };

      const newApp = await api.createJoiner(payload);
      setCreatedApplication(newApp);
      onSuccess(newApp);
    } catch (err: any) {
      console.error('Error creating new joiner:', err);
      setError(err.message || 'Failed to create new joiner application.');
    } finally {
      setSubmitting(false);
    }
  };

  const copyJoiningId = () => {
    if (createdApplication?.application_id) {
      navigator.clipboard.writeText(createdApplication.application_id);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2500);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center">
              <UserPlus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {createdApplication ? 'New Joiner Created Successfully' : 'Create New Joiner Application'}
              </h3>
              <p className="text-xs text-slate-500">
                {createdApplication
                  ? 'System generated a unique Joining ID for employee induction'
                  : 'Assign position, branch scope, and employment archetype'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-md transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto max-h-[80vh]">
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {createdApplication ? (
            /* Success View with Joining ID */
            <div className="space-y-5 text-center py-2">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>

              <div>
                <h4 className="text-base font-bold text-slate-900">
                  {createdApplication.employee_name} has been enrolled!
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  Share the Joining ID and login instructions with the new joiner.
                </p>
              </div>

              {/* Joining ID Highlight Card */}
              <div className="p-4 bg-blue-50/80 border border-blue-200 rounded-xl max-w-md mx-auto space-y-2">
                <span className="text-[10px] font-bold text-blue-700 uppercase tracking-widest block">
                  OFFICIAL JOINING ID (UNIQUE BUSINESS IDENTIFIER)
                </span>
                <div className="flex items-center justify-center gap-2 font-mono text-base font-black text-blue-900 bg-white py-2 px-3 rounded-lg border border-blue-200">
                  <span>{createdApplication.application_id}</span>
                  <button
                    type="button"
                    onClick={copyJoiningId}
                    className="p-1 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded transition-colors"
                    title="Copy ID"
                  >
                    {copiedId ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-blue-800 leading-tight">
                  DO NOT USE AN EMPLOYEE CODE. The new joiner receives only this unique JOINING ID.
                </p>
              </div>

              {/* Login Instructions */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-left text-xs space-y-1.5 text-slate-700 max-w-md mx-auto">
                <span className="font-bold text-slate-900 block text-[11px] uppercase tracking-wider">
                  New Joiner Portal Instructions:
                </span>
                <p>1. On Login page, click <strong>"Use Different New Joiner"</strong> or go to <strong>/employee/login</strong></p>
                <p>2. Paste New Joiner ID: <strong className="font-mono text-blue-700">{createdApplication.application_id}</strong></p>
                <p>3. Enter Candidate CNIC (<strong className="font-mono">{createdApplication.cnic}</strong>) &amp; Mobile (<strong className="font-mono">{createdApplication.mobile_number}</strong>)</p>
                <p>4. Verify with the 6-digit security OTP code on screen to access the Joining Form.</p>
              </div>

              <div className="pt-2 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold"
                >
                  Close & Return to List
                </button>
              </div>
            </div>
          ) : (
            /* Creation Form */
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Full Name */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Full Legal Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Muhammad Bilal"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                  />
                </div>

                {/* CNIC */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    National ID (CNIC) *
                  </label>
                  <input
                    type="text"
                    required
                    value={cnic}
                    onChange={(e) => setCnic(e.target.value)}
                    placeholder="e.g. 42101-1234567-1"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                  />
                </div>

                {/* Mobile Number */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Mobile Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    placeholder="e.g. 03001234567"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                  />
                </div>

                {/* Email */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Email Address (Optional)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. bilal@example.com"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                  />
                </div>

                {/* Position */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Position / Job Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={position}
                    onChange={(e) => setPosition(e.target.value)}
                    placeholder="e.g. Delivery Rider or Operations Supervisor"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                  />
                </div>

                {/* Department */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Department *
                  </label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-hidden bg-white"
                  >
                    <option value="Operations">Operations</option>
                    <option value="Logistics / Courier">Logistics / Courier</option>
                    <option value="Customer Support">Customer Support</option>
                    <option value="Information Technology">Information Technology</option>
                    <option value="Finance & Accounts">Finance & Accounts</option>
                    <option value="Human Resources">Human Resources</option>
                  </select>
                </div>

                {/* Branch Selection (Scoped) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Assigned Branch *
                  </label>
                  {loadingBranches ? (
                    <div className="flex items-center gap-2 text-xs text-slate-500 py-2">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Loading authorized branches...</span>
                    </div>
                  ) : branches.length === 0 ? (
                    <p className="text-xs text-rose-600 py-1">No authorized active branches found for your account.</p>
                  ) : (
                    <select
                      value={branchId}
                      onChange={(e) => setBranchId(e.target.value)}
                      required
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-hidden bg-white"
                    >
                      {branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} ({b.code}) — {b.city}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Expected Joining Date */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Expected Joining Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={expectedJoiningDate}
                    onChange={(e) => setExpectedJoiningDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-hidden bg-white"
                  />
                </div>
              </div>

              {/* Employment Type Radio Cards */}
              <div className="pt-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Employment Archetype *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label
                    className={`p-3 rounded-lg border-2 cursor-pointer transition-all flex items-start gap-3 ${
                      employmentType === 'Executive'
                        ? 'border-blue-600 bg-blue-50/50'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="emp_type"
                      checked={employmentType === 'Executive'}
                      onChange={() => setEmploymentType('Executive')}
                      className="mt-0.5 text-blue-600"
                    />
                    <div>
                      <span className="block text-xs font-bold text-slate-900">Executive</span>
                      <span className="block text-[11px] text-slate-500 mt-0.5">
                        Office, Management, Tech, Operations Lead (11 Onboarding Wizard Steps)
                      </span>
                    </div>
                  </label>

                  <label
                    className={`p-3 rounded-lg border-2 cursor-pointer transition-all flex items-start gap-3 ${
                      employmentType === 'Non-Executive'
                        ? 'border-emerald-600 bg-emerald-50/50'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="emp_type"
                      checked={employmentType === 'Non-Executive'}
                      onChange={() => setEmploymentType('Non-Executive')}
                      className="mt-0.5 text-emerald-600"
                    />
                    <div>
                      <span className="block text-xs font-bold text-slate-900">Non-Executive</span>
                      <span className="block text-[11px] text-slate-500 mt-0.5">
                        Riders, Couriers, Field, Warehouse (13 Steps + License & Guarantors)
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg text-xs font-semibold transition-colors"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting || branches.length === 0}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Generating Joining ID...</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Create New Joiner</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
