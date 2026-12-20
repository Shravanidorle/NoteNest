import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Archive,
  ArrowRight,
  FileText,
  Pin,
  Plus,
  RefreshCw,
  Star,
} from 'lucide-react';
import { CATEGORIES, CATEGORY_META } from '../constants/categories';
import { useNotes } from '../context/useNotes';
import { noteService } from '../services/noteService';
import { getApiErrorMessage } from '../services/api';
import { formatRelativeDate } from '../utils/dateFormat';
import EmptyState from '../components/EmptyState';
import Loading from '../components/Loading';

export default function Dashboard() {
  const { refreshStats } = useNotes();
  const [stats, setStats] = useState({
    counts: { active: 0, pinned: 0, favorites: 0, archived: 0, trashed: 0 },
    byCategory: Object.fromEntries(CATEGORIES.map((c) => [c, 0])),
  });
  const [recentNotes, setRecentNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsData, recentData] = await Promise.all([
        noteService.getDashboardStats(),
        noteService.getRecentNotes(5),
      ]);
      setStats({
        counts: statsData.counts,
        byCategory: statsData.byCategory,
      });
      setRecentNotes(recentData);
      // Keep sidebar counts aligned with latest server response
      refreshStats();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, [refreshStats]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [statsData, recentData] = await Promise.all([
          noteService.getDashboardStats(),
          noteService.getRecentNotes(5),
        ]);
        if (!active) return;
        setStats({
          counts: statsData.counts,
          byCategory: statsData.byCategory,
        });
        setRecentNotes(recentData);
      } catch (err) {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Failed to load dashboard data.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const statCards = [
    {
      label: 'Active Notes',
      value: stats.counts.active,
      hint: 'Organized & ready',
      icon: FileText,
      iconBg: 'var(--primary-soft)',
      iconColor: 'var(--primary)',
      to: '/notes',
    },
    {
      label: 'Pinned',
      value: stats.counts.pinned,
      hint: 'Kept at the top',
      icon: Pin,
      iconBg: 'var(--sky-soft)',
      iconColor: 'var(--sky)',
      to: '/notes',
    },
    {
      label: 'Favourites',
      value: stats.counts.favorites,
      hint: 'Starred for quick access',
      icon: Star,
      iconBg: 'var(--amber-soft)',
      iconColor: 'var(--amber)',
      to: '/favorites',
    },
    {
      label: 'Archived',
      value: stats.counts.archived,
      hint: 'Stored out of sight',
      icon: Archive,
      iconBg: 'var(--emerald-soft)',
      iconColor: 'var(--emerald)',
      to: '/archive',
    },
  ];

  const maxCategoryCount = Math.max(1, ...Object.values(stats.byCategory));

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">Welcome back to NoteNest</h1>
          <p className="page-subtitle">
            Here is a live overview of your personal notes workspace.
          </p>
        </div>
        <div className="page-header-actions">
          <Link to="/notes/new" className="btn btn-primary">
            <Plus size={16} />
            Create Note
          </Link>
        </div>
      </header>

      {error && (
        <div className="error-banner" role="alert">
          <AlertCircle size={17} style={{ flexShrink: 0 }} aria-hidden="true" />
          <span style={{ flex: 1 }}>{error}</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadDashboard}>
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      )}

      {loading ? (
        <Loading message="Loading dashboard overview..." />
      ) : (
        <>
          <section className="stats-grid" aria-label="Note statistics">
            {statCards.map(({ label, value, hint, icon: Icon, iconBg, iconColor, to }) => (
              <Link key={label} to={to} className="stat-card">
                <div>
                  <div className="stat-label">{label}</div>
                  <div className="stat-value">{value}</div>
                  <div className="stat-hint">{hint}</div>
                </div>
                <div
                  className="stat-icon"
                  style={{ backgroundColor: iconBg, color: iconColor }}
                  aria-hidden="true"
                >
                  <Icon size={19} />
                </div>
              </Link>
            ))}
          </section>

          <section className="dashboard-columns">
            <div className="panel-card">
              <div className="panel-header">
                <h2 className="panel-title">Recently Updated</h2>
                <Link to="/notes" className="panel-link">
                  View all <ArrowRight size={14} />
                </Link>
              </div>

              {recentNotes.length === 0 ? (
                <EmptyState
                  title="No active notes yet"
                  description="Create your first note to see your recent activity right here."
                  action={
                    <Link to="/notes/new" className="btn btn-primary btn-sm">
                      <Plus size={15} /> Create Note
                    </Link>
                  }
                />
              ) : (
                <div className="recent-list">
                  {recentNotes.map((note) => {
                    const meta = CATEGORY_META[note.category] || CATEGORY_META.Uncategorized;
                    return (
                      <Link key={note._id} to={`/notes/${note._id}`} className="recent-item">
                        <div className="recent-item-main">
                          <div className="recent-item-title-row">
                            {note.isPinned && (
                              <Pin size={13} color="var(--primary)" aria-label="Pinned" />
                            )}
                            <span className="recent-item-title">{note.title}</span>
                          </div>
                          <p className="recent-item-excerpt">
                            {note.content?.trim() || 'No additional content.'}
                          </p>
                        </div>
                        <div className="recent-item-meta">
                          <span
                            className="category-badge"
                            style={{ backgroundColor: meta.bg, color: meta.text }}
                          >
                            {note.category}
                          </span>
                          <span className="note-date">
                            {formatRelativeDate(note.updatedAt)}
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="panel-card">
              <div className="panel-header">
                <h2 className="panel-title">By Category</h2>
                <span className="note-date">{stats.counts.active} active</span>
              </div>

              <div className="category-bars">
                {CATEGORIES.map((category) => {
                  const count = stats.byCategory[category] || 0;
                  const meta = CATEGORY_META[category];
                  const widthPercent =
                    stats.counts.active === 0 ? 0 : Math.round((count / maxCategoryCount) * 100);

                  return (
                    <Link
                      key={category}
                      to={`/notes?category=${encodeURIComponent(category)}`}
                      className="category-bar-row"
                    >
                      <div className="category-bar-top">
                        <span className="category-bar-name">
                          <span
                            className="category-dot"
                            style={{ backgroundColor: meta.dot }}
                            aria-hidden="true"
                          />
                          {category}
                        </span>
                        <span className="category-bar-count">{count}</span>
                      </div>
                      <div className="category-bar-track">
                        <div
                          className="category-bar-fill"
                          style={{
                            width: `${widthPercent}%`,
                            backgroundColor: meta.dot,
                          }}
                        />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
