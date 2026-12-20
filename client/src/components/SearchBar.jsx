import { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';

/**
 * Controlled search bar with built-in debouncing.
 * Prevents firing a backend API request on every single keystroke.
 */
export default function SearchBar({
  value = '',
  onChange,
  placeholder = 'Search by title, content, or tags...',
  delay = 300,
}) {
  const [inputValue, setInputValue] = useState(value);
  const [prevValue, setPrevValue] = useState(value);

  // Adjust local input when parent resets the search value externally
  if (value !== prevValue) {
    setPrevValue(value);
    setInputValue(value);
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      if (inputValue !== value) {
        onChange(inputValue);
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [inputValue, delay, value, onChange]);

  const handleClear = () => {
    setInputValue('');
    onChange('');
  };

  return (
    <div className="search-box">
      <Search size={16} className="search-icon" aria-hidden="true" />
      <input
        type="text"
        className="search-input"
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        placeholder={placeholder}
        aria-label="Search notes"
      />
      {inputValue && (
        <button
          type="button"
          className="search-clear-btn"
          onClick={handleClear}
          aria-label="Clear search"
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
}
