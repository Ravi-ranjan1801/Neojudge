import React from 'react';
import { Loader2 } from 'lucide-react';

// ─── Difficulty Badge ─────────────────────────────────────────────────────────
export function DifficultyBadge({ difficulty }) {
  return <span className={`badge-${difficulty} capitalize`}>{difficulty}</span>;
}

// ─── Verdict Badge ────────────────────────────────────────────────────────────
const verdictMap = {
  'Accepted':              'verdict-ac',
  'Wrong Answer':          'verdict-wa',
  'Time Limit Exceeded':   'verdict-tle',
  'Memory Limit Exceeded': 'verdict-mle',
  'Runtime Error':         'verdict-re',
  'Compilation Error':     'verdict-ce',
  'Pending':               'verdict-pending',
};
export function VerdictBadge({ verdict }) {
  return <span className={verdictMap[verdict] ?? 'verdict-pending'}>{verdict}</span>;
}

// ─── Tag Pill ─────────────────────────────────────────────────────────────────
export function TagPill({ tag, onClick, active = false }) {
  return (
    <button
      onClick={onClick}
      className={`tag-pill ${active ? 'border-brand-500 text-brand-400 bg-brand-500/10' : ''}`}
    >
      {tag}
    </button>
  );
}

// ─── Spinner ─────────────────────────────────────────────────────────────────
export function Spinner({ size = 20, className = '' }) {
  return <Loader2 size={size} className={`animate-spin text-brand-400 ${className}`} />;
}

// ─── Empty State ─────────────────────────────────────────────────────────────
export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      {Icon && (
        <div className="w-14 h-14 bg-surface-700 rounded-2xl flex items-center justify-center mb-4">
          <Icon size={24} className="text-gray-500" />
        </div>
      )}
      <h3 className="text-base font-medium text-gray-300 mb-1">{title}</h3>
      {description && <p className="text-sm text-gray-500 max-w-xs">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
export function StatCard({ label, value, sub, icon: Icon, color = 'text-brand-400' }) {
  return (
    <div className="card p-4 flex items-center gap-3">
      {Icon && (
        <div className="w-9 h-9 bg-surface-700 rounded-lg flex items-center justify-center shrink-0">
          <Icon size={17} className={color} />
        </div>
      )}
      <div className="min-w-0">
        <div className="text-xl font-semibold text-gray-100 font-mono">{value}</div>
        <div className="text-xs text-gray-500">{label}</div>
        {sub && <div className="text-xs text-gray-600 mt-0.5">{sub}</div>}
      </div>
    </div>
  );
}

// ─── Progress Bar ─────────────────────────────────────────────────────────────
export function ProgressBar({ value, max, color = 'bg-brand-500', className = '' }) {
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className={`h-1.5 bg-surface-600 rounded-full overflow-hidden ${className}`}>
      <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${pct}%` }} />
    </div>
  );
}

// ─── Code Block ──────────────────────────────────────────────────────────────
export function CodeBlock({ code, language = '' }) {
  return (
    <pre className="bg-surface-800 border border-surface-600 rounded-lg p-4 overflow-x-auto text-sm font-mono text-gray-300">
      <code>{code}</code>
    </pre>
  );
}
