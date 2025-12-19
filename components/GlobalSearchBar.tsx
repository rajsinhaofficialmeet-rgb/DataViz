import React, { useState, useEffect, useRef } from 'react';
import { SearchIcon, CloseIcon } from './icons';

interface GlobalSearchBarProps {
  query: string;
  onQueryChange: (query: string) => void;
  isDisabled?: boolean;
}

const GlobalSearchBar: React.FC<GlobalSearchBarProps> = ({ query, onQueryChange, isDisabled }) => {
  const [inputValue, setInputValue] = useState(query);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setInputValue(query);
  }, [query]);

  useEffect(() => {
    const handler = setTimeout(() => {
      if (inputValue !== query) {
        onQueryChange(inputValue);
      }
    }, 300); // 300ms debounce delay

    return () => {
      clearTimeout(handler);
    };
  }, [inputValue, query, onQueryChange]);
  
  const handleClear = () => {
      setInputValue('');
      onQueryChange('');
      inputRef.current?.focus();
  };

  return (
    <div className="relative w-full max-w-xs">
      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
        <SearchIcon className="h-5 w-5 text-gray-400" />
      </div>
      <input
        ref={inputRef}
        type="text"
        placeholder="Search dashboard..."
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        disabled={isDisabled}
        className="w-full pl-10 pr-10 py-2 text-sm text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 disabled:opacity-50"
        aria-label="Search dashboard"
      />
      {inputValue && (
        <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
          <button onClick={handleClear} className="p-1 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 focus:outline-none" aria-label="Clear search">
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
};

export default GlobalSearchBar;
