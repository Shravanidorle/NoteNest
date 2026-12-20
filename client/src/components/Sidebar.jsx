import { NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Archive,
  FileText,
  LayoutDashboard,
  NotebookPen,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import CategoryList from './CategoryList';

export default function Sidebar({
  counts,
  categoryCounts,
  isOpen,
  onClose,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const activeCategory =
    location.pathname === '/notes' ? searchParams.get('category') || '' : '';

  const navItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/notes', label: 'All Notes', icon: FileText, count: counts.active },
    { to: '/favorites', label: 'Favourites', icon: Star, count: counts.favorites },
    { to: '/archive', label: 'Archive', icon: Archive, count: counts.archived },
    { to: '/trash', label: 'Trash', icon: Trash2, count: counts.trashed },
  ];

  const handleSelectCategory = (category) => {
    navigate(`/notes?category=${encodeURIComponent(category)}`);
    onClose();
  };

  const handleCreateNote = () => {
    navigate('/notes/new');
    onClose();
  };

  return (
    <>
      {isOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside className={`sidebar ${isOpen ? 'open' : ''}`} aria-label="Primary navigation">
        <div className="sidebar-brand">
          <NavLink to="/" className="brand-link" onClick={onClose}>
            <span className="brand-icon" aria-hidden="true">
              <NotebookPen size={18} />
            </span>
            <span>
              <span className="brand-name">NoteNest</span>
              <span className="brand-tagline">Personal Notes</span>
            </span>
          </NavLink>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <button
          type="button"
          className="btn btn-primary sidebar-create-btn"
          onClick={handleCreateNote}
        >
          <Plus size={16} />
          Create Note
        </button>

        <nav className="sidebar-nav">
          {navItems.map(({ to, label, icon: Icon, count, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                `nav-item ${isActive && !(to === '/notes' && activeCategory) ? 'active' : ''}`
              }
            >
              <span className="nav-item-left">
                <Icon size={17} aria-hidden="true" />
                <span className="nav-item-text">{label}</span>
              </span>
              {typeof count === 'number' && (
                <span className="nav-count">{count}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-section-label">Categories</div>
        <CategoryList
          categoryCounts={categoryCounts}
          activeCategory={activeCategory}
          onSelectCategory={handleSelectCategory}
        />

        <div className="sidebar-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, color: 'var(--emerald)' }}>
            <span className="category-dot" style={{ backgroundColor: 'var(--emerald)' }} aria-hidden="true" />
            MongoDB Atlas Ready
          </div>
          <div style={{ marginTop: 3 }}>Notes are saved persistently.</div>
        </div>
      </aside>
    </>
  );
}
