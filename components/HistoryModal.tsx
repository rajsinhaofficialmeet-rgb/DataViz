
import React from 'react';
import type { HistoryItem } from '../types';
import { CloseIcon, HistoryIcon, TrashIcon, FileIcon } from './icons';

interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  history: HistoryItem[];
  onLoad: (id: number) => void;
  onDelete: (id: number) => void;
  onClearAll: () => void;
}

const HistoryModal: React.FC<HistoryModalProps> = ({ isOpen, onClose, history, onLoad, onDelete, onClearAll }) => {
  if (!isOpen) return null;

  const formatDate = (isoString: string) => {
    return new Date(isoString).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  };

  const handleClearAll = () => {
    if (window.confirm('Are you sure you want to delete all saved analysis history? This action cannot be undone.')) {
        onClearAll();
    }
  }

  return (
    <div
      className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center z-50 transition-opacity animate-fade-in"
      aria-labelledby="history-modal-title"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-gray-900 rounded-lg shadow-xl w-full max-w-2xl transform transition-all flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 flex-shrink-0 border-b border-gray-200 dark:border-gray-800">
            <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3">
                    <HistoryIcon className="h-8 w-8 text-orange-500 dark:text-orange-400" />
                    <div>
                        <h2 id="history-modal-title" className="text-xl font-bold text-gray-900 dark:text-white">Analysis History</h2>
                        <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Load or delete past analysis sessions.</p>
                    </div>
                </div>
                <button
                    onClick={onClose}
                    className="p-1 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-orange-500"
                    aria-label="Close"
                >
                    <CloseIcon className="h-6 w-6" />
                </button>
            </div>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          {history.length > 0 ? (
            history.map(item => (
              <div key={item.id} className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg border border-gray-200 dark:border-gray-700/50 flex items-center justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-800 dark:text-white truncate" title={item.dashboardTitle}>{item.dashboardTitle}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Saved: {formatDate(item.timestamp)}</p>
                  <div className="flex items-center text-xs text-gray-500 dark:text-gray-400 mt-1">
                    <FileIcon className="h-3 w-3 mr-1.5 flex-shrink-0" />
                    <span className="truncate" title={item.fileNames.join(', ')}>{item.fileNames.join(', ')}</span>
                  </div>
                </div>
                <div className="flex items-center space-x-2 ml-4 flex-shrink-0">
                  <button
                    onClick={() => onLoad(item.id)}
                    className="px-3 py-1.5 text-sm font-medium text-white bg-orange-600 rounded-md hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500"
                  >
                    Load
                  </button>
                  <button
                    onClick={() => onDelete(item.id)}
                    className="p-2 rounded-full text-gray-500 hover:text-red-500 hover:bg-red-100 dark:text-gray-400 dark:hover:text-red-400 dark:hover:bg-red-900/20"
                    aria-label="Delete analysis"
                  >
                    <TrashIcon className="h-5 w-5" />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-10">
              <HistoryIcon className="h-12 w-12 mx-auto text-gray-400" />
              <h3 className="mt-2 text-lg font-medium text-gray-900 dark:text-white">No History Yet</h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Your completed analyses will appear here.</p>
            </div>
          )}
        </div>

        <div className="p-4 bg-gray-50 dark:bg-gray-950/50 border-t border-gray-200 dark:border-gray-800 flex justify-between items-center flex-shrink-0">
          <button
            type="button"
            onClick={handleClearAll}
            disabled={history.length === 0}
            className="px-4 py-2 text-sm font-medium text-red-700 bg-white border border-red-300 rounded-md hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-gray-800 dark:border-red-700 dark:text-red-400 dark:hover:bg-red-900/20"
          >
            Clear All History
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default HistoryModal;
