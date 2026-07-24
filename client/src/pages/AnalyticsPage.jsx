import React, { useEffect, useState } from 'react';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  PieChart, Pie, Cell, Tooltip as ReTooltip, Legend,
  AreaChart, Area, XAxis, YAxis, CartesianGrid, ResponsiveContainer,
} from 'recharts';
import { Code2, Trophy, Zap, Target, CheckCircle2, XCircle, Clock, Flame } from 'lucide-react';
import { analyticsAPI } from '../api/client';
import useAuthStore from '../store/authStore';
import { DifficultyBadge, VerdictBadge, Spinner, StatCard } from '../components/ui';
import HeatmapCalendar from '../components/analytics/HeatmapCalendar';

const LANG_COLORS   = { cpp: '#6366f1', python: '#22c55e', java: '#f59e0b', javascript: '#ec4899', c: '#06b6d4' };
const VERDICT_COLORS = { Accepted: '#22c55e', 'Wrong Answer': '#ef4444', 'Time Limit Exceeded': '#f97316', 'Runtime Error': '#a855f7', 'Compilation Error': '#6b7280', 'Memory Limit Exceeded': '#8b5cf6' };

const CustomRadarDot = (props) => {
  const { cx, cy } = props;
  return <circle cx={cx} cy={cy} r={3} fill="#6347eb" stroke="#6347eb" />;
};

export default function AnalyticsPage() {
  const { user } = useAuthStore();
  const [analytics, setAnalytics] = useState(null);
  const [loading,   setLoading  ] = useState(true);
  const [error,     setError    ] = useState(null);

  useEffect(() => {
    if (!user) return;
    analyticsAPI.getMyAnalytics()
      .then(({ data }) => setAnalytics(data.analytics))
      .catch(err => setError(err.response?.data?.message || 'Failed to load analytics'))
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) return (
    <div className="flex items-center justify-center h-64 text-gray-500">
      Sign in to view your analytics.
    </div>
  );

  if (loading) return (
    <div className="flex justify-center items-center h-64"><Spinner size={32} /></div>
  );

  if (error) return (
    <div className="flex justify-center items-center h-64 text-red-400 text-sm">{error}</div>
  );

  const stats = analytics?.user?.stats || {};
  const totalSolved = (stats.easy||0)+(stats.medium||0)+(stats.hard||0)+(stats.expert||0);
  const acceptRate  = stats.totalSubmissions
    ? Math.round((stats.acceptedSubmissions / stats.totalSubmissions) * 100) : 0;

  // Radar data
  const radarData = (analytics?.tagMastery || []).slice(0, 8).map(t => ({
    tag:     t.tag.replace(/-/g,' '),
    solved:  t.solved,
    fullMark:Math.max(t.total, 1),
  }));

  // Language pie data
  const langData = (analytics?.languageStats || []).map(l => ({
    name:  l._id, value: l.count, color: LANG_COLORS[l._id] || '#6b7280',
  }));

  // Rating history for area chart
  const ratingData = (analytics?.ratingHistory || []).map(r => ({
    date:   new Date(r.date).toLocaleDateString('en',{month:'short',day:'numeric'}),
    rating: r.rating,
  }));

  // Verdict pie
  const verdictData = (analytics?.verdictStats || []).map(v => ({
    name: v._id, value: v.count, color: VERDICT_COLORS[v._id] || '#6b7280',
  }));

  const difficulties = [
    { key:'easy',   label:'Easy',   color:'bg-easy',   textColor:'text-easy',   count:stats.easy||0,   max:50  },
    { key:'medium', label:'Medium', color:'bg-medium', textColor:'text-medium', count:stats.medium||0, max:100 },
    { key:'hard',   label:'Hard',   color:'bg-hard',   textColor:'text-hard',   count:stats.hard||0,   max:50  },
    { key:'expert', label:'Expert', color:'bg-expert', textColor:'text-expert', count:stats.expert||0, max:20  },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="flex items-center gap-4 mb-8">
        <div className="w-14 h-14 bg-brand-600 rounded-2xl flex items-center justify-center shrink-0">
          <span className="text-2xl font-bold text-white">{user.username[0].toUpperCase()}</span>
        </div>
        <div>
          <h1 className="text-2xl font-semibold text-gray-100">{user.username}</h1>
          <p className="text-sm text-gray-500">Your coding analytics dashboard</p>
        </div>
        <div className="ml-auto flex items-center gap-2 bg-surface-700 border border-surface-500 rounded-xl px-4 py-2">
          <Trophy size={16} className="text-yellow-400" />
          <span className="text-xl font-semibold font-mono text-gray-100">
            {analytics?.user?.rating || 1200}
          </span>
          <span className="text-xs text-gray-500 ml-1">rating</span>
        </div>
      </div>

      {/* ── Stats row ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <StatCard label="Problems Solved"     value={totalSolved}        icon={Code2}        color="text-green-400"  />
        <StatCard label="Acceptance Rate"     value={`${acceptRate}%`}   icon={Target}       color="text-brand-400"  />
        <StatCard label="Current Streak"      value={`${analytics?.user?.streak?.current||0}d`} icon={Flame} color="text-orange-400" />
        <StatCard label="Total Submissions"   value={stats.totalSubmissions||0} icon={Zap}   color="text-purple-400" />
      </div>

      {/* ── Heatmap ────────────────────────────────────────────────── */}
      <div className="card p-5 mb-6">
        <h2 className="text-sm font-semibold text-gray-300 mb-4">Submission Activity</h2>
        <HeatmapCalendar data={analytics?.heatmap || []} />
      </div>

      {/* ── Row: Difficulty + Tag Radar ────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        {/* Difficulty breakdown */}
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-gray-300 mb-5">Difficulty Breakdown</h2>
          <div className="flex items-center justify-center mb-6">
            {/* Circular total */}
            <div className="relative w-28 h-28">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="40" fill="none" stroke="#232333" strokeWidth="10" />
                {difficulties.map((d, i, arr) => {
                  const total   = arr.reduce((s, x) => s + Math.min(x.count / x.max, 1) * 100, 0) / arr.length;
                  const pct     = Math.min(d.count / d.max, 1);
                  const circumference = 2 * Math.PI * 40;
                  const colors  = { easy:'#22c55e', medium:'#f59e0b', hard:'#ef4444', expert:'#a855f7' };
                  return (
                    <circle key={d.key} cx="50" cy="50" r="40" fill="none"
                      stroke={colors[d.key]} strokeWidth="8"
                      strokeDasharray={`${pct * circumference / arr.length} ${circumference}`}
                      strokeDashoffset={-circumference * i / arr.length}
                      strokeLinecap="round" />
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-gray-100 font-mono">{totalSolved}</span>
                <span className="text-xs text-gray-500">solved</span>
              </div>
            </div>
          </div>
          <div className="space-y-3">
            {difficulties.map(d => (
              <div key={d.key} className="flex items-center gap-3">
                <span className={`text-xs font-medium w-12 ${d.textColor} capitalize`}>{d.label}</span>
                <div className="flex-1 h-1.5 bg-surface-600 rounded-full overflow-hidden">
                  <div className={`h-full ${d.color} rounded-full transition-all`}
                       style={{ width: `${Math.min((d.count / d.max) * 100, 100)}%` }} />
                </div>
                <span className="text-xs text-gray-500 font-mono w-6 text-right">{d.count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Tag mastery radar */}
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-gray-300 mb-2">Topic Mastery</h2>
          {radarData.length > 2 ? (
            <ResponsiveContainer width="100%" height={230}>
              <RadarChart data={radarData} margin={{ top: 10, right: 30, bottom: 10, left: 30 }}>
                <PolarGrid stroke="#2a2a3d" />
                <PolarAngleAxis dataKey="tag" tick={{ fill: '#9ca3af', fontSize: 10 }} />
                <PolarRadiusAxis angle={30} tick={{ fill: '#4b5563', fontSize: 9 }} />
                <Radar name="Solved" dataKey="solved" stroke="#6347eb" fill="#6347eb" fillOpacity={0.25}
                       dot={<CustomRadarDot />} />
              </RadarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-48 text-gray-600 text-sm">
              Solve problems across different topics to see your radar chart
            </div>
          )}
        </div>
      </div>

      {/* ── Row: Language Pie + Verdict Pie ───────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        {/* Language distribution */}
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-gray-300 mb-2">Language Distribution</h2>
          {langData.length ? (
            <div className="flex items-center gap-4">
              <ResponsiveContainer width={160} height={160}>
                <PieChart>
                  <Pie data={langData} cx="50%" cy="50%" innerRadius={45} outerRadius={70}
                       dataKey="value" paddingAngle={2}>
                    {langData.map((e, i) => <Cell key={i} fill={e.color} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="flex-1 space-y-2">
                {langData.map(l => (
                  <div key={l.name} className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ background: l.color }} />
                    <span className="text-xs text-gray-400 font-mono capitalize">{l.name}</span>
                    <span className="ml-auto text-xs text-gray-500">{l.value}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-40 text-gray-600 text-sm">
              No submissions yet
            </div>
          )}
        </div>

        {/* Verdict distribution */}
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-gray-300 mb-2">Verdict Breakdown</h2>
          {verdictData.length ? (
            <div className="flex items-center gap-4">
              <ResponsiveContainer width={160} height={160}>
                <PieChart>
                  <Pie data={verdictData} cx="50%" cy="50%" innerRadius={45} outerRadius={70}
                       dataKey="value" paddingAngle={2}>
                    {verdictData.map((e, i) => <Cell key={i} fill={e.color} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="flex-1 space-y-2">
                {verdictData.map(v => (
                  <div key={v.name} className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ background: v.color }} />
                    <span className="text-xs text-gray-400">{v.name}</span>
                    <span className="ml-auto text-xs text-gray-500">{v.value}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-40 text-gray-600 text-sm">No submissions yet</div>
          )}
        </div>
      </div>

      {/* ── Rating History ─────────────────────────────────────────── */}
      <div className="card p-5 mb-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-gray-300">Rating History</h2>
          <span className="text-xs text-gray-600">Updates after rated contests</span>
        </div>
        <ResponsiveContainer width="100%" height={180}>
          <AreaChart data={ratingData} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
            <defs>
              <linearGradient id="ratingGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#6347eb" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#6347eb" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#232333" />
            <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 10 }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fill: '#6b7280', fontSize: 10 }} tickLine={false} axisLine={false} domain={['auto','auto']} />
            <ReTooltip
              contentStyle={{ background: '#1c1c28', border: '1px solid #35354d', borderRadius: '8px', fontSize: '12px' }}
              labelStyle={{ color: '#d1d5db' }} itemStyle={{ color: '#a5b4fc' }}
            />
            <Area type="monotone" dataKey="rating" stroke="#6347eb" strokeWidth={2}
                  fill="url(#ratingGrad)" dot={{ fill: '#6347eb', r: 3 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* ── Recent submissions ──────────────────────────────────────── */}
      <div className="card overflow-hidden">
        <div className="px-5 py-3 border-b border-surface-600">
          <h2 className="text-sm font-semibold text-gray-300">Recent Submissions</h2>
        </div>
        {analytics?.recentSubmissions?.length ? (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-surface-700">
                <th className="px-5 py-2.5 text-left text-xs text-gray-500">Problem</th>
                <th className="px-5 py-2.5 text-left text-xs text-gray-500">Verdict</th>
                <th className="px-5 py-2.5 text-left text-xs text-gray-500 hidden sm:table-cell">Language</th>
                <th className="px-5 py-2.5 text-right text-xs text-gray-500 hidden md:table-cell">Time</th>
                <th className="px-5 py-2.5 text-right text-xs text-gray-500">When</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-700">
              {analytics.recentSubmissions.map(s => (
                <tr key={s._id} className="hover:bg-surface-800/50 transition-colors">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      {s.problem && <DifficultyBadge difficulty={s.problem.difficulty} />}
                      <span className="text-gray-300 text-xs">{s.problem?.title || 'Unknown'}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3"><VerdictBadge verdict={s.verdict} /></td>
                  <td className="px-5 py-3 hidden sm:table-cell">
                    <span className="text-xs font-mono text-gray-500 capitalize">{s.language}</span>
                  </td>
                  <td className="px-5 py-3 text-right hidden md:table-cell">
                    <span className="text-xs font-mono text-gray-600">
                      {s.executionTime ? `${s.executionTime}ms` : '—'}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <span className="text-xs text-gray-600">
                      {new Date(s.submittedAt).toLocaleDateString('en',{month:'short',day:'numeric'})}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="flex items-center justify-center py-12 text-gray-600 text-sm">
            No submissions yet — go solve something!
          </div>
        )}
      </div>
    </div>
  );
}
