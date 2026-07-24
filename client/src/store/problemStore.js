import { create } from 'zustand';
import { problemsAPI } from '../api/client';

const useProblemStore = create((set, get) => ({
  problems: [],
  currentProblem: null,
  tags: [],
  loading: false,
  error: null,

  // Filters
  filters: {
    difficulty: '',
    tags: '',
    search: '',
    page: 1,
    limit: 20,
    sort: 'problemNumber',
  },
  total: 0,
  totalPages: 1,

  setFilter: (key, value) =>
    set((s) => ({ filters: { ...s.filters, [key]: value, page: 1 } })),

  setPage: (page) =>
    set((s) => ({ filters: { ...s.filters, page } })),

  fetchProblems: async () => {
    set({ loading: true, error: null });
    try {
      const { data } = await problemsAPI.getAll(get().filters);
      set({
        problems: data.problems,
        total: data.total,
        totalPages: data.totalPages,
        loading: false,
      });
    } catch (err) {
      set({ error: err.response?.data?.message || 'Failed to load problems', loading: false });
    }
  },

  fetchProblem: async (slug) => {
    set({ currentProblem: null, loading: true, error: null });
    try {
      const { data } = await problemsAPI.getOne(slug);
      set({ currentProblem: data.problem, loading: false });
    } catch (err) {
      set({ error: err.response?.data?.message || 'Problem not found', loading: false });
    }
  },

  fetchTags: async () => {
    try {
      const { data } = await problemsAPI.getTags();
      set({ tags: data.tags });
    } catch {}
  },
}));

export default useProblemStore;
