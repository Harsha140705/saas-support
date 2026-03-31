import { NavLink, Outlet } from 'react-router-dom';
import { clsx } from 'clsx';

const NAV = [
  { to: 'users',    icon: '👥', label: 'Users' },
  { to: 'teams',    icon: '🏢', label: 'Teams' },
  { to: 'sla',      icon: '⏱️',  label: 'SLA Policies' },
  { to: 'webhooks', icon: '🔗', label: 'Webhooks' },
  { to: 'audit',    icon: '📋', label: 'Audit Log' },
  { to: 'settings', icon: '⚙️',  label: 'Settings' },
];

export default function AdminLayout() {
  return (
    <div className="flex h-full">
      {/* Sidebar */}
      <div className="w-52 flex-shrink-0 border-r border-neutral-800/60 bg-neutral-900/30 flex flex-col py-4 px-2">
        <div className="px-3 mb-4">
          <h2 className="text-xs font-bold uppercase tracking-widest text-neutral-500">Admin Panel</h2>
        </div>
        <nav className="flex-1 space-y-0.5">
          {NAV.map(({ to, icon, label }) => (
            <NavLink key={to} to={to}
              className={({ isActive }) => clsx('admin-nav-item', isActive ? 'admin-nav-item-active' : 'admin-nav-item-inactive')}>
              <span>{icon}</span>
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="px-3 pt-3 border-t border-neutral-800/40">
          <p className="text-[10px] text-neutral-700 font-medium">ADMIN CONSOLE v1.0</p>
        </div>
      </div>

      {/* Page content */}
      <div className="flex-1 overflow-hidden flex flex-col">
        <Outlet />
      </div>
    </div>
  );
}
