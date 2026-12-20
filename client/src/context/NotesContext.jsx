import { useCallback, useEffect, useState } from 'react';
import { CATEGORIES } from '../constants/categories';
import { noteService } from '../services/noteService';
import { NotesContext } from './useNotes';

const EMPTY_COUNTS = {
  active: 0,
  pinned: 0,
  favorites: 0,
  archived: 0,
  trashed: 0,
};

const EMPTY_CATEGORY_COUNTS = Object.fromEntries(CATEGORIES.map((c) => [c, 0]));

/**
 * Shared app context providing live dashboard/sidebar statistics
 * (from GET /api/dashboard/stats) and global toast notifications.
 */
export function NotesProvider({ children }) {
  const [counts, setCounts] = useState(EMPTY_COUNTS);
  const [categoryCounts, setCategoryCounts] = useState(EMPTY_CATEGORY_COUNTS);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsVersion, setStatsVersion] = useState(0);
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const refreshStats = useCallback(async () => {
    try {
      const data = await noteService.getDashboardStats();
      setCounts(data.counts || EMPTY_COUNTS);
      setCategoryCounts({
        ...EMPTY_CATEGORY_COUNTS,
        ...(data.byCategory || {}),
      });
      setStatsVersion((v) => v + 1);
    } catch {
      // Keep last known counts silently; active pages display their own error banners
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await noteService.getDashboardStats();
        if (!active) return;
        setCounts(data.counts || EMPTY_COUNTS);
        setCategoryCounts({
          ...EMPTY_CATEGORY_COUNTS,
          ...(data.byCategory || {}),
        });
      } catch {
        // Keep empty/last known counts silently; active pages display their own error banners
      } finally {
        if (active) setStatsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const value = {
    counts,
    categoryCounts,
    statsLoading,
    statsVersion,
    refreshStats,
    toasts,
    notify,
    dismissToast,
  };

  return <NotesContext.Provider value={value}>{children}</NotesContext.Provider>;
}
