
import React, { useState, useCallback } from 'react';
import { UploadIcon, FileIcon, LinkIcon, CoffeeIcon, GamepadIcon, MapIcon, GoogleIcon, DocumentTextIcon } from './icons';
import { sampleDatasets, SampleDataset } from '../services/sampleData';

interface FileUploadProps {
  onStartAnalysis: (files: File[], analyzeForDates: boolean, numVisualizations: number, dataSubset: string, subsetMode: 'first' | 'last', visualizationDemand:string, preferredCharts: string) => void;
}

const SampleDatasetCard: React.FC<{ sample: SampleDataset, onClick: (sample: SampleDataset) => void }> = ({ sample, onClick }) => {
    const icons = {
        coffee: <CoffeeIcon className="w-8 h-8 mb-3 text-orange-500 dark:text-orange-400" />,
        gamepad: <GamepadIcon className="w-8 h-8 mb-3 text-orange-500 dark:text-orange-400" />,
        map: <MapIcon className="w-8 h-8 mb-3 text-orange-500 dark:text-orange-400" />,
    };

    return (
        <button
            onClick={() => onClick(sample)}
            className="w-full h-full text-left p-6 bg-white/50 dark:bg-gray-900/50 backdrop-blur-sm border border-gray-200/50 dark:border-gray-800/50 rounded-xl shadow-lg hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-transparent focus:ring-orange-500 hover:border-orange-400 dark:hover:border-orange-500"
        >
            {icons[sample.icon]}
            <h3 className="font-bold text-lg text-gray-800 dark:text-white">{sample.name.replace('.csv', '').replace(/_/g, ' ')}</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{sample.description}</p>
        </button>
    );
};

const DataVizGraphic = () => (
    <div className="relative group w-full max-w-md mx-auto lg:max-w-none">
        <div className="absolute -inset-2 bg-gradient-to-r from-orange-500 to-amber-400 rounded-3xl blur-xl opacity-20 group-hover:opacity-30 transition duration-1000 group-hover:duration-300 animate-tilt"></div>
        <div className="relative w-full aspect-[4/3] p-2">
            <svg viewBox="0 0 400 300" className="w-full h-full drop-shadow-2xl">
                <defs>
                    <linearGradient id="glow-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#fbbf24" />
                        <stop offset="100%" stopColor="#f97316" />
                    </linearGradient>
                    <filter id="glow-filter">
                        <feDropShadow dx="0" dy="0" stdDeviation="2.5" floodColor="#f97316" />
                    </filter>
                    <radialGradient id="panel-grad" cx="50%" cy="50%" r="70%">
                        <stop offset="0%" className="stop-color-[rgba(0,0,0,0.02)] dark:stop-color-[rgba(255,255,255,0.05)]" />
                        <stop offset="100%" className="stop-color-[rgba(0,0,0,0)] dark:stop-color-[rgba(255,255,255,0)]" />
                    </radialGradient>
                </defs>

                <g transform="perspective(1000px) rotateX(10deg) rotateY(-20deg) translate(-10, -5) scale(0.95)">
                    <rect x="0" y="0" width="400" height="300" rx="20" className="fill-white/70 dark:fill-gray-900/50 stroke-black/10 dark:stroke-white/10" strokeWidth="1" />
                    <rect x="0" y="0" width="400" height="300" rx="20" fill="url(#panel-grad)" />

                    <g>
                        <path d="M 40 150 Q 90 80, 140 120 T 240 100" stroke="url(#glow-grad)" strokeWidth="3.5" fill="none" filter="url(#glow-filter)" />
                        <circle cx="40" cy="150" r="4" fill="#fb923c" />
                        <circle cx="140" cy="120" r="4" fill="#fb923c" />
                        <circle cx="240" cy="100" r="4" fill="#fb923c">
                            <animate attributeName="r" values="4;7;4" dur="2s" repeatCount="indefinite" />
                            <animate attributeName="opacity" values="1;0.5;1" dur="2s" repeatCount="indefinite" />
                        </circle>
                    </g>
                    
                    <g>
                        <rect x="280" y="180" width="20" height="80" rx="3" className="fill-emerald-400/70">
                             <animate attributeName="height" values="20;80;20" dur="3s" repeatCount="indefinite" begin="0s"/>
                             <animate attributeName="y" values="240;180;240" dur="3s" repeatCount="indefinite" begin="0s"/>
                        </rect>
                        <rect x="310" y="160" width="20" height="100" rx="3" className="fill-emerald-400/70">
                            <animate attributeName="height" values="100;40;100" dur="3s" repeatCount="indefinite" begin="0.5s"/>
                            <animate attributeName="y" values="160;220;160" dur="3s" repeatCount="indefinite" begin="0.5s"/>
                        </rect>
                        <rect x="340" y="200" width="20" height="60" rx="3" className="fill-emerald-400/70">
                            <animate attributeName="height" values="60;90;60" dur="3s" repeatCount="indefinite" begin="1s"/>
                             <animate attributeName="y" values="200;170;200" dur="3s" repeatCount="indefinite" begin="1s"/>
                        </rect>
                    </g>

                    <g transform="translate(100, 230)">
                        <circle r="35" fill="none" className="stroke-violet-400/30" strokeWidth="8" />
                        <path d="M 35 0 A 35 35 0 0 1 -17.5 30.31" fill="none" className="stroke-violet-400" strokeWidth="8" strokeLinecap="round">
                            <animateTransform attributeName="transform" type="rotate" from="0 0 0" to="360 0 0" dur="8s" repeatCount="indefinite" />
                        </path>
                    </g>

                    <text x="30" y="45" fontFamily="sans-serif" fontSize="24" fontWeight="bold" className="fill-gray-800 dark:fill-white">Dashboard</text>
                    <text x="30" y="65" fontFamily="sans-serif" fontSize="14" className="fill-gray-700 dark:fill-white/60">Live Analysis</text>
                </g>
            </svg>
        </div>
    </div>
);


const FileUpload: React.FC<FileUploadProps> = ({ onStartAnalysis }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [enableDateAnalysis, setEnableDateAnalysis] = useState(true);
  const [numVisualizations, setNumVisualizations] = useState<string>('4');
  const [dataSubset, setDataSubset] = useState<string>('all');
  const [subsetMode, setSubsetMode] = useState<'first' | 'last'>('last');
  const [visualizationDemand, setVisualizationDemand] = useState<string>('');
  const [manualSubsetCount, setManualSubsetCount] = useState<string>('500');
  const [preferredCharts, setPreferredCharts] = useState<Set<string>>(new Set());

  const [url, setUrl] = useState('');
  const [isFetching, setIsFetching] = useState(false);

  const validateFiles = (files: File[]): boolean => {
    setError(null);
    if (!files || files.length === 0) {
        return false;
    }

    const allowedTypes = ['text/csv', 'application/pdf', 'image/png', 'image/jpeg', 'image/webp'];
    const maxSizeInMB = 99;

    if (files.length > 1) {
        for (const file of files) {
            if (file.type !== 'text/csv') {
                setError('Multiple files can only be uploaded if they are all CSVs.');
                return false;
            }
        }
    }

    for (const file of files) {
        if (!allowedTypes.includes(file.type)) {
            setError(`Invalid file type: ${file.name}. Please upload CSV, PDF, or image files.`);
            return false;
        }
        if (file.size > maxSizeInMB * 1024 * 1024) {
            setError(`File is too large: ${file.name}. Maximum size is ${maxSizeInMB}MB per file.`);
            return false;
        }
    }

    return true;
  };

  const handleDragEnter = useCallback((e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setError(null);
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
  }, []);

  const handleDrop = useCallback((e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    
    const files = e.dataTransfer.files ? [...e.dataTransfer.files] : [];
    if (validateFiles(files)) {
      setSelectedFiles(files);
    }
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? [...e.target.files] : [];
    if (validateFiles(files)) {
      setSelectedFiles(files);
    }
    e.target.value = ''; // Allow re-uploading the same file
  };
  
  const handleSampleDataClick = (sample: SampleDataset) => {
    const blob = new Blob([sample.content], { type: 'text/csv' });
    const file = new File([blob], sample.name, { type: 'text/csv' });
    setSelectedFiles([file]);
  };

  const handleFetchFromUrl = async () => {
    setError(null);
    if (!url) {
      setError('Please enter a URL.');
      return;
    }
    
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
        setError('Please enter a valid URL (starting with http:// or https://).');
        return;
    }

    let fetchUrl = url;
    let fileName = 'data.csv';

    const googleSheetRegex = /docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/;
    const match = url.match(googleSheetRegex);

    if (match) {
        const sheetId = match[1];
        const gidRegex = /gid=([0-9]+)/;
        const gidMatch = url.match(gidRegex);
        const gid = gidMatch ? `&gid=${gidMatch[1]}` : '';
        fetchUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv${gid}`;
        fileName = 'google_sheet.csv';
    } else {
        fetchUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`;
        fileName = url.substring(url.lastIndexOf('/') + 1).split('?')[0] || 'data.csv';
    }

    setIsFetching(true);
    try {
      const response = await fetch(fetchUrl);
      if (!response.ok) {
        let errorMsg = `Failed to fetch data. Server responded with status ${response.status}.`;
        if (match) {
          errorMsg += ' Please ensure your Google Sheet is public ("Anyone with the link").';
        } else {
          errorMsg += ' Please ensure the URL is correct and the resource is publicly available.'
        }
        throw new Error(errorMsg);
      }
      const textContent = await response.text();
      
      const file = new File([textContent], fileName, { type: 'text/csv' });
      
      if (validateFiles([file])) {
          setSelectedFiles([file]);
      }

    } catch (e: any) {
      console.error('Fetch error:', e);
      let errorMessage = 'Could not fetch data from the URL. ';
      if (e.message.includes('Failed to fetch')) {
        errorMessage += 'Please check your network connection, and ensure the URL is correct and publicly accessible.';
      } else {
        errorMessage += e.message;
      }
      setError(errorMessage);
    } finally {
      setIsFetching(false);
    }
  };

  const handleAnalyzeClick = () => {
    if (selectedFiles.length > 0) {
        const subsetToAnalyze = dataSubset === 'manual' ? manualSubsetCount : dataSubset;
        onStartAnalysis(selectedFiles, enableDateAnalysis, parseInt(numVisualizations, 10) || 4, subsetToAnalyze, subsetMode, visualizationDemand, Array.from(preferredCharts).join(', '));
    }
  };

  const handleClearSelection = () => {
      setSelectedFiles([]);
      setError(null);
  };
  
  const handleNumVisualizationsBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    let num = parseInt(e.target.value, 10);
    if (isNaN(num) || num < 1) {
      num = 1;
    } else if (num > 8) {
      num = 8;
    }
    setNumVisualizations(String(num));
  };

  const handleManualSubsetBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    let num = parseInt(e.target.value, 10);
    if (isNaN(num) || num < 1) {
      num = 1;
    }
    setManualSubsetCount(String(num));
  };

  const handlePreferredChartChange = (chartType: string) => {
    setPreferredCharts(prev => {
        const newSet = new Set(prev);
        if (newSet.has(chartType)) {
            newSet.delete(chartType);
        } else {
            newSet.add(chartType);
        }
        return newSet;
    });
  };

  if (selectedFiles.length > 0) {
    const isCsv = selectedFiles.length > 0 && selectedFiles.every(f => f.type === 'text/csv');
    const dataSubsetOptions = [
      { value: 'all', label: 'Full file (sampled if large)' },
      { value: '200', label: '200 entries' },
      { value: '100', label: '100 entries' },
      { value: '50', label: '50 entries' },
    ];

    const chartTypeOptions = [
        { id: 'BAR_CHART', label: 'Bar' },
        { id: 'LINE_CHART', label: 'Line' },
        { id: 'PIE_CHART', label: 'Pie' },
        { id: 'AREA_CHART', label: 'Area' },
        { id: 'SCATTER_CHART', label: 'Scatter' },
        { id: 'TREEMAP', label: 'Treemap' },
        { id: 'GROUPED_BAR_CHART', label: 'Grouped Bar' },
        { id: 'GAUGE_CHART', label: 'Gauge' },
      ];

    return (
      <div className="w-full max-w-3xl mx-auto animate-fade-in-up">
        <div className="bg-white/30 dark:bg-gray-900/30 backdrop-blur-xl border border-white/20 dark:border-gray-800/50 rounded-2xl shadow-2xl p-8">
            <div className="text-center">
                {isCsv ? <FileIcon className="w-12 h-12 mb-4 text-orange-500 dark:text-orange-400 mx-auto" /> : <DocumentTextIcon className="w-12 h-12 mb-4 text-orange-500 dark:text-orange-400 mx-auto" />}
                <h2 className="text-xl font-semibold text-gray-800 dark:text-white">
                  {selectedFiles.length} File{selectedFiles.length > 1 ? 's' : ''} Ready for Analysis
                </h2>
                <div className="mt-4 max-h-32 overflow-y-auto space-y-2 rounded-lg bg-gray-100/50 dark:bg-gray-800/50 p-3 border border-gray-200 dark:border-gray-700/50">
                    {selectedFiles.map((file, index) => (
                        <div key={`${file.name}-${index}`} className="flex items-center text-sm text-gray-600 dark:text-gray-300">
                            {file.type === 'text/csv' ? <FileIcon className="w-4 h-4 mr-2 flex-shrink-0" /> : <DocumentTextIcon className="w-4 h-4 mr-2 flex-shrink-0" />}
                            <span className="truncate" title={file.name}>{file.name}</span>
                        </div>
                    ))}
                </div>
                {selectedFiles.length > 1 && (
                    <p className="text-xs text-amber-600 dark:text-amber-400 mt-3 p-2 bg-amber-500/10 rounded-md">
                        <strong>Note:</strong> Files will be combined for analysis. Ensure they have identical column headers for accurate results.
                    </p>
                )}
            </div>
            <div className="my-6 space-y-6 text-left">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-6">
                  <div>
                      <label htmlFor="date-analysis-toggle" className={`flex items-center ${!isCsv ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}>
                          <input
                              type="checkbox"
                              id="date-analysis-toggle"
                              checked={enableDateAnalysis && isCsv}
                              onChange={(e) => setEnableDateAnalysis(e.target.checked)}
                              disabled={!isCsv}
                              className="h-4 w-4 rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                          />
                          <span className="ml-3 text-sm font-medium text-gray-700 dark:text-gray-300">
                              Enable date filtering
                          </span>
                      </label>
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">{isCsv ? 'Auto-identify a date column for time-based filtering.' : 'Date filtering is only available for CSV files.'}</p>
                  </div>
                  <div>
                      <label htmlFor="num-visualizations" className="flex items-center">
                          <span className="mr-3 text-sm font-medium text-gray-700 dark:text-gray-300">
                              Visualizations
                          </span>
                          <input
                              type="number"
                              id="num-visualizations"
                              value={numVisualizations}
                              onChange={(e) => setNumVisualizations(e.target.value)}
                              onBlur={handleNumVisualizationsBlur}
                              min="1"
                              max="8"
                              className="w-20 text-center rounded border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 focus:ring-orange-500 focus:border-orange-500"
                          />
                      </label>
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">Choose how many charts to generate (1-8).</p>
                  </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-900 dark:text-white">Chart Preferences (Optional)</label>
                <fieldset className="mt-2">
                    <legend className="sr-only">Preferred chart types</legend>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {chartTypeOptions.map(option => (
                        <div key={option.id} className="flex items-center">
                            <input
                                id={`chart-type-${option.id}`}
                                name="chart-type"
                                type="checkbox"
                                value={option.id}
                                checked={preferredCharts.has(option.id)}
                                onChange={() => handlePreferredChartChange(option.id)}
                                className="h-4 w-4 rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                            />
                            <label htmlFor={`chart-type-${option.id}`} className="ml-2 block text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
                                {option.label}
                            </label>
                        </div>
                        ))}
                    </div>
                </fieldset>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">Guide the AI by selecting preferred chart types.</p>
              </div>

              <div>
                  <label htmlFor="visualization-demand" className="text-sm font-medium text-gray-900 dark:text-white">
                      Specific Instructions (Optional)
                  </label>
                  <textarea
                      id="visualization-demand"
                      rows={3}
                      value={visualizationDemand}
                      onChange={(e) => setVisualizationDemand(e.target.value)}
                      placeholder="e.g., 'Show revenue trends over time' or 'Pie chart of genre distribution.'"
                      className="mt-2 block w-full rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 shadow-sm focus:border-orange-500 focus:ring-orange-500 sm:text-sm"
                  />
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">The AI will try to match your request. Be specific for best results.</p>
              </div>

              {isCsv && (
                <div>
                    <label className="text-sm font-medium text-gray-900 dark:text-white">Analyze a Subset of Data</label>
                    <fieldset className="mt-2">
                    <legend className="sr-only">Data subset to analyze</legend>
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                        {dataSubsetOptions.map(option => (
                        <div key={option.value} className="flex items-center">
                            <input
                            id={`subset-${option.value}`}
                            name="data-subset"
                            type="radio"
                            value={option.value}
                            checked={dataSubset === option.value}
                            onChange={(e) => setDataSubset(e.target.value)}
                            className="h-4 w-4 text-orange-600 border-gray-300 dark:border-gray-700 focus:ring-orange-500"
                            />
                            <label htmlFor={`subset-${option.value}`} className="ml-2 block text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
                            {option.label}
                            </label>
                        </div>
                        ))}
                        <div className="flex items-center">
                            <input
                                id="subset-manual"
                                name="data-subset"
                                type="radio"
                                value="manual"
                                checked={dataSubset === 'manual'}
                                onChange={(e) => setDataSubset(e.target.value)}
                                className="h-4 w-4 text-orange-600 border-gray-300 dark:border-gray-700 focus:ring-orange-500"
                            />
                            <label htmlFor="manual-subset-count" className="ml-2 mr-2 block text-sm text-gray-700 dark:text-gray-300 cursor-pointer">Custom:</label>
                            <input
                                type="number"
                                id="manual-subset-count"
                                value={manualSubsetCount}
                                onChange={(e) => {
                                    setDataSubset('manual');
                                    setManualSubsetCount(e.target.value);
                                }}
                                onBlur={handleManualSubsetBlur}
                                onClick={() => setDataSubset('manual')}
                                min="1"
                                className="w-24 text-center rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 shadow-sm focus:border-orange-500 focus:ring-orange-500 sm:text-sm"
                                aria-label="Manual number of entries"
                            />
                            <label htmlFor="manual-subset-count" className="ml-2 block text-sm text-gray-700 dark:text-gray-300 cursor-pointer">entries</label>
                        </div>
                    </div>
                    </fieldset>
                    
                    {dataSubset !== 'all' && (
                    <div className="mt-4">
                        <label className="text-sm font-medium text-gray-900 dark:text-white">Analyze From</label>
                        <fieldset className="mt-2">
                            <legend className="sr-only">Subset mode</legend>
                            <div className="flex items-center gap-x-6">
                                <div className="flex items-center">
                                    <input id="mode-last" name="subset-mode" type="radio" value="last" checked={subsetMode === 'last'} onChange={() => setSubsetMode('last')} className="h-4 w-4 text-orange-600 border-gray-300 dark:border-gray-700 focus:ring-orange-500" />
                                    <label htmlFor="mode-last" className="ml-2 block text-sm text-gray-700 dark:text-gray-300 cursor-pointer">End of file (most recent)</label>
                                </div>
                                <div className="flex items-center">
                                    <input id="mode-first" name="subset-mode" type="radio" value="first" checked={subsetMode === 'first'} onChange={() => setSubsetMode('first')} className="h-4 w-4 text-orange-600 border-gray-300 dark:border-gray-700 focus:ring-orange-500" />
                                    <label htmlFor="mode-first" className="ml-2 block text-sm text-gray-700 dark:text-gray-300 cursor-pointer">Start of file</label>
                                </div>
                            </div>
                        </fieldset>
                    </div>
                    )}
                    
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">For large datasets, analyzing a subset can be faster.</p>
                </div>
              )}
            </div>

            {error && (
              <p className="text-sm text-red-500 dark:text-red-400 my-4 text-center">{error}</p>
            )}
            <div className="flex items-center justify-center space-x-4">
                <button
                    onClick={handleClearSelection}
                    className="px-6 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white/80 dark:bg-gray-800/80 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500"
                >
                    Clear Selection
                </button>
                <button
                    onClick={handleAnalyzeClick}
                    className="px-6 py-2 text-sm font-medium text-white bg-orange-600 rounded-md hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500"
                >
                    Analyze File
                </button>
            </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center w-full animate-fade-in-up">
      <div className="flex flex-col lg:flex-row items-center justify-center gap-12 lg:gap-16 w-full max-w-6xl mx-auto px-4 py-12 lg:py-8">
        <div className="w-full lg:w-1/2 text-center lg:text-left">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-gray-900 dark:text-white leading-tight tracking-tight">
            Turn Your Files Into <span className="text-orange-500">Insights</span> Instantly
          </h1>
          <p className="mt-6 max-w-xl mx-auto lg:mx-0 text-lg text-gray-600 dark:text-gray-300">
            Upload CSV, PDF or Image files, paste a link, or use a sample set to automatically generate a powerful, interactive dashboard with Google Gemini.
          </p>
          <div className="mt-8 flex gap-4 justify-center lg:justify-start">
              <button
                  onClick={() => document.getElementById('upload-section')?.scrollIntoView({ behavior: 'smooth' })}
                  className="px-8 py-3 text-lg font-semibold text-white bg-orange-600 rounded-lg hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 shadow-lg transform hover:scale-105 transition-transform"
              >
                  Get Started
              </button>
          </div>
        </div>
        <div className="w-full lg:w-1/2">
            <DataVizGraphic />
        </div>
      </div>
      
      <div id="upload-section" className="w-full max-w-3xl mt-12 scroll-mt-20">
        <div className="bg-white/30 dark:bg-gray-900/30 backdrop-blur-xl border border-white/20 dark:border-gray-800/50 rounded-2xl shadow-2xl p-8">
            <label 
                htmlFor="dropzone-file"
                className={`flex flex-col items-center justify-center w-full h-52 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${
                isDragging ? 'border-orange-500 bg-orange-50/50 dark:bg-gray-800/50' : 'border-gray-400/80 dark:border-gray-600/80 bg-gray-50/20 dark:bg-gray-900/20 hover:bg-gray-100/30 dark:hover:bg-gray-800/30'
                } ${error ? 'border-red-500' : ''}`}
                onDragEnter={handleDragEnter}
                onDragLeave={handleDragLeave}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                aria-label="File upload zone"
            >
                <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center">
                    <UploadIcon className="w-10 h-10 mb-4 text-gray-500 dark:text-gray-400" />
                    <p className="mb-2 text-lg text-gray-600 dark:text-gray-300">
                    <span className="font-semibold text-orange-500 dark:text-orange-400">Click to upload</span> or drag and drop file(s)
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">CSV, PDF, or Image files (Max 99MB per file)</p>
                </div>
                <input id="dropzone-file" type="file" className="hidden" accept=".csv,.pdf,.png,.jpeg,.jpg,.webp" onChange={handleFileChange} multiple />
            </label>
            
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center" aria-hidden="true">
                <div className="w-full border-t border-gray-300/50 dark:border-gray-700/50" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-white/0 px-4 text-sm font-medium text-gray-600 dark:text-gray-300 backdrop-blur-sm">
                  OR
                </span>
              </div>
            </div>

            <div>
               <label htmlFor="url-input" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                   Analyze from a URL (e.g., public CSV or Google Sheet)
               </label>
               <div className="flex gap-2">
                  <input
                    id="url-input"
                    type="url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleFetchFromUrl()}
                    placeholder="https://..."
                    className="flex-grow px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-orange-500"
                    aria-label="CSV file URL or Google Sheet link"
                  />
                  <button
                    onClick={handleFetchFromUrl}
                    disabled={isFetching}
                    className="flex items-center px-4 py-2 text-sm font-medium text-white bg-orange-600 rounded-md hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 disabled:opacity-50 disabled:cursor-wait"
                  >
                    <LinkIcon className="h-4 w-4 mr-2" />
                    {isFetching ? 'Fetching...' : 'Fetch'}
                  </button>
               </div>
            </div>
            {error && (
                <p className="text-sm text-red-500 dark:text-red-400 mt-4 text-center">{error}</p>
            )}
        </div>
      </div>
      
      <div className="mt-20 text-center w-full max-w-5xl">
        <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Not Sure Where to Start?</h2>
        <p className="mt-2 text-lg text-gray-600 dark:text-gray-400">Try one of our sample datasets to see the magic.</p>
        <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-3">
          {sampleDatasets.map((sample) => (
            <SampleDatasetCard key={sample.name} sample={sample} onClick={handleSampleDataClick} />
          ))}
        </div>
      </div>

      <div className="mt-24 pb-8 text-center">
        <a
          href="https://ai.google.dev/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
          aria-label="Powered by Google Gemini"
        >
          <GoogleIcon className="w-5 h-5" />
          Powered by Google Gemini
        </a>
        <p className="mt-2 text-xs text-gray-400 dark:text-gray-500">
          by Mentors Eduserv
        </p>
      </div>
    </div>
  );
};

export default FileUpload;
