import React, { useCallback, useEffect } from 'react';
import {
  CloseIcon,
  LogoIcon,
  UploadIcon,
  InsightIcon,
  FilterIcon,
  DownloadIcon,
  CheckCircleIcon,
  SparklesIcon,
  SettingsIcon,
  SearchIcon,
  HistoryIcon
} from './icons';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const features = [
    { name: 'Versatile Data Sources', description: 'Analyze data from anywhere. Upload CSV, PDF, or image files, fetch directly from a public URL, or even link a Google Sheet.', icon: <UploadIcon className="h-5 w-5 mr-3 text-orange-500" /> },
    { name: 'AI-Powered Dashboards', description: "Instantly transform raw files into a complete, interactive dashboard. Gemini automatically creates insightful KPIs, summaries, and visualizations.", icon: <SparklesIcon className="h-5 w-5 mr-3 text-orange-500" /> },
    { name: 'Actionable Insights', description: 'Go beyond the numbers. Gemini automatically identifies key positive trends and areas for improvement, giving you immediate, actionable intelligence.', icon: <InsightIcon className="h-5 w-5 mr-3 text-orange-500" /> },
    { name: 'Deep-Dive Comparison', description: 'Select multiple charts and compare them side-by-side in a dedicated view to uncover relationships and correlations in your data.', icon: <CheckCircleIcon className="h-5 w-5 mr-3 text-orange-500" /> },
    { name: 'Interactive Exploration', description: 'Engage with your data. Filter charts, sort tables, search across the entire dashboard, and toggle data series on and off.', icon: <SearchIcon className="h-5 w-5 mr-3 text-orange-500" /> },
    { name: 'Full Customization', description: "Tailor your analysis. Customize chart titles, colors, and styles. Guide the AI with specific instructions to get the exact visualizations you need.", icon: <SettingsIcon className="h-5 w-5 mr-3 text-orange-500" /> },
    { name: 'Dynamic Time Filtering', description: 'Effortlessly focus on specific time periods. The AI automatically detects date columns in your CSVs, allowing you to filter the entire dashboard.', icon: <FilterIcon className="h-5 w-5 mr-3 text-orange-500" /> },
    { name: 'Professional PDF Reports', description: 'Create stunning multi-page reports with an intelligent layout editor. Get AI suggestions for the best narrative flow, then drag-and-drop to perfect your presentation.', icon: <DownloadIcon className="h-5 w-5 mr-3 text-orange-500" /> },
    { name: 'Analysis History', description: 'Never lose your work. Your analysis sessions are automatically saved, allowing you to revisit, load, and continue your exploration at any time.', icon: <HistoryIcon className="h-5 w-5 mr-3 text-orange-500" /> },
    { name: 'Secure & Private', description: 'Your data is yours. It is processed securely for analysis and is never stored on our servers. Your privacy is paramount.', icon: <CheckCircleIcon className="h-5 w-5 mr-3 text-orange-500" /> },
];


const AboutModal: React.FC<AboutModalProps> = ({ isOpen, onClose }) => {
  const handlePrint = useCallback(() => {
    document.body.classList.add('printing-about-modal');
    window.print();
  }, []);

  useEffect(() => {
    const afterPrint = () => {
      document.body.classList.remove('printing-about-modal');
    };

    const mediaQueryList = window.matchMedia('print');
    const handleChange = (mql: MediaQueryListEvent) => {
        if (!mql.matches) {
            afterPrint();
        }
    };
    
    mediaQueryList.addEventListener('change', handleChange);
    window.addEventListener('afterprint', afterPrint);

    return () => {
      window.removeEventListener('afterprint', afterPrint);
      mediaQueryList.removeEventListener('change', handleChange);
      document.body.classList.remove('printing-about-modal');
    };
  }, []);
    
  if (!isOpen) {
    return null;
  }

  return (
    <div
      id="about-modal-container"
      className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center z-50 transition-opacity animate-fade-in"
      aria-labelledby="modal-title"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        id="about-modal-card"
        className="bg-white dark:bg-gray-900 rounded-lg shadow-xl w-full max-w-2xl transform transition-all flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 flex-shrink-0 border-b border-gray-200 dark:border-gray-800">
            <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3">
                    <LogoIcon className="h-8 w-8 text-orange-500 dark:text-orange-400" />
                    <div>
                        <h2 id="modal-title" className="text-xl font-bold text-gray-900 dark:text-white">About Data-Viz Dashboard</h2>
                        <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">by Mentors Eduserv</p>
                    </div>
                </div>
                <button
                    onClick={onClose}
                    className="p-1 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-orange-500 no-print"
                    aria-label="Close"
                >
                    <CloseIcon className="h-6 w-6" />
                </button>
            </div>
        </div>
        
        <div className="p-6 overflow-y-auto space-y-6">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white">Features at a Glance</h3>
            <ul className="space-y-4">
              {features.map((feature, index) => (
                <li key={index} className="flex items-start">
                  <div className="flex-shrink-0 mt-1">
                    {feature.icon}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-700 dark:text-gray-200">{feature.name}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{feature.description}</p>
                  </div>
                </li>
              ))}
            </ul>
        </div>

        <div className="p-4 bg-gray-50 dark:bg-gray-950/50 border-t border-gray-200 dark:border-gray-800 flex justify-end flex-shrink-0 space-x-3 no-print">
          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            Print / Save as PDF
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-white bg-orange-600 rounded-md hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default AboutModal;