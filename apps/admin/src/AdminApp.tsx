import { Routes, Route, Navigate } from 'react-router-dom';
import AdminLayout from './pages/AdminLayout';
import DashboardPage from './pages/DashboardPage';
import UsersPage from './pages/UsersPage';
import TeamsPage from './pages/TeamsPage';
import BlocksPage from './pages/BlocksPage';
import SLAPoliciesPage from './pages/SLAPoliciesPage';
import WebhooksPage from './pages/WebhooksPage';
import AuditLogPage from './pages/AuditLogPage';
import TenantSettingsPage from './pages/TenantSettingsPage';
import './styles/admin.css';

export default function AdminApp() {
  return (
    <div className="h-full bg-slate-50 text-slate-800">
      <Routes>
        <Route path="/" element={<AdminLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="users"     element={<UsersPage />} />
          <Route path="teams"     element={<TeamsPage />} />
          <Route path="blocks"    element={<BlocksPage />} />
          <Route path="sla"       element={<SLAPoliciesPage />} />
          <Route path="webhooks"  element={<WebhooksPage />} />
          <Route path="audit"     element={<AuditLogPage />} />
          <Route path="settings"  element={<TenantSettingsPage />} />
        </Route>
      </Routes>
    </div>
  );
}
