import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Calendar,
  Clock,
  Pencil,
  Pin,
  RotateCcw,
  Star,
  Trash2,
} from 'lucide-react';
import { CATEGORY_META } from '../constants/categories';
import { useNotes } from '../context/useNotes';
import { noteService } from '../services/noteService';
import { getApiErrorMessage } from '../services/api';
import { formatFullDate } from '../utils/dateFormat';
import EmptyState from '../components/EmptyState';
import Loading from '../components/Loading';

export default function NoteDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { notify, refreshStats } = useNotes();

  const [note, setNote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const fetched = await noteService.getNoteById(id);
        if (!active) return;
        setNote(fetched);
        setError('');
      } catch (err) {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Note could not be loaded.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return <Loading message="Loading note..." />;
  }

  if (error || !note) {
    return (
      <div className="editor-shell">
        <EmptyState
          title="Note not found"
          description={error || 'This note does not exist or may have been permanently deleted.'}
          action={
            <Link to="/notes" className="btn btn-primary btn-sm">
              Back to All Notes
            </Link>
          }
        />
      </div>
    );
  }

  const meta = CATEGORY_META[note.category] || CATEGORY_META.Uncategorized;

  const runAction = async (actionFn, fallbackMessage, type = 'info', redirectTo = null) => {
    setIsBusy(true);
    try {
      const res = await actionFn(note._id);
      if (res?.data) setNote(res.data);
      notify(res?.message || fallbackMessage, type);
      refreshStats();
      if (redirectTo) navigate(redirectTo);
    } catch (err) {
      notify(getApiErrorMessage(err), 'error');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="editor-shell">
      <Link
        to={note.isTrashed ? '/trash' : note.isArchived ? '/archive' : '/notes'}
        className="back-link"
      >
        <ArrowLeft size={16} />
        Back to {note.isTrashed ? 'Trash' : note.isArchived ? 'Archive' : 'All Notes'}
      </Link>

      <article className="detail-card">
        <div className="detail-header">
          <div style={{ flex: 1, minWidth: 240 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span
                className="category-badge"
                style={{ backgroundColor: meta.bg, color: meta.text }}
              >
                <span
                  className="category-dot"
                  style={{ backgroundColor: meta.dot }}
                  aria-hidden="true"
                />
                {note.category}
              </span>
              {note.isPinned && (
                <span className="pinned-pill">
                  <Pin size={12} aria-hidden="true" /> Pinned
                </span>
              )}
              {note.isArchived && <span className="tag-pill">Archived</span>}
              {note.isTrashed && <span className="tag-pill">In Trash</span>}
            </div>
            <h1 className="detail-title">{note.title}</h1>
            <div className="detail-meta">
              <span className="note-date">
                <Calendar size={13} aria-hidden="true" />
                Created {formatFullDate(note.createdAt)}
              </span>
              <span className="note-date">
                <Clock size={13} aria-hidden="true" />
                Updated {formatFullDate(note.updatedAt)}
              </span>
            </div>
          </div>

          <div className="page-header-actions" style={{ flexWrap: 'wrap' }}>
            {note.isTrashed ? (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() =>
                  runAction(
                    noteService.restoreFromTrash,
                    'Note restored from Trash.',
                    'success',
                    `/notes/${note._id}`
                  )
                }
                disabled={isBusy}
              >
                <RotateCcw size={14} /> Restore from Trash
              </button>
            ) : (
              <>
                {!note.isArchived && (
                  <button
                    type="button"
                    className={`icon-btn ${note.isPinned ? 'pinned' : ''}`}
                    onClick={() => runAction(noteService.togglePin, 'Pin status updated.')}
                    disabled={isBusy}
                    title={note.isPinned ? 'Unpin note' : 'Pin note'}
                    aria-label={note.isPinned ? 'Unpin note' : 'Pin note'}
                  >
                    <Pin size={16} />
                  </button>
                )}
                <button
                  type="button"
                  className={`icon-btn ${note.isFavorite ? 'favorited' : ''}`}
                  onClick={() => runAction(noteService.toggleFavorite, 'Favourite status updated.')}
                  disabled={isBusy}
                  title={note.isFavorite ? 'Remove from favourites' : 'Add to favourites'}
                  aria-label={note.isFavorite ? 'Remove from favourites' : 'Add to favourites'}
                >
                  <Star size={16} fill={note.isFavorite ? 'currentColor' : 'none'} />
                </button>
                <Link to={`/notes/${note._id}/edit`} className="btn btn-secondary btn-sm">
                  <Pencil size={14} /> Edit
                </Link>
                {note.isArchived ? (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      runAction(noteService.restoreFromArchive, 'Note restored to All Notes.', 'success')
                    }
                    disabled={isBusy}
                  >
                    <ArchiveRestore size={14} /> Restore
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      runAction(noteService.archiveNote, 'Note moved to Archive.', 'success')
                    }
                    disabled={isBusy}
                  >
                    <Archive size={14} /> Archive
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-danger-outline btn-sm"
                  onClick={() =>
                    runAction(noteService.softDeleteNote, 'Note moved to Trash.', 'info', '/notes')
                  }
                  disabled={isBusy}
                >
                  <Trash2 size={14} /> Trash
                </button>
              </>
            )}
          </div>
        </div>

        <div className={`detail-content ${!note.content?.trim() ? 'empty' : ''}`}>
          {note.content?.trim() ? note.content : 'This note has no content yet.'}
        </div>

        {note.tags?.length > 0 && (
          <div
            className="tag-list"
            style={{ paddingTop: 14, borderTop: '1px solid var(--border-subtle)' }}
          >
            {note.tags.map((tag) => (
              <Link
                key={tag}
                to={`/notes?tag=${encodeURIComponent(tag)}`}
                className="tag-pill"
              >
                #{tag}
              </Link>
            ))}
          </div>
        )}
      </article>
    </div>
  );
}
