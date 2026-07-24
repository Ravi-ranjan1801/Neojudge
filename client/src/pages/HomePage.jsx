import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Zap, Brain, Code2, Trophy, GitBranch, Target, ChevronRight, Sparkles } from 'lucide-react';
import useAuthStore from '../store/authStore';

const FEATURES = [
  {
    icon: Brain,
    color: 'text-brand-400',
    bg: 'bg-brand-500/10 border-brand-500/20',
    title: 'AI-Powered Analysis',
    desc: 'Claude analyzes your code in real-time — time & space complexity, algorithmic patterns, edge case detection, and a full code review.',
  },
  {
    icon: Sparkles,
    color: 'text-purple-400',
    bg: 'bg-purple-500/10 border-purple-500/20',
    title: 'Smart Hints & Editorials',
    desc: 'Three-level progressive hints that guide without spoiling. Full AI-generated editorials with multiple approaches and complexity trade-offs.',
  },
  {
    icon: Code2,
    color: 'text-green-400',
    bg: 'bg-green-500/10 border-green-500/20',
    title: 'Real Code Execution',
    desc: 'Sandboxed execution via Judge0. C++, Python, Java, JavaScript, and C — with time and memory tracking on every submission.',
  },
  {
    icon: Target,
    color: 'text-yellow-400',
    bg: 'bg-yellow-500/10 border-yellow-500/20',
    title: 'AI Problem Generator',
    desc: 'Claude generates original problems at custom difficulty — complete with test cases, constraints, examples, and editorials.',
  },
  {
    icon: GitBranch,
    color: 'text-red-400',
    bg: 'bg-red-500/10 border-red-500/20',
    title: 'Complexity Predictor',
    desc: 'Before you submit, our AI predicts whether your solution will TLE — saving debugging time on large inputs.',
  },
  {
    icon: Trophy,
    color: 'text-orange-400',
    bg: 'bg-orange-500/10 border-orange-500/20',
    title: 'Rated Contests',
    desc: 'Live contests with ELO-based rating, real-time leaderboards, ICPC-style penalty scoring, and post-contest virtual mode.',
  },
];

const STATS = [
  { value: '200+', label: 'Problems' },
  { value: '10+', label: 'Algorithm Tags' },
  { value: '3', label: 'AI Agents' },
  { value: '5', label: 'Languages' },
];

const fadeUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
};

export default function HomePage() {
  const { user } = useAuthStore();

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative overflow-hidden">
        {/* Background glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px]
                          bg-brand-600/10 rounded-full blur-[100px]" />
        </div>

        <div className="relative max-w-4xl mx-auto px-6 pt-24 pb-20 text-center">
          <motion.div {...fadeUp} transition={{ duration: 0.5 }}>
            <div className="inline-flex items-center gap-2 bg-brand-500/10 border border-brand-500/20
                            rounded-full px-3 py-1.5 mb-8">
              <Zap size={12} className="text-brand-400" />
              <span className="text-xs text-brand-400 font-medium">Powered by Claude AI</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold text-gray-100
                           leading-tight tracking-tight mb-6">
              Competitive Programming,{' '}
              <span className="gradient-text">Reinvented</span>
            </h1>

            <p className="text-lg text-gray-400 max-w-2xl mx-auto mb-10 leading-relaxed">
              Solve problems. Get AI-deep code analysis, complexity breakdowns, 
              intelligent hints, and auto-generated editorials — all in real time.
            </p>

            <div className="flex items-center justify-center gap-3 flex-wrap">
              <Link
                to="/problems"
                className="inline-flex items-center gap-2 bg-brand-600 hover:bg-brand-500
                           text-white font-medium px-6 py-3 rounded-xl transition-all
                           hover:shadow-lg hover:shadow-brand-500/20 active:scale-[0.98]"
              >
                Start Solving
                <ChevronRight size={16} />
              </Link>
              {!user && (
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 bg-surface-700 hover:bg-surface-600
                             border border-surface-500 text-gray-300 hover:text-gray-100
                             font-medium px-6 py-3 rounded-xl transition-colors"
                >
                  Create Account
                </Link>
              )}
            </div>
          </motion.div>

          {/* Stats row */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.5 }}
            className="flex items-center justify-center gap-10 mt-16 flex-wrap"
          >
            {STATS.map(({ value, label }) => (
              <div key={label} className="text-center">
                <div className="text-3xl font-semibold text-gray-100 font-mono">{value}</div>
                <div className="text-sm text-gray-500 mt-0.5">{label}</div>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Features grid */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-14"
        >
          <h2 className="text-2xl sm:text-3xl font-semibold text-gray-100 mb-3">
            Everything a serious CP coder needs
          </h2>
          <p className="text-gray-500 max-w-xl mx-auto">
            Built for competitive programmers who want more than just a judge — 
            they want to understand their own thinking.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.06 }}
              className="card p-5 hover:border-surface-400 transition-colors"
            >
              <div className={`w-10 h-10 rounded-xl border flex items-center justify-center mb-4 ${f.bg}`}>
                <f.icon size={18} className={f.color} />
              </div>
              <h3 className="text-sm font-semibold text-gray-100 mb-2">{f.title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA banner */}
      <section className="max-w-4xl mx-auto px-6 pb-24">
        <div className="relative overflow-hidden bg-gradient-to-br from-brand-900/60 to-surface-800
                        border border-brand-800/50 rounded-2xl p-10 text-center ai-glow">
          <div className="absolute inset-0 bg-brand-600/5 rounded-2xl" />
          <div className="relative">
            <Brain className="w-10 h-10 text-brand-400 mx-auto mb-4" />
            <h2 className="text-2xl font-semibold text-gray-100 mb-3">
              Your AI study partner is ready
            </h2>
            <p className="text-gray-400 mb-6 max-w-lg mx-auto">
              Stop guessing why your solution is wrong. Let Claude explain exactly 
              what went wrong, what the optimal approach is, and how to think about it differently.
            </p>
            <Link
              to={user ? '/problems' : '/register'}
              className="inline-flex items-center gap-2 bg-brand-600 hover:bg-brand-500
                         text-white font-medium px-8 py-3 rounded-xl transition-all
                         hover:shadow-lg hover:shadow-brand-500/20"
            >
              {user ? 'Go to Problems' : 'Get Started Free'}
              <ChevronRight size={16} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
