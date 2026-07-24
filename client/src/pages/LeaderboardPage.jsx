import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Search, ChevronLeft, ChevronRight, Flame, Code2 } from 'lucide-react';
import { analyticsAPI } from '../api/client';
import { Spinner } from '../components/ui';
import useAuthStore from '../store/authStore';

const MEDAL = {
  1: { emoji:'🥇', color:'text-yellow-400', ring:'ring-yellow-400/30 bg-yellow-400/5' },
  2: { emoji:'🥈', color:'text-gray-300',   ring:'ring-gray-400/30   bg-gray-400/5'   },
  3: { emoji:'🥉', color:'text-orange-400', ring:'ring-orange-400/30 bg-orange-400/5' },
};

function RatingBadge({ rating }) {
  const color =
    rating >= 2400 ? 'text-expert bg-expert/10 border-expert/30' :
    rating >= 1800 ? 'text-hard   bg-hard/10   border-hard/30'   :
    rating >= 1200 ? 'text-medium bg-medium/10 border-medium/30' :
                     'text-easy   bg-easy/10   border-easy/30';
  return (
    <span className={`font-mono text-xs font-semibold px-2 py-0.5 rounded border ${color}`}>
      {rating}
    </span>
  );
}

export default function LeaderboardPage() {
  const { user }   = useAuthStore();
  const [data,     setData]    = useState([]);
  const [total,    setTotal]   = useState(0);
  const [pages,    setPages]   = useState(1);
  const [page,     setPage]    = useState(1);
  const [search,   setSearch]  = useState('');
  const [loading,  setLoading] = useState(true);
  const [stats,    setStats]   = useState(null);

  const fetchLB = useCallback(async (p = 1, q = '') => {
    setLoading(true);
    try {
      const [lb, platform] = await Promise.all([
        analyticsAPI.getLeaderboard({ page: p, limit: 50, search: q }),
        analyticsAPI.getPlatformStats(),
      ]);
      setData(lb.data.users);
      setTotal(lb.data.total);
      setPages(lb.data.totalPages);
      setStats(platform.data.stats);
    } catch {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchLB(1, ''); }, []);

  const handleSearch = (e) => {
    const val = e.target.value;
    setSearch(val);
    setPage(1);
    fetchLB(1, val);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-9 h-9 bg-yellow-500/20 rounded-xl flex items-center justify-center">
            <Trophy size={17} className="text-yellow-400" />
          </div>
          <h1 className="text-2xl font-semibold text-gray-100">Leaderboard</h1>
        </div>
        <p className="text-sm text-gray-500">Global rankings by ELO rating</p>
      </div>

      {/* Platform stats */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
          {[
            { label: 'Total Users',        value: stats.totalUsers,        color: 'text-brand-400'  },
            { label: 'Problems',           value: stats.totalProblems,     color: 'text-green-400'  },
            { label: 'Total Submissions',  value: stats.totalSubmissions,  color: 'text-purple-400' },
            { label: 'Accepted',           value: stats.totalAccepted,     color: 'text-yellow-400' },
          ].map(s => (
            <div key={s.label} className="card p-4 text-center">
              <div className={`text-2xl font-bold font-mono ${s.color}`}>{s.value.toLocaleString()}</div>
              <div className="text-xs text-gray-500 mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Search */}
      <div className="relative mb-5 max-w-sm">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
        <input
          value={search}
          onChange={handleSearch}
          placeholder="Search username…"
          className="input-field pl-9"
        />
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16"><Spinner size={28}/></div>
        ) : data.length === 0 ? (
          <div className="text-center py-16 text-gray-500 text-sm">No users found</div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-surface-600 bg-surface-800">
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 w-16">Rank</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">User</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500">Rating</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 hidden sm:table-cell">
                  <div className="flex items-center justify-center gap-1"><Code2 size={11}/> Solved</div>
                </th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 hidden md:table-cell">
                  <div className="flex items-center justify-center gap-1"><Flame size={11}/> Streak</div>
                </th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 hidden lg:table-cell">AC Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-700">
              {data.map(u => {
                const medal    = MEDAL[u.rank];
                const isMe     = user?.username === u.username;
                return (
                  <tr key={u.username}
                    className={`transition-colors group
                      ${isMe ? 'bg-brand-500/5 hover:bg-brand-500/10' : 'hover:bg-surface-800/50'}`}>
                    <td className="px-4 py-3.5">
                      {medal ? (
                        <div className={`w-8 h-8 rounded-full ring-1 flex items-center justify-center text-base ${medal.ring}`}>
                          {medal.emoji}
                        </div>
                      ) : (
                        <span className="text-sm font-mono text-gray-500 pl-2">{u.rank}</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <Link to={`/profile/${u.username}`}
                        className="flex items-center gap-2.5 group-hover:text-brand-400 transition-colors">
                        <div className="w-8 h-8 bg-brand-600/80 rounded-full flex items-center justify-center shrink-0">
                          <span className="text-xs font-bold text-white">{u.username[0].toUpperCase()}</span>
                        </div>
                        <div>
                          <span className={`text-sm font-medium ${isMe ? 'text-brand-400' : 'text-gray-200'}`}>
                            {u.username}
                          </span>
                          {isMe && <span className="ml-1.5 text-[10px] text-brand-400">(you)</span>}
                        </div>
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <RatingBadge rating={u.rating} />
                    </td>
                    <td className="px-4 py-3.5 text-center hidden sm:table-cell">
                      <span className="text-sm font-mono text-gray-300">{u.solved}</span>
                    </td>
                    <td className="px-4 py-3.5 text-center hidden md:table-cell">
                      {u.streak > 0 ? (
                        <span className="flex items-center justify-center gap-1 text-sm">
                          <Flame size={12} className="text-orange-400"/> 
                          <span className="font-mono text-gray-300">{u.streak}d</span>
                        </span>
                      ) : (
                        <span className="text-gray-600 text-sm">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-center hidden lg:table-cell">
                      <span className="text-sm font-mono text-gray-500">{u.acceptanceRate}%</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {pages > 1 && (
        <div className="flex items-center justify-center gap-3 mt-5">
          <button onClick={() => { setPage(p=>p-1); fetchLB(page-1, search); }}
            disabled={page<=1} className="btn-ghost p-2 disabled:opacity-30">
            <ChevronLeft size={16}/>
          </button>
          <span className="text-sm text-gray-400">
            {(page-1)*50+1}–{Math.min(page*50,total)} of {total.toLocaleString()} users
          </span>
          <button onClick={() => { setPage(p=>p+1); fetchLB(page+1, search); }}
            disabled={page>=pages} className="btn-ghost p-2 disabled:opacity-30">
            <ChevronRight size={16}/>
          </button>
        </div>
      )}
    </div>
  );
}
