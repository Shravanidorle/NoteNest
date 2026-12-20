import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useNotes } from '../context/useNotes';
import { noteService } from '../services/noteService';
import { getApiErrorMessage } from '../services/api';
import NoteForm from '../components/NoteForm';
import EmptyState from '../components/EmptyState';
import Loading from '../components/Loading';

export default function NoteEditor() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { notify, refreshStats } = useNotes();

  const [existingNote, setExistingNote] = useState(null);
  const [loading, setLoading] = useState(isEditing);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isEditing) return;
    let active = true;
    (async () => {
      try {
        const note = await noteService.getNoteById(id);
        if (!active) return;
        setExistingNote(note);
        setLoadError('');
      } catch (err) {
        if (!active) return;
        setLoadError(getApiErrorMessage(err, 'Note could not be loaded.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id, isEditing]);

  if (loading) {
    return <Loading message="Loading note editor..." />;
  }

  if (isEditing && (loadError || !existingNote)) {
    return (
      <div className="editor-shell">
        <EmptyState
          title="Note not available"
          description={
            loadError || 'The note you are trying to edit may have been deleted or does not exist.'
          }
          action={
            <Link to="/notes" className="btn btn-primary btn-sm">
              Back to All Notes
            </Link>
          }
        />
      </div>
    );
  }

  if (isEditing && existingNote.isTrashed) {
    return (
      <div className="editor-shell">
        <EmptyState
          title="Note is in Trash"
          description="Restore this note from Trash before editing it."
          action={
            <Link to="/trash" className="btn btn-primary btn-sm">
              Go to Trash
            </Link>
          }
        />
      </div>
    );
  }

  const handleSubmit = async (payload) => {
    setIsSaving(true);
    setSaveError('');
    try {
      if (isEditing) {
        const res = await noteService.updateNote(id, payload);
        notify(res.message || 'Note updated successfully.');
        refreshStats();
        navigate(`/notes/${id}`);
      } else {
        const res = await noteService.createNote(payload);
        notify(res.message || 'Note created successfully.');
        refreshStats();
        navigate(`/notes/${res.data._id}`);
      }
    } catch (err) {
      setSaveError(getApiErrorMessage(err, 'Failed to save note.'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    navigate(isEditing ? `/notes/${id}` : '/notes');
  };

  return (
    <div className="editor-shell">
      <Link to={isEditing ? `/notes/${id}` : '/notes'} className="back-link">
        <ArrowLeft size={16} />
        {isEditing ? 'Back to note' : 'Back to All Notes'}
      </Link>

      <header className="page-header">
        <div>
          <h1 className="page-title">{isEditing ? 'Edit Note' : 'Create New Note'}</h1>
          <p className="page-subtitle">
            {isEditing
              ? 'Update your note details and save changes to MongoDB.'
              : 'Capture your thoughts, organize them with a category and tags.'}
          </p>
        </div>
      </header>

      <NoteForm
        key={isEditing ? existingNote._id : 'new'}
        initialValues={
          existingNote || {
            title: '',
            content: '',
            category: 'Uncategorized',
            tags: [],
          }
        }
        submitLabel={isEditing ? 'Save Changes' : 'Create Note'}
        isSaving={isSaving}
        serverError={saveError}
        onSubmit={handleSubmit}
        onCancel={handleCancel}
      />
    </div>
  );
}
