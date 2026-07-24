import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Brain, Sparkles, CheckCircle2, Loader2, ChevronDown, ChevronUp,
  Tag, Clock, Cpu, Eye, EyeOff, Send, RefreshCcw, AlertTriangle, Lightbulb, BookOpen,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { generateAPI } from '../api/client';
import useAuthStore from '../store/authStore';
import { DifficultyBadge, TagPill } from '../components/ui';

const ALL_TAGS = [
  'arrays','strings','dynamic-programming','graphs','trees','binary-search',
  'greedy','two-pointer','sliding-window','backtracking','math','hash-map',
  'stack','queue','heap','sorting','bit-manipulation','union-find','trie','segment-tree',
];

const DIFFICULTY_OPTIONS = [
  { value: 'easy',   label: 'Easy',   rating: '800–1200', color: 'text-easy   border-easy/30   bg-easy/5'   },
  { value: 'medium', label: 'Medium', rating: '1200–1800', color: 'text-medium border-medium/30 bg-medium/5' },
  { value: 'hard',   label: 'Hard',   rating: '1800–2400', color: 'text-hard   border-hard/30   bg-hard/5'   },
  { value: 'expert', label: 'Expert', rating: '2400+',     color: 'text-expert border-expert/30 bg-expert/5' },
];

const GENERATION_STEPS = [
  { id: 'design',       icon: Brain,     label: 'Designing problem concept…'        },
  { id: 'statement',    icon: Sparkles,  label: 'Writing problem statement…'        },
  { id: 'testcases',    icon: CheckCircle2, label: 'Generating & verifying test cases…' },
  { id: 'editorial',    icon: BookOpen,  label: 'Crafting editorial with solutions…' },
  { id: 'rating',       icon: Tag,       label: 'Auto-rating difficulty…'           },
];

// ─── Problem Preview Component ───────────────────────────────────────────────
function ProblemPreview({ problem }) {
  const [showHints,    setShowHints]    = useState(false);
  const [showEditorial,setShowEditorial]= useState(false);
  const [showTestCases,setShowTestCases]= useState(false);

  return (
    <motion.div initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} className="space-y-4">
      {/* Header */}
      <div className="card p-5">
        <div className="flex items-start justify-between gap-3 mb-3">
          <h2 className="text-xl font-semibold text-gray-100">{problem.title}</h2>
          <DifficultyBadge difficulty={problem.difficulty} />
        </div>
        <div className="flex items-center gap-4 text-xs text-gray-500 font-mono mb-4">
          <span className="flex items-center gap-1"><Clock size={11}/> {problem.timeLimit}ms</span>
          <span className="flex items-center gap-1"><Cpu size={11}/> {problem.memoryLimit}MB</span>
          <span className="text-brand-400">~{problem.difficultyRating} rating</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(problem.tags||[]).map(t => <TagPill key={t} tag={t}/>)}
        </div>
      </div>

      {/* Description */}
      <div className="card p-5">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Problem Statement</h3>
        <div className="prose-problem whitespace-pre-wrap">{problem.description}</div>

        {problem.inputFormat && (
          <div className="mt-4">
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Input Format</h4>
            <p className="text-sm text-gray-400">{problem.inputFormat}</p>
          </div>
        )}
        {problem.outputFormat && (
          <div className="mt-3">
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Output Format</h4>
            <p className="text-sm text-gray-400">{problem.outputFormat}</p>
          </div>
        )}
        {problem.constraints && (
          <div className="mt-3">
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Constraints</h4>
            <pre className="text-xs font-mono text-gray-400 bg-surface-700 rounded-lg p-3 whitespace-pre-wrap">
              {problem.constraints}
            </pre>
          </div>
        )}
      </div>

      {/* Examples */}
      {problem.examples?.length > 0 && (
        <div className="card p-5">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Examples</h3>
          <div className="space-y-4">
            {problem.examples.map((ex, i) => (
              <div key={i} className="bg-surface-700 rounded-xl p-4">
                <p className="text-xs font-medium text-gray-500 mb-3">Example {i+1}</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-[10px] text-gray-600 mb-1 uppercase">Input</p>
                    <pre className="text-xs font-mono text-gray-300 bg-surface-800 rounded p-2 whitespace-pre-wrap">
                      {ex.input}
                    </pre>
                  </div>
                  <div>
                    <p className="text-[10px] text-gray-600 mb-1 uppercase">Output</p>
                    <pre className="text-xs font-mono text-gray-300 bg-surface-800 rounded p-2 whitespace-pre-wrap">
                      {ex.output}
                    </pre>
                  </div>
                </div>
                {ex.explanation && (
                  <p className="text-xs text-gray-500 mt-2 italic">{ex.explanation}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Test cases (collapsible) */}
      <div className="card overflow-hidden">
        <button onClick={()=>setShowTestCases(s=>!s)}
          className="w-full flex items-center justify-between px-5 py-3.5 hover:bg-surface-700/50 transition-colors">
          <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
            Test Cases ({problem.testCases?.length || 0} total · {problem.testCases?.filter(t=>t.isHidden).length||0} hidden)
          </span>
          {showTestCases ? <ChevronUp size={14} className="text-gray-500"/> : <ChevronDown size={14} className="text-gray-500"/>}
        </button>
        {showTestCases && (
          <div className="px-5 pb-4 space-y-3 border-t border-surface-600">
            {problem.testCases?.map((tc, i) => (
              <div key={i} className="bg-surface-700 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-[10px] text-gray-500 font-mono">#{i+1}</span>
                  {tc.isHidden && <span className="text-[10px] bg-surface-600 text-gray-500 px-1.5 py-0.5 rounded">hidden</span>}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <p className="text-[10px] text-gray-600 mb-1">Input</p>
                    <pre className="text-xs font-mono text-gray-400 bg-surface-800 rounded p-1.5 whitespace-pre-wrap overflow-x-auto">
                      {tc.input.slice(0,120)}{tc.input.length>120?'…':''}
                    </pre>
                  </div>
                  <div>
                    <p className="text-[10px] text-gray-600 mb-1">Expected Output</p>
                    <pre className="text-xs font-mono text-gray-400 bg-surface-800 rounded p-1.5 whitespace-pre-wrap">
                      {tc.output.slice(0,80)}{tc.output.length>80?'…':''}
                    </pre>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Hints (collapsible) */}
      <div className="card overflow-hidden">
        <button onClick={()=>setShowHints(s=>!s)}
          className="w-full flex items-center justify-between px-5 py-3.5 hover:bg-surface-700/50 transition-colors">
          <div className="flex items-center gap-2">
            <Lightbulb size={14} className="text-yellow-400"/>
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
              Hints ({problem.hints?.length||0})
            </span>
          </div>
          {showHints ? <ChevronUp size={14} className="text-gray-500"/> : <ChevronDown size={14} className="text-gray-500"/>}
        </button>
        {showHints && (
          <div className="border-t border-surface-600 divide-y divide-surface-700">
            {problem.hints?.map(h => (
              <div key={h.level} className="px-5 py-3">
                <span className="text-[10px] font-medium text-brand-400 uppercase tracking-wider">Hint {h.level}</span>
                <p className="text-sm text-gray-400 mt-1">{h.content}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Editorial (collapsible) */}
      <div className="card overflow-hidden">
        <button onClick={()=>setShowEditorial(s=>!s)}
          className="w-full flex items-center justify-between px-5 py-3.5 hover:bg-surface-700/50 transition-colors">
          <div className="flex items-center gap-2">
            <BookOpen size={14} className="text-green-400"/>
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
              Editorial ({problem.editorial?.approaches?.length||0} approaches)
            </span>
          </div>
          {showEditorial ? <ChevronUp size={14} className="text-gray-500"/> : <ChevronDown size={14} className="text-gray-500"/>}
        </button>
        {showEditorial && (
          <div className="border-t border-surface-600 divide-y divide-surface-700">
            {problem.editorial?.approaches?.map((a, i) => (
              <div key={i} className="px-5 py-4">
                <h4 className="text-sm font-semibold text-gray-200 mb-1">{a.title}</h4>
                <div className="flex gap-3 text-xs font-mono mb-2">
                  <span className="text-green-400">Time: {a.timeComplexity}</span>
                  <span className="text-blue-400">Space: {a.spaceComplexity}</span>
                </div>
                <p className="text-sm text-gray-400 mb-3">{a.description}</p>
                {a.code?.cpp && (
                  <pre className="text-xs font-mono text-gray-300 bg-surface-800 border border-surface-600 rounded-lg p-4 overflow-x-auto">
                    {a.code.cpp}
                  </pre>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

// ─── Main GeneratePage ───────────────────────────────────────────────────────
export default function GeneratePage() {
  const { user } = useAuthStore();

  const [form, setForm] = useState({
    topic:        '',
    difficulty:   'medium',
    tags:         [],
    requirements: '',
    numTestCases: 6,
  });

  const [step,          setStep]          = useState('idle');  // idle | generating | preview | publishing
  const [activeGenStep, setActiveGenStep] = useState(0);
  const [generated,     setGenerated]     = useState(null);
  const [published,     setPublished]     = useState(null);
  const [error,         setError]         = useState(null);

  const toggleTag = (tag) =>
    setForm(f => ({
      ...f,
      tags: f.tags.includes(tag) ? f.tags.filter(t => t !== tag) : [...f.tags, tag],
    }));

  const handleGenerate = async () => {
    if (!form.topic.trim()) { toast.error('Please enter a topic'); return; }
    setStep('generating');
    setError(null);
    setGenerated(null);
    setActiveGenStep(0);

    // Animate through steps while API processes
    const interval = setInterval(() => {
      setActiveGenStep(s => {
        if (s < GENERATION_STEPS.length - 1) return s + 1;
        clearInterval(interval);
        return s;
      });
    }, 1800);

    try {
      const { data } = await generateAPI.generate(form);
      clearInterval(interval);
      setActiveGenStep(GENERATION_STEPS.length - 1);
      await new Promise(r => setTimeout(r, 500));
      setGenerated(data.problem);
      setStep('preview');
      toast.success('Problem generated successfully!');
    } catch (err) {
      clearInterval(interval);
      setError(err.response?.data?.message || 'Generation failed. Try again.');
      setStep('idle');
    }
  };

  const handlePublish = async () => {
    setStep('publishing');
    try {
      const { data } = await generateAPI.publish({ problemData: generated });
      setPublished(data.problem);
      toast.success('Problem published! 🎉');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Publish failed');
      setStep('preview');
    }
  };

  if (!user) return (
    <div className="max-w-2xl mx-auto px-6 py-20 text-center">
      <Brain className="w-12 h-12 text-brand-400 mx-auto mb-4 opacity-60" />
      <h2 className="text-xl font-semibold text-gray-300 mb-2">Sign in to use AI Generator</h2>
      <Link to="/login" className="btn-primary inline-block mt-4 px-6 py-2.5">Sign in</Link>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-9 h-9 bg-brand-600 rounded-xl flex items-center justify-center">
            <Sparkles size={17} className="text-white" />
          </div>
          <h1 className="text-2xl font-semibold text-gray-100">AI Problem Generator</h1>
          <span className="text-xs bg-brand-500/10 text-brand-400 border border-brand-500/20 rounded-full px-2.5 py-0.5 font-medium">
            Claude AI
          </span>
        </div>
        <p className="text-sm text-gray-500">
          Describe what you want and Claude will create a complete, original competitive programming problem — 
          with test cases, hints, and a full editorial.
        </p>
      </div>

      {/* Published success */}
      {published && (
        <div className="card p-6 border-verdict-ac/30 bg-verdict-ac/5 mb-6 text-center">
          <CheckCircle2 className="w-10 h-10 text-verdict-ac mx-auto mb-3" />
          <h2 className="text-lg font-semibold text-gray-100 mb-1">Problem Published!</h2>
          <p className="text-sm text-gray-400 mb-4">
            "{published.title}" is now live on NeoJudge.
          </p>
          <div className="flex items-center justify-center gap-3">
            <Link to={`/problems/${published.slug}`} className="btn-primary px-5 py-2">
              View Problem
            </Link>
            <button onClick={() => { setStep('idle'); setGenerated(null); setPublished(null); setForm({ topic:'', difficulty:'medium', tags:[], requirements:'', numTestCases:6 }); }}
              className="btn-ghost px-5 py-2">
              Generate Another
            </button>
          </div>
        </div>
      )}

      {!published && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* ── Form ─────────────────────────────────────────────────── */}
          <div className="lg:col-span-2">
            <div className="card p-5 space-y-5 sticky top-20">
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                  Topic / Concept *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Segment Tree range queries, Graph BFS shortest path…"
                  value={form.topic}
                  onChange={e => setForm(f => ({ ...f, topic: e.target.value }))}
                  disabled={step === 'generating'}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                  Difficulty
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {DIFFICULTY_OPTIONS.map(d => (
                    <button key={d.value}
                      onClick={() => setForm(f => ({ ...f, difficulty: d.value }))}
                      disabled={step === 'generating'}
                      className={`p-2.5 rounded-lg border text-left transition-all
                        ${form.difficulty === d.value
                          ? d.color + ' ring-1 ring-current/30'
                          : 'border-surface-500 text-gray-500 hover:border-surface-400 bg-surface-700'}`}
                    >
                      <div className="text-xs font-semibold capitalize">{d.label}</div>
                      <div className="text-[10px] opacity-70 mt-0.5">{d.rating}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                  Tags (optional)
                </label>
                <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
                  {ALL_TAGS.map(t => (
                    <button key={t}
                      onClick={() => toggleTag(t)}
                      disabled={step === 'generating'}
                      className={`text-xs px-2.5 py-0.5 rounded-full border transition-colors
                        ${form.tags.includes(t)
                          ? 'bg-brand-500/20 border-brand-500/50 text-brand-400'
                          : 'border-surface-500 text-gray-500 hover:border-surface-400'}`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                  Special Requirements
                </label>
                <textarea
                  rows={3}
                  placeholder="e.g. Make it about paths in a matrix, involve modular arithmetic…"
                  value={form.requirements}
                  onChange={e => setForm(f => ({ ...f, requirements: e.target.value }))}
                  disabled={step === 'generating'}
                  className="input-field resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                  Test Cases: {form.numTestCases}
                </label>
                <input type="range" min={4} max={10} value={form.numTestCases}
                  onChange={e => setForm(f => ({ ...f, numTestCases: Number(e.target.value) }))}
                  disabled={step === 'generating'}
                  className="w-full accent-brand-500" />
                <div className="flex justify-between text-[10px] text-gray-600 mt-1">
                  <span>4</span><span>10</span>
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2.5">
                  <AlertTriangle size={14} className="text-red-400 shrink-0 mt-0.5" />
                  <p className="text-xs text-red-400">{error}</p>
                </div>
              )}

              <button
                onClick={step === 'preview' ? handleGenerate : handleGenerate}
                disabled={step === 'generating' || step === 'publishing' || !form.topic.trim()}
                className="btn-primary w-full flex items-center justify-center gap-2 py-2.5"
              >
                {step === 'generating'
                  ? <><Loader2 size={14} className="animate-spin"/> Generating…</>
                  : step === 'preview'
                  ? <><RefreshCcw size={14}/> Regenerate</>
                  : <><Sparkles size={14}/> Generate Problem</>
                }
              </button>
            </div>
          </div>

          {/* ── Right pane: Generation steps or Preview ──────────────── */}
          <div className="lg:col-span-3">
            <AnimatePresence mode="wait">
              {step === 'idle' && (
                <motion.div key="idle" initial={{ opacity:0 }} animate={{ opacity:1 }}
                  className="flex flex-col items-center justify-center h-80 text-center">
                  <div className="w-16 h-16 bg-brand-500/10 border border-brand-500/20 rounded-2xl
                                  flex items-center justify-center mb-5">
                    <Brain size={28} className="text-brand-400" />
                  </div>
                  <h3 className="text-base font-medium text-gray-300 mb-2">Ready to generate</h3>
                  <p className="text-sm text-gray-600 max-w-xs">
                    Fill in a topic on the left and click Generate — Claude will create a complete
                    problem with test cases and editorial in seconds.
                  </p>
                </motion.div>
              )}

              {step === 'generating' && (
                <motion.div key="gen" initial={{ opacity:0 }} animate={{ opacity:1 }}
                  className="card p-8">
                  <div className="flex items-center gap-3 mb-8">
                    <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center">
                      <Sparkles size={15} className="text-white" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-200">Claude is creating your problem</p>
                      <p className="text-xs text-gray-500">This takes 10–20 seconds</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {GENERATION_STEPS.map((s, i) => {
                      const isDone    = i < activeGenStep;
                      const isActive  = i === activeGenStep;
                      const isPending = i > activeGenStep;
                      return (
                        <div key={s.id} className={`flex items-center gap-3 transition-all duration-500
                          ${isPending ? 'opacity-30' : ''}`}>
                          <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-all
                            ${isDone    ? 'bg-verdict-ac/20 border border-verdict-ac/40'
                            : isActive  ? 'bg-brand-500/20 border border-brand-500/50'
                            : 'bg-surface-700 border border-surface-600'}`}>
                            {isDone
                              ? <CheckCircle2 size={13} className="text-verdict-ac"/>
                              : isActive
                              ? <Loader2 size={13} className="text-brand-400 animate-spin"/>
                              : <s.icon size={13} className="text-gray-600"/>
                            }
                          </div>
                          <span className={`text-sm ${isActive ? 'text-gray-200' : isDone ? 'text-gray-500' : 'text-gray-700'}`}>
                            {s.label}
                          </span>
                          {isDone && (
                            <span className="ml-auto text-xs text-verdict-ac">Done</span>
                          )}
                          {isActive && (
                            <span className="ml-auto text-xs text-brand-400 animate-pulse">Working…</span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Progress bar */}
                  <div className="mt-8 h-1 bg-surface-600 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-gradient-to-r from-brand-600 to-brand-400 rounded-full"
                      animate={{ width: `${((activeGenStep + 1) / GENERATION_STEPS.length) * 100}%` }}
                      transition={{ duration: 0.4 }}
                    />
                  </div>
                </motion.div>
              )}

              {(step === 'preview' || step === 'publishing') && generated && (
                <motion.div key="preview" initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }}>
                  {/* Action bar */}
                  <div className="flex items-center gap-2 mb-4">
                    <div className="flex-1 text-sm text-gray-400">
                      <span className="text-verdict-ac font-medium">✓ Generated</span> — review the problem below
                    </div>
                    {user?.role === 'admin' ? (
                      <button onClick={handlePublish}
                        disabled={step === 'publishing'}
                        className="flex items-center gap-1.5 bg-verdict-ac hover:bg-green-400 text-black
                                   font-semibold text-xs px-4 py-2 rounded-lg transition-colors disabled:opacity-50">
                        {step === 'publishing'
                          ? <><Loader2 size={12} className="animate-spin"/> Publishing…</>
                          : <><Send size={12}/> Publish to Platform</>
                        }
                      </button>
                    ) : (
                      <div className="text-xs text-gray-600 bg-surface-700 rounded-lg px-3 py-2">
                        Admin required to publish
                      </div>
                    )}
                  </div>
                  <ProblemPreview problem={generated} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
}
