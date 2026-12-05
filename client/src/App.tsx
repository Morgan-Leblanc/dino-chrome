import { lazy, Suspense, type ReactElement } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { ChoosePseudoPage } from './features/auth/ChoosePseudoPage';
import { LoginPage } from './features/auth/LoginPage';
import { OAuthCallbackPage } from './features/auth/OAuthCallbackPage';
import { RegisterPage } from './features/auth/RegisterPage';
import { selectIsLoggedIn, selectNeedsProfile, useAppSelector } from './store/hooks';

// Signed-in screens are split out: the login page loads without the game and the score modals.
const LauncherPage = lazy(() => import('./features/launcher/LauncherPage').then((m) => ({ default: m.LauncherPage })));
const GamePage = lazy(() => import('./features/game/GamePage').then((m) => ({ default: m.GamePage })));

const useHome = () => (useAppSelector(selectNeedsProfile) ? '/welcome' : '/launcher');

/** Signed-in screens; a player created by Google/Discord chooses a pseudo first. */
const PrivateRoute = ({ children }: { children: ReactElement }) => {
  const loggedIn = useAppSelector(selectIsLoggedIn);
  const needsProfile = useAppSelector(selectNeedsProfile);
  if (!loggedIn) return <Navigate to="/login" replace />;
  return needsProfile ? <Navigate to="/welcome" replace /> : children;
};

const PublicRoute = ({ children }: { children: ReactElement }) => {
  const home = useHome();
  return useAppSelector(selectIsLoggedIn) ? <Navigate to={home} replace /> : children;
};

const PseudoRoute = ({ children }: { children: ReactElement }) => {
  const loggedIn = useAppSelector(selectIsLoggedIn);
  const needsProfile = useAppSelector(selectNeedsProfile);
  if (!loggedIn) return <Navigate to="/login" replace />;
  return needsProfile ? children : <Navigate to="/launcher" replace />;
};

export const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<PublicRoute><Navigate to="/register" replace /></PublicRoute>} />
    <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
    <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
    <Route path="/auth/callback" element={<OAuthCallbackPage />} />
    <Route path="/welcome" element={<PseudoRoute><ChoosePseudoPage /></PseudoRoute>} />
    <Route path="/launcher" element={<PrivateRoute><LauncherPage /></PrivateRoute>} />
    <Route path="/game" element={<PrivateRoute><GamePage /></PrivateRoute>} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

const App = () => (
  <BrowserRouter>
    <Suspense fallback={<div className="forest" aria-busy="true" />}>
      <AppRoutes />
    </Suspense>
  </BrowserRouter>
);

export default App;
