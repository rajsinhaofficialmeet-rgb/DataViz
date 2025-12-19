import React from 'react';
import type { AnalysisResult, Visualization } from '../types';
import ChartCard from './ChartCard';
import InsightCard from './InsightCard';
import DataTable from './DataTable';
import KpiCardGrid from './KpiCardGrid';

interface DashboardProps {
  data: AnalysisResult;
  rawCsv: string | null;
  theme: 'light' | 'dark';
  title: string;
  onTitleChange: (newTitle: string) => void;
  showDataTable: boolean;
  onShowDataTableChange: (show: boolean) => void;
  onUpdateVisualization: (index: number, updatedVis: Visualization) => void;
  isPageExporting?: boolean;
  pdfExportShowLabels?: boolean;
  comparisonCharts: Set<number>;
  onToggleComparisonChart: (index: number) => void;
  isFiltering?: boolean;
  globalSearchQuery?: string;
}

const Dashboard: React.FC<DashboardProps> = ({ data, rawCsv, theme, title, onTitleChange, showDataTable, onShowDataTableChange, onUpdateVisualization, isPageExporting, pdfExportShowLabels, comparisonCharts, onToggleComparisonChart, isFiltering, globalSearchQuery = '' }) => {
  return (
    <div className="space-y-6" id="dashboard-content">
      <div className="mb-4" data-printable="title">
        <input
            type="text"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            className="gradient-title text-3xl font-bold bg-transparent border-none w-full p-2 -ml-2 transition-shadow focus:outline-none focus:ring-2 focus:ring-orange-500 rounded-md"
            placeholder="Untitled Dashboard"
            aria-label="Dashboard title"
        />
      </div>

      <KpiCardGrid kpis={data.kpis} globalSearchQuery={globalSearchQuery} />
      <InsightCard summary={data.summary} insights={data.keyInsights} globalSearchQuery={globalSearchQuery} />
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {data.visualizations.map((vis, index) => (
          <ChartCard
            key={index}
            visualization={vis}
            index={index}
            theme={theme}
            onUpdate={(updatedVis) => onUpdateVisualization(index, updatedVis)}
            isPageExporting={isPageExporting}
            pdfExportShowLabels={pdfExportShowLabels}
            isSelected={comparisonCharts.has(index)}
            onSelect={() => onToggleComparisonChart(index)}
            isFiltering={isFiltering}
            globalSearchQuery={globalSearchQuery}
          />
        ))}
      </div>

      {rawCsv && (
        <>
          <div className="pt-2">
            <div className="flex items-center justify-between">
              <div className="relative flex-grow">
                  <div className="absolute inset-0 flex items-center" aria-hidden="true">
                      <div className="w-full border-t border-gray-300 dark:border-gray-700" />
                  </div>
                  <div className="relative flex justify-start">
                      <span className="bg-gray-100 dark:bg-gray-950 pr-3 text-lg font-semibold text-gray-900 dark:text-white">
                        Raw Data Explorer
                      </span>
                  </div>
              </div>
              <div className="flex items-center space-x-3 ml-4">
                <label htmlFor="toggle-data-table" className="text-sm font-medium text-gray-700 dark:text-gray-300 cursor-pointer">
                  Show Table
                </label>
                <button
                  id="toggle-data-table"
                  onClick={() => onShowDataTableChange(!showDataTable)}
                  className={`relative inline-flex items-center h-6 rounded-full w-11 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-950 focus:ring-orange-500 ${
                    showDataTable ? 'bg-orange-600' : 'bg-gray-300 dark:bg-gray-600'
                  }`}
                  role="switch"
                  aria-checked={showDataTable}
                  aria-label="Toggle raw data table visibility"
                >
                  <span
                    className={`inline-block w-4 h-4 transform bg-white rounded-full transition-transform ${
                      showDataTable ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
          {showDataTable && <DataTable rawCsv={rawCsv} className="mt-4" globalSearchQuery={globalSearchQuery} />}
        </>
      )}
    </div>
  );
};

export default Dashboard;