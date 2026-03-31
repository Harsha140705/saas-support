import { useEffect, type ReactNode } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from '@support/store';
import { setTheme, setResolvedTheme } from '@support/store';

interface Props {
  children: ReactNode;
}

export function ThemeProvider({ children }: Props) {
  const dispatch = useDispatch<AppDispatch>();
  const theme = useSelector((s: RootState) => s.ui.theme);

  useEffect(() => {
    const root = document.documentElement;

    function applyTheme(mode: 'light' | 'dark') {
      if (mode === 'dark') {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
      dispatch(setResolvedTheme(mode));
    }

    if (theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      applyTheme(mq.matches ? 'dark' : 'light');
      const handler = (e: MediaQueryListEvent) => applyTheme(e.matches ? 'dark' : 'light');
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    } else {
      applyTheme(theme);
    }
  }, [theme, dispatch]);

  // Restore persisted theme from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('saas-theme') as 'light' | 'dark' | 'system' | null;
    if (saved) {
      dispatch(setTheme(saved));
    }
  }, [dispatch]);

  // Persist theme changes
  useEffect(() => {
    localStorage.setItem('saas-theme', theme);
  }, [theme]);

  return <>{children}</>;
}
