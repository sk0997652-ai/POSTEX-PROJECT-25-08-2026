import React, { useState, useEffect, useCallback } from 'react';
import {
  Network,
  MapPin,
  Building2,
  ChevronDown,
  ChevronRight,
  Search,
  Maximize2,
  Minimize2,
  Globe2,
} from 'lucide-react';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.js';
import { Zone, Branch } from '../types.js';
import { StatusBadge } from '../components/common/Badge.js';

interface OrganizationOverviewProps {
  onNavigate: (path: string) => void;
}

export const OrganizationOverview: React.FC<OrganizationOverviewProps> = ({ onNavigate }) => {
  const { showToast } = useToast();
  const [data, setData] = useState<{ company: any; zones: (Zone & { branches: Branch[] })[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedZones, setExpandedZones] = useState<Record<string, boolean>>({});

  const fetchTree = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.getOrganizationHierarchy();
      setData(res);

      // Default expand all zones
      const exp: Record<string, boolean> = {};
      res.zones.forEach((z) => {
        exp[z.id] = true;
      });
      setExpandedZones(exp);
    } catch (err: any) {
      showToast('Failed to load organization hierarchy', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchTree();
  }, [fetchTree]);

  const toggleZoneExpand = (zoneId: string) => {
    setExpandedZones((prev) => ({
      ...prev,
      [zoneId]: !prev[zoneId],
    }));
  };

  const expandAll = () => {
    if (!data) return;
    const exp: Record<string, boolean> = {};
    data.zones.forEach((z) => {
      exp[z.id] = true;
    });
    setExpandedZones(exp);
  };

  const collapseAll = () => {
    setExpandedZones({});
  };

  const filteredZones = data?.zones.filter((z) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    const zoneMatches =
      z.name.toLowerCase().includes(q) || z.code.toLowerCase().includes(q);
    const branchMatches = z.branches.some(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.code.toLowerCase().includes(q) ||
        (b.address && b.address.toLowerCase().includes(q))
    );
    return zoneMatches || branchMatches;
  });

  return (
    <div className="flex flex-col gap-4">
      {/* Top Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 tracking-tight">Organization Overview</h2>
          <p className="text-xs text-slate-500">
            Interactive two-tier hierarchy: Corporate HQ &rarr; Operational Zones &rarr; Serving Branches
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={expandAll}
            className="px-2.5 py-1.5 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Maximize2 className="w-3 h-3" />
            <span>Expand All</span>
          </button>
          <button
            type="button"
            onClick={collapseAll}
            className="px-2.5 py-1.5 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Minimize2 className="w-3 h-3" />
            <span>Collapse All</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
        <div className="relative w-full max-w-sm">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search hierarchy for zones or branches..."
            className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
          />
        </div>

        <div className="text-xs text-slate-500 font-mono">
          {data?.zones.length || 0} Zones •{' '}
          {data?.zones.reduce((acc, z) => acc + z.branches.length, 0) || 0} Branches
        </div>
      </div>

      {/* Root Company Node */}
      {data?.company && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded bg-[#0F172A] text-white flex items-center justify-center font-bold tracking-tighter">
                PX
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-slate-900 tracking-tight">{data.company.name}</h2>
                  <span className="bg-blue-100 text-blue-800 text-[10px] font-mono font-bold px-2 py-0.5 rounded">
                    HQ
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">{data.company.legal_entity_name || 'Logistics & Digital Solutions'}</p>
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs font-mono text-slate-500">
              <span className="flex items-center gap-1">
                <Globe2 className="w-3.5 h-3.5 text-slate-400" />
                {data.company.country || 'Pakistan'}
              </span>
              <button
                type="button"
                onClick={() => onNavigate('/admin/settings/organization')}
                className="text-blue-600 font-bold hover:underline"
              >
                Settings
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tree Structure */}
      {loading ? (
        <div className="p-12 text-center text-xs text-slate-400 bg-white rounded-xl border border-slate-200">
          Loading hierarchy...
        </div>
      ) : !filteredZones || filteredZones.length === 0 ? (
        <div className="p-12 text-center text-xs text-slate-400 bg-white rounded-xl border border-slate-200">
          No zones or branches found matching your search.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredZones.map((zone) => {
            const isExpanded = !!expandedZones[zone.id];

            return (
              <div
                key={zone.id}
                className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden"
              >
                {/* Zone Tier Header */}
                <div className="p-3 sm:p-4 flex items-center justify-between gap-3 bg-slate-50/50 hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleZoneExpand(zone.id)}
                      className="p-1 text-slate-400 hover:text-slate-700 rounded hover:bg-slate-200 transition-colors"
                      title={isExpanded ? 'Collapse' : 'Expand'}
                    >
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </button>

                    <div className="w-7 h-7 rounded bg-blue-600 text-white flex items-center justify-center shrink-0">
                      <MapPin className="w-3.5 h-3.5" />
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-mono font-bold px-1.5 py-0.5 rounded bg-blue-100 text-blue-800">
                          {zone.code}
                        </span>
                        <button
                          type="button"
                          onClick={() => onNavigate(`/admin/zones/${zone.id}`)}
                          className="text-sm font-bold text-slate-900 hover:text-blue-600 transition-colors truncate"
                        >
                          {zone.name}
                        </button>
                        <StatusBadge active={zone.active} size="sm" />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-medium text-slate-500 font-mono hidden sm:inline">
                      {zone.branches.length} Branch{zone.branches.length !== 1 ? 'es' : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/admin/zones/${zone.id}`)}
                      className="text-blue-600 font-bold text-[11px] uppercase hover:underline"
                    >
                      Zone Spec
                    </button>
                  </div>
                </div>

                {/* Branch Tier List */}
                {isExpanded && (
                  <div className="border-t border-slate-100 p-3 sm:p-4 bg-white">
                    {zone.branches.length === 0 ? (
                      <p className="text-xs text-slate-400 italic py-2 pl-9">
                        No operational branches assigned to this zone yet.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 pl-2 sm:pl-8">
                        {zone.branches.map((branch) => (
                          <div
                            key={branch.id}
                            onClick={() => onNavigate(`/admin/branches/${branch.id}`)}
                            className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/50 hover:bg-slate-100/70 hover:border-slate-300 transition-all cursor-pointer group"
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <Building2 className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 shrink-0" />
                                <span className="font-semibold text-xs text-slate-900 truncate group-hover:text-blue-600">
                                  {branch.name}
                                </span>
                              </div>
                              <StatusBadge active={branch.active} size="sm" />
                            </div>

                            <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono mt-1 pt-1 border-t border-slate-200/50">
                              <span>Code: {branch.code}</span>
                              <span className="text-blue-600 font-bold uppercase group-hover:underline">
                                View
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
