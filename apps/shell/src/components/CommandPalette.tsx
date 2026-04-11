import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import type { RootState } from '@support/store';
import { clsx } from 'clsx';

interface CommandItem {
  id: string;
  label: string;
  description?: string;
  icon: React.ReactNode;
  action: () => void;
  kbd?: string;
}

interface Props {
  onClose: () => void;
}

export function CommandPalette({ onClose }: Props) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const role = useSelector((s: RootState) => s.auth.user?.role ?? '');

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const nav = useCallback(
    (path: string) => {
      navigate(path);
      onClose();
    },
    [navigate, onClose],
  );

  const allCommands: CommandItem[] = [
    { id: 'dashboard', label: 'Dashboard', description: 'Go to dashboard overview', icon: <span>📊</span>, action: () => nav('/dashboard'), kbd: 'G D' },
    { id: 'tickets', label: 'Tickets', description: 'View all support tickets', icon: <span>🎫</span>, action: () => nav('/tickets'), kbd: 'G T' },
    { id: 'new-ticket', label: 'New ticket', description: 'Create a support ticket', icon: <span>➕</span>, action: () => nav('/tickets/new') },
    { id: 'notifications', label: 'Notifications', description: 'View your notifications', icon: <span>🔔</span>, action: () => nav('/notifications') },
    ...(['supervisor', 'admin', 'super_admin'].includes(role)
      ? [{ id: 'analytics', label: 'Analytics', description: 'View performance reports', icon: <span>📈</span>, action: () => nav('/analytics') }]
      : []),
    ...(['admin', 'super_admin'].includes(role)
      ? [
          { id: 'admin-users', label: 'Manage Users', description: 'Add, remove or update users', icon: <span>👥</span>, action: () => nav('/admin/users') },
          { id: 'admin-teams', label: 'Manage Teams', description: 'Create and manage support teams', icon: <span>🏢</span>, action: () => nav('/admin/teams') },
          { id: 'admin-sla', label: 'SLA Policies', description: 'Configure SLA rules', icon: <span>⏱️</span>, action: () => nav('/admin/sla') },
          { id: 'admin-settings', label: 'Workspace Settings', description: 'Configure your workspace', icon: <span>⚙️</span>, action: () => nav('/admin/settings') },
        ]
      : []),
  ];

  const filtered = allCommands.filter(
    (c) =>
      !query ||
      c.label.toLowerCase().includes(query.toLowerCase()) ||
      (c.description ?? '').toLowerCase().includes(query.toLowerCase()),
  );

  useEffect(() => setSelected(0), [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSelected((s) => Math.min(s + 1, filtered.length - 1)); }
    if (e.key === 'ArrowUp')   { e.preventDefault(); setSelected((s) => Math.max(s - 1, 0)); }
    if (e.key === 'Enter' && filtered[selected]) { filtered[selected].action(); }
    if (e.key === 'Escape') onClose();
  };

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-50 bg-black/60 command-backdrop" onClick={onClose} />

      {/* Palette */}
      <div className="fixed inset-x-0 top-[20vh] z-50 mx-auto max-w-xl px-4">
        <div className="glass rounded-2xl shadow-2xl shadow-black/60 border border-neutral-700/60 overflow-hidden">
          {/* Search input */}
          <div className="flex items-center gap-3 px-4 py-3 border-b border-neutral-800/60">
            <svg className="w-4 h-4 text-neutral-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 15.803 7.5 7.5 0 0 0 15.803 15.803Z" />
            </svg>
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Search commands…"
              className="flex-1 bg-transparent text-sm text-neutral-100 placeholder-neutral-600 focus:outline-none"
            />
            <kbd className="hidden sm:flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-neutral-700/60 text-[10px] text-neutral-400">Esc</kbd>
          </div>

          {/* Results */}
          <div className="max-h-72 overflow-y-auto py-2">
            {filtered.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-neutral-500">No commands found</div>
            ) : (
              filtered.map((cmd, i) => (
                <button
                  key={cmd.id}
                  onClick={cmd.action}
                  onMouseEnter={() => setSelected(i)}
                  className={clsx(
                    'w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors',
                    i === selected ? 'bg-primary-500/15 text-neutral-100' : 'text-neutral-400 hover:bg-neutral-800/50',
                  )}
                >
                  <span className="text-base w-5 flex-shrink-0 flex items-center">{cmd.icon}</span>
                  <div className="flex-1 min-w-0">
                    <p className={clsx('text-sm font-medium', i === selected ? 'text-neutral-100' : 'text-neutral-300')}>{cmd.label}</p>
                    {cmd.description && <p className="text-xs text-neutral-500 truncate">{cmd.description}</p>}
                  </div>
                  {cmd.kbd && (
                    <kbd className="hidden sm:inline-flex gap-0.5 text-[10px] text-neutral-600">{cmd.kbd}</kbd>
                  )}
                </button>
              ))
            )}
          </div>

          <div className="px-4 py-2 border-t border-neutral-800/60 flex items-center gap-4 text-[10px] text-neutral-600">
            <span>↑↓ navigate</span><span>↵ select</span><span>Esc close</span>
          </div>
        </div>
      </div>
    </>
  );
}
