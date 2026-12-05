import { lazy, Suspense, type ReactElement } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { LoginPage } from './features/auth/LoginPage';
import { RegisterPage } from './features/auth/RegisterPage';
import { selectIsLoggedIn, useAppSelector } from './store/hooks';

// Signed-in screens are split out: the login page loads without the game and the score modals.
const LauncherPage = lazy(() => import('./features/launcher/LauncherPage').then((m) => ({ default: m.LauncherPage })));
const GamePage = lazy(() => import('./features/game/GamePage').then((m) => ({ default: m.GamePage })));

const PrivateRoute = ({ children }: { children: ReactElement }) =>
  useAppSelector(selectIsLoggedIn) ? children : <Navigate to="/login" replace />;

const PublicRoute = ({ children }: { children: ReactElement }) =>
  useAppSelector(selectIsLoggedIn) ? <Navigate to="/launcher" replace /> : children;

export const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<PublicRoute><Navigate to="/register" replace /></PublicRoute>} />
    <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
    <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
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
