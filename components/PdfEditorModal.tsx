
import React, { useState, useEffect, useRef } from 'react';
import { DownloadIcon, CloseIcon, DragHandleIcon, SparklesIcon, InsightIcon, CheckCircleIcon } from './icons';
import type { Visualization, PdfExportOptions, PdfChart } from '../types';
import { getPdfLayoutSuggestion, type PdfLayoutSuggestion } from '../services/geminiService';

interface PdfEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDownload: (options: PdfExportOptions) => void;
  visualizations: Visualization[];
  isDownloading: boolean;
  dashboardTitle: string;
}

interface OrientationSettings {
  orderedCharts: PdfChart[];
  includedCharts: Set<number>;
  layout: PdfExportOptions['layout'];
}

const portraitLayoutOptions = [
    { value: '1-col', label: '1 Column', description: 'Tall, flowing column.' },
    { value: '2-col', label: '2 Columns', description: 'Standard flow layout.' },
    { value: '2x2-grid', label: '2x2 Grid', description: '4 charts per page.' },
    { value: '2x3-grid', label: '2x3 Grid', description: '6 charts per page.' },
];
  
const landscapeLayoutOptions = [
    { value: '2-col', label: '2 Columns', description: 'Spacious flow layout.' },
    { value: '3-col', label: '3 Columns', description: 'Compact flow layout.' },
    { value: '2x2-grid', label: '2x2 Grid', description: '4 charts per page.' },
    { value: '3x2-grid', label: '3x2 Grid', description: '6 charts per page.' },
];

const getGridLayout = (layout: PdfExportOptions['layout']): { gridTemplateColumns: string, itemsPerPage: number } => {
    switch (layout) {
        case '1-col': return { gridTemplateColumns: 'repeat(1, 1fr)', itemsPerPage: 4 };
        case '3-col': return { gridTemplateColumns: 'repeat(3, 1fr)', itemsPerPage: 6 };
        case '2x2-grid': return { gridTemplateColumns: 'repeat(2, 1fr)', itemsPerPage: 4 };
        case '3x2-grid': return { gridTemplateColumns: 'repeat(3, 1fr)', itemsPerPage: 6 };
        case '2x3-grid': return { gridTemplateColumns: 'repeat(2, 1fr)', itemsPerPage: 6 };
        case '2-col':
        default: return { gridTemplateColumns: 'repeat(2, 1fr)', itemsPerPage: 6 };
    }
};

const PdfEditorModal: React.FC<PdfEditorModalProps> = ({ isOpen, onClose, onDownload, visualizations, isDownloading, dashboardTitle }) => {
  const [orientation, setOrientation] = useState<PdfExportOptions['orientation']>('portrait');
  const [margin, setMargin] = useState<PdfExportOptions['margin']>('medium');
  const [pageLayoutMode, setPageLayoutMode] = useState<PdfExportOptions['pageLayoutMode']>('multiple');
  const [showDataLabels, setShowDataLabels] = useState(true);
  
  const [portraitSettings, setPortraitSettings] = useState<OrientationSettings>({ orderedCharts: [], includedCharts: new Set(), layout: '2-col' });
  const [landscapeSettings, setLandscapeSettings] = useState<OrientationSettings>({ orderedCharts: [], includedCharts: new Set(), layout: '3-col' });

  const dragItem = useRef<number | null>(null);
  const dragOverItem = useRef<number | null>(null);
  const [draggedItemIndex, setDraggedItemIndex] = useState<number | null>(null);

  const [isArranging, setIsArranging] = useState(false);
  const [aiCommentary, setAiCommentary] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSuggestion, setAiSuggestion] = useState<(PdfLayoutSuggestion & { orderedCharts: PdfChart[] }) | null>(null);
  
  const isPortrait = orientation === 'portrait';
  const activeSettings = isPortrait ? portraitSettings : landscapeSettings;
  const setActiveSettings = isPortrait ? setPortraitSettings : setLandscapeSettings;
  
  useEffect(() => {
    if (isOpen) {
      const initialCharts = visualizations.map((vis, index) => ({
        title: vis.title,
        originalIndex: index,
      }));
      const initialIncluded = new Set(initialCharts.map(c => c.originalIndex));

      setPortraitSettings({
        orderedCharts: [...initialCharts],
        includedCharts: new Set(initialIncluded),
        layout: '2-col',
      });
      setLandscapeSettings({
        orderedCharts: [...initialCharts],
        includedCharts: new Set(initialIncluded),
        layout: '3-col',
      });
      setPageLayoutMode('multiple');
      setShowDataLabels(true);
      setAiCommentary(null);
      setAiError(null);
      setAiSuggestion(null);
      setDraggedItemIndex(null);
    }
  }, [isOpen, visualizations]);

  const handleDragStart = (position: number) => {
    dragItem.current = position;
    setDraggedItemIndex(position);
  };

  const handleDragEnter = (position: number) => {
    if (dragItem.current === null || dragItem.current === position) return;

    dragOverItem.current = position;
    
    const listCopy = [...activeSettings.orderedCharts];
    const dragItemContent = listCopy[dragItem.current];
    listCopy.splice(dragItem.current, 1);
    listCopy.splice(dragOverItem.current, 0, dragItemContent);
    
    dragItem.current = dragOverItem.current;
    dragOverItem.current = null;
    
    setActiveSettings(prev => ({ ...prev, orderedCharts: listCopy }));
  };
  
  const handleDragEnd = () => {
    dragItem.current = null;
    dragOverItem.current = null;
    setDraggedItemIndex(null);
  };

  const PdfPreview: React.FC = () => {
    const includedCharts = activeSettings.orderedCharts.filter(c => activeSettings.includedCharts.has(c.originalIndex));
    if (includedCharts.length === 0) {
        return (
            <div className="flex items-center justify-center h-full bg-gray-100 dark:bg-gray-800 rounded-lg">
                <p className="text-gray-500">No charts selected for preview.</p>
            </div>
        )
    }

    const findOrderIndex = (originalIndex: number) => {
        return activeSettings.orderedCharts.findIndex(c => c.originalIndex === originalIndex);
    };

    const DraggableChartPreview: React.FC<{ chart: PdfChart, className?: string }> = ({ chart, className = '' }) => {
        const orderIndex = findOrderIndex(chart.originalIndex);
        const isBeingDragged = draggedItemIndex === orderIndex;
        return (
            <div
                draggable
                onDragStart={() => handleDragStart(orderIndex)}
                onDragEnter={() => handleDragEnter(orderIndex)}
                onDragEnd={handleDragEnd}
                onDragOver={(e) => e.preventDefault()}
                className={`bg-gray-200 dark:bg-gray-700 rounded p-1 text-center text-xs cursor-grab transition-opacity ${isBeingDragged ? 'opacity-30' : 'opacity-100'} ${className}`}
            >
                <p className="font-bold truncate pointer-events-none">{chart.title}</p>
            </div>
        );
    };

    const pageOneCharts = includedCharts.slice(0, 2);
    const subsequentCharts = includedCharts.slice(2);
    const { gridTemplateColumns, itemsPerPage } = getGridLayout(activeSettings.layout);

    const pages = [];
    // Page 1
    pages.push(
        <div key="page-1" className="grid grid-cols-2 gap-1.5">
            <div className="col-span-2 bg-gray-200 dark:bg-gray-700 rounded-sm p-2 text-center text-xs">
                <p className="font-bold truncate">{dashboardTitle || "Analysis Report"}</p>
            </div>
            <div className="col-span-2 bg-gray-200 dark:bg-gray-700 rounded-sm p-2 text-center text-xs flex items-center justify-center">
                <p>KPI Cards</p>
            </div>
            <div className="bg-gray-200 dark:bg-gray-700 rounded-sm p-2 text-center text-xs flex items-center justify-center"><p>Summary</p></div>
            <div className="bg-gray-200 dark:bg-gray-700 rounded-sm p-2 text-center text-xs flex items-center justify-center"><p>Insights</p></div>
            {pageOneCharts.map(chart => <DraggableChartPreview key={`p1-${chart.originalIndex}`} chart={chart} className="col-span-2" />)}
        </div>
    );
    
    // Subsequent Pages
    if (subsequentCharts.length > 0) {
        for (let i = 0; i < subsequentCharts.length; i += itemsPerPage) {
            const pageCharts = subsequentCharts.slice(i, i + itemsPerPage);
            pages.push(
                <div key={`page-${pages.length + 1}`} className="grid gap-1.5" style={{ gridTemplateColumns }}>
                    {pageCharts.map(chart => <DraggableChartPreview key={`p${pages.length}-${chart.originalIndex}`} chart={chart} className="flex items-center justify-center" />)}
                </div>
            )
        }
    }
    
    return (
        <div className="space-y-4">
            {pages.map((pageContent, index) => (
                <div key={index}>
                    <div className="bg-white dark:bg-gray-800 shadow-lg rounded-sm relative w-full" style={{paddingTop: isPortrait ? '141.4%' : '70.7%'}}>
                        <div className="absolute inset-0 p-2 text-gray-600 dark:text-gray-300">
                           {pageContent}
                        </div>
                    </div>
                    <p className="text-center text-xs mt-2 text-gray-500 dark:text-gray-400">Page {index + 1}</p>
                </div>
            ))}
        </div>
    );
  };

  if (!isOpen) return null;

  const handleCheckboxChange = (originalIndex: number) => {
    setActiveSettings(prev => {
      const newSet = new Set(prev.includedCharts);
      if (newSet.has(originalIndex)) newSet.delete(originalIndex);
      else newSet.add(originalIndex);
      return { ...prev, includedCharts: newSet };
    });
  };

  const handleSelectAll = () => {
     setActiveSettings(prev => {
        const isAllSelected = prev.includedCharts.size === prev.orderedCharts.length;
        // Fix: Explicitly provide the generic type for the new Set to satisfy TypeScript, as new Set() is inferred as Set<unknown>.
        const newIncluded = isAllSelected ? new Set<number>() : new Set(prev.orderedCharts.map(c => c.originalIndex));
        return { ...prev, includedCharts: newIncluded };
     });
  };
  
  const handleDownloadClick = () => {
    const chartsToInclude = activeSettings.orderedCharts.filter(chart => activeSettings.includedCharts.has(chart.originalIndex));
    onDownload({ orientation, margin, layout: activeSettings.layout, chartsToInclude, pageLayoutMode, showDataLabels });
  };
  
  const handleAiAutoArrange = async () => {
    setIsArranging(true);
    setAiCommentary(null);
    setAiError(null);
    setAiSuggestion(null);

    try {
      const chartInfo = visualizations.map(v => ({
        title: v.title,
        description: v.description,
      }));
      
      const suggestion = await getPdfLayoutSuggestion(chartInfo);

      const chartMap = new Map<string, PdfChart>();
      visualizations.forEach((vis, index) => {
        chartMap.set(vis.title, { title: vis.title, originalIndex: index });
      });

      const newOrderedCharts = suggestion.chartOrder
        .map(title => chartMap.get(title))
        .filter((chart): chart is PdfChart => chart !== undefined);
      
      const presentIndices = new Set(newOrderedCharts.map(c => c.originalIndex));
      const allOriginalCharts = visualizations.map((v, i) => ({ title: v.title, originalIndex: i }));
      const missingCharts = allOriginalCharts.filter(c => !presentIndices.has(c.originalIndex));
      const finalOrderedCharts = [...newOrderedCharts, ...missingCharts];

      setAiSuggestion({
        ...suggestion,
        orderedCharts: finalOrderedCharts,
      });

    } catch (e) {
      const error = e instanceof Error ? e.message : "An unknown error occurred.";
      console.error("AI Auto-Arrange failed:", error);
      setAiError(`AI arrangement failed: ${error}`);
    } finally {
      setIsArranging(false);
    }
  };

  const handleAcceptSuggestion = () => {
    if (!aiSuggestion) return;
    
    if (aiSuggestion.recommendedOrientation === 'portrait') {
      setPortraitSettings(prev => ({
        ...prev,
        orderedCharts: aiSuggestion.orderedCharts,
        layout: aiSuggestion.recommendedLayout,
      }));
    } else {
      setLandscapeSettings(prev => ({
        ...prev,
        orderedCharts: aiSuggestion.orderedCharts,
        layout: aiSuggestion.recommendedLayout,
      }));
    }

    setOrientation(aiSuggestion.recommendedOrientation);
    setAiCommentary(aiSuggestion.commentary);
    setAiSuggestion(null);
  };

  const handleCancelSuggestion = () => {
    setAiSuggestion(null);
  };

  const isAllSelected = activeSettings.includedCharts.size === activeSettings.orderedCharts.length && activeSettings.orderedCharts.length > 0;
  const currentLayoutOptions = isPortrait ? portraitLayoutOptions : landscapeLayoutOptions;
  
  const AiSuggestionModal: React.FC<{
      suggestion: PdfLayoutSuggestion & { orderedCharts: PdfChart[] };
      onAccept: () => void;
      onCancel: () => void;
  }> = ({ suggestion, onAccept, onCancel }) => {
      const includedCharts = new Set(suggestion.orderedCharts.map(c => c.originalIndex));
      const suggestionSettings: OrientationSettings = {
          orderedCharts: suggestion.orderedCharts,
          includedCharts,
          layout: suggestion.recommendedLayout,
      };
      
      const Preview = () => (
        <PdfPreview />
      );

      return (
          <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center z-20" onClick={onCancel}>
              <div className="bg-white dark:bg-gray-900 rounded-lg shadow-2xl w-full max-w-3xl transform transition-all flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>
                  <div className="p-6 flex-shrink-0 border-b border-gray-200 dark:border-gray-800">
                      <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center">
                          <SparklesIcon className="h-6 w-6 mr-3 text-orange-500" />
                          AI Layout Suggestion
                      </h3>
                  </div>
  
                  <div className="flex-grow overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
                      {/* Left: Commentary */}
                      <div className="flex flex-col space-y-4">
                           <div>
                              <h4 className="font-semibold text-gray-800 dark:text-white">AI Commentary</h4>
                               <div className="mt-2 p-3 rounded-lg flex items-start text-sm bg-blue-100 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300">
                                  <InsightIcon className="h-5 w-5 mt-0.5 flex-shrink-0" />
                                  <p className="ml-2">{suggestion.commentary}</p>
                              </div>
                          </div>
                          <div>
                              <h4 className="font-semibold text-gray-800 dark:text-white">Proposed Changes</h4>
                              <ul className="mt-2 space-y-2 text-sm text-gray-600 dark:text-gray-300">
                                  <li className="flex items-center"><CheckCircleIcon className="h-4 w-4 mr-2 text-green-500" /> Orientation: <span className="font-medium ml-1 capitalize">{suggestion.recommendedOrientation}</span></li>
                                  <li className="flex items-center"><CheckCircleIcon className="h-4 w-4 mr-2 text-green-500" /> Layout: <span className="font-medium ml-1">{suggestion.recommendedLayout}</span></li>
                                  <li className="flex items-center"><CheckCircleIcon className="h-4 w-4 mr-2 text-green-500" /> New Chart Order</li>
                              </ul>
                          </div>
                      </div>
  
                      {/* Right: Preview */}
                      <div className="flex flex-col min-h-0">
                           <h4 className="font-semibold text-gray-800 dark:text-white mb-2 flex-shrink-0">Preview</h4>
                           <div className="flex-grow overflow-y-auto rounded-lg bg-gray-100 dark:bg-gray-950/70 p-4">
                              <PdfPreview />
                           </div>
                      </div>
                  </div>
  
                  <div className="p-4 flex-shrink-0 bg-gray-50 dark:bg-gray-950/50 border-t border-gray-200 dark:border-gray-800 flex justify-end space-x-3">
                      <button type="button" onClick={onCancel} className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700">Decline</button>
                      <button type="button" onClick={onAccept} className="px-4 py-2 text-sm font-medium text-white bg-orange-600 rounded-md hover:bg-orange-700">Apply Suggestion</button>
                  </div>
              </div>
          </div>
      );
  };
  
  return (
    <div
      className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-start justify-center z-50 transition-opacity animate-fade-in py-12 px-4 overflow-y-auto"
      aria-labelledby="modal-title" role="dialog" aria-modal="true" onClick={onClose}
    >
      <div
        className="relative bg-white dark:bg-gray-900 rounded-lg shadow-xl w-full max-w-6xl transform transition-all flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 sm:p-6 flex-shrink-0 border-b border-gray-200 dark:border-gray-800 flex items-start justify-between">
          <div>
            <h2 id="modal-title" className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">PDF Layout Editor</h2>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">Visually arrange your PDF export for both portrait and landscape orientations.</p>
          </div>
          <button onClick={onClose} className="p-1 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-orange-500" aria-label="Close"><CloseIcon className="h-6 w-6" /></button>
        </div>

        <div className="flex-grow overflow-y-auto grid grid-cols-1 lg:grid-cols-2 gap-x-6 gap-y-4 p-4 sm:p-6">
          {/* Left Panel: Controls */}
          <div className="flex flex-col space-y-6">
            <div>
              <button
                  onClick={handleAiAutoArrange}
                  disabled={isArranging || pageLayoutMode === 'single'}
                  className="w-full flex items-center justify-center px-4 py-3 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-orange-600 hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 disabled:opacity-50 disabled:cursor-wait"
              >
                  {isArranging ? (
                      <>
                          <span className="h-4 w-4 block animate-spin rounded-full border-2 border-t-transparent border-current mr-2" />
                          Arranging...
                      </>
                  ) : (
                      <>
                          <SparklesIcon className="h-5 w-5 mr-2" />
                          AI Auto-Arrange Report
                      </>
                  )}
              </button>
              {(aiCommentary || aiError) && (
                  <div className={`mt-3 p-3 rounded-lg flex items-start text-sm ${aiError ? 'bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-300' : 'bg-blue-100 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300'}`}>
                      <div className="flex-shrink-0">
                          {aiError ? <CloseIcon className="h-5 w-5 mt-0.5" /> : <InsightIcon className="h-5 w-5 mt-0.5" />}
                      </div>
                      <div className="ml-2">
                          <p className="font-semibold">{aiError ? "Error" : "AI Suggestion"}</p>
                          <p>{aiError || aiCommentary}</p>
                      </div>
                      <button
                          onClick={() => { setAiCommentary(null); setAiError(null); }}
                          className="ml-auto -mr-1 p-1 rounded-full hover:bg-black/10"
                          aria-label="Dismiss"
                      >
                          <CloseIcon className="h-4 w-4" />
                      </button>
                  </div>
              )}
            </div>
            
            <div className="border-t border-b border-gray-200 dark:border-gray-700 py-4">
                <div className="relative flex items-start">
                    <div className="flex h-6 items-center">
                        <input
                            id="showDataLabels"
                            name="showDataLabels"
                            type="checkbox"
                            checked={showDataLabels}
                            onChange={(e) => setShowDataLabels(e.target.checked)}
                            className="h-4 w-4 rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                        />
                    </div>
                    <div className="ml-3 text-sm leading-6">
                        <label htmlFor="showDataLabels" className="font-medium text-gray-900 dark:text-white">
                            Show Data Labels
                        </label>
                        <p className="text-gray-500 dark:text-gray-400">
                            Display values directly on the charts in the exported PDF.
                        </p>
                    </div>
                </div>
            </div>

            <div className="space-y-4">
                 <div>
                    <label className="text-base font-semibold text-gray-900 dark:text-white">Page Orientation</label>
                    <fieldset className="mt-2">
                        <div className="flex items-center space-x-4">
                        {['portrait', 'landscape'].map((option) => (
                            <div key={option} className="flex items-center">
                            <input id={`orientation-${option}`} name="orientation" type="radio" value={option} checked={orientation === option} onChange={(e) => setOrientation(e.target.value as PdfExportOptions['orientation'])} className="h-4 w-4 text-orange-600 border-gray-300 dark:border-gray-600 focus:ring-orange-500" />
                            <label htmlFor={`orientation-${option}`} className="ml-3 block text-sm font-medium text-gray-700 dark:text-gray-300 capitalize">{option}</label>
                            </div>
                        ))}
                        </div>
                    </fieldset>
                </div>
                 <div>
                    <label className="text-base font-semibold text-gray-900 dark:text-white">Page Format</label>
                    <fieldset className="mt-2">
                        <div className="flex items-center space-x-4">
                        {[{value: 'multiple', label: 'Multiple Pages'}, {value: 'single', label: 'Single Page'}].map((option) => (
                            <div key={option.value} className="flex items-center">
                            <input id={`page-format-${option.value}`} name="page-format" type="radio" value={option.value} checked={pageLayoutMode === option.value} onChange={(e) => setPageLayoutMode(e.target.value as 'single' | 'multiple')} className="h-4 w-4 text-orange-600 border-gray-300 dark:border-gray-600 focus:ring-orange-500" />
                            <label htmlFor={`page-format-${option.value}`} className="ml-3 block text-sm font-medium text-gray-700 dark:text-gray-300">{option.label}</label>
                            </div>
                        ))}
                        </div>
                    </fieldset>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {pageLayoutMode === 'multiple'
                            ? 'Generates a standard multi-page PDF, suitable for printing.'
                            : 'Scales and fits all selected content onto a single A4 page.'}
                    </p>
                </div>
                <div>
                    <label className="text-base font-semibold text-gray-900 dark:text-white">Layout for Subsequent Pages</label>
                    <fieldset className="mt-2">
                        <div className="grid grid-cols-2 gap-3">
                        {currentLayoutOptions.map((option) => (
                            <div key={option.value}>
                                <input
                                    type="radio" id={`layout-${option.value}`} name="layout" value={option.value}
                                    checked={activeSettings.layout === option.value}
                                    onChange={() => setActiveSettings(prev => ({...prev, layout: option.value as PdfExportOptions['layout']}))}
                                    className="sr-only"
                                />
                                <label htmlFor={`layout-${option.value}`} className={`flex flex-col text-center p-3 rounded-lg cursor-pointer border-2 h-full transition-all ${activeSettings.layout === option.value ? 'border-orange-500 bg-orange-50 dark:bg-orange-900/20' : 'border-gray-300 dark:border-gray-700 hover:border-orange-400'}`}>
                                    <span className="font-medium text-sm text-gray-800 dark:text-gray-200">{option.label}</span>
                                    <span className="text-xs text-gray-500 dark:text-gray-400">{option.description}</span>
                                </label>
                            </div>
                        ))}
                        </div>
                    </fieldset>
                </div>
            </div>

            <div className="flex flex-col flex-grow min-h-0">
                <div className="flex items-center justify-between mb-2">
                    <h3 className="text-base font-semibold text-gray-900 dark:text-white">Arrange & Select Charts</h3>
                    <button onClick={handleSelectAll} className="text-sm font-medium text-orange-600 hover:text-orange-500 dark:text-orange-400 dark:hover:text-orange-300">
                        {isAllSelected ? 'Deselect All' : 'Select All'}
                    </button>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">Drag to reorder. The first few items appear on page one.</p>
                <ul className="flex-grow overflow-y-auto border border-gray-200 dark:border-gray-700 rounded-lg p-2 bg-gray-50/50 dark:bg-gray-950/50 space-y-1">
                {activeSettings.orderedCharts.map((chart, index) => (
                    <li
                        key={chart.originalIndex}
                        draggable
                        onDragStart={() => handleDragStart(index)}
                        onDragEnter={() => handleDragEnter(index)}
                        onDragEnd={handleDragEnd}
                        onDragOver={(e) => e.preventDefault()}
                        className={`flex items-center p-2 rounded-md transition-all cursor-grab bg-white dark:bg-gray-800 ${draggedItemIndex === index ? 'opacity-50 shadow-lg' : 'shadow-sm'}`}
                    >
                        <DragHandleIcon className="h-5 w-5 mr-3 text-gray-400 dark:text-gray-500 flex-shrink-0" />
                        <input
                            type="checkbox"
                            id={`chart-checkbox-${chart.originalIndex}`}
                            checked={activeSettings.includedCharts.has(chart.originalIndex)}
                            onChange={() => handleCheckboxChange(chart.originalIndex)}
                            className="h-4 w-4 rounded border-gray-300 text-orange-600 focus:ring-orange-500 mr-3 flex-shrink-0"
                        />
                        <label htmlFor={`chart-checkbox-${chart.originalIndex}`} className="text-sm text-gray-800 dark:text-gray-200 truncate cursor-grab" title={chart.title}>
                            {chart.title}
                        </label>
                    </li>
                ))}
                </ul>
            </div>
          </div>
          
          {/* Right Panel: Live Preview */}
          <div className="flex flex-col min-h-0">
             <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-2 flex-shrink-0">Live Preview</h3>
             <div className="flex-grow overflow-y-auto rounded-lg bg-gray-100 dark:bg-gray-950/70 p-4">
                {pageLayoutMode === 'multiple' ? (
                    <PdfPreview />
                ) : (
                    <div className="flex items-center justify-center h-full text-center text-gray-500 dark:text-gray-400 p-4">
                        <p>Single page preview is not available. <br /> All selected content will be rendered on one continuous page.</p>
                    </div>
                )}
             </div>
          </div>
        </div>

        <div className="p-4 flex-shrink-0 bg-gray-50 dark:bg-gray-950/50 border-t border-gray-200 dark:border-gray-800 flex justify-between items-center">
            <div>
                 <label htmlFor="margin" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Page Margin</label>
                  <select id="margin" name="margin" value={margin} onChange={(e) => setMargin(e.target.value as PdfExportOptions['margin'])} className="mt-1 block w-full input-style">
                    <option value="small">Small (5mm)</option>
                    <option value="medium">Medium (10mm)</option>
                    <option value="large">Large (15mm)</option>
                  </select>
            </div>
            <div className="flex space-x-3">
              <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500">Cancel</button>
              <button
                type="button"
                onClick={handleDownloadClick}
                disabled={isDownloading || activeSettings.includedCharts.size === 0}
                className="inline-flex items-center justify-center w-36 px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-orange-600 hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isDownloading ? 'Generating...' : (<><DownloadIcon className="h-4 w-4 mr-2" /> Download</>)}
              </button>
            </div>
        </div>
        <style>{`.input-style { border-radius: 0.375rem; border: 1px solid; width: 100%; padding: 0.5rem 0.75rem; } .dark .input-style { background-color: #1f2937; border-color: #4b5563; } .input-style { background-color: #ffffff; border-color: #d1d5db; } .input-style:focus { outline: 2px solid transparent; outline-offset: 2px; --tw-ring-color: #f97316; box-shadow: 0 0 0 2px var(--tw-ring-color); border-color: var(--tw-ring-color); }`}</style>

        {aiSuggestion && (
          <AiSuggestionModal 
            suggestion={aiSuggestion}
            onAccept={handleAcceptSuggestion}
            onCancel={handleCancelSuggestion}
          />
        )}
      </div>
    </div>
  );
};

export default PdfEditorModal;