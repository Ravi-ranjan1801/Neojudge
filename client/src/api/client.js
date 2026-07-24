import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

// Attach token from localStorage
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('nj_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('nj_token');
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

// ─── Auth ────────────────────────────────────────────────────────────
export const authAPI = {
  register: (data)  => api.post('/auth/register', data),
  login:    (data)  => api.post('/auth/login', data),
  getMe:    ()      => api.get('/auth/me'),
  update:   (data)  => api.patch('/auth/profile', data),
};

// ─── Problems ────────────────────────────────────────────────────────
export const problemsAPI = {
  getAll: (params) => api.get('/problems', { params }),
  getOne: (slug)   => api.get(`/problems/${slug}`),
  getTags: ()      => api.get('/problems/tags'),
  getSubmissions: (id) => api.get(`/problems/${id}/submissions`),
  create: (data)   => api.post('/problems', data),
  update: (id, data) => api.patch(`/problems/${id}`, data),
};

// ─── Submissions ─────────────────────────────────────────────────────
export const submissionsAPI = {
  submit: (data)         => api.post('/submissions', data),
  run:    (data)         => api.post('/submissions/run', data),
  getOne: (id)           => api.get(`/submissions/${id}`),
  getUserAll: ()         => api.get('/submissions/me'),
  getAIAnalysis: (id)    => api.post(`/submissions/${id}/analyze`),
};

// ─── AI ──────────────────────────────────────────────────────────────
export const aiAPI = {
  getHint:       (data) => api.post('/ai/hint', data),
  getEditorial:  (data) => api.post('/ai/editorial', data),
  analyzeCode:   (data) => api.post('/ai/analyze', data),
  generateProblem: (data) => api.post('/ai/generate-problem', data),
  getLearningPath: ()   => api.get('/ai/learning-path'),
};

export default api;

// ─── Analytics ────────────────────────────────────────────────────────────────
export const analyticsAPI = {
  getMyAnalytics:  ()       => api.get('/analytics/me'),
  getLeaderboard:  (params) => api.get('/analytics/leaderboard', { params }),
  getPlatformStats:()       => api.get('/analytics/platform'),
};

// ─── Generate ─────────────────────────────────────────────────────────────────
export const generateAPI = {
  generate: (data)  => api.post('/generate/problem', data),
  publish:  (data)  => api.post('/generate/publish', data),
  validate: (data)  => api.post('/generate/validate', data),
};

// ─── Contests ─────────────────────────────────────────────────────────────────
export const contestsAPI = {
  getAll:        ()         => api.get('/contests'),
  getOne:        (id)       => api.get(`/contests/${id}`),
  register:      (id)       => api.post(`/contests/${id}/register`),
  startVirtual:  (id)       => api.post(`/contests/${id}/virtual`),
  submit:        (id, data) => api.post(`/contests/${id}/submit`, data),
  mySubmissions: (id)       => api.get(`/contests/${id}/my-submissions`),
  create:        (data)     => api.post('/contests', data),
  endContest:    (id)       => api.post(`/contests/${id}/end`),
};

// ─── Learning / Phase 7 ───────────────────────────────────────────────────────
export const learningAPI = {
  getLearningPath:    ()      => api.get('/learning/path'),
  getDrillProblems:   (params)=> api.get('/learning/drill', { params }),
  getRecommendations: ()      => api.get('/learning/recommendations'),
  checkPlagiarism:    (data)  => api.post('/learning/plagiarism', data),
  // study-plan uses raw fetch for streaming
};

export const aiExtAPI = {
  predictTLE:  (data) => api.post('/ai/tle-predict', data),
  convertCode: (data) => api.post('/ai/convert', data),
};
