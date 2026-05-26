import { useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import type { AppDispatch, RootState } from '@support/store';
import { setTheme } from '@support/store';

interface HeaderProps {
  onCmdPalette: () => void;
  onNotifications: () => void;
  sidebarCollapsed: boolean;
}

const routeTitles: Record<string, string> = {
  '/dashboard':     'Dashboard',
  '/tickets':       'Tickets',
  '/notifications': 'Notifications',
  '/analytics':     'Analytics',
  '/admin':         'Administration',
  '/portal':        'Customer Portal',
};

function getTitle(pathname: string): string {
  for (const [path, title] of Object.entries(routeTitles)) {
    if (pathname.startsWith(path)) return title;
  }
  return 'SaaS Support';
}

export function Header({ onCmdPalette, onNotifications }: HeaderProps) {
  const location = useLocation();
  const dispatch = useDispatch<AppDispatch>();
  const title = getTitle(location.pathname);
  const unreadCount = useSelector((s: RootState) => s.notifications.unreadCount);
  const theme = useSelector((s: RootState) => s.ui.theme);

  const toggleTheme = () => dispatch(setTheme(theme === 'dark' ? 'light' : 'dark'));

  return (
    <header className="flex items-center gap-3 h-16 px-6 border-b border-neutral-800/60 bg-neutral-900/80 backdrop-blur-md flex-shrink-0">
      {/* Page title */}
      <h2 className="text-base font-semibold text-neutral-100 flex-1 truncate">{title}</h2>

      <div className="flex items-center gap-1">
        {/* Command palette button */}
        <button
          onClick={onCmdPalette}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-800/60 border border-neutral-700/50 text-neutral-400 hover:text-neutral-200 hover:border-neutral-600 transition-all text-xs"
          id="cmd-palette-btn"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 15.803 7.5 7.5 0 0 0 15.803 15.803Z" />
          </svg>
          <span className="hidden sm:inline">Search</span>
          <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1 py-0.5 bg-neutral-700/60 rounded text-[10px]">
            <span>⌘</span><span>K</span>
          </kbd>
        </button>

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-neutral-800 text-neutral-500 hover:text-neutral-300 transition-all"
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? (
            <svg className="w-4.5 h-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z" />
            </svg>
          ) : (
            <svg className="w-4.5 h-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.72 9.72 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 0 0 9.002-5.998Z" />
            </svg>
          )}
        </button>

        {/* Notifications */}
        <button
          onClick={onNotifications}
          className="relative w-9 h-9 flex items-center justify-center rounded-lg hover:bg-neutral-800 text-neutral-500 hover:text-neutral-300 transition-all"
          id="notifications-btn"
          aria-label="Notifications"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0" />
          </svg>
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-primary-500 rounded-full ring-2 ring-neutral-900 badge-pulse" />
          )}
        </button>
      </div>
    </header>
  );
}
