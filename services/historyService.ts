
import type { HistoryItem } from '../types';

const HISTORY_KEY = 'dataVizDashboardHistory_v1';
const MAX_HISTORY_ITEMS = 20; // To prevent localStorage from getting too large

export const getHistory = (): HistoryItem[] => {
  try {
    const rawHistory = localStorage.getItem(HISTORY_KEY);
    if (rawHistory) {
      return JSON.parse(rawHistory);
    }
  } catch (error) {
    console.error("Failed to parse analysis history:", error);
    localStorage.removeItem(HISTORY_KEY); // Clear corrupted data
  }
  return [];
};

const saveHistory = (history: HistoryItem[]): void => {
  try {
    const historyToSave = history.slice(0, MAX_HISTORY_ITEMS);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(historyToSave));
  } catch (error) {
    console.error("Failed to save analysis history:", error);
  }
};

export const addAnalysisToHistory = (item: HistoryItem): void => {
  const currentHistory = getHistory();
  // Prevent duplicate entries if user re-analyzes same file without refresh
  const newHistory = [item, ...currentHistory.filter(h => h.id !== item.id)];
  saveHistory(newHistory);
};

export const deleteAnalysisFromHistory = (id: number): HistoryItem[] => {
  const currentHistory = getHistory();
  const newHistory = currentHistory.filter(item => item.id !== id);
  saveHistory(newHistory);
  return newHistory;
};

export const clearAllHistory = (): void => {
    localStorage.removeItem(HISTORY_KEY);
};
