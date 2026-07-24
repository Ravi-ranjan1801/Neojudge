import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play, Send, Lightbulb, BookOpen, Brain, Clock, Cpu,
  ChevronLeft, ChevronDown, ChevronUp, CheckCircle2, XCircle,
  AlertTriangle, Terminal, RotateCcw, Maximize2, Loader2
} from 'lucide-react';
import toast from 'react-hot-toast';
import useProblemStore from '../store/problemStore';
import useAuthStore from '../store/authStore';
import { submissionsAPI, aiAPI } from '../api/client';
import { DifficultyBadge, TagPill, VerdictBadge, Spinner } from '../components/ui';

// ─── Language config ──────────────────────────────────────────────────────────
const LANGUAGES = [
  { id: 'cpp',        label: 'C++17',      monacoLang: 'cpp',    judge0Id: 54 },
  { id: 'python',     label: 'Python 3',   monacoLang: 'python', judge0Id: 71 },
  { id: 'java',       label: 'Java',       monacoLang: 'java',   judge0Id: 62 },
  { id: 'javascript', label: 'JavaScript', monacoLang: 'javascript', judge0Id: 63 },
  { id: 'c',          label: 'C',          monacoLang: 'c',      judge0Id: 50 },
];

const CODE_STUBS = {
  cpp: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    
    // Your solution here
    
    return 0;
}`,
  python: `import sys
input = sys.stdin.readline

def solve():
    # Your solution here
    pass

solve()`,
  java: `import java.util.*;
import java.io.*;

public class Main {
    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        // Your solution here
    }
}`,
  javascript: `const lines = require('fs').readFileSync('/dev/stdin', 'utf8').trim().split('\\n');
let idx = 0;
// Your solution here`,
  c: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main() {
    // Your solution here
    return 0;
}`,
};

// ─── Verdict icon ─────────────────────────────────────────────────────────────
function VerdictIcon({ verdict }) {
  if (verdict === 'Accepted')       return <CheckCircle2 size={18} className="text-verdict-ac" />;
  if (verdict === 'Wrong Answer')   return <XCircle size={18} className="text-verdict-wa" />;
  if (verdict === 'Pending')        return <Loader2 size={18} className="text-verdict-pending animate-spin" />;
  return <AlertTriangle size={18} className="text-verdict-tle" />;
}

// ─── AI Panel ─────────────────────────────────────────────────────────────────
function AIPanel({ problem, code, language, submission }) {
  const [activeTab, setActiveTab] = useState('hint');
  const [hintLevel, setHintLevel]   = useState(0);
  const [aiText, setAiText]         = useState('');
  const [loading, setLoading]       = useState(false);
  const { user } = useAuthStore();

  const callAI = async (type) => {
    if (!user) { toast.error('Sign in to use AI features'); return; }
    setLoading(true);
    setAiText('');
    try {
      const endpoint = type === 'tle' ? 'tle-predict' : type === 'convert' ? 'convert' : type;
      const res = await fetch('/api/ai/' + endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('nj_token')}`,
        },
        body: JSON.stringify({
          problemId: problem._id,
          problemTitle: problem.title,
          problemDescription: problem.description,
          code,
          language,
          hintLevel: type === 'hint' ? hintLevel + 1 : undefined,
          verdict: submission?.verdict,
        }),
      });

      if (!res.ok) throw new Error('AI request failed');
      if (!res.body) throw new Error('No stream');

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop();
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') break;
            try {
              const parsed = JSON.parse(data);
              const text = parsed.delta?.text || '';
              setAiText((prev) => prev + text);
            } catch {}
          }
        }
      }

      if (type === 'hint') setHintLevel((l) => Math.min(l + 1, 3));
    } catch (err) {
      setAiText('AI is temporarily unavailable. Please check your API key configuration.');
    } finally {
      setLoading(false);
    }
  };

  const TABS = [
    { id: 'hint',      icon: Lightbulb, label: 'Hint'      },
    { id: 'analyze',   icon: Brain,     label: 'Analyze'   },
    { id: 'editorial', icon: BookOpen,  label: 'Editorial' },
    { id: 'tle',       icon: Clock,     label: 'TLE Check' },
    { id: 'convert',   icon: Code2,     label: 'Convert'   },
  ];

  return (
    <div className="flex flex-col h-full">
      {/* Tab bar */}
      <div className="flex border-b border-surface-600 bg-surface-800 shrink-0">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => { setActiveTab(t.id); setAiText(''); }}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium transition-colors border-b-2
              ${activeTab === t.id
                ? 'border-brand-500 text-brand-400'
                : 'border-transparent text-gray-500 hover:text-gray-300'}`}
          >
            <t.icon size={12} /> {t.label}
          </button>
        ))}
        {/* AI badge */}
        <div className="ml-auto flex items-center px-3">
          <span className="text-xs text-brand-400 font-medium bg-brand-500/10 border border-brand-500/20 rounded px-2 py-0.5">
            Claude AI
          </span>
        </div>
      </div>

      {/* Panel body */}
      <div className="flex-1 overflow-y-auto p-4">
        {!aiText && !loading && (
          <div className="text-center py-8">
            {activeTab === 'hint' && (
              <>
                <Lightbulb className="w-8 h-8 text-yellow-400 mx-auto mb-3 opacity-60" />
                <p className="text-sm text-gray-400 mb-1">Stuck? Get a hint</p>
                <p className="text-xs text-gray-600 mb-4">
                  {hintLevel === 0
                    ? 'Start with a gentle nudge, then go deeper if needed.'
                    : `Hint ${hintLevel}/3 revealed`}
                </p>
                {hintLevel < 3 && (
                  <button onClick={() => callAI('hint')} className="btn-primary text-xs px-4 py-2">
                    {hintLevel === 0 ? 'Get first hint' : `Get hint ${hintLevel + 1}`}
                  </button>
                )}
              </>
            )}
            {activeTab === 'analyze' && (
              <>
                <Brain className="w-8 h-8 text-brand-400 mx-auto mb-3 opacity-60" />
                <p className="text-sm text-gray-400 mb-1">Deep code analysis</p>
                <p className="text-xs text-gray-600 mb-4">
                  Claude will analyze your current code for complexity, patterns, and improvements.
                </p>
                <button onClick={() => callAI('analyze')} className="btn-primary text-xs px-4 py-2" disabled={!code}>
                  Analyze my code
                </button>
              </>
            )}
            {activeTab === 'editorial' && (
              <>
                <BookOpen className="w-8 h-8 text-green-400 mx-auto mb-3 opacity-60" />
                <p className="text-sm text-gray-400 mb-1">AI Editorial</p>
                <p className="text-xs text-gray-600 mb-4">
                  Get a complete explanation of the optimal approach with code examples.
                </p>
                <button onClick={() => callAI('editorial')} className="btn-primary text-xs px-4 py-2">
                  Show editorial
                </button>
              </>
            )}
            {activeTab === 'tle' && (
              <>
                <Clock className="w-8 h-8 text-orange-400 mx-auto mb-3 opacity-60" />
                <p className="text-sm text-gray-400 mb-1">TLE Complexity Predictor</p>
                <p className="text-xs text-gray-600 mb-4">
                  Claude analyzes your code's complexity against the problem constraints and predicts if it will TLE.
                </p>
                <button onClick={() => callAI('tle')} className="btn-primary text-xs px-4 py-2" disabled={!code}>
                  Predict TLE risk
                </button>
              </>
            )}
            {activeTab === 'convert' && (
              <>
                <Code2 className="w-8 h-8 text-purple-400 mx-auto mb-3 opacity-60" />
                <p className="text-sm text-gray-400 mb-1">Code Converter</p>
                <p className="text-xs text-gray-600 mb-3">
                  Convert your solution to another language while preserving the algorithm.
                </p>
                <div className="flex gap-2 flex-wrap justify-center mb-3">
                  {['python','java','javascript','c'].filter(l => l !== language).map(l => (
                    <button key={l} onClick={() => callAI('convert', l)}
                      className="text-xs bg-surface-600 hover:bg-surface-500 border border-surface-500 text-gray-300 px-3 py-1.5 rounded-lg transition-colors capitalize"
                      disabled={!code}>
                      → {l}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {loading && (
          <div className="flex items-start gap-2 mt-2">
            <div className="w-5 h-5 bg-brand-600 rounded-full flex items-center justify-center shrink-0 mt-0.5">
              <Loader2 size={11} className="animate-spin text-white" />
            </div>
            <div className="text-sm text-gray-400">Claude is thinking…</div>
          </div>
        )}

        {aiText && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-5 h-5 bg-brand-600 rounded-full flex items-center justify-center">
                <Brain size={11} className="text-white" />
              </div>
              <span className="text-xs font-medium text-brand-400">Claude</span>
            </div>
            <div className={`prose-problem text-sm ${loading ? 'cursor-blink' : ''}`}>
              {aiText}
            </div>
            {!loading && activeTab === 'hint' && hintLevel < 3 && (
              <button onClick={() => { setAiText(''); callAI('hint'); }}
                className="text-xs text-brand-400 hover:text-brand-300 mt-2">
                Get deeper hint ({hintLevel + 1}/3) →
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main ProblemPage ─────────────────────────────────────────────────────────
export default function ProblemPage() {
  const { slug }   = useParams();
  const { currentProblem: problem, loading, error, fetchProblem } = useProblemStore();
  const { user }   = useAuthStore();

  const [lang, setLang]             = useState(LANGUAGES[0]);
  const [code, setCode]             = useState(CODE_STUBS.cpp);
  const [customInput, setCustomInput] = useState('');
  const [activeTab, setActiveTab]   = useState('description'); // description | examples | submissions
  const [bottomTab, setBottomTab]   = useState('result');      // result | ai
  const [submission, setSubmission] = useState(null);
  const [runResult, setRunResult]   = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [running, setRunning]       = useState(false);
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [aiOpen, setAiOpen]         = useState(false);
  const [leftWidth, setLeftWidth]   = useState(42); // percentage
  const dragging = useRef(false);

  useEffect(() => { fetchProblem(slug); }, [slug]);

  const handleLangChange = (e) => {
    const l = LANGUAGES.find((x) => x.id === e.target.value);
    setLang(l);
    setCode(CODE_STUBS[l.id]);
  };

  const handleRun = async () => {
    if (!user) { toast.error('Sign in to run code'); return; }
    setRunning(true);
    setRunResult(null);
    try {
      const { data } = await submissionsAPI.run({
        code, language: lang.id,
        problemId: problem._id,
        customInput: showCustomInput ? customInput : undefined,
      });
      setRunResult(data);
      setBottomTab('result');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Execution failed');
    } finally {
      setRunning(false);
    }
  };

  const handleSubmit = async () => {
    if (!user) { toast.error('Sign in to submit'); return; }
    setSubmitting(true);
    setSubmission({ verdict: 'Pending' });
    setBottomTab('result');
    try {
      const { data } = await submissionsAPI.submit({
        code, language: lang.id, problemId: problem._id,
      });
      setSubmission(data.submission);
      if (data.submission.verdict === 'Accepted') {
        toast.success('Accepted! 🎉');
      } else {
        toast.error(data.submission.verdict);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed');
      setSubmission(null);
    } finally {
      setSubmitting(false);
    }
  };

  // Drag to resize panels
  const startDrag = (e) => {
    dragging.current = true;
    const startX = e.clientX;
    const startW = leftWidth;
    const onMove = (ev) => {
      if (!dragging.current) return;
      const delta = ((ev.clientX - startX) / window.innerWidth) * 100;
      setLeftWidth(Math.min(65, Math.max(30, startW + delta)));
    };
    const onUp = () => { dragging.current = false; window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  if (loading) return (
    <div className="flex items-center justify-center h-[calc(100vh-56px)]">
      <Spinner size={32} />
    </div>
  );

  if (error || !problem) return (
    <div className="flex flex-col items-center justify-center h-[calc(100vh-56px)] text-center">
      <p className="text-gray-400 mb-4">{error || 'Problem not found'}</p>
      <Link to="/problems" className="btn-primary px-4 py-2">← Back to Problems</Link>
    </div>
  );

  return (
    <div className="flex h-[calc(100vh-56px)] overflow-hidden">

      {/* ── LEFT PANE — Problem description ────────────────────────────── */}
      <div className="flex flex-col overflow-hidden border-r border-surface-600"
           style={{ width: `${leftWidth}%` }}>

        {/* Problem header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-surface-600 bg-surface-800 shrink-0 flex-wrap">
          <Link to="/problems" className="text-gray-500 hover:text-gray-300 transition-colors">
            <ChevronLeft size={16} />
          </Link>
          <span className="text-xs font-mono text-gray-500">#{problem.problemNumber}</span>
          <h1 className="text-sm font-semibold text-gray-100 flex-1 min-w-0 truncate">
            {problem.title}
          </h1>
          <DifficultyBadge difficulty={problem.difficulty} />
        </div>

        {/* Tabs */}
        <div className="flex border-b border-surface-600 bg-surface-800 shrink-0">
          {['description', 'examples', 'hints'].map((t) => (
            <button
              key={t}
              onClick={() => setActiveTab(t)}
              className={`px-4 py-2.5 text-xs font-medium capitalize transition-colors border-b-2
                ${activeTab === t
                  ? 'border-brand-500 text-brand-400'
                  : 'border-transparent text-gray-500 hover:text-gray-300'}`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="flex-1 overflow-y-auto p-4">
          {activeTab === 'description' && (
            <div>
              {/* Tags */}
              <div className="flex flex-wrap gap-1.5 mb-4">
                {problem.tags.map((t) => <TagPill key={t} tag={t} />)}
              </div>
              <div className="prose-problem"
                   dangerouslySetInnerHTML={{ __html: problem.description.replace(/\n/g, '<br/>') }} />

              {problem.constraints && (
                <div className="mt-4">
                  <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Constraints</h3>
                  <pre className="text-xs font-mono text-gray-400 bg-surface-800 border border-surface-600 rounded-lg p-3 whitespace-pre-wrap">
                    {problem.constraints}
                  </pre>
                </div>
              )}

              <div className="flex gap-3 mt-4 text-xs text-gray-500 font-mono">
                <span className="flex items-center gap-1"><Clock size={11} /> {problem.timeLimit}ms</span>
                <span className="flex items-center gap-1"><Cpu size={11} /> {problem.memoryLimit}MB</span>
              </div>
            </div>
          )}

          {activeTab === 'examples' && (
            <div className="space-y-4">
              {problem.examples.map((ex, i) => (
                <div key={i} className="bg-surface-800 border border-surface-600 rounded-xl p-4">
                  <p className="text-xs font-semibold text-gray-400 mb-3">Example {i + 1}</p>
                  <div className="space-y-2">
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Input:</p>
                      <pre className="text-xs font-mono bg-surface-700 rounded p-2 text-gray-300">{ex.input}</pre>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Output:</p>
                      <pre className="text-xs font-mono bg-surface-700 rounded p-2 text-gray-300">{ex.output}</pre>
                    </div>
                    {ex.explanation && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Explanation:</p>
                        <p className="text-xs text-gray-400">{ex.explanation}</p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'hints' && (
            <div className="space-y-3">
              {problem.hints.length === 0 ? (
                <p className="text-sm text-gray-500">No hints available. Use the AI panel for intelligent hints.</p>
              ) : (
                problem.hints.map((h) => (
                  <HintCard key={h.level} hint={h} />
                ))
              )}
              {/* Prompt to use AI panel */}
              <div className="mt-4 p-4 bg-brand-500/5 border border-brand-500/20 rounded-xl">
                <p className="text-xs text-brand-400 font-medium mb-1">Want deeper hints?</p>
                <p className="text-xs text-gray-500">Use the AI panel (right side) for 3-level graduated hints powered by Claude.</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── DRAG HANDLE ─────────────────────────────────────────────────── */}
      <div
        className="w-1 cursor-col-resize bg-surface-600 hover:bg-brand-600 transition-colors shrink-0"
        onMouseDown={startDrag}
      />

      {/* ── RIGHT PANE — Editor + Result + AI ───────────────────────────── */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">

        {/* Editor toolbar */}
        <div className="flex items-center justify-between px-3 py-2 border-b border-surface-600 bg-surface-800 shrink-0 gap-2">
          <select
            value={lang.id}
            onChange={handleLangChange}
            className="bg-surface-700 border border-surface-500 text-gray-300 text-xs rounded-lg px-2.5 py-1.5
                       focus:outline-none focus:border-brand-500 cursor-pointer"
          >
            {LANGUAGES.map((l) => (
              <option key={l.id} value={l.id}>{l.label}</option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            {/* Reset code */}
            <button
              onClick={() => setCode(CODE_STUBS[lang.id])}
              className="btn-ghost p-1.5"
              title="Reset code"
            >
              <RotateCcw size={13} />
            </button>

            {/* AI toggle */}
            <button
              onClick={() => setAiOpen((o) => !o)}
              className={`flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg font-medium transition-colors
                ${aiOpen
                  ? 'bg-brand-500/20 text-brand-400 border border-brand-500/30'
                  : 'bg-surface-700 text-gray-400 hover:text-gray-200 border border-surface-500'}`}
              title="Toggle AI panel"
            >
              <Brain size={12} /> AI
            </button>

            {/* Run */}
            <button
              onClick={handleRun}
              disabled={running || submitting}
              className="flex items-center gap-1.5 bg-surface-700 hover:bg-surface-600 border border-surface-500
                         text-gray-300 text-xs px-3 py-1.5 rounded-lg font-medium transition-colors
                         disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {running ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />}
              Run
            </button>

            {/* Submit */}
            <button
              onClick={handleSubmit}
              disabled={submitting || running}
              className="flex items-center gap-1.5 bg-brand-600 hover:bg-brand-500 text-white text-xs
                         px-3 py-1.5 rounded-lg font-medium transition-colors
                         disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
              Submit
            </button>
          </div>
        </div>

        {/* Editor + AI split */}
        <div className="flex flex-1 min-h-0">
          {/* Monaco */}
          <div className={`flex flex-col ${aiOpen ? 'w-3/5' : 'w-full'} min-h-0`}>
            <div className="flex-1 min-h-0" style={{ height: '60%' }}>
              <Editor
                height="100%"
                language={lang.monacoLang}
                value={code}
                onChange={(v) => setCode(v || '')}
                theme="vs-dark"
                options={{
                  fontSize: 13,
                  fontFamily: 'JetBrains Mono, Fira Code, monospace',
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  lineNumbers: 'on',
                  renderLineHighlight: 'line',
                  tabSize: 4,
                  wordWrap: 'off',
                  formatOnPaste: true,
                  suggestOnTriggerCharacters: true,
                  quickSuggestions: true,
                  padding: { top: 12, bottom: 12 },
                  scrollbar: { verticalScrollbarSize: 6, horizontalScrollbarSize: 6 },
                }}
              />
            </div>

            {/* Bottom result panel */}
            <div className="border-t border-surface-600 flex flex-col" style={{ height: '40%' }}>
              {/* Bottom tabs */}
              <div className="flex items-center border-b border-surface-600 bg-surface-800 shrink-0">
                <button
                  onClick={() => setBottomTab('result')}
                  className={`flex items-center gap-1.5 px-4 py-2 text-xs font-medium border-b-2 transition-colors
                    ${bottomTab === 'result'
                      ? 'border-brand-500 text-brand-400'
                      : 'border-transparent text-gray-500 hover:text-gray-300'}`}
                >
                  <Terminal size={12} /> Results
                </button>
                <button
                  onClick={() => setShowCustomInput((s) => !s)}
                  className={`flex items-center gap-1.5 px-4 py-2 text-xs font-medium border-b-2 transition-colors
                    ${showCustomInput
                      ? 'border-brand-500 text-brand-400'
                      : 'border-transparent text-gray-500 hover:text-gray-300'}`}
                >
                  Custom Input
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-3">
                {showCustomInput && (
                  <textarea
                    value={customInput}
                    onChange={(e) => setCustomInput(e.target.value)}
                    placeholder="Enter custom test input here…"
                    className="w-full h-20 bg-surface-700 border border-surface-500 rounded-lg p-2
                               text-xs font-mono text-gray-300 placeholder-gray-600 resize-none
                               focus:outline-none focus:border-brand-500 mb-3"
                  />
                )}

                {/* Submission result */}
                {submission && (
                  <div className={`rounded-xl border p-3 mb-3
                    ${submission.verdict === 'Accepted'
                      ? 'bg-verdict-ac/5 border-verdict-ac/20'
                      : submission.verdict === 'Pending'
                      ? 'bg-verdict-pending/5 border-verdict-pending/20'
                      : 'bg-verdict-wa/5 border-verdict-wa/20'}`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <VerdictIcon verdict={submission.verdict} />
                      <VerdictBadge verdict={submission.verdict} />
                      {submission.executionTime && (
                        <span className="text-xs text-gray-500 font-mono ml-auto">
                          {submission.executionTime}ms · {submission.memoryUsed}KB
                        </span>
                      )}
                    </div>
                    {submission.testCasesPassed !== undefined && (
                      <p className="text-xs text-gray-500">
                        {submission.testCasesPassed}/{submission.totalTestCases} test cases passed
                      </p>
                    )}
                    {submission.compilerOutput && (
                      <pre className="text-xs font-mono text-red-400 mt-2 bg-surface-800 rounded p-2 overflow-x-auto">
                        {submission.compilerOutput}
                      </pre>
                    )}
                  </div>
                )}

                {/* Run result */}
                {runResult && !submission && (
                  <div className="bg-surface-800 border border-surface-600 rounded-xl p-3">
                    <p className="text-xs font-medium text-gray-400 mb-2">Output</p>
                    <pre className="text-xs font-mono text-gray-300 whitespace-pre-wrap">
                      {runResult.output || '(no output)'}
                    </pre>
                    {runResult.stderr && (
                      <pre className="text-xs font-mono text-red-400 mt-2 whitespace-pre-wrap">
                        {runResult.stderr}
                      </pre>
                    )}
                  </div>
                )}

                {!submission && !runResult && (
                  <p className="text-xs text-gray-600 text-center py-6">
                    Run your code or submit to see results here
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* AI Panel */}
          <AnimatePresence>
            {aiOpen && (
              <motion.div
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: '40%', opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="border-l border-surface-600 overflow-hidden shrink-0"
              >
                <AIPanel
                  problem={problem}
                  code={code}
                  language={lang.id}
                  submission={submission}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

// ─── Hint card with reveal ────────────────────────────────────────────────────
function HintCard({ hint }) {
  const [revealed, setRevealed] = useState(false);
  return (
    <div className="border border-surface-600 rounded-xl overflow-hidden">
      <button
        onClick={() => setRevealed((r) => !r)}
        className="w-full flex items-center justify-between px-4 py-3 text-left bg-surface-800 hover:bg-surface-700 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Lightbulb size={14} className="text-yellow-400" />
          <span className="text-sm font-medium text-gray-300">Hint {hint.level}</span>
          <span className="text-xs text-gray-600">
            {hint.level === 1 ? '(gentle)' : hint.level === 2 ? '(moderate)' : '(direct)'}
          </span>
        </div>
        {revealed ? <ChevronUp size={14} className="text-gray-500" /> : <ChevronDown size={14} className="text-gray-500" />}
      </button>
      {revealed && (
        <div className="px-4 py-3 text-sm text-gray-400 bg-surface-900 border-t border-surface-600">
          {hint.content}
        </div>
      )}
    </div>
  );
}
