import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import useAuthStore from './store/authStore';
import AppLayout from './components/layout/AppLayout';

import HomePage        from './pages/HomePage';
import ProblemsPage    from './pages/ProblemsPage';
import ProblemPage     from './pages/ProblemPage';
import LoginPage       from './pages/LoginPage';
import RegisterPage    from './pages/RegisterPage';
import ProfilePage     from './pages/ProfilePage';
import AnalyticsPage   from './pages/AnalyticsPage';
import LeaderboardPage from './pages/LeaderboardPage';
import GeneratePage    from './pages/GeneratePage';
import ContestsPage    from './pages/ContestsPage';
import ContestPage     from './pages/ContestPage';
import LearningPage    from './pages/LearningPage';
import NotFoundPage    from './pages/NotFoundPage';

function Protected({ children }) {
  const { token, loading } = useAuthStore();
  if (loading) return null;
  return token ? children : <Navigate to="/login" replace />;
}
function Guest({ children }) {
  const { token } = useAuthStore();
  return token ? <Navigate to="/problems" replace /> : children;
}

export default function App() {
  const hydrate = useAuthStore(s => s.hydrate);
  useEffect(() => { hydrate(); }, []);

  return (
    <BrowserRouter>
      <Toaster position="top-right" toastOptions={{
        style:{ background:'#1c1c28', color:'#f9fafb', border:'1px solid #35354d', borderRadius:'10px', fontSize:'14px' },
        success:{ iconTheme:{ primary:'#22c55e', secondary:'#13131b' } },
        error:  { iconTheme:{ primary:'#ef4444', secondary:'#13131b' } },
      }}/>
      <Routes>
        <Route element={<AppLayout/>}>
          <Route path="/"                  element={<HomePage/>}/>
          <Route path="/problems"          element={<ProblemsPage/>}/>
          <Route path="/problems/:slug"    element={<ProblemPage/>}/>
          <Route path="/contests"          element={<ContestsPage/>}/>
          <Route path="/leaderboard"       element={<LeaderboardPage/>}/>
          <Route path="/generate"          element={<Protected><GeneratePage/></Protected>}/>
          <Route path="/analytics"         element={<Protected><AnalyticsPage/></Protected>}/>
          <Route path="/learning"          element={<Protected><LearningPage/></Protected>}/>
          <Route path="/profile"           element={<Protected><ProfilePage/></Protected>}/>
          <Route path="/profile/:username" element={<ProfilePage/>}/>
        </Route>
        <Route path="/contests/:id" element={<ContestPage/>}/>
        <Route path="/login"    element={<Guest><LoginPage/></Guest>}/>
        <Route path="/register" element={<Guest><RegisterPage/></Guest>}/>
        <Route path="*"         element={<NotFoundPage/>}/>
      </Routes>
    </BrowserRouter>
  );
}
