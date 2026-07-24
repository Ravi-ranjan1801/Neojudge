import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Trophy, Clock, Users, Zap, Calendar, ChevronRight, Lock } from 'lucide-react';
import useContestStore from '../store/contestStore';
import useAuthStore    from '../store/authStore';
import { Spinner }     from '../components/ui';

const STATUS_CONFIG = {
  active:   { label:'LIVE',     dot:'bg-red-400 animate-pulse', badge:'text-red-400 bg-red-400/10 border-red-400/30',     icon: Zap       },
  upcoming: { label:'UPCOMING', dot:'bg-yellow-400',            badge:'text-yellow-400 bg-yellow-400/10 border-yellow-400/30', icon: Clock  },
  ended:    { label:'ENDED',    dot:'bg-gray-500',              badge:'text-gray-500 bg-surface-600 border-surface-500',   icon: Trophy    },
};

const TYPE_LABELS = {
  icpc:        'ICPC',
  rated:       'Rated',
  educational: 'Educational',
  unrated:     'Unrated',
};

function CountdownTimer({ targetTime, label = 'Starts in' }) {
  const [timeStr, setTimeStr] = React.useState('');
  React.useEffect(() => {
    const tick = () => {
      const diff = new Date(targetTime) - new Date();
      if (diff <= 0) { setTimeStr('00:00:00'); return; }
      const h = Math.floor(diff / 3600000).toString().padStart(2, '0');
      const m = Math.floor((diff % 3600000) / 60000).toString().padStart(2, '0');
      const s = Math.floor((diff % 60000) / 1000).toString().padStart(2, '0');
      setTimeStr(`${h}:${m}:${s}`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [targetTime]);

  return (
    <span className="font-mono text-xs text-gray-400">
      {label}: <span className="text-gray-200 font-semibold">{timeStr}</span>
    </span>
  );
}

function ContestCard({ contest, index }) {
  const { user } = useAuthStore();
  const status   = contest.status || 'upcoming';
  const cfg      = STATUS_CONFIG[status] || STATUS_CONFIG.ended;
  const Icon     = cfg.icon;

  const fmt = (d) => new Date(d).toLocaleDateString('en', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
      className={`card p-5 hover:border-surface-400 transition-all group
        ${status === 'active' ? 'border-red-500/30 bg-red-500/[0.02]' : ''}`}
    >
      {/* Header row */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1.5">
            <span className={`flex items-center gap-1.5 text-xs font-semibold px-2 py-0.5 rounded-full border ${cfg.badge}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`}/>
              {cfg.label}
            </span>
            <span className="text-xs text-gray-600 bg-surface-700 rounded px-2 py-0.5">
              {TYPE_LABELS[contest.type] || contest.type}
            </span>
            {contest.isRated && (
              <span className="text-xs text-brand-400 bg-brand-500/10 border border-brand-500/20 rounded px-2 py-0.5">
                Rated
              </span>
            )}
          </div>
          <h2 className="text-base font-semibold text-gray-100 group-hover:text-brand-400 transition-colors line-clamp-1">
            {contest.title}
          </h2>
          {contest.description && (
            <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{contest.description}</p>
          )}
        </div>
      </div>

      {/* Info row */}
      <div className="flex items-center gap-4 text-xs text-gray-500 mb-4 flex-wrap">
        <span className="flex items-center gap-1">
          <Calendar size={11}/>{fmt(contest.startTime)}
        </span>
        <span className="flex items-center gap-1">
          <Clock size={11}/>{contest.duration || Math.round((new Date(contest.endTime)-new Date(contest.startTime))/60000)}m
        </span>
        <span className="flex items-center gap-1">
          <Users size={11}/>{contest.participantCount || 0} registered
        </span>
        <span>{contest.problemCount || contest.problems?.length || 0} problems</span>
      </div>

      {/* Timer */}
      <div className="mb-4">
        {status === 'active'   && <CountdownTimer targetTime={contest.endTime}   label="Ends in"   />}
        {status === 'upcoming' && <CountdownTimer targetTime={contest.startTime} label="Starts in" />}
        {status === 'ended'    && (
          <span className="text-xs text-gray-600">Ended {fmt(contest.endTime)}</span>
        )}
      </div>

      {/* Action */}
      <div className="flex items-center gap-2">
        {status === 'active' && user && (
          <Link to={`/contests/${contest._id}`}
            className="flex-1 flex items-center justify-center gap-1.5
                       bg-red-500 hover:bg-red-400 text-white font-semibold text-sm
                       py-2 rounded-lg transition-colors">
            <Zap size={13}/> Enter Contest
          </Link>
        )}
        {status === 'active' && !user && (
          <Link to="/login"
            className="flex-1 flex items-center justify-center gap-1.5
                       bg-surface-600 hover:bg-surface-500 text-gray-300 text-sm
                       py-2 rounded-lg transition-colors">
            <Lock size={13}/> Sign in to compete
          </Link>
        )}
        {status === 'upcoming' && (
          <Link to={`/contests/${contest._id}`}
            className="flex-1 flex items-center justify-center gap-2
                       bg-surface-700 hover:bg-surface-600 border border-surface-500
                       text-gray-300 text-sm py-2 rounded-lg transition-colors">
            <Users size={13}/> Register
          </Link>
        )}
        {status === 'ended' && (
          <Link to={`/contests/${contest._id}`}
            className="flex-1 flex items-center justify-center gap-2
                       bg-surface-700 hover:bg-surface-600 border border-surface-500
                       text-gray-400 text-sm py-2 rounded-lg transition-colors">
            <Trophy size={13}/> View Results
          </Link>
        )}
        <Link to={`/contests/${contest._id}`}
          className="p-2 bg-surface-700 hover:bg-surface-600 border border-surface-500 rounded-lg transition-colors">
          <ChevronRight size={15} className="text-gray-400"/>
        </Link>
      </div>
    </motion.div>
  );
}

export default function ContestsPage() {
  const { contests, loading, error, fetchContests } = useContestStore();

  useEffect(() => { fetchContests(); }, []);

  const active   = contests.filter(c => c.status === 'active');
  const upcoming = contests.filter(c => c.status === 'upcoming');
  const ended    = contests.filter(c => c.status === 'ended');

  if (loading) return <div className="flex justify-center py-24"><Spinner size={32}/></div>;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-9 h-9 bg-red-500/20 rounded-xl flex items-center justify-center">
            <Trophy size={17} className="text-red-400"/>
          </div>
          <h1 className="text-2xl font-semibold text-gray-100">Contests</h1>
        </div>
        <p className="text-sm text-gray-500">
          Compete in real-time rated contests. ICPC-style scoring with live leaderboards.
        </p>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-6 text-sm text-red-400">
          {error}
        </div>
      )}

      {/* Active */}
      {active.length > 0 && (
        <section className="mb-8">
          <h2 className="text-xs font-semibold text-red-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse"/> Live Now
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {active.map((c, i) => <ContestCard key={c._id} contest={c} index={i}/>)}
          </div>
        </section>
      )}

      {/* Upcoming */}
      {upcoming.length > 0 && (
        <section className="mb-8">
          <h2 className="text-xs font-semibold text-yellow-400 uppercase tracking-wider mb-3">
            Upcoming
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {upcoming.map((c, i) => <ContestCard key={c._id} contest={c} index={i}/>)}
          </div>
        </section>
      )}

      {/* Ended */}
      {ended.length > 0 && (
        <section>
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
            Past Contests
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {ended.map((c, i) => <ContestCard key={c._id} contest={c} index={i}/>)}
          </div>
        </section>
      )}

      {contests.length === 0 && (
        <div className="text-center py-20 text-gray-500">
          <Trophy className="w-12 h-12 mx-auto mb-4 opacity-30"/>
          <p>No contests yet. Check back soon!</p>
        </div>
      )}
    </div>
  );
}
