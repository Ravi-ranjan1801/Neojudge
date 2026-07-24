import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Trophy, Clock, Users, Send, Play, ChevronLeft, Loader2,
  CheckCircle2, XCircle, AlertTriangle, Zap, RotateCcw, List,
  Code2, Activity, Lock, ExternalLink,
} from 'lucide-react';
import toast from 'react-hot-toast';
import useContestStore from '../store/contestStore';
import useAuthStore    from '../store/authStore';
import useSocket       from '../hooks/useSocket';
import api             from '../api/client';
import { DifficultyBadge, VerdictBadge, Spinner } from '../components/ui';

const LANG_IDS  = { cpp:54, python:71, java:62, javascript:63, c:50 };
const LANG_LIST = [
  { id:'cpp', label:'C++17' }, { id:'python', label:'Python 3' },
  { id:'java', label:'Java' }, { id:'javascript', label:'JS' }, { id:'c', label:'C' },
];
const CODE_STUBS = {
  cpp:`#include <bits/stdc++.h>\nusing namespace std;\nint main(){\n    ios_base::sync_with_stdio(false);\n    cin.tie(NULL);\n    \n    return 0;\n}`,
  python:`import sys\ninput=sys.stdin.readline\n\ndef solve():\n    pass\n\nsolve()`,
  java:`import java.util.*;\npublic class Main{\n    public static void main(String[] args){\n        Scanner sc=new Scanner(System.in);\n        \n    }\n}`,
  javascript:`const lines=require('fs').readFileSync('/dev/stdin','utf8').trim().split('\\n');\n`,
  c:`#include<stdio.h>\nint main(){\n    \n    return 0;\n}`,
};

// ─── Countdown ──────────────────────────────────────────────────────────────
function Countdown({ endTime, startTime, status }) {
  const [str, setStr] = useState('');
  const target = status === 'upcoming' ? startTime : endTime;
  useEffect(() => {
    const tick = () => {
      const diff = new Date(target) - new Date();
      if (diff <= 0) { setStr('00:00:00'); return; }
      const h = Math.floor(diff/3600000).toString().padStart(2,'0');
      const m = Math.floor((diff%3600000)/60000).toString().padStart(2,'0');
      const s = Math.floor((diff%60000)/1000).toString().padStart(2,'0');
      setStr(`${h}:${m}:${s}`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [target]);

  return (
    <div className="flex items-center gap-2">
      <Clock size={14} className={status==='active' ? 'text-red-400' : 'text-yellow-400'}/>
      <span className={`font-mono text-lg font-bold ${status==='active' ? 'text-red-400' : 'text-yellow-400'}`}>{str}</span>
      <span className="text-xs text-gray-500">{status==='active' ? 'remaining' : 'until start'}</span>
    </div>
  );
}

// ─── Leaderboard table ───────────────────────────────────────────────────────
function Leaderboard({ leaderboard, problems, currentUserId }) {
  if (!leaderboard?.length) return (
    <div className="text-center py-16 text-gray-600 text-sm">No submissions yet. Be the first!</div>
  );

  const sorted = [...leaderboard]
    .filter(e => !e.isVirtual)
    .sort((a,b) => b.totalSolved!==a.totalSolved ? b.totalSolved-a.totalSolved : a.totalPenalty-b.totalPenalty);

  const MEDALS = ['🥇','🥈','🥉'];

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm min-w-[500px]">
        <thead>
          <tr className="border-b border-surface-600 bg-surface-800 text-left">
            <th className="px-4 py-3 text-xs text-gray-500 w-12">#</th>
            <th className="px-4 py-3 text-xs text-gray-500">User</th>
            <th className="px-4 py-3 text-xs text-gray-500 text-center">Solved</th>
            <th className="px-4 py-3 text-xs text-gray-500 text-center">Penalty</th>
            {(problems||[]).map(p => (
              <th key={p.label} className="px-3 py-3 text-xs text-gray-500 text-center w-16">{p.label}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-surface-700">
          {sorted.map((entry, i) => {
            const isMe  = entry.user?.toString() === currentUserId;
            const rank  = i + 1;
            const medal = MEDALS[i] || null;
            return (
              <tr key={entry.username}
                className={`transition-colors ${isMe ? 'bg-brand-500/5' : 'hover:bg-surface-800/50'}`}>
                <td className="px-4 py-3">
                  {medal
                    ? <span className="text-lg">{medal}</span>
                    : <span className="text-xs text-gray-500 font-mono">{rank}</span>}
                </td>
                <td className="px-4 py-3">
                  <span className={`font-medium ${isMe ? 'text-brand-400' : 'text-gray-200'}`}>
                    {entry.username}
                    {isMe && <span className="text-[10px] ml-1 text-brand-500">(you)</span>}
                  </span>
                </td>
                <td className="px-4 py-3 text-center font-mono text-green-400 font-semibold">
                  {entry.totalSolved}
                </td>
                <td className="px-4 py-3 text-center font-mono text-gray-400">
                  {entry.totalPenalty}
                </td>
                {(problems||[]).map(p => {
                  const sp = entry.solvedProblems?.find(s => s.label === p.label);
                  return (
                    <td key={p.label} className="px-3 py-3 text-center">
                      {sp?.solvedAt ? (
                        <div className="flex flex-col items-center">
                          <span className="text-[10px] text-green-400 font-mono font-semibold">
                            {new Date(sp.solvedAt).toLocaleTimeString('en',{hour:'2-digit',minute:'2-digit'})}
                          </span>
                          {sp.wrongAttempts > 0 && (
                            <span className="text-[9px] text-red-400">+{sp.wrongAttempts}</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-gray-700">—</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ─── Live feed ───────────────────────────────────────────────────────────────
function LiveFeed({ events }) {
  return (
    <div className="space-y-1.5 max-h-48 overflow-y-auto no-scrollbar">
      {events.length === 0 && (
        <p className="text-xs text-gray-600 text-center py-4">No events yet</p>
      )}
      {events.map((e, i) => (
        <motion.div key={i} initial={{opacity:0,x:-8}} animate={{opacity:1,x:0}}
          className="flex items-center gap-2 text-xs py-1">
          {e.verdict==='Accepted'
            ? <CheckCircle2 size={11} className="text-verdict-ac shrink-0"/>
            : <XCircle size={11} className="text-verdict-wa shrink-0"/>}
          <span className="text-gray-300 font-medium">{e.username}</span>
          <span className="text-gray-600">solved</span>
          <span className="text-brand-400 font-semibold">{e.problemLabel}</span>
          <span className="ml-auto text-gray-600">
            {new Date(e.timestamp).toLocaleTimeString('en',{hour:'2-digit',minute:'2-digit',second:'2-digit'})}
          </span>
        </motion.div>
      ))}
    </div>
  );
}

// ─── Main ContestPage ────────────────────────────────────────────────────────
export default function ContestPage() {
  const { id }            = useParams();
  const { user }          = useAuthStore();
  const { currentContest: contest, loading, error, fetchContest, register, startVirtual, updateLeaderboard }
                          = useContestStore();

  const [activeTab,    setActiveTab]    = useState('problems');  // problems|leaderboard|feed
  const [selectedProb, setSelectedProb] = useState(0);
  const [view,         setView]         = useState('statement'); // statement|editor
  const [lang,         setLang]         = useState('cpp');
  const [code,         setCode]         = useState(CODE_STUBS.cpp);
  const [submitting,   setSubmitting]   = useState(false);
  const [mySubs,       setMySubs]       = useState([]);
  const [liveFeed,     setLiveFeed]     = useState([]);
  const [registering,  setRegistering]  = useState(false);
  const [myVerdict,    setMyVerdict]    = useState({});  // problemId → last verdict

  useEffect(() => { fetchContest(id); }, [id]);

  // Fetch my submissions when contest loads
  useEffect(() => {
    if (!contest || !user) return;
    api.get(`/contests/${contest._id}/my-submissions`)
      .then(({ data }) => {
        setMySubs(data.submissions || []);
        // Build myVerdict map
        const vm = {};
        data.submissions.forEach(s => { vm[s.problem] = s.verdict; });
        setMyVerdict(vm);
      }).catch(() => {});
  }, [contest?._id, user]);

  // Socket.io: live leaderboard
  const handleLeaderboardUpdate = useCallback((lb) => {
    updateLeaderboard(lb);
  }, [updateLeaderboard]);

  const handleNewSubmission = useCallback((event) => {
    setLiveFeed(prev => [event, ...prev].slice(0, 50));
  }, []);

  useSocket(contest?._id, {
    onLeaderboardUpdate: handleLeaderboardUpdate,
    onNewSubmission:     handleNewSubmission,
  });

  const handleRegister = async () => {
    setRegistering(true);
    try {
      await register(id);
      toast.success('Registered! Good luck! 🎉');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally { setRegistering(false); }
  };

  const handleVirtual = async () => {
    try {
      await startVirtual(id);
      toast.success('Virtual contest started! Timer is running.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to start virtual');
    }
  };

  const handleLangChange = (e) => {
    setLang(e.target.value);
    setCode(CODE_STUBS[e.target.value]);
  };

  const handleSubmit = async () => {
    if (!user) { toast.error('Please sign in'); return; }
    if (!contest?.isRegistered) { toast.error('Register for the contest first'); return; }
    const prob = contest.problems?.[selectedProb];
    if (!prob) return;
    setSubmitting(true);
    try {
      const { data } = await api.post(`/contests/${id}/submit`, {
        code, language: lang, problemId: prob.problem._id || prob.problem,
      });
      const v = data.submission?.verdict;
      if (v === 'Accepted') {
        toast.success(`Problem ${prob.label} Accepted! 🎉`);
        setMyVerdict(prev => ({ ...prev, [prob.problem._id||prob.problem]: 'Accepted' }));
      } else {
        toast.error(v || 'Wrong Answer');
        setMyVerdict(prev => ({ ...prev, [prob.problem._id||prob.problem]: v }));
      }
      setMySubs(prev => [data.submission, ...prev]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed');
    } finally { setSubmitting(false); }
  };

  if (loading) return <div className="flex justify-center py-24"><Spinner size={32}/></div>;
  if (error || !contest) return (
    <div className="flex flex-col items-center justify-center py-24 text-gray-500 gap-4">
      <p>{error || 'Contest not found'}</p>
      <Link to="/contests" className="btn-primary px-4 py-2">← Back to Contests</Link>
    </div>
  );

  const status    = contest.status || 'upcoming';
  const problems  = contest.problems || [];
  const curProblem = problems[selectedProb];
  const probData   = curProblem?.problem;

  const myRank = contest.leaderboard?.findIndex(
    e => e.user?.toString() === user?._id?.toString() && !e.isVirtual
  );

  return (
    <div className="flex flex-col h-[calc(100vh-56px)] overflow-hidden">

      {/* ── Contest Header ───────────────────────────────────────── */}
      <div className="shrink-0 bg-surface-800 border-b border-surface-600 px-4 py-3">
        <div className="max-w-7xl mx-auto flex items-center gap-4 flex-wrap">
          <Link to="/contests" className="text-gray-500 hover:text-gray-300">
            <ChevronLeft size={16}/>
          </Link>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              {status === 'active' && (
                <span className="flex items-center gap-1 text-xs font-bold text-red-400 bg-red-400/10 px-2 py-0.5 rounded-full border border-red-400/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse"/> LIVE
                </span>
              )}
              <h1 className="text-sm font-semibold text-gray-100 truncate">{contest.title}</h1>
              <span className="text-xs text-gray-600">{problems.length} problems</span>
              {contest.isRated && <span className="text-xs text-brand-400">Rated</span>}
            </div>
          </div>

          {/* Timer */}
          {(status === 'active' || status === 'upcoming') && (
            <Countdown startTime={contest.startTime} endTime={contest.endTime} status={status}/>
          )}
          {status === 'ended' && (
            <span className="text-xs text-gray-500 font-medium">Contest Ended</span>
          )}

          {/* My rank */}
          {user && myRank >= 0 && (
            <div className="flex items-center gap-1.5 bg-surface-700 rounded-lg px-3 py-1.5">
              <Trophy size={13} className="text-yellow-400"/>
              <span className="text-sm font-mono text-gray-200">Rank #{myRank+1}</span>
            </div>
          )}

          {/* Register / Virtual */}
          {user && !contest.isRegistered && status === 'upcoming' && (
            <button onClick={handleRegister} disabled={registering}
              className="flex items-center gap-1.5 bg-brand-600 hover:bg-brand-500 text-white text-xs font-medium px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50">
              {registering ? <Loader2 size={12} className="animate-spin"/> : <Users size={12}/>}
              Register
            </button>
          )}
          {user && !contest.isRegistered && status === 'active' && (
            <button onClick={handleRegister} disabled={registering}
              className="flex items-center gap-1.5 bg-red-500 hover:bg-red-400 text-white text-xs font-medium px-3 py-1.5 rounded-lg transition-colors">
              <Zap size={12}/> Join Now
            </button>
          )}
          {user && status === 'ended' && !contest.isRegistered && (
            <button onClick={handleVirtual}
              className="flex items-center gap-1.5 bg-surface-600 hover:bg-surface-500 text-gray-300 text-xs font-medium px-3 py-1.5 rounded-lg transition-colors border border-surface-400">
              <Play size={12}/> Virtual Mode
            </button>
          )}
        </div>
      </div>

      {/* ── Main layout ──────────────────────────────────────────── */}
      <div className="flex flex-1 min-h-0 overflow-hidden">

        {/* ── Sidebar: problem list + live feed ─────────────────── */}
        <aside className="w-44 shrink-0 border-r border-surface-600 bg-surface-800 flex flex-col overflow-hidden">
          <div className="px-3 py-2.5 border-b border-surface-600">
            <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Problems</p>
          </div>
          <div className="flex-1 overflow-y-auto py-2 no-scrollbar">
            {status === 'upcoming' ? (
              <div className="flex flex-col items-center justify-center py-8 px-3 text-center">
                <Lock size={20} className="text-gray-600 mb-2"/>
                <p className="text-[10px] text-gray-600">Problems hidden until contest starts</p>
              </div>
            ) : (
              problems.map((p, i) => {
                const pid    = p.problem?._id || p.problem;
                const solved = myVerdict[pid] === 'Accepted';
                const tried  = myVerdict[pid] && myVerdict[pid] !== 'Accepted';
                return (
                  <button key={i} onClick={() => { setSelectedProb(i); setView('statement'); }}
                    className={`w-full text-left px-3 py-2.5 flex items-center gap-2 transition-colors
                      ${selectedProb===i ? 'bg-surface-600 border-r-2 border-brand-500' : 'hover:bg-surface-700'}`}>
                    <span className={`text-sm font-bold font-mono
                      ${solved ? 'text-verdict-ac' : tried ? 'text-verdict-wa' : 'text-gray-300'}`}>
                      {p.label}
                    </span>
                    {solved && <CheckCircle2 size={11} className="text-verdict-ac ml-auto"/>}
                    {tried  && <XCircle      size={11} className="text-verdict-wa  ml-auto"/>}
                    <span className="text-[10px] text-gray-600 truncate">
                      {p.problem?.title?.split(' ')[0] || ''}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          {/* Live feed */}
          <div className="border-t border-surface-600 p-2">
            <p className="text-[10px] font-semibold text-gray-600 uppercase tracking-wider mb-2 flex items-center gap-1">
              <Activity size={9}/> Live
            </p>
            <div className="space-y-1 max-h-32 overflow-y-auto no-scrollbar">
              {liveFeed.slice(0,8).map((e,i) => (
                <div key={i} className="text-[10px] text-gray-500 leading-relaxed">
                  <span className={e.verdict==='Accepted' ? 'text-verdict-ac' : 'text-verdict-wa'}>
                    {e.username}
                  </span>
                  {' '}{e.verdict==='Accepted' ? '✓' : '✗'} {e.problemLabel}
                </div>
              ))}
              {!liveFeed.length && <p className="text-[10px] text-gray-700">No events</p>}
            </div>
          </div>
        </aside>

        {/* ── Centre + Right: statement / leaderboard + editor ──── */}
        <div className="flex flex-1 min-w-0 overflow-hidden">

          {/* Centre: statement or leaderboard */}
          <div className="flex-1 min-w-0 border-r border-surface-600 flex flex-col overflow-hidden">
            {/* Tab bar */}
            <div className="flex shrink-0 border-b border-surface-600 bg-surface-800">
              {[
                { id:'statement',   icon:Code2,   label:'Statement' },
                { id:'leaderboard', icon:Trophy,  label:'Standings' },
              ].map(t => (
                <button key={t.id} onClick={()=>setActiveTab(t.id)}
                  className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors
                    ${activeTab===t.id ? 'border-brand-500 text-brand-400' : 'border-transparent text-gray-500 hover:text-gray-300'}`}>
                  <t.icon size={12}/>{t.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto">
              {/* Statement */}
              {activeTab === 'statement' && (
                <div className="p-4">
                  {status === 'upcoming' ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center">
                      <Lock size={32} className="text-gray-600 mb-4"/>
                      <p className="text-gray-500">Problems will be revealed when the contest starts.</p>
                    </div>
                  ) : !probData ? (
                    <div className="text-center py-20 text-gray-600">Select a problem</div>
                  ) : (
                    <>
                      <div className="flex items-center gap-3 mb-4">
                        <span className="text-2xl font-bold text-brand-400">{curProblem.label}</span>
                        <h2 className="text-lg font-semibold text-gray-100">{probData.title}</h2>
                        {probData.difficulty && <DifficultyBadge difficulty={probData.difficulty}/>}
                        <Link to={`/problems/${probData.slug}`} target="_blank"
                          className="ml-auto text-xs text-gray-600 hover:text-gray-300 flex items-center gap-1">
                          <ExternalLink size={11}/> Full page
                        </Link>
                      </div>
                      <div className="flex gap-3 text-xs text-gray-500 font-mono mb-4">
                        <span>⏱ {probData.timeLimit}ms</span>
                        <span>💾 {probData.memoryLimit}MB</span>
                        <span className="text-brand-400">{curProblem.points} pts</span>
                      </div>
                      <div className="prose-problem whitespace-pre-wrap mb-4">
                        {probData.description}
                      </div>
                      {probData.constraints && (
                        <div className="mt-4 mb-4">
                          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Constraints</p>
                          <pre className="text-xs font-mono text-gray-400 bg-surface-700 rounded-lg p-3 whitespace-pre-wrap">
                            {probData.constraints}
                          </pre>
                        </div>
                      )}
                      {probData.examples?.map((ex, i) => (
                        <div key={i} className="bg-surface-700 rounded-xl p-4 mb-3">
                          <p className="text-xs font-medium text-gray-500 mb-2">Example {i+1}</p>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <p className="text-[10px] text-gray-600 mb-1">Input</p>
                              <pre className="text-xs font-mono text-gray-300 bg-surface-800 rounded p-2">{ex.input}</pre>
                            </div>
                            <div>
                              <p className="text-[10px] text-gray-600 mb-1">Output</p>
                              <pre className="text-xs font-mono text-gray-300 bg-surface-800 rounded p-2">{ex.output}</pre>
                            </div>
                          </div>
                          {ex.explanation && <p className="text-xs text-gray-500 mt-2 italic">{ex.explanation}</p>}
                        </div>
                      ))}
                    </>
                  )}
                </div>
              )}

              {/* Leaderboard */}
              {activeTab === 'leaderboard' && (
                <Leaderboard
                  leaderboard={contest.leaderboard}
                  problems={problems}
                  currentUserId={user?._id}
                />
              )}
            </div>
          </div>

          {/* Right: Editor + Submit */}
          <div className="w-[42%] shrink-0 flex flex-col overflow-hidden">
            {/* Editor toolbar */}
            <div className="flex items-center gap-2 px-3 py-2 border-b border-surface-600 bg-surface-800 shrink-0 flex-wrap">
              <select value={lang} onChange={handleLangChange}
                className="bg-surface-700 border border-surface-500 text-gray-300 text-xs rounded-lg px-2 py-1.5 focus:outline-none focus:border-brand-500">
                {LANG_LIST.map(l => <option key={l.id} value={l.id}>{l.label}</option>)}
              </select>
              <button onClick={() => setCode(CODE_STUBS[lang])}
                className="btn-ghost p-1.5 ml-1" title="Reset">
                <RotateCcw size={12}/>
              </button>
              <div className="flex-1"/>
              <button
                onClick={handleSubmit}
                disabled={submitting || !user || !contest.isRegistered || status==='upcoming'}
                className="flex items-center gap-1.5 bg-brand-600 hover:bg-brand-500 disabled:opacity-40
                           text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors disabled:cursor-not-allowed">
                {submitting ? <Loader2 size={12} className="animate-spin"/> : <Send size={12}/>}
                {submitting ? 'Judging…' : 'Submit'}
              </button>
            </div>

            {/* Monaco */}
            <div className="flex-1 min-h-0" style={{ height:'60%' }}>
              <Editor
                height="100%"
                language={lang === 'cpp' ? 'cpp' : lang}
                value={code}
                onChange={v => setCode(v||'')}
                theme="vs-dark"
                options={{
                  fontSize:13, fontFamily:'JetBrains Mono, monospace',
                  minimap:{ enabled:false }, scrollBeyondLastLine:false,
                  lineNumbers:'on', tabSize:4, wordWrap:'off',
                  scrollbar:{ verticalScrollbarSize:5, horizontalScrollbarSize:5 },
                  padding:{ top:10, bottom:10 },
                }}
              />
            </div>

            {/* My submissions */}
            <div className="border-t border-surface-600" style={{ height:'40%' }}>
              <div className="flex items-center px-3 py-2 border-b border-surface-600 bg-surface-800 shrink-0">
                <span className="text-xs font-medium text-gray-400 flex items-center gap-1.5">
                  <List size={11}/> My Submissions
                </span>
                {!user && (
                  <span className="ml-auto text-[10px] text-gray-600">Sign in to submit</span>
                )}
                {user && !contest.isRegistered && (
                  <span className="ml-auto text-[10px] text-gray-600">Register to submit</span>
                )}
              </div>
              <div className="overflow-y-auto h-full no-scrollbar p-2 space-y-1.5">
                {mySubs.length === 0 ? (
                  <p className="text-xs text-gray-600 text-center py-6">No submissions yet</p>
                ) : (
                  mySubs.map((s,i) => (
                    <div key={i}
                      className="flex items-center gap-2 bg-surface-800 rounded-lg px-2.5 py-2 text-xs">
                      <span className="font-semibold text-brand-400 font-mono">{s.problemLabel}</span>
                      <VerdictBadge verdict={s.verdict}/>
                      <span className="text-gray-600 font-mono capitalize ml-1">{s.language}</span>
                      {s.executionTime && (
                        <span className="text-gray-600 font-mono ml-auto">{Math.round(s.executionTime)}ms</span>
                      )}
                      <span className="text-gray-700 font-mono">
                        {new Date(s.submittedAt).toLocaleTimeString('en',{hour:'2-digit',minute:'2-digit'})}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
