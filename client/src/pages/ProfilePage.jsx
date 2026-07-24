import React from 'react';
import { User, Code2, Trophy, GitBranch } from 'lucide-react';
import useAuthStore from '../store/authStore';
import { StatCard, ProgressBar, DifficultyBadge } from '../components/ui';

export default function ProfilePage() {
  const { user } = useAuthStore();

  if (!user) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-12 text-center text-gray-500">
        Please log in to view your profile.
      </div>
    );
  }

  const totalSolved = (user.stats?.easy || 0) + (user.stats?.medium || 0) +
                      (user.stats?.hard || 0) + (user.stats?.expert || 0);

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      {/* Header card */}
      <div className="card p-6 mb-6 flex items-start gap-5 flex-wrap">
        <div className="w-16 h-16 bg-brand-600 rounded-2xl flex items-center justify-center shrink-0">
          <span className="text-2xl font-bold text-white">{user.username[0].toUpperCase()}</span>
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-semibold text-gray-100">{user.username}</h1>
          <p className="text-sm text-gray-500">{user.email}</p>
          {user.bio && <p className="text-sm text-gray-400 mt-2">{user.bio}</p>}
          <div className="flex items-center gap-3 mt-3 flex-wrap">
            {user.codeforces && (
              <a href={`https://codeforces.com/profile/${user.codeforces}`}
                 target="_blank" rel="noreferrer"
                 className="text-xs text-brand-400 hover:text-brand-300 font-mono">
                CF: {user.codeforces}
              </a>
            )}
            {user.leetcode && (
              <a href={`https://leetcode.com/${user.leetcode}`}
                 target="_blank" rel="noreferrer"
                 className="text-xs text-brand-400 hover:text-brand-300 font-mono">
                LC: {user.leetcode}
              </a>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1.5 bg-surface-700 border border-surface-500 rounded-xl px-4 py-2">
          <Trophy size={16} className="text-yellow-400" />
          <span className="text-lg font-semibold font-mono text-gray-100">{user.rating}</span>
          <span className="text-xs text-gray-500 ml-1">rating</span>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <StatCard label="Problems Solved" value={totalSolved} icon={Code2} color="text-green-400" />
        <StatCard label="Acceptance Rate" value={`${user.acceptanceRate ?? 0}%`} icon={GitBranch} color="text-brand-400" />
        <StatCard label="Current Streak" value={`${user.streak?.current ?? 0}d`} icon={Trophy} color="text-yellow-400" />
        <StatCard label="Total Submissions" value={user.stats?.totalSubmissions ?? 0} icon={User} color="text-purple-400" />
      </div>

      {/* Difficulty breakdown */}
      <div className="card p-5 mb-6">
        <h2 className="text-sm font-semibold text-gray-300 mb-4">Difficulty Breakdown</h2>
        <div className="space-y-3">
          {[
            { label: 'Easy',   key: 'easy',   color: 'bg-easy',   total: 50  },
            { label: 'Medium', key: 'medium', color: 'bg-medium', total: 100 },
            { label: 'Hard',   key: 'hard',   color: 'bg-hard',   total: 50  },
            { label: 'Expert', key: 'expert', color: 'bg-expert', total: 20  },
          ].map(({ label, key, color, total }) => (
            <div key={key} className="flex items-center gap-3">
              <DifficultyBadge difficulty={key} />
              <ProgressBar value={user.stats?.[key] || 0} max={total} color={color} className="flex-1" />
              <span className="text-xs text-gray-500 font-mono w-10 text-right">
                {user.stats?.[key] || 0}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Recent solved problems */}
      {user.solvedProblems?.length > 0 && (
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-gray-300 mb-4">Recently Solved</h2>
          <div className="space-y-2">
            {user.solvedProblems.slice(0, 10).map((sp) => (
              <div key={sp._id} className="flex items-center justify-between py-2 border-b border-surface-700 last:border-0">
                <div className="flex items-center gap-2.5">
                  <DifficultyBadge difficulty={sp.problem?.difficulty || 'easy'} />
                  <span className="text-sm text-gray-300">{sp.problem?.title}</span>
                </div>
                <span className="text-xs text-gray-500 font-mono">{sp.language}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
