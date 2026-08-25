import React from 'react';

export const StatusBadge: React.FC<{ active: boolean; size?: 'sm' | 'md' }> = ({ active, size = 'sm' }) => {
  return (
    <span
      className={`inline-flex items-center gap-1 font-bold uppercase rounded-full tracking-wider ${
        size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-xs'
      } ${
        active
          ? 'bg-green-100 text-green-700'
          : 'bg-slate-100 text-slate-500'
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-green-500' : 'bg-slate-400'}`} />
      {active ? 'Active' : 'Inactive'}
    </span>
  );
};

export const ActionBadge: React.FC<{ action: string }> = ({ action }) => {
  let color = 'bg-slate-100 text-slate-700';

  if (action.includes('CREATED')) {
    color = 'bg-blue-100 text-blue-700';
  } else if (action.includes('UPDATED') || action.includes('SETTINGS')) {
    color = 'bg-sky-100 text-sky-700';
  } else if (action.includes('ACTIVATED')) {
    color = 'bg-green-100 text-green-700';
  } else if (action.includes('DEACTIVATED')) {
    color = 'bg-red-100 text-red-700';
  } else if (action.includes('LOGIN') || action.includes('LOGOUT')) {
    color = 'bg-slate-200 text-slate-800';
  } else if (action.includes('PASSWORD')) {
    color = 'bg-amber-100 text-amber-800';
  }

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider ${color}`}>
      {action}
    </span>
  );
};

export const EntityBadge: React.FC<{ entity: string }> = ({ entity }) => {
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200">
      {entity}
    </span>
  );
};
