import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, Pin, Plus, RefreshCw, SearchX, X } from 'lucide-react';
import { CATEGORIES, DEFAULT_PAGE_LIMIT } from '../constants/categories';
import { useNotes } from '../context/useNotes';
import { noteService } from '../services/noteService';
import { getApiErrorMessage } from '../services/api';
import SearchBar from '../components/SearchBar';
import NoteCard from '../components/NoteCard';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import Loading from '../components/Loading';

export default function Notes() {
  const { notify, refreshStats } = useNotes();
  const [searchParams, setSearchParams] = useSearchParams();

  const searchQuery = searchParams.get('q') || '';
  const selectedCategory = searchParams.get('category') || '';
  const selectedTag = searchParams.get('tag') || '';
  const page = Math.max(1, Number.parseInt(searchParams.get('page'), 10) || 1);

  const [notes, setNotes] = useState([]);
  const [meta, setMeta] = useState({
    total: 0,
    page: 1,
    limit: DEFAULT_PAGE_LIMIT,
    totalPages: 1,
  });
  const [availableTags, setAvailableTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const updateParams = useCallback(
    (patch) => {
      const next = new URLSearchParams(searchParams);
      Object.entries(patch).forEach(([key, value]) => {
        if (value !== '' && value !== null && value !== undefined) {
          next.set(key, String(value));
        } else {
          next.delete(key);
        }
      });
      setSearchParams(next);
    },
    [searchParams, setSearchParams]
  );

  const handleSearchChange = useCallback(
    (q) => {
      updateParams({ q: q.trim(), page: '' });
    },
    [updateParams]
  );

  const clearAllFilters = () => {
    setSearchParams({});
  };

  // Load notes from the backend whenever query, filters, page, or reloadKey change
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const params = { page, limit: DEFAULT_PAGE_LIMIT };
        if (searchQuery.trim()) params.q = searchQuery.trim();
        if (selectedCategory) params.category = selectedCategory;
        if (selectedTag) params.tag = selectedTag;

        const res = await noteService.getNotes(params);
        if (!active) return;

        // If user deleted the last note on a page > 1, step back cleanly
        if (res.data.length === 0 && page > 1 && res.meta.total > 0) {
          updateParams({ page: Math.max(1, res.meta.totalPages) });
          return;
        }

        setNotes(res.data);
        setMeta(res.meta);
        setError('');
      } catch (err) {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Failed to load notes.'));
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [searchQuery, selectedCategory, selectedTag, page, reloadKey, updateParams]);

  // Load sorted unique tags from the backend for the filter dropdown
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const tags = await noteService.getActiveTags();
        if (active) setAvailableTags(tags);
      } catch {
        // Non-blocking: note list shows main error banner if API is unreachable
      }
    })();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const runAction = async (noteId, actionFn, successMessage, type = 'success') => {
    setBusyId(noteId);
    try {
      const res = await actionFn(noteId);
      notify(res?.message || successMessage, type);
      setReloadKey((k) => k + 1);
      refreshStats();
    } catch (err) {
      notify(getApiErrorMessage(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const pinnedNotes = notes.filter((n) => n.isPinned);
  const otherNotes = notes.filter((n) => !n.isPinned);
  const hasFilters = Boolean(searchQuery.trim() || selectedCategory || selectedTag);

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">
            {selectedCategory ? `${selectedCategory} Notes` : 'All Notes'}
          </h1>
          <p className="page-subtitle">
            {meta.total} {meta.total === 1 ? 'note' : 'notes'}
            {hasFilters ? ' matching your current filters' : ' in your workspace'}
          </p>
        </div>
        <div className="page-header-actions">
          <Link to="/notes/new" className="btn btn-primary">
            <Plus size={16} />
            Create Note
          </Link>
        </div>
      </header>

      <div className="toolbar">
        <SearchBar value={searchQuery} onChange={handleSearchChange} />

        <select
          className="filter-select"
          value={selectedCategory}
          onChange={(e) => updateParams({ category: e.target.value, page: '' })}
          aria-label="Filter by category"
        >
          <option value="">All Categories</option>
          {CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>

        <select
          className="filter-select"
          value={selectedTag}
          onChange={(e) => updateParams({ tag: e.target.value, page: '' })}
          aria-label="Filter by tag"
        >
          <option value="">All Tags</option>
          {availableTags.map((tag) => (
            <option key={tag} value={tag}>
              #{tag}
            </option>
          ))}
        </select>
      </div>

      {hasFilters && (
        <div className="active-filters-bar">
          <span>Active filters:</span>
          {searchQuery.trim() && (
            <span className="filter-chip">
              “{searchQuery.trim()}”
              <button
                type="button"
                onClick={() => updateParams({ q: '', page: '' })}
                aria-label="Remove search filter"
              >
                <X size={12} />
              </button>
            </span>
          )}
          {selectedCategory && (
            <span className="filter-chip">
              {selectedCategory}
              <button
                type="button"
                onClick={() => updateParams({ category: '', page: '' })}
                aria-label="Remove category filter"
              >
                <X size={12} />
              </button>
            </span>
          )}
          {selectedTag && (
            <span className="filter-chip">
              #{selectedTag}
              <button
                type="button"
                onClick={() => updateParams({ tag: '', page: '' })}
                aria-label="Remove tag filter"
              >
                <X size={12} />
              </button>
            </span>
          )}
          <button type="button" className="btn btn-ghost btn-sm" onClick={clearAllFilters}>
            Clear all
          </button>
        </div>
      )}

      {error && (
        <div className="error-banner" role="alert">
          <AlertCircle size={17} style={{ flexShrink: 0 }} aria-hidden="true" />
          <span style={{ flex: 1 }}>{error}</span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setLoading(true);
              setReloadKey((k) => k + 1);
            }}
          >
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      )}

      {loading ? (
        <Loading message="Fetching notes from database..." />
      ) : meta.total === 0 ? (
        hasFilters ? (
          <EmptyState
            icon={SearchX}
            title="No matching notes found"
            description="Try a different keyword or clear your category and tag filters."
            action={
              <button type="button" className="btn btn-secondary btn-sm" onClick={clearAllFilters}>
                Clear filters
              </button>
            }
          />
        ) : (
          <EmptyState
            title="Your workspace is empty"
            description="Create your first note to start organizing ideas, lectures, and tasks."
            action={
              <Link to="/notes/new" className="btn btn-primary btn-sm">
                <Plus size={15} /> Create Note
              </Link>
            }
          />
        )
      ) : (
        <>
          {pinnedNotes.length > 0 && (
            <section className="notes-section">
              <h2 className="section-heading">
                <Pin size={13} aria-hidden="true" />
                Pinned ({pinnedNotes.length})
              </h2>
              <div className="notes-grid">
                {pinnedNotes.map((note) => (
                  <NoteCard
                    key={note._id}
                    note={note}
                    busyId={busyId}
                    onTogglePin={(n) =>
                      runAction(n._id, noteService.togglePin, 'Pin status updated.', 'info')
                    }
                    onToggleFavorite={(n) =>
                      runAction(
                        n._id,
                        noteService.toggleFavorite,
                        'Favourite status updated.',
                        'info'
                      )
                    }
                    onArchive={(n) =>
                      runAction(n._id, noteService.archiveNote, 'Note moved to Archive.')
                    }
                    onMoveToTrash={(n) =>
                      runAction(n._id, noteService.softDeleteNote, 'Note moved to Trash.', 'info')
                    }
                    onTagClick={(tag) => updateParams({ tag, page: '' })}
                  />
                ))}
              </div>
            </section>
          )}

          {otherNotes.length > 0 && (
            <section className="notes-section">
              {pinnedNotes.length > 0 && (
                <h2 className="section-heading">Others ({otherNotes.length})</h2>
              )}
              <div className="notes-grid">
                {otherNotes.map((note) => (
                  <NoteCard
                    key={note._id}
                    note={note}
                    busyId={busyId}
                    onTogglePin={(n) =>
                      runAction(n._id, noteService.togglePin, 'Pin status updated.', 'info')
                    }
                    onToggleFavorite={(n) =>
                      runAction(
                        n._id,
                        noteService.toggleFavorite,
                        'Favourite status updated.',
                        'info'
                      )
                    }
                    onArchive={(n) =>
                      runAction(n._id, noteService.archiveNote, 'Note moved to Archive.')
                    }
                    onMoveToTrash={(n) =>
                      runAction(n._id, noteService.softDeleteNote, 'Note moved to Trash.', 'info')
                    }
                    onTagClick={(tag) => updateParams({ tag, page: '' })}
                  />
                ))}
              </div>
            </section>
          )}

          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            total={meta.total}
            limit={meta.limit}
            onPageChange={(nextPage) => updateParams({ page: nextPage > 1 ? nextPage : '' })}
          />
        </>
      )}
    </div>
  );
}
