import React, { useState, useEffect, useCallback } from 'react';
import {
  Upload,
  Save,
  Globe,
  Mail,
  Phone,
  MapPin,
  CheckCircle2,
} from 'lucide-react';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.js';
import { OrganizationSettings as OrgSettingsType } from '../types.js';

export const OrganizationSettings: React.FC = () => {
  const { showToast } = useToast();
  const [settings, setSettings] = useState<OrgSettingsType | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form states
  const [companyName, setCompanyName] = useState('POSTEX');
  const [logoData, setLogoData] = useState<string>('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [website, setWebsite] = useState('');

  const fetchSettings = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.getOrganizationSettings();
      setSettings(data);
      setCompanyName(data.company_name);
      setLogoData(data.logo || '');
      setEmail(data.email || '');
      setPhone(data.phone || '');
      setAddress(data.address || '');
      setWebsite(data.website || '');
    } catch (err: any) {
      showToast('Failed to load organization settings', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Please upload a valid image file (PNG, JPG, SVG, WebP)', 'warning');
      return;
    }

    if (file.size > 2.5 * 1024 * 1024) {
      showToast('Logo file size exceeds 2.5MB limit', 'warning');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setLogoData(base64);
      showToast('Logo uploaded and ready for save', 'info');
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim()) {
      showToast('Company Name is required', 'warning');
      return;
    }

    try {
      setSaving(true);
      const updated = await api.updateOrganizationSettings({
        company_name: companyName.trim(),
        logo: logoData,
        email: email.trim(),
        phone: phone.trim(),
        address: address.trim(),
        website: website.trim(),
      });
      setSettings(updated);
      showToast('POSTEX Organization Settings updated & audited', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to save settings', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="flex items-center gap-3 text-slate-500 text-xs">
          <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <span>Loading organization settings...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 max-w-4xl">
      {/* Header */}
      <div>
        <h2 className="text-base font-bold text-slate-900 tracking-tight">Organization Profile &amp; Settings</h2>
        <p className="text-xs text-slate-500">
          Configure top-level POSTEX corporate metadata, branding assets, and administrative communications
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-4 text-xs">
        {/* Branding & Logo Card */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
          <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500">
            Corporate Branding &amp; Identity
          </h3>

          <div className="flex flex-col sm:flex-row items-center gap-4 p-3 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="w-16 h-16 rounded bg-[#0F172A] text-white flex items-center justify-center font-bold text-lg overflow-hidden shrink-0 border border-slate-300">
              {logoData ? (
                <img
                  src={logoData}
                  alt="POSTEX Logo"
                  className="w-full h-full object-contain"
                />
              ) : (
                <span>PX</span>
              )}
            </div>

            <div className="flex-1 text-center sm:text-left space-y-1">
              <div className="font-bold text-slate-900 text-xs">Enterprise Corporate Logo</div>
              <p className="text-[11px] text-slate-500">
                Shown in platform headers, system emails, and onboarding portals. Max size 2.5MB.
              </p>
            </div>

            <div>
              <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded transition-colors shadow-xs">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Logo</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Legal Company Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              required
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600 font-semibold"
            />
          </div>
        </div>

        {/* Contact & Physical Address Card */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
          <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500">
            Headquarters Contact Information
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Official Contact Email
              </label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contact@postex.pk"
                  className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Headquarters Phone Line
              </label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+92 42 111 767 839"
                  className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600 font-mono"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Official Web Portal URL
              </label>
              <div className="relative">
                <Globe className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://postex.pk"
                  className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Principal Headquarters Address
              </label>
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <textarea
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Lahore, Pakistan"
                  rows={2}
                  className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Save Bar */}
        <div className="flex items-center justify-between p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
            <span>All modifications are securely logged into the immutable audit ledger.</span>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold rounded transition-colors shadow-xs"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Organization Settings'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
