import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, RefreshCw, Star } from 'lucide-react';
import { DEFAULT_PAGE_LIMIT } from '../constants/categories';
import { useNotes } from '../context/useNotes';
import { noteService } from '../services/noteService';
import { getApiErrorMessage } from '../services/api';
import NoteCard from '../components/NoteCard';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import Loading from '../components/Loading';

export default function Favorites() {
  const { notify, refreshStats } = useNotes();
  const [notes, setNotes] = useState([]);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({
    total: 0,
    page: 1,
    limit: DEFAULT_PAGE_LIMIT,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await noteService.getNotes({
          isFavorite: true,
          page,
          limit: DEFAULT_PAGE_LIMIT,
        });
        if (!active) return;

        if (res.data.length === 0 && page > 1 && res.meta.total > 0) {
          setPage(Math.max(1, res.meta.totalPages));
          return;
        }

        setNotes(res.data);
        setMeta(res.meta);
        setError('');
      } catch (err) {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Failed to load favourite notes.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [page, reloadKey]);

  const runAction = async (noteId, actionFn, fallbackMessage, type = 'info') => {
    setBusyId(noteId);
    try {
      const res = await actionFn(noteId);
      notify(res?.message || fallbackMessage, type);
      setReloadKey((k) => k + 1);
      refreshStats();
    } catch (err) {
      notify(getApiErrorMessage(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">Favourites</h1>
          <p className="page-subtitle">
            {meta.total} {meta.total === 1 ? 'starred note' : 'starred notes'} for quick access
          </p>
        </div>
      </header>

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
        <Loading message="Loading favourite notes..." />
      ) : meta.total === 0 ? (
        <EmptyState
          icon={Star}
          title="No favourite notes yet"
          description="Click the star icon on any note to save it here for quick access."
          action={
            <Link to="/notes" className="btn btn-secondary btn-sm">
              Browse All Notes
            </Link>
          }
        />
      ) : (
        <>
          <div className="notes-grid">
            {notes.map((note) => (
              <NoteCard
                key={note._id}
                note={note}
                busyId={busyId}
                onTogglePin={(n) => runAction(n._id, noteService.togglePin, 'Pin status updated.')}
                onToggleFavorite={(n) =>
                  runAction(n._id, noteService.toggleFavorite, 'Removed from Favourites.')
                }
                onArchive={(n) =>
                  runAction(n._id, noteService.archiveNote, 'Note moved to Archive.', 'success')
                }
                onMoveToTrash={(n) =>
                  runAction(n._id, noteService.softDeleteNote, 'Note moved to Trash.')
                }
              />
            ))}
          </div>
          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            total={meta.total}
            limit={meta.limit}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
