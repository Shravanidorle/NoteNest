import { useState } from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { Menu, NotebookPen, Plus } from 'lucide-react';
import { NotesProvider } from './context/NotesContext';
import { useNotes } from './context/useNotes';
import Sidebar from './components/Sidebar';
import Toast from './components/Toast';
import EmptyState from './components/EmptyState';
import Dashboard from './pages/Dashboard';
import Notes from './pages/Notes';
import NoteEditor from './pages/NoteEditor';
import NoteDetail from './pages/NoteDetail';
import Favorites from './pages/Favorites';
import Archive from './pages/Archive';
import Trash from './pages/Trash';

function AppLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { counts, categoryCounts, toasts, dismissToast } = useNotes();

  return (
    <div className="app-shell">
      <Sidebar
        counts={counts}
        categoryCounts={categoryCounts}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <div className="main-area">
        <header className="mobile-topbar">
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setIsSidebarOpen(true)}
            aria-label="Open navigation menu"
          >
            <Menu size={20} />
          </button>
          <Link to="/" className="brand-link">
            <span className="brand-icon" aria-hidden="true" style={{ width: 28, height: 28 }}>
              <NotebookPen size={15} />
            </span>
            <span className="brand-name" style={{ fontSize: 15 }}>NoteNest</span>
          </Link>
          <Link to="/notes/new" className="btn btn-primary btn-sm" aria-label="Create note">
            <Plus size={15} />
          </Link>
        </header>

        <main className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/notes" element={<Notes />} />
            <Route path="/notes/new" element={<NoteEditor />} />
            <Route path="/notes/:id" element={<NoteDetail />} />
            <Route path="/notes/:id/edit" element={<NoteEditor />} />
            <Route path="/favorites" element={<Favorites />} />
            <Route path="/archive" element={<Archive />} />
            <Route path="/trash" element={<Trash />} />
            <Route
              path="*"
              element={
                <EmptyState
                  title="Page not found"
                  description="The page you visited does not exist."
                  action={
                    <Link to="/" className="btn btn-primary btn-sm">
                      Go to Dashboard
                    </Link>
                  }
                />
              }
            />
          </Routes>
        </main>
      </div>

      <Toast toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <NotesProvider>
        <AppLayout />
      </NotesProvider>
    </BrowserRouter>
  );
}
