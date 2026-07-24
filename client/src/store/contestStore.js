import { create } from 'zustand';
import api from '../api/client';

const useContestStore = create((set, get) => ({
  contests:      [],
  currentContest: null,
  loading:        false,
  error:          null,

  fetchContests: async () => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.get('/contests');
      set({ contests: data.contests, loading: false });
    } catch (err) {
      set({ error: err.response?.data?.message || 'Failed to load contests', loading: false });
    }
  },

  fetchContest: async (id) => {
    set({ currentContest: null, loading: true, error: null });
    try {
      const { data } = await api.get(`/contests/${id}`);
      set({ currentContest: data.contest, loading: false });
    } catch (err) {
      set({ error: err.response?.data?.message || 'Contest not found', loading: false });
    }
  },

  updateLeaderboard: (leaderboard) =>
    set(s => ({
      currentContest: s.currentContest ? { ...s.currentContest, leaderboard } : null,
    })),

  register: async (id) => {
    const { data } = await api.post(`/contests/${id}/register`);
    await get().fetchContest(id);
    return data;
  },

  startVirtual: async (id) => {
    const { data } = await api.post(`/contests/${id}/virtual`);
    await get().fetchContest(id);
    return data;
  },
}));

export default useContestStore;
