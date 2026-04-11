import { NavLink, Outlet } from 'react-router-dom';
import { clsx } from 'clsx';
import {
  LayoutDashboard, Users, Building2, Layers, Timer,
  Webhook, ClipboardList, Settings, ChevronRight,
} from 'lucide-react';

const NAV = [
  { to: 'dashboard', icon: LayoutDashboard,   label: 'Dashboard' },
  { to: 'users',     icon: Users,             label: 'Users' },
  { to: 'teams',     icon: Building2,         label: 'Teams' },
  { to: 'blocks',    icon: Layers,            label: 'Blocks' },
  { to: 'sla',       icon: Timer,             label: 'SLA Policies' },
  { to: 'webhooks',  icon: Webhook,           label: 'Webhooks' },
  { to: 'audit',     icon: ClipboardList,     label: 'Audit Log' },
  { to: 'settings',  icon: Settings,          label: 'Settings' },
];

export default function AdminLayout() {
  return (
    <div className="flex h-full bg-slate-50">
      {/* Sidebar */}
      <aside className="w-56 flex-shrink-0 border-r border-slate-200 bg-white flex flex-col shadow-sm">
        {/* Sidebar header */}
        <div className="px-4 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-sm">
              <Settings className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800">Admin Console</p>
              <p className="text-[10px] text-slate-400">v1.0</p>
            </div>
          </div>
        </div>

        {/* Nav links */}
        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
          {NAV.map(({ to, icon: Icon, label }) => (
            <NavLink key={to} to={to}
              className={({ isActive }) =>
                clsx('admin-nav-item group', isActive ? 'admin-nav-item-active' : 'admin-nav-item-inactive')
              }>
              {({ isActive }) => (
                <>
                  <Icon className={clsx('w-4 h-4 flex-shrink-0 transition-colors', isActive ? 'text-primary-600' : 'text-slate-400 group-hover:text-slate-600')} />
                  <span className="flex-1">{label}</span>
                  {isActive && <ChevronRight className="w-3.5 h-3.5 text-primary-400 opacity-70" />}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-slate-100">
          <p className="text-[10px] text-slate-400 font-medium">ADMIN CONSOLE v1.0</p>
        </div>
      </aside>

      {/* Page content */}
      <div className="flex-1 overflow-hidden flex flex-col min-w-0">
        <Outlet />
      </div>
    </div>
  );
}
