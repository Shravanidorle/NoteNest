import { CATEGORIES, CATEGORY_META } from '../constants/categories';

export default function CategoryList({
  categoryCounts = {},
  activeCategory = '',
  onSelectCategory,
}) {
  return (
    <div className="sidebar-nav">
      {CATEGORIES.map((category) => {
        const meta = CATEGORY_META[category];
        const count = categoryCounts[category] || 0;
        const isActive = activeCategory === category;

        return (
          <button
            key={category}
            type="button"
            className={`nav-item ${isActive ? 'active' : ''}`}
            onClick={() => onSelectCategory(category)}
          >
            <span className="nav-item-left">
              <span
                className="category-dot"
                style={{ backgroundColor: meta.dot }}
                aria-hidden="true"
              />
              <span className="nav-item-text">{category}</span>
            </span>
            <span className="nav-count">{count}</span>
          </button>
        );
      })}
    </div>
  );
}
