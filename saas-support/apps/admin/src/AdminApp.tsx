import { Routes, Route, Navigate } from 'react-router-dom';
import AdminLayout from './pages/AdminLayout';
import UsersPage from './pages/UsersPage';
import TeamsPage from './pages/TeamsPage';
import SLAPoliciesPage from './pages/SLAPoliciesPage';
import WebhooksPage from './pages/WebhooksPage';
import AuditLogPage from './pages/AuditLogPage';
import TenantSettingsPage from './pages/TenantSettingsPage';
import './styles/admin.css';

export default function AdminApp() {
  return (
    <div className="h-full bg-neutral-950 text-neutral-100">
      <Routes>
        <Route path="/" element={<AdminLayout />}>
          <Route index element={<Navigate to="users" replace />} />
          <Route path="users"    element={<UsersPage />} />
          <Route path="teams"    element={<TeamsPage />} />
          <Route path="sla"      element={<SLAPoliciesPage />} />
          <Route path="webhooks" element={<WebhooksPage />} />
          <Route path="audit"    element={<AuditLogPage />} />
          <Route path="settings" element={<TenantSettingsPage />} />
        </Route>
      </Routes>
    </div>
  );
}
