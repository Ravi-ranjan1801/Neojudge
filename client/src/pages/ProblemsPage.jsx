import React, { useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, CheckCircle2, Circle, MinusCircle, ChevronLeft, ChevronRight, SlidersHorizontal } from 'lucide-react';
import useProblemStore from '../store/problemStore';
import { DifficultyBadge, TagPill, Spinner, EmptyState } from '../components/ui';
import useAuthStore from '../store/authStore';

const DIFFICULTIES = ['', 'easy', 'medium', 'hard', 'expert'];

function StatusIcon({ status }) {
  if (status === 'solved')    return <CheckCircle2 size={15} className="text-verdict-ac shrink-0" />;
  if (status === 'attempted') return <MinusCircle  size={15} className="text-verdict-tle shrink-0" />;
  return <Circle size={15} className="text-surface-400 shrink-0" />;
}

export default function ProblemsPage() {
  const {
    problems, loading, error, tags, filters, total, totalPages,
    fetchProblems, fetchTags, setFilter, setPage,
  } = useProblemStore();
  const { user } = useAuthStore();

  useEffect(() => { fetchTags(); }, []);
  useEffect(() => { fetchProblems(); }, [filters]);

  const handleSearch = useCallback(
    (e) => setFilter('search', e.target.value),
    [setFilter]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col lg:flex-row gap-6">

        {/* ── Sidebar filters ─────────────────────────────────────────────── */}
        <aside className="lg:w-56 shrink-0 space-y-5">
          <div>
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <SlidersHorizontal size={12} /> Difficulty
            </h3>
            <div className="space-y-1">
              {DIFFICULTIES.map((d) => (
                <button
                  key={d || 'all'}
                  onClick={() => setFilter('difficulty', d)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors capitalize
                    ${filters.difficulty === d
                      ? 'bg-surface-600 text-gray-100'
                      : 'text-gray-400 hover:bg-surface-700 hover:text-gray-200'}`}
                >
                  {d || 'All Difficulties'}
                </button>
              ))}
            </div>
          </div>

          {tags.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Tags</h3>
              <div className="flex flex-wrap gap-1.5">
                {tags.map((tag) => (
                  <TagPill
                    key={tag}
                    tag={tag}
                    active={filters.tags?.split(',').includes(tag)}
                    onClick={() => setFilter('tags', filters.tags === tag ? '' : tag)}
                  />
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* ── Main content ─────────────────────────────────────────────────── */}
        <div className="flex-1 min-w-0">

          {/* Header row */}
          <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
            <div>
              <h1 className="text-xl font-semibold text-gray-100">Problems</h1>
              {!loading && (
                <p className="text-sm text-gray-500 mt-0.5">{total} problems available</p>
              )}
            </div>

            {/* Search */}
            <div className="relative w-full sm:w-64">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                placeholder="Search problems…"
                value={filters.search}
                onChange={handleSearch}
                className="input-field pl-9"
              />
            </div>
          </div>

          {/* Table */}
          {loading ? (
            <div className="flex justify-center py-20"><Spinner size={28} /></div>
          ) : error ? (
            <EmptyState title="Failed to load problems" description={error} />
          ) : problems.length === 0 ? (
            <EmptyState title="No problems found" description="Try adjusting your filters." />
          ) : (
            <>
              <div className="card overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-surface-600 text-left">
                      <th className="py-3 px-4 text-xs font-medium text-gray-500 w-8">#</th>
                      {user && <th className="py-3 px-2 w-8" />}
                      <th className="py-3 px-4 text-xs font-medium text-gray-500">Title</th>
                      <th className="py-3 px-4 text-xs font-medium text-gray-500">Difficulty</th>
                      <th className="py-3 px-4 text-xs font-medium text-gray-500 hidden md:table-cell">Tags</th>
                      <th className="py-3 px-4 text-xs font-medium text-gray-500 text-right hidden sm:table-cell">Acceptance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-700">
                    {problems.map((p) => (
                      <tr
                        key={p._id}
                        className="hover:bg-surface-800/50 transition-colors group"
                      >
                        <td className="py-3.5 px-4 font-mono text-gray-500 text-xs">{p.problemNumber}</td>
                        {user && (
                          <td className="py-3.5 px-2">
                            <StatusIcon status={p.status} />
                          </td>
                        )}
                        <td className="py-3.5 px-4">
                          <Link
                            to={`/problems/${p.slug}`}
                            className="font-medium text-gray-200 group-hover:text-brand-400 transition-colors"
                          >
                            {p.title}
                          </Link>
                        </td>
                        <td className="py-3.5 px-4">
                          <DifficultyBadge difficulty={p.difficulty} />
                        </td>
                        <td className="py-3.5 px-4 hidden md:table-cell">
                          <div className="flex flex-wrap gap-1">
                            {p.tags.slice(0, 3).map((t) => (
                              <span key={t} className="tag-pill text-xs">{t}</span>
                            ))}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-xs text-gray-500 hidden sm:table-cell">
                          {p.acceptanceRate ?? 0}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-6">
                  <button
                    onClick={() => setPage(filters.page - 1)}
                    disabled={filters.page <= 1}
                    className="btn-ghost p-2 disabled:opacity-30"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span className="text-sm text-gray-400">
                    Page {filters.page} of {totalPages}
                  </span>
                  <button
                    onClick={() => setPage(filters.page + 1)}
                    disabled={filters.page >= totalPages}
                    className="btn-ghost p-2 disabled:opacity-30"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
