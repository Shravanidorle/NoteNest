import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Archive as ArchiveIcon, RefreshCw } from 'lucide-react';
import { DEFAULT_PAGE_LIMIT } from '../constants/categories';
import { useNotes } from '../context/useNotes';
import { noteService } from '../services/noteService';
import { getApiErrorMessage } from '../services/api';
import NoteCard from '../components/NoteCard';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import Loading from '../components/Loading';

export default function Archive() {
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
          isArchived: true,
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
        setError(getApiErrorMessage(err, 'Failed to load archived notes.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [page, reloadKey]);

  const runAction = async (noteId, actionFn, fallbackMessage, type = 'success') => {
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
          <h1 className="page-title">Archive</h1>
          <p className="page-subtitle">
            {meta.total} {meta.total === 1 ? 'archived note' : 'archived notes'} stored out of your active list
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
        <Loading message="Loading archived notes..." />
      ) : meta.total === 0 ? (
        <EmptyState
          icon={ArchiveIcon}
          title="Archive is empty"
          description="Notes you archive are safely kept here without cluttering your All Notes page."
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
                variant="archive"
                busyId={busyId}
                onRestoreArchive={(n) =>
                  runAction(n._id, noteService.restoreFromArchive, 'Note restored to All Notes.')
                }
                onMoveToTrash={(n) =>
                  runAction(n._id, noteService.softDeleteNote, 'Note moved to Trash.', 'info')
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
