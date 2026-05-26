import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { AppLayout } from '../components/layout/AppLayout';

// Auth pages (eagerly loaded — shown before auth)
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import ResetPasswordPage from '../pages/auth/ResetPasswordPage';
import MfaVerifyPage from '../pages/auth/MfaVerifyPage';
import VerifyEmailPage from '../pages/auth/VerifyEmailPage';

// MFE remote loaders
import {
  DashboardMfe,
  TicketsMfe,
  NotifMfe,
  AnalyticsMfe,
  AdminMfe,
  CustomerPortalMfe,
} from '../components/MfeLoader';

export function AppRouter() {
  return (
    <Routes>
      {/* ── Auth routes (public) ────────────────────────────────────────── */}
      <Route path="/auth">
        <Route path="login"          element={<LoginPage />} />
        <Route path="register"       element={<RegisterPage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        <Route path="reset-password" element={<ResetPasswordPage />} />
        <Route path="mfa"            element={<MfaVerifyPage />} />
        <Route path="verify-email"   element={<VerifyEmailPage />} />
      </Route>

      {/* ── App routes (protected) ──────────────────────────────────────── */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        {/* Default → dashboard */}
        <Route index element={<Navigate to="/dashboard" replace />} />

        {/* Dashboard MFE */}
        <Route path="dashboard/*" element={<DashboardMfe />} />

        {/* Tickets MFE */}
        <Route path="tickets/*" element={<TicketsMfe />} />

        {/* Notifications MFE */}
        <Route path="notifications/*" element={<NotifMfe />} />

        {/* Analytics — supervisor+ */}
        <Route
          path="analytics/*"
          element={
            <ProtectedRoute roles={['supervisor', 'admin', 'super_admin']}>
              <AnalyticsMfe />
            </ProtectedRoute>
          }
        />

        {/* Admin — admin+ */}
        <Route
          path="admin/*"
          element={
            <ProtectedRoute roles={['admin', 'super_admin']}>
              <AdminMfe />
            </ProtectedRoute>
          }
        />

        {/* Customer Portal — accessible to customer roles */}
        <Route
          path="portal/*"
          element={
            <ProtectedRoute roles={['customer']}>
              <CustomerPortalMfe />
            </ProtectedRoute>
          }
        />
      </Route>

      {/* ── Catch-all ───────────────────────────────────────────────────── */}
      <Route
        path="*"
        element={
          <div className="min-h-screen flex flex-col items-center justify-center bg-neutral-950 gap-6">
            <div className="text-center space-y-3">
              <p className="text-8xl font-black text-neutral-800">404</p>
              <h1 className="text-2xl font-bold text-neutral-200">Page not found</h1>
              <p className="text-sm text-neutral-500">The page you're looking for doesn't exist.</p>
            </div>
            <a href="/dashboard" className="px-4 py-2 rounded-xl bg-primary-500 text-white text-sm font-medium hover:bg-primary-400 transition-colors">
              Go to Dashboard
            </a>
          </div>
        }
      />
    </Routes>
  );
}
