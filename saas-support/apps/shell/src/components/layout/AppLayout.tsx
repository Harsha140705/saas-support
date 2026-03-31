import { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { CommandPalette } from '../CommandPalette';
import { NotificationDrawer } from '../NotificationDrawer';

export function AppLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const location = useLocation();

  // Close palette on navigation
  useEffect(() => setCmdOpen(false), [location.pathname]);

  // Keyboard shortcut ⌘K / Ctrl+K for command palette
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setCmdOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  return (
    <div className="flex h-screen overflow-hidden bg-neutral-950 text-neutral-100">
      {/* Sidebar */}
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed((c) => !c)}
      />

      {/* Main area */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Top header */}
        <Header
          onCmdPalette={() => setCmdOpen(true)}
          onNotifications={() => setNotifOpen(true)}
          sidebarCollapsed={sidebarCollapsed}
        />

        {/* Content — MFE zone */}
        <main id="mfe-zone" className="flex-1 overflow-auto bg-neutral-950">
          <Outlet />
        </main>
      </div>

      {/* Overlays */}
      {cmdOpen && <CommandPalette onClose={() => setCmdOpen(false)} />}
      <NotificationDrawer open={notifOpen} onClose={() => setNotifOpen(false)} />
    </div>
  );
}
