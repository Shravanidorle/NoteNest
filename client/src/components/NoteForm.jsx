import { useState } from 'react';
import { AlertCircle, Save, X } from 'lucide-react';
import { CATEGORIES, NOTE_LIMITS } from '../constants/categories';

export default function NoteForm({
  initialValues = {
    title: '',
    content: '',
    category: 'Uncategorized',
    tags: [],
  },
  submitLabel = 'Save Note',
  isSaving = false,
  serverError = '',
  onSubmit,
  onCancel,
}) {
  const [title, setTitle] = useState(initialValues.title || '');
  const [content, setContent] = useState(initialValues.content || '');
  const [category, setCategory] = useState(initialValues.category || 'Uncategorized');
  const [tags, setTags] = useState(initialValues.tags || []);
  const [tagInput, setTagInput] = useState('');
  const [errors, setErrors] = useState({});

  const addTag = (raw) => {
    const cleaned = raw.trim().toLowerCase().replace(/^#+/, '');
    if (!cleaned) return;

    if (cleaned.length > NOTE_LIMITS.TAG_LENGTH_MAX) {
      setErrors((prev) => ({
        ...prev,
        tags: `Each tag must be ${NOTE_LIMITS.TAG_LENGTH_MAX} characters or fewer.`,
      }));
      return;
    }

    if (tags.length >= NOTE_LIMITS.TAGS_MAX) {
      setErrors((prev) => ({
        ...prev,
        tags: `You can add up to ${NOTE_LIMITS.TAGS_MAX} tags per note.`,
      }));
      return;
    }

    if (!tags.includes(cleaned)) {
      setTags((prev) => [...prev, cleaned]);
    }
    setTagInput('');
    setErrors((prev) => ({ ...prev, tags: undefined }));
  };

  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(tagInput);
    } else if (e.key === 'Backspace' && !tagInput && tags.length > 0) {
      setTags((prev) => prev.slice(0, -1));
    }
  };

  const removeTag = (tagToRemove) => {
    setTags((prev) => prev.filter((t) => t !== tagToRemove));
  };

  const validate = () => {
    const nextErrors = {};
    const trimmedTitle = title.trim();

    if (!trimmedTitle) {
      nextErrors.title = 'Title is required.';
    } else if (trimmedTitle.length > NOTE_LIMITS.TITLE_MAX) {
      nextErrors.title = `Title cannot exceed ${NOTE_LIMITS.TITLE_MAX} characters.`;
    }

    if (content.length > NOTE_LIMITS.CONTENT_MAX) {
      nextErrors.content = `Content cannot exceed ${NOTE_LIMITS.CONTENT_MAX.toLocaleString()} characters.`;
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // Include any pending tag the user typed without pressing Enter
    let finalTags = [...tags];
    if (tagInput.trim()) {
      const cleaned = tagInput.trim().toLowerCase().replace(/^#+/, '');
      if (
        cleaned &&
        cleaned.length <= NOTE_LIMITS.TAG_LENGTH_MAX &&
        finalTags.length < NOTE_LIMITS.TAGS_MAX &&
        !finalTags.includes(cleaned)
      ) {
        finalTags.push(cleaned);
      }
    }

    if (!validate()) return;

    onSubmit({
      title: title.trim(),
      content,
      category,
      tags: finalTags,
    });
  };

  return (
    <form className="form-card" onSubmit={handleSubmit} noValidate>
      {serverError && (
        <div className="error-banner" role="alert" style={{ marginBottom: 0 }}>
          <AlertCircle size={17} style={{ flexShrink: 0 }} aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      )}
      <div className="form-group">
        <div className="form-label-row">
          <label htmlFor="note-title" className="form-label">
            Title <span className="required-star">*</span>
          </label>
          <span
            className={`char-counter ${
              title.length > NOTE_LIMITS.TITLE_MAX ? 'limit' : ''
            }`}
          >
            {title.length}/{NOTE_LIMITS.TITLE_MAX}
          </span>
        </div>
        <input
          id="note-title"
          type="text"
          className={`form-input ${errors.title ? 'invalid' : ''}`}
          placeholder="Give your note a clear, memorable title..."
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
          }}
          maxLength={NOTE_LIMITS.TITLE_MAX + 5}
          disabled={isSaving}
          autoFocus
        />
        {errors.title && <span className="form-error">{errors.title}</span>}
      </div>

      <div className="form-row-2">
        <div className="form-group">
          <label htmlFor="note-category" className="form-label">
            Category
          </label>
          <select
            id="note-category"
            className="form-select"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            disabled={isSaving}
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <div className="form-label-row">
            <label htmlFor="note-tags" className="form-label">
              Tags
            </label>
            <span className="char-counter">
              {tags.length}/{NOTE_LIMITS.TAGS_MAX}
            </span>
          </div>
          <div className="tag-input-box">
            {tags.map((tag) => (
              <span key={tag} className="tag-chip-removable">
                #{tag}
                <button
                  type="button"
                  onClick={() => removeTag(tag)}
                  aria-label={`Remove tag ${tag}`}
                  disabled={isSaving}
                >
                  <X size={12} />
                </button>
              </span>
            ))}
            <input
              id="note-tags"
              type="text"
              placeholder={tags.length ? 'Add another...' : 'Type a tag and press Enter'}
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleTagKeyDown}
              onBlur={() => {
                if (tagInput.trim()) addTag(tagInput);
              }}
              disabled={isSaving}
            />
          </div>
          {errors.tags ? (
            <span className="form-error">{errors.tags}</span>
          ) : (
            <span className="form-hint">Press Enter or comma to add a tag.</span>
          )}
        </div>
      </div>

      <div className="form-group">
        <div className="form-label-row">
          <label htmlFor="note-content" className="form-label">
            Content
          </label>
          <span
            className={`char-counter ${
              content.length > NOTE_LIMITS.CONTENT_MAX ? 'limit' : ''
            }`}
          >
            {content.length.toLocaleString()}/{NOTE_LIMITS.CONTENT_MAX.toLocaleString()}
          </span>
        </div>
        <textarea
          id="note-content"
          className={`form-textarea ${errors.content ? 'invalid' : ''}`}
          placeholder="Write your thoughts, lecture notes, code snippets, or task lists..."
          value={content}
          onChange={(e) => {
            setContent(e.target.value);
            if (errors.content) setErrors((prev) => ({ ...prev, content: undefined }));
          }}
          disabled={isSaving}
        />
        {errors.content && <span className="form-error">{errors.content}</span>}
      </div>

      <div className="form-actions">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onCancel}
          disabled={isSaving}
        >
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={isSaving}>
          <Save size={15} />
          {isSaving ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
