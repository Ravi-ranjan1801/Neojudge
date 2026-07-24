import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Brain, Sparkles, Target, BookOpen, Zap, ChevronRight, Loader2,
  CheckCircle2, AlertCircle, TrendingUp, Calendar, Clock,
  Flame, Star, Search, RefreshCcw, Shield, Code2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';
import useAuthStore from '../store/authStore';
import { DifficultyBadge, Spinner } from '../components/ui';

const TABS = [
  { id:'path',   icon:TrendingUp, label:'Learning Path'    },
  { id:'drill',  icon:Target,     label:'Drill Problems'   },
  { id:'picks',  icon:Sparkles,   label:'Smart Picks'      },
  { id:'plan',   icon:Calendar,   label:'Study Plan'       },
  { id:'plagiarism', icon:Shield, label:'Plagiarism Check' },
];

const ALL_TAGS = [
  'arrays','strings','dynamic-programming','graphs','trees','binary-search',
  'greedy','two-pointer','sliding-window','backtracking','math','hash-map',
  'stack','queue','heap','sorting','bit-manipulation','union-find','trie',
];

const TIER_COLORS = {
  Newbie:      'text-gray-400',
  Pupil:       'text-green-400',
  Specialist:  'text-blue-400',
  Expert:      'text-violet-400',
  Master:      'text-orange-400',
  Grandmaster: 'text-red-400',
};

const PRIORITY_COLORS = {
  HIGH:   'border-red-500/40 bg-red-500/5 text-red-400',
  MEDIUM: 'border-yellow-500/40 bg-yellow-500/5 text-yellow-400',
  LOW:    'border-surface-500 bg-surface-700 text-gray-400',
};

// ─── Learning Path Tab ────────────────────────────────────────────────────────
function LearningPathTab({ user }) {
  const [roadmap,      setRoadmap]      = useState(null);
  const [tagMastery,   setTagMastery]   = useState([]);
  const [loading,      setLoading]      = useState(false);
  const [activeWeek,   setActiveWeek]   = useState(0);

  const generate = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/learning/path');
      setRoadmap(data.roadmap);
      setTagMastery(data.tagMastery || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate path');
    } finally { setLoading(false); }
  };

  return (
    <div className="space-y-6">
      {!roadmap && !loading && (
        <div className="card p-10 text-center">
          <div className="w-16 h-16 bg-brand-500/10 border border-brand-500/20 rounded-2xl
                          flex items-center justify-center mx-auto mb-5">
            <TrendingUp size={28} className="text-brand-400"/>
          </div>
          <h2 className="text-lg font-semibold text-gray-100 mb-2">
            Your Personalized Roadmap
          </h2>
          <p className="text-sm text-gray-500 max-w-md mx-auto mb-6">
            Claude analyzes your submission history, solved problems, and tag mastery
            to build a custom 4-week learning plan.
          </p>
          <button onClick={generate}
            className="btn-primary inline-flex items-center gap-2 px-6 py-2.5">
            <Brain size={15}/> Generate My Learning Path
          </button>
        </div>
      )}

      {loading && (
        <div className="card p-12 text-center">
          <Brain size={32} className="text-brand-400 mx-auto mb-4 animate-pulse"/>
          <p className="text-gray-400 font-medium">Claude is analyzing your profile…</p>
          <p className="text-sm text-gray-600 mt-1">Building your personalized 4-week roadmap</p>
        </div>
      )}

      {roadmap && (
        <motion.div initial={{opacity:0}} animate={{opacity:1}} className="space-y-4">
          {/* Profile summary */}
          <div className="card p-5 flex flex-wrap items-center gap-6">
            <div className="text-center">
              <div className={`text-2xl font-bold ${TIER_COLORS[roadmap.currentTier]||'text-gray-300'}`}>
                {roadmap.currentTier}
              </div>
              <div className="text-xs text-gray-500 mt-0.5">Current tier</div>
            </div>
            <div className="w-px h-10 bg-surface-600"/>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-100">→ {roadmap.nextTier}</div>
              <div className="text-xs text-gray-500 mt-0.5">Goal tier (+{roadmap.ratingGap} rating)</div>
            </div>
            <div className="w-px h-10 bg-surface-600"/>
            <div className="flex-1">
              <p className="text-xs text-gray-500 mb-2">Core weakness to fix:</p>
              <p className="text-sm text-red-400 font-medium">{roadmap.coreWeakness}</p>
            </div>
            <button onClick={generate}
              className="btn-ghost flex items-center gap-1.5 text-xs">
              <RefreshCcw size={12}/> Regenerate
            </button>
          </div>

          {/* Key insights */}
          {roadmap.keyInsights?.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {roadmap.keyInsights.map((insight, i) => (
                <div key={i} className="card p-4 flex items-start gap-3">
                  <Star size={14} className="text-yellow-400 shrink-0 mt-0.5"/>
                  <p className="text-xs text-gray-400 leading-relaxed">{insight}</p>
                </div>
              ))}
            </div>
          )}

          {/* Week selector */}
          <div className="flex gap-2 flex-wrap">
            {roadmap.weeklyPlan?.map((w, i) => (
              <button key={i} onClick={()=>setActiveWeek(i)}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-all
                  ${activeWeek===i
                    ? 'bg-brand-600 text-white shadow-lg shadow-brand-500/20'
                    : 'bg-surface-700 text-gray-400 hover:text-gray-200 border border-surface-600'}`}>
                Week {w.week}
                <span className="ml-1.5 text-[10px] opacity-70">{w.theme}</span>
              </button>
            ))}
          </div>

          {/* Active week */}
          {roadmap.weeklyPlan?.[activeWeek] && (
            <div className="card p-5">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 bg-brand-600 rounded-xl flex items-center justify-center">
                  <span className="font-bold text-white">{activeWeek+1}</span>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-100">{roadmap.weeklyPlan[activeWeek].theme}</h3>
                  <p className="text-xs text-gray-500">{roadmap.weeklyPlan[activeWeek].focus}</p>
                </div>
              </div>
              <div className="space-y-4">
                {roadmap.weeklyPlan[activeWeek].topics?.map((topic, ti) => (
                  <div key={ti} className="bg-surface-700 rounded-xl p-4">
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <h4 className="font-semibold text-gray-100 text-sm">{topic.name}</h4>
                      <div className="flex items-center gap-2 shrink-0 text-xs text-gray-500">
                        <Clock size={11}/> {topic.estimatedHours}h
                        <Target size={11}/> {topic.targetProblems} problems
                      </div>
                    </div>
                    <p className="text-xs text-brand-400 mb-1.5">{topic.whyNow}</p>
                    <p className="text-xs text-gray-400 mb-2.5">{topic.keyInsight}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {topic.problemTypes?.map((pt, j) => (
                        <span key={j} className="tag-pill text-[10px]">{pt}</span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Practice strategy */}
          {roadmap.practiceStrategy && (
            <div className="bg-brand-500/5 border border-brand-500/20 rounded-xl p-4">
              <p className="text-xs font-semibold text-brand-400 mb-1">Coach's Advice</p>
              <p className="text-sm text-gray-300">{roadmap.practiceStrategy}</p>
            </div>
          )}

          {/* Tag mastery bottom */}
          {tagMastery.length > 0 && (
            <div className="card p-5">
              <h3 className="text-sm font-semibold text-gray-300 mb-4">Your Tag Mastery</h3>
              <div className="space-y-2">
                {tagMastery.slice(0,10).map(t => (
                  <div key={t.tag} className="flex items-center gap-3">
                    <span className="text-xs text-gray-400 w-36 truncate capitalize">{t.tag}</span>
                    <div className="flex-1 h-1.5 bg-surface-600 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full transition-all
                        ${t.pct >= 60 ? 'bg-verdict-ac' : t.pct >= 30 ? 'bg-yellow-400' : 'bg-verdict-wa'}`}
                        style={{ width:`${Math.max(t.pct,2)}%` }}/>
                    </div>
                    <span className="text-xs font-mono text-gray-500 w-14 text-right">
                      {t.solved}/{t.total}
                    </span>
                    <span className={`text-xs font-mono w-10 text-right
                      ${t.pct>=60?'text-verdict-ac':t.pct>=30?'text-yellow-400':'text-verdict-wa'}`}>
                      {t.pct}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}

// ─── Drill Problems Tab ───────────────────────────────────────────────────────
function DrillTab() {
  const [tag,      setTag]      = useState('dynamic-programming');
  const [problems, setProblems] = useState([]);
  const [loading,  setLoading]  = useState(false);

  const fetchDrill = async (t) => {
    setLoading(true);
    try {
      const { data } = await api.get('/learning/drill', { params:{ tag:t, limit:10 } });
      setProblems(data.problems||[]);
    } catch { toast.error('Failed to fetch drill problems'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchDrill(tag); }, [tag]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-sm font-semibold text-gray-300 mb-3">Select a topic to drill</h2>
        <div className="flex flex-wrap gap-2">
          {ALL_TAGS.map(t => (
            <button key={t} onClick={()=>setTag(t)}
              className={`text-xs px-3 py-1.5 rounded-full border transition-colors capitalize
                ${tag===t
                  ? 'bg-brand-500/20 border-brand-500/50 text-brand-400'
                  : 'border-surface-500 text-gray-500 hover:border-surface-400 hover:text-gray-300'}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Spinner size={24}/></div>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Unsolved · {tag} · sorted by difficulty
            </h3>
            <span className="text-xs text-gray-600">{problems.length} problems</span>
          </div>
          {problems.length === 0 ? (
            <div className="card p-10 text-center">
              <CheckCircle2 size={28} className="text-verdict-ac mx-auto mb-3"/>
              <p className="text-gray-400 font-medium">All caught up!</p>
              <p className="text-sm text-gray-600 mt-1">You've solved all available {tag} problems.</p>
            </div>
          ) : (
            problems.map((p, i) => (
              <motion.div key={p._id} initial={{opacity:0,x:-8}} animate={{opacity:1,x:0}}
                transition={{ delay:i*0.04 }}
                className="card p-4 flex items-center gap-4 hover:border-surface-400 transition-colors group">
                <span className="text-lg font-bold text-surface-500 font-mono w-8">{p.problemNumber}</span>
                <div className="flex-1 min-w-0">
                  <Link to={`/problems/${p.slug}`}
                    className="text-sm font-medium text-gray-200 group-hover:text-brand-400 transition-colors">
                    {p.title}
                  </Link>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <DifficultyBadge difficulty={p.difficulty}/>
                    <span className="text-xs font-mono text-gray-600">~{p.difficultyRating}r</span>
                    {p.tags?.slice(0,3).map(t => (
                      <span key={t} className="text-[10px] text-gray-600 bg-surface-700 px-1.5 py-0.5 rounded">{t}</span>
                    ))}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs text-gray-500">
                    {p.totalSubmissions > 0 ? Math.round((p.acceptedSubmissions/p.totalSubmissions)*100) : 0}% AC
                  </div>
                </div>
                <Link to={`/problems/${p.slug}`}
                  className="btn-primary text-xs px-3 py-1.5 shrink-0">
                  Solve
                </Link>
              </motion.div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

// ─── Smart Picks Tab ──────────────────────────────────────────────────────────
function SmartPicksTab() {
  const [recs,    setRecs]    = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetched, setFetched] = useState(false);

  const fetchRecs = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/learning/recommendations');
      setRecs(data.recommendations||[]);
      setFetched(true);
    } catch (err) { toast.error(err.response?.data?.message||'Failed'); }
    finally { setLoading(false); }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-gray-100">AI-Recommended Problems</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Claude selects the 8 best unsolved problems for your current level and gaps.
          </p>
        </div>
        <button onClick={fetchRecs} disabled={loading}
          className="btn-primary flex items-center gap-1.5 px-4 py-2 text-sm disabled:opacity-50">
          {loading ? <Loader2 size={13} className="animate-spin"/> : <Sparkles size={13}/>}
          {fetched ? 'Refresh' : 'Get Picks'}
        </button>
      </div>

      {loading && (
        <div className="card p-10 text-center">
          <Sparkles size={24} className="text-brand-400 mx-auto mb-3 animate-pulse"/>
          <p className="text-gray-400">Claude is selecting your next 8 problems…</p>
        </div>
      )}

      {!loading && fetched && recs.length === 0 && (
        <div className="card p-10 text-center text-gray-500">No recommendations found. Try solving more problems!</div>
      )}

      {recs.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {recs.map((r, i) => (
            <motion.div key={r._id} initial={{opacity:0,y:12}} animate={{opacity:1,y:0}}
              transition={{ delay:i*0.06 }}
              className={`card p-4 border hover:border-surface-400 transition-all group
                ${PRIORITY_COLORS[r.priority]||''}`}>
              <div className="flex items-start gap-3 mb-3">
                <div className="w-7 h-7 bg-surface-700 rounded-lg flex items-center justify-center text-xs font-bold text-gray-400 shrink-0">
                  {i+1}
                </div>
                <div className="flex-1 min-w-0">
                  <Link to={`/problems/${r.slug}`}
                    className="text-sm font-medium text-gray-100 group-hover:text-brand-400 transition-colors line-clamp-1">
                    {r.title}
                  </Link>
                  <div className="flex items-center gap-2 mt-1">
                    <DifficultyBadge difficulty={r.difficulty}/>
                    <span className="text-[10px] font-mono text-gray-600">~{r.difficultyRating}r</span>
                  </div>
                </div>
              </div>
              <div className="bg-surface-800 rounded-lg px-3 py-2 mb-3">
                <p className="text-[11px] text-gray-400 leading-relaxed">
                  <span className="text-brand-400 font-medium">Why: </span>{r.reason}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex gap-1 flex-wrap flex-1">
                  {r.tags?.slice(0,3).map(t => (
                    <span key={t} className="text-[10px] text-gray-600 bg-surface-700 px-1.5 py-0.5 rounded">{t}</span>
                  ))}
                </div>
                <Link to={`/problems/${r.slug}`}
                  className="btn-primary text-xs px-3 py-1.5 shrink-0">
                  Solve →
                </Link>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Study Plan Tab ───────────────────────────────────────────────────────────
function StudyPlanTab() {
  const [goal,    setGoal]    = useState('');
  const [weeks,   setWeeks]   = useState(4);
  const [hours,   setHours]   = useState(10);
  const [planText,setPlanText]= useState('');
  const [loading, setLoading] = useState(false);

  const GOALS = [
    'Reach Codeforces Specialist (1400) in 2 months',
    'Crack ICPC regionals this year',
    'Master dynamic programming completely',
    'Prepare for Google interviews in 3 months',
    'Reach LeetCode top 5% for DSA interviews',
  ];

  const generate = async () => {
    if (!goal.trim()) { toast.error('Enter a goal'); return; }
    setLoading(true);
    setPlanText('');
    try {
      const res = await fetch('/api/learning/study-plan', {
        method:'POST',
        headers:{
          'Content-Type':'application/json',
          Authorization:`Bearer ${localStorage.getItem('nj_token')}`,
        },
        body: JSON.stringify({ goal, weeks, hoursPerWeek: hours }),
      });
      if (!res.body) throw new Error('No stream');
      const reader  = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream:true });
        const lines = buf.split('\n');
        buf = lines.pop();
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') break;
            try {
              const { delta } = JSON.parse(data);
              if (delta?.text) setPlanText(p => p + delta.text);
            } catch {}
          }
        }
      }
    } catch (err) { toast.error('Failed to generate plan'); }
    finally { setLoading(false); }
  };

  return (
    <div className="space-y-5">
      <div className="card p-5">
        <h2 className="text-sm font-semibold text-gray-300 mb-4">What's your goal?</h2>
        <div className="flex flex-wrap gap-2 mb-4">
          {GOALS.map(g => (
            <button key={g} onClick={()=>setGoal(g)}
              className={`text-xs px-3 py-1.5 rounded-lg border transition-colors text-left
                ${goal===g
                  ? 'bg-brand-500/20 border-brand-500/50 text-brand-400'
                  : 'border-surface-500 text-gray-500 hover:border-surface-400 hover:text-gray-300'}`}>
              {g}
            </button>
          ))}
        </div>
        <textarea rows={2} value={goal} onChange={e=>setGoal(e.target.value)}
          placeholder="Or describe your own goal…"
          className="input-field resize-none mb-4"/>
        <div className="flex gap-6 mb-4">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Duration (weeks)</label>
            <div className="flex items-center gap-2">
              <input type="range" min={1} max={12} value={weeks} onChange={e=>setWeeks(Number(e.target.value))} className="accent-brand-500 w-24"/>
              <span className="text-sm text-gray-300 font-mono">{weeks}w</span>
            </div>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Hours per week</label>
            <div className="flex items-center gap-2">
              <input type="range" min={2} max={20} value={hours} onChange={e=>setHours(Number(e.target.value))} className="accent-brand-500 w-24"/>
              <span className="text-sm text-gray-300 font-mono">{hours}h</span>
            </div>
          </div>
        </div>
        <button onClick={generate} disabled={loading||!goal.trim()}
          className="btn-primary flex items-center gap-2 px-5 py-2.5 disabled:opacity-50">
          {loading ? <Loader2 size={14} className="animate-spin"/> : <Calendar size={14}/>}
          {loading ? 'Generating plan…' : 'Generate Study Plan'}
        </button>
      </div>

      {(planText || loading) && (
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Brain size={16} className="text-brand-400"/>
            <span className="text-sm font-medium text-brand-400">Claude's Study Plan</span>
            {loading && <Loader2 size={12} className="text-brand-400 animate-spin ml-1"/>}
          </div>
          <div className={`prose-problem text-sm whitespace-pre-wrap ${loading?'cursor-blink':''}`}>
            {planText}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Plagiarism Tab ───────────────────────────────────────────────────────────
function PlagiarismTab() {
  const [code1,   setCode1]   = useState('');
  const [code2,   setCode2]   = useState('');
  const [lang,    setLang]    = useState('cpp');
  const [result,  setResult]  = useState(null);
  const [loading, setLoading] = useState(false);

  const VERDICT_STYLES = {
    PLAGIARISM:    'text-red-400 bg-red-400/10 border-red-400/30',
    SUSPICIOUS:    'text-orange-400 bg-orange-400/10 border-orange-400/30',
    INSPIRED:      'text-yellow-400 bg-yellow-400/10 border-yellow-400/30',
    COINCIDENTAL:  'text-blue-400 bg-blue-400/10 border-blue-400/30',
    INDEPENDENT:   'text-verdict-ac bg-verdict-ac/10 border-verdict-ac/30',
  };

  const check = async () => {
    if (!code1.trim() || !code2.trim()) { toast.error('Paste both solutions'); return; }
    setLoading(true); setResult(null);
    try {
      const { data } = await api.post('/learning/plagiarism', { code1, code2, language:lang });
      setResult(data.result);
    } catch (err) { toast.error(err.response?.data?.message||'Check failed'); }
    finally { setLoading(false); }
  };

  return (
    <div className="space-y-5">
      <div className="card p-5">
        <h2 className="text-sm font-semibold text-gray-300 mb-1">Plagiarism Detector</h2>
        <p className="text-xs text-gray-500 mb-4">
          Paste two submissions and Claude will analyze structural similarity and intent.
        </p>
        <div className="mb-3">
          <label className="text-xs text-gray-500 mb-1 block">Language</label>
          <select value={lang} onChange={e=>setLang(e.target.value)}
            className="bg-surface-700 border border-surface-500 text-gray-300 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-brand-500">
            {['cpp','python','java','javascript','c'].map(l=><option key={l} value={l}>{l}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div>
            <label className="text-xs text-gray-500 mb-1 block">Solution A</label>
            <textarea rows={10} value={code1} onChange={e=>setCode1(e.target.value)}
              placeholder="Paste first submission…"
              className="input-field font-mono text-xs resize-none"/>
          </div>
          <div>
            <label className="text-xs text-gray-500 mb-1 block">Solution B</label>
            <textarea rows={10} value={code2} onChange={e=>setCode2(e.target.value)}
              placeholder="Paste second submission…"
              className="input-field font-mono text-xs resize-none"/>
          </div>
        </div>
        <button onClick={check} disabled={loading}
          className="btn-primary flex items-center gap-2 px-5 py-2.5 disabled:opacity-50">
          {loading ? <Loader2 size={14} className="animate-spin"/> : <Shield size={14}/>}
          {loading ? 'Analyzing…' : 'Check for Plagiarism'}
        </button>
      </div>

      {result && (
        <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} className="card p-5 space-y-4">
          {/* Verdict header */}
          <div className="flex items-center gap-4 flex-wrap">
            <div className={`text-center px-6 py-3 rounded-xl border font-bold text-lg ${VERDICT_STYLES[result.verdict]||''}`}>
              {result.verdict}
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs text-gray-500">Similarity Score</span>
                <span className="text-2xl font-bold font-mono text-gray-100">{result.similarityScore}%</span>
              </div>
              <div className="w-48 h-2 bg-surface-600 rounded-full overflow-hidden">
                <div className={`h-full rounded-full ${result.similarityScore>70?'bg-red-500':result.similarityScore>40?'bg-yellow-500':'bg-verdict-ac'}`}
                     style={{width:`${result.similarityScore}%`}}/>
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Conclusion</p>
            <p className="text-sm text-gray-300">{result.conclusion}</p>
          </div>

          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Analysis</p>
            <p className="text-sm text-gray-400 leading-relaxed">{result.reasoning}</p>
          </div>

          {result.matchedSections?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Matched Sections</p>
              <div className="space-y-2">
                {result.matchedSections.map((m,i) => (
                  <div key={i} className={`flex items-start gap-2 px-3 py-2 rounded-lg border text-xs
                    ${m.severity==='HIGH'?'border-red-500/30 bg-red-500/5 text-red-400'
                    :m.severity==='MEDIUM'?'border-yellow-500/30 bg-yellow-500/5 text-yellow-400'
                    :'border-surface-500 text-gray-500'}`}>
                    <AlertCircle size={12} className="shrink-0 mt-0.5"/>
                    {m.description}
                    <span className="ml-auto font-semibold">{m.severity}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.differences?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Key Differences</p>
              <div className="space-y-1">
                {result.differences.map((d,i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-gray-400">
                    <CheckCircle2 size={11} className="text-verdict-ac shrink-0 mt-0.5"/>
                    {d}
                  </div>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}

// ─── Main LearningPage ────────────────────────────────────────────────────────
export default function LearningPage() {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState('path');

  if (!user) return (
    <div className="max-w-2xl mx-auto px-6 py-20 text-center">
      <Brain className="w-12 h-12 text-brand-400 mx-auto mb-4 opacity-60"/>
      <h2 className="text-xl font-semibold text-gray-300 mb-2">Sign in to access Learning</h2>
      <Link to="/login" className="btn-primary inline-block mt-4 px-6 py-2.5">Sign in</Link>
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-9 h-9 bg-brand-600 rounded-xl flex items-center justify-center">
            <Brain size={17} className="text-white"/>
          </div>
          <h1 className="text-2xl font-semibold text-gray-100">AI Learning Center</h1>
          <span className="text-xs bg-brand-500/10 text-brand-400 border border-brand-500/20 rounded-full px-2.5 py-0.5 font-medium">
            Claude AI
          </span>
        </div>
        <p className="text-sm text-gray-500">
          Personalized learning path, drill problems, smart recommendations, and AI study plans.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 flex-wrap bg-surface-800 p-1 rounded-xl border border-surface-600">
        {TABS.map(t => (
          <button key={t.id} onClick={()=>setActiveTab(t.id)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all
              ${activeTab===t.id
                ? 'bg-brand-600 text-white shadow-lg shadow-brand-500/20'
                : 'text-gray-500 hover:text-gray-300'}`}>
            <t.icon size={13}/>{t.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <AnimatePresence mode="wait">
        <motion.div key={activeTab} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={{duration:0.2}}>
          {activeTab === 'path'        && <LearningPathTab user={user}/>}
          {activeTab === 'drill'       && <DrillTab/>}
          {activeTab === 'picks'       && <SmartPicksTab/>}
          {activeTab === 'plan'        && <StudyPlanTab/>}
          {activeTab === 'plagiarism'  && <PlagiarismTab/>}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
