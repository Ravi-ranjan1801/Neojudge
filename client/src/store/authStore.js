import { create } from 'zustand';
import { authAPI } from '../api/client';

const useAuthStore = create((set, get) => ({
  user: null,
  token: localStorage.getItem('nj_token') || null,
  loading: true,
  error: null,

  // Hydrate user from token on app load
  hydrate: async () => {
    const token = localStorage.getItem('nj_token');
    if (!token) { set({ loading: false }); return; }
    try {
      const { data } = await authAPI.getMe();
      set({ user: data.user, token, loading: false });
    } catch {
      localStorage.removeItem('nj_token');
      set({ user: null, token: null, loading: false });
    }
  },

  register: async (formData) => {
    set({ error: null });
    const { data } = await authAPI.register(formData);
    localStorage.setItem('nj_token', data.token);
    set({ user: data.user, token: data.token });
  },

  login: async (formData) => {
    set({ error: null });
    const { data } = await authAPI.login(formData);
    localStorage.setItem('nj_token', data.token);
    set({ user: data.user, token: data.token });
  },

  logout: () => {
    localStorage.removeItem('nj_token');
    set({ user: null, token: null });
  },

  updateUser: (updates) => set((s) => ({ user: { ...s.user, ...updates } })),

  isAuthenticated: () => !!get().token,
}));

export default useAuthStore;
