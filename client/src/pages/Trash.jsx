import { useEffect, useState } from 'react';
import { AlertCircle, RefreshCw, Trash2 } from 'lucide-react';
import { DEFAULT_PAGE_LIMIT } from '../constants/categories';
import { useNotes } from '../context/useNotes';
import { noteService } from '../services/noteService';
import { getApiErrorMessage } from '../services/api';
import NoteCard from '../components/NoteCard';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';
import Loading from '../components/Loading';

export default function Trash() {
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
  const [noteToDelete, setNoteToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await noteService.getNotes({
          isTrashed: true,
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
        setError(getApiErrorMessage(err, 'Failed to load trashed notes.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [page, reloadKey]);

  const handleRestore = async (note) => {
    setBusyId(note._id);
    try {
      const res = await noteService.restoreFromTrash(note._id);
      notify(res.message || 'Note restored from Trash.');
      setReloadKey((k) => k + 1);
      refreshStats();
    } catch (err) {
      notify(getApiErrorMessage(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!noteToDelete) return;
    setIsDeleting(true);
    try {
      const res = await noteService.permanentDeleteNote(noteToDelete._id);
      notify(res.message || 'Note permanently deleted.');
      setNoteToDelete(null);
      setReloadKey((k) => k + 1);
      refreshStats();
    } catch (err) {
      notify(getApiErrorMessage(err), 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">Trash</h1>
          <p className="page-subtitle">
            {meta.total} {meta.total === 1 ? 'note' : 'notes'} in trash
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

      {!loading && meta.total > 0 && (
        <div className="trash-notice" role="note">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} aria-hidden="true" />
          <span>
            Deleted notes are kept safely here using soft deletion. You can restore a note back to All Notes or permanently delete it. Permanent deletion cannot be undone.
          </span>
        </div>
      )}

      {loading ? (
        <Loading message="Loading trashed notes..." />
      ) : meta.total === 0 ? (
        <EmptyState
          icon={Trash2}
          title="Trash is empty"
          description="Notes you delete will appear here before they are permanently removed."
        />
      ) : (
        <>
          <div className="notes-grid">
            {notes.map((note) => (
              <NoteCard
                key={note._id}
                note={note}
                variant="trash"
                busyId={busyId}
                onRestoreTrash={handleRestore}
                onPermanentDelete={(n) => setNoteToDelete(n)}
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

      <ConfirmModal
        isOpen={Boolean(noteToDelete)}
        title="Delete note permanently?"
        message={
          noteToDelete
            ? `"${noteToDelete.title}" will be permanently removed from MongoDB. This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Forever"
        isBusy={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!isDeleting) setNoteToDelete(null);
        }}
      />
    </div>
  );
}
