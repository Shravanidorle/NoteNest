import { Link } from 'react-router-dom';
import {
  Archive,
  ArchiveRestore,
  Clock,
  Pencil,
  Pin,
  RotateCcw,
  Star,
  Trash2,
} from 'lucide-react';
import { CATEGORY_META } from '../constants/categories';
import { formatRelativeDate } from '../utils/dateFormat';

export default function NoteCard({
  note,
  variant = 'default', // 'default' | 'archive' | 'trash'
  busyId = null,
  onTogglePin,
  onToggleFavorite,
  onArchive,
  onRestoreArchive,
  onMoveToTrash,
  onRestoreTrash,
  onPermanentDelete,
  onTagClick,
}) {
  const categoryMeta = CATEGORY_META[note.category] || CATEGORY_META.Uncategorized;
  const isBusy = busyId === note._id;

  return (
    <article className={`note-card ${note.isPinned && variant === 'default' ? 'is-pinned' : ''}`}>
      <div className="note-card-top">
        <span
          className="category-badge"
          style={{ backgroundColor: categoryMeta.bg, color: categoryMeta.text }}
        >
          <span
            className="category-dot"
            style={{ backgroundColor: categoryMeta.dot }}
            aria-hidden="true"
          />
          {note.category}
        </span>

        {variant === 'default' && (
          <div className="note-card-actions">
            <button
              type="button"
              className={`icon-btn ${note.isPinned ? 'pinned' : ''}`}
              onClick={() => onTogglePin(note)}
              disabled={isBusy}
              title={note.isPinned ? 'Unpin note' : 'Pin note'}
              aria-label={note.isPinned ? 'Unpin note' : 'Pin note'}
            >
              <Pin size={15} />
            </button>
            <button
              type="button"
              className={`icon-btn ${note.isFavorite ? 'favorited' : ''}`}
              onClick={() => onToggleFavorite(note)}
              disabled={isBusy}
              title={note.isFavorite ? 'Remove from favourites' : 'Add to favourites'}
              aria-label={note.isFavorite ? 'Remove from favourites' : 'Add to favourites'}
            >
              <Star size={15} fill={note.isFavorite ? 'currentColor' : 'none'} />
            </button>
            <Link
              to={`/notes/${note._id}/edit`}
              className="icon-btn"
              title="Edit note"
              aria-label="Edit note"
            >
              <Pencil size={14} />
            </Link>
            <button
              type="button"
              className="icon-btn"
              onClick={() => onArchive(note)}
              disabled={isBusy}
              title="Archive note"
              aria-label="Archive note"
            >
              <Archive size={15} />
            </button>
            <button
              type="button"
              className="icon-btn danger"
              onClick={() => onMoveToTrash(note)}
              disabled={isBusy}
              title="Move to trash"
              aria-label="Move to trash"
            >
              <Trash2 size={15} />
            </button>
          </div>
        )}

        {variant === 'archive' && (
          <div className="note-card-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={() => onRestoreArchive(note)}
              disabled={isBusy}
              title="Restore to All Notes"
              aria-label="Restore to All Notes"
            >
              <ArchiveRestore size={15} />
            </button>
            <button
              type="button"
              className="icon-btn danger"
              onClick={() => onMoveToTrash(note)}
              disabled={isBusy}
              title="Move to trash"
              aria-label="Move to trash"
            >
              <Trash2 size={15} />
            </button>
          </div>
        )}
      </div>

      {variant === 'trash' ? (
        <h3 className="note-card-title">{note.title}</h3>
      ) : (
        <Link to={`/notes/${note._id}`} className="note-card-title">
          {note.title}
        </Link>
      )}

      <p className="note-card-excerpt">
        {note.content?.trim() ? note.content : 'No additional content.'}
      </p>

      {note.tags?.length > 0 && (
        <div className="tag-list">
          {note.tags.slice(0, 4).map((tag) =>
            onTagClick ? (
              <button
                key={tag}
                type="button"
                className="tag-pill"
                onClick={() => onTagClick(tag)}
              >
                #{tag}
              </button>
            ) : (
              <span key={tag} className="tag-pill">
                #{tag}
              </span>
            )
          )}
          {note.tags.length > 4 && (
            <span className="tag-pill">+{note.tags.length - 4}</span>
          )}
        </div>
      )}

      {variant === 'trash' ? (
        <div className="trash-card-footer">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onRestoreTrash(note)}
            disabled={isBusy}
            style={{ flex: 1 }}
          >
            <RotateCcw size={14} />
            Restore
          </button>
          <button
            type="button"
            className="btn btn-danger-outline btn-sm"
            onClick={() => onPermanentDelete(note)}
            disabled={isBusy}
            style={{ flex: 1 }}
          >
            <Trash2 size={14} />
            Delete Forever
          </button>
        </div>
      ) : (
        <div className="note-card-footer">
          <span className="note-date">
            <Clock size={12} aria-hidden="true" />
            Updated {formatRelativeDate(note.updatedAt)}
          </span>
          {note.isPinned && variant === 'default' && (
            <span className="pinned-pill">
              <Pin size={11} aria-hidden="true" />
              Pinned
            </span>
          )}
        </div>
      )}
    </article>
  );
}
