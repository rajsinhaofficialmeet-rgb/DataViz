
import React from 'react';
import { FilterIcon, ClearIcon } from './icons';

interface DateRangeFilterProps {
  columnName: string;
  minDate: string;
  maxDate: string;
  selectedFrom: string;
  selectedTo: string;
  onFromChange: (date: string) => void;
  onToChange: (date: string) => void;
  onApply: () => void;
  onClear: () => void;
  isDisabled: boolean;
}

const DateRangeFilter: React.FC<DateRangeFilterProps> = ({
  columnName,
  minDate,
  maxDate,
  selectedFrom,
  selectedTo,
  onFromChange,
  onToChange,
  onApply,
  onClear,
  isDisabled
}) => {
  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow-lg p-4 mb-6" data-html2canvas-ignore="true">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex-shrink-0">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Filter by Date</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">Using column: <span className="font-medium">{columnName}</span></p>
        </div>
        <div className="flex flex-grow flex-wrap items-center gap-4">
          <div className="flex-1 min-w-[150px]">
            <label htmlFor="from-date" className="block text-sm font-medium text-gray-700 dark:text-gray-300">From</label>
            <input
              type="date"
              id="from-date"
              value={selectedFrom}
              min={minDate}
              max={maxDate}
              onChange={(e) => onFromChange(e.target.value)}
              disabled={isDisabled}
              className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-orange-500 focus:border-orange-500 sm:text-sm disabled:opacity-50"
            />
          </div>
          <div className="flex-1 min-w-[150px]">
            <label htmlFor="to-date" className="block text-sm font-medium text-gray-700 dark:text-gray-300">To</label>
            <input
              type="date"
              id="to-date"
              value={selectedTo}
              min={minDate}
              max={maxDate}
              onChange={(e) => onToChange(e.target.value)}
              disabled={isDisabled}
              className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-orange-500 focus:border-orange-500 sm:text-sm disabled:opacity-50"
            />
          </div>
          <div className="flex items-end space-x-2 pt-5">
             <button
              onClick={onApply}
              disabled={isDisabled}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-orange-600 hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 disabled:opacity-50"
            >
              <FilterIcon className="h-4 w-4 mr-2" />
              Apply
            </button>
             <button
              onClick={onClear}
              disabled={isDisabled}
              className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 disabled:opacity-50"
            >
               <ClearIcon className="h-4 w-4 mr-2" />
              Clear
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DateRangeFilter;