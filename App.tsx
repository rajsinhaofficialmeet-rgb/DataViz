import React, { useState, useCallback, useEffect } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import type { AnalysisResult, DateColumnInfo, Visualization, PdfExportOptions, PdfChart, HistoryItem } from './types';
import { analyzeCsvData, analyzeVisualFile } from './services/geminiService';
import { getHistory, addAnalysisToHistory, deleteAnalysisFromHistory, clearAllHistory } from './services/historyService';
import FileUpload from './components/FileUpload';
import Dashboard from './components/Dashboard';
import DateRangeFilter from './components/DateRangeFilter';
import { LogoIcon, ErrorIcon, DownloadIcon, SunIcon, MoonIcon, ExportIcon, InformationCircleIcon, ImageIcon, ClearIcon, HistoryIcon } from './components/icons';
import PdfEditorModal from './components/PdfEditorModal';
import AboutModal from './components/AboutModal';
import ComparisonModal from './components/ComparisonModal';
import DashboardSkeleton from './components/DashboardSkeleton';
import GlobalSearchBar from './components/GlobalSearchBar';
import HistoryModal from './components/HistoryModal';


const sampleCsvData = (csvContent: string): string => {
  const MAX_LINES = 1000; // Increased for larger samples
  const PREVIEW_LINES = 100; // Increased for larger samples
  const MAX_CHARS = 50000; // Increased for larger samples, well within model context limits

  const lines = csvContent.trim().split('\n');
  let sampledLines: string[];

  if (lines.length > MAX_LINES) {
    const header = lines[0];
    const firstChunk = lines.slice(1, PREVIEW_LINES + 1);
    const remainingLines = lines.slice(PREVIEW_LINES + 1);
    
    const requiredSample = MAX_LINES - PREVIEW_LINES - 1;

    const shuffled = remainingLines.sort(() => 0.5 - Math.random());
    const sample = shuffled.slice(0, requiredSample);

    sampledLines = [header, ...firstChunk, ...sample];
  } else {
    sampledLines = lines;
  }
  
  // Truncate by character limit if necessary, ensuring full lines are kept.
  let truncatedContent = '';
  for (const line of sampledLines) {
      if (truncatedContent.length + line.length + 1 > MAX_CHARS) { // +1 for newline
          break;
      }
      truncatedContent += line + '\n';
  }

  // Ensure we return something meaningful, at least header and first row.
  const finalLines = truncatedContent.trim().split('\n');
  if (finalLines.length < 2 && lines.length > 1) {
      return lines.slice(0, 2).join('\n');
  }

  return truncatedContent.trim();
};

const readFileAsText = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(reader.error);
        reader.readAsText(file);
    });
};

const readFileAsBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });
};

const applyPdfPrintStyles = (element: HTMLElement) => {
  // Select all potential text-containing elements to enhance their visibility in the PDF.
  element.querySelectorAll('p, h2, h3, li, span').forEach(el => {
    const htmlEl = el as HTMLElement;
    
    // Skip if it contains an SVG (likely an icon wrapper)
    if (htmlEl.querySelector('svg')) return;

    // --- FONT COLOR ---
    // Preserve specific colors for trend/insight headers.
    const classList = htmlEl.classList;
    const isSpecialColor = 
      classList.contains('text-green-600') ||
      classList.contains('text-red-600');
      
    if (!isSpecialColor) {
      htmlEl.style.color = '#111827'; // Force tailwind gray-900 for high contrast
    }

    // --- FONT SIZE & LINE HEIGHT ---
    // Don't resize the huge KPI values, which are handled separately for clipping.
    const isKpiValue = classList.contains('text-2xl') || classList.contains('text-3xl');
    if (!isKpiValue) {
      const currentSize = parseFloat(window.getComputedStyle(htmlEl).fontSize);
      // Only increase size for typical body/subtitle text to avoid making large headers huge.
      if (!isNaN(currentSize) && currentSize > 10 && currentSize < 22) {
        htmlEl.style.fontSize = `${currentSize * 1.15}px`; // 15% increase
        htmlEl.style.lineHeight = '1.45';
      }
    }

    // Prevent text clipping by ensuring containers can expand.
    // This is especially for paragraphs that might have their content size increased.
    if (htmlEl.tagName.toLowerCase() === 'p' || htmlEl.tagName.toLowerCase() === 'li') {
        htmlEl.style.overflow = 'visible';
        htmlEl.style.height = 'auto';
        htmlEl.style.maxHeight = 'none';
        htmlEl.style.whiteSpace = 'pre-wrap'; // Use pre-wrap to respect newlines and wrap text.
        htmlEl.style.wordBreak = 'break-word';
    }
  });
};


const App: React.FC = () => {
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [initialAnalysis, setInitialAnalysis] = useState<AnalysisResult | null>(null);
  const [progress, setProgress] = useState<{ percentage: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fileNames, setFileNames] = useState<string[]>([]);
  const [csvData, setCsvData] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [isExportingPng, setIsExportingPng] = useState<boolean>(false);
  const [dashboardTitle, setDashboardTitle] = useState<string>('');
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [showDataTable, setShowDataTable] = useState<boolean>(true);
  const [isPdfEditorOpen, setIsPdfEditorOpen] = useState(false);
  const [isAboutModalOpen, setIsAboutModalOpen] = useState(false);
  const [pdfExportShowLabels, setPdfExportShowLabels] = useState<boolean>(true);

  const [dateColumnInfo, setDateColumnInfo] = useState<DateColumnInfo | null>(null);
  const [selectedDateRange, setSelectedDateRange] = useState<{ from: string; to: string } | null>(null);
  const [isFiltering, setIsFiltering] = useState<boolean>(false);

  const [comparisonCharts, setComparisonCharts] = useState<Set<number>>(new Set());
  const [isComparisonModalOpen, setIsComparisonModalOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState<string>('');
  
  const [analysisHistory, setAnalysisHistory] = useState<HistoryItem[]>([]);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [analysisType, setAnalysisType] = useState<'csv' | 'visual' | null>(null);


  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    if (isPdfEditorOpen) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [isPdfEditorOpen]);

  useEffect(() => {
    // This hook manages a class on the body to show/hide the animated background
    if (analysis) {
      document.body.classList.add('dashboard-visible');
    } else {
      document.body.classList.remove('dashboard-visible');
    }

    // Cleanup function to remove the class when the component unmounts
    return () => {
        document.body.classList.remove('dashboard-visible');
    };
  }, [analysis]);
  
  useEffect(() => {
    setAnalysisHistory(getHistory());
  }, []);

  const toggleTheme = () => {
    setTheme(prevTheme => (prevTheme === 'light' ? 'dark' : 'light'));
  };

  const generateTitleFromFiles = (files: File[]): string => {
    if (files.length === 1) {
        return files[0].name
            .replace(/\.(csv|pdf|png|jpg|jpeg|webp)$/i, '')
            .replace(/[_-]/g, ' ')
            .replace(/\b\w/g, l => l.toUpperCase());
    }
    return `${files.length} Files Combined Analysis`;
  };

  const handleStartAnalysis = useCallback(async (files: File[], analyzeForDates: boolean, numVisualizations: number, dataSubset: string, subsetMode: 'first' | 'last', visualizationDemand: string, preferredCharts: string) => {
    if (!files || files.length === 0) return;

    resetState();
    const currentFileNames = files.map(f => f.name);
    const currentDashboardTitle = generateTitleFromFiles(files);
    setFileNames(currentFileNames);
    setDashboardTitle(currentDashboardTitle);
    setProgress({ percentage: 0, message: `Preparing to read ${files.length} file(s)...` });
    
    const areFilesCsv = files.every(f => f.type === 'text/csv');
    const currentAnalysisType = areFilesCsv ? 'csv' : 'visual';
    setAnalysisType(currentAnalysisType);

    let progressInterval: number | undefined;

    try {
        let result: AnalysisResult;
        let csvForAnalysis: string = ''; // This will hold the sampled/subset data for history
        
        progressInterval = window.setInterval(() => {
            setProgress(prev => {
              if (!prev || prev.percentage >= 95) {
                if (progressInterval) clearInterval(progressInterval);
                return prev;
              }
              const increment = Math.max(1, Math.floor((95 - prev.percentage) / 20));
              return {
                ...prev,
                percentage: prev.percentage + increment,
                message: 'Gemini is crunching the numbers...'
              };
            });
          }, 300);

        if (areFilesCsv) {
            const fileContents = await Promise.all(files.map(readFileAsText));
            setProgress({ percentage: 20, message: 'Combining files...' });

            const combineCsvs = (contents: string[], filesRef: File[]): string => {
                if (contents.length === 0) return "";
                if (contents.length === 1) return contents[0].trim();
                const header = contents[0].trim().split('\n')[0];
                const dataRows = contents.flatMap((content) => content.trim().split('\n').slice(1));
                for(let i = 1; i < contents.length; i++) {
                    if(contents[i].trim().split('\n')[0] !== header) {
                        console.warn(`File ${filesRef[i].name} has a different header.`);
                    }
                }
                return [header, ...dataRows].join('\n');
            };

            const combinedCsvContent = combineCsvs(fileContents, files);
            setCsvData(combinedCsvContent);

            setProgress({ percentage: 25, message: 'Preparing data for analysis...' });
            
            if (dataSubset === 'all') {
              csvForAnalysis = sampleCsvData(combinedCsvContent);
            } else {
              const lines = combinedCsvContent.trim().split('\n');
              const header = lines[0];
              const dataRows = lines.slice(1);
              const rowCount = parseInt(dataSubset, 10);
              const subsetRows = subsetMode === 'first' ? dataRows.slice(0, rowCount) : dataRows.slice(-rowCount);
              csvForAnalysis = [header, ...subsetRows].join('\n');
            }
            
            setProgress({ percentage: 30, message: 'Contacting Gemini for analysis...' });
            result = await analyzeCsvData(csvForAnalysis, analyzeForDates, undefined, numVisualizations, visualizationDemand, preferredCharts);

        } else {
            const file = files[0];
            setProgress({ percentage: 20, message: `Reading ${file.name}...` });
            
            const fileDataUrl = await readFileAsBase64(file);
            const base64Data = fileDataUrl.split(',')[1];

            setProgress({ percentage: 30, message: 'Contacting Gemini for analysis...' });
            result = await analyzeVisualFile(
                { data: base64Data, mimeType: file.type },
                numVisualizations,
                visualizationDemand,
                preferredCharts
            );
        }
        
        if (progressInterval) clearInterval(progressInterval);
        
        setProgress({ percentage: 100, message: 'Analysis complete!' });
        
        const newHistoryItem: HistoryItem = {
            id: Date.now(),
            timestamp: new Date().toISOString(),
            fileNames: currentFileNames,
            dashboardTitle: currentDashboardTitle,
            analysis: result,
            csvData: csvForAnalysis, // Store the smaller, sampled/subset data
            analysisType: currentAnalysisType,
        };
        addAnalysisToHistory(newHistoryItem);
        setAnalysisHistory(prev => [newHistoryItem, ...prev]);
        
        setTimeout(() => {
          setAnalysis(result);
          setInitialAnalysis(result);
          if (result.dateColumnInfo) {
            setDateColumnInfo(result.dateColumnInfo);
            setSelectedDateRange({
                from: result.dateColumnInfo.minDate,
                to: result.dateColumnInfo.maxDate,
            });
          }
          setProgress(null);
        }, 500);

      } catch (e) {
        console.error(e);
        const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred during analysis.';
        setError(`Failed to process files. ${errorMessage}`);
        setProgress(null);
      } finally {
        if (progressInterval) clearInterval(progressInterval);
      }
  }, []);

  const resetState = () => {
    setAnalysis(null);
    setInitialAnalysis(null);
    setError(null);
    setProgress(null);
    setFileNames([]);
    setCsvData(null);
    setDashboardTitle('');
    setShowDataTable(true);
    setDateColumnInfo(null);
    setSelectedDateRange(null);
    setIsFiltering(false);
    setComparisonCharts(new Set());
    setIsComparisonModalOpen(false);
    setGlobalSearchQuery('');
    setAnalysisType(null);
  };

  const handleDateFilterApply = async () => {
    if (!csvData || !dateColumnInfo || !selectedDateRange) return;

    setIsFiltering(true);
    setError(null);
    // Note: We don't set global progress here, to use per-chart indicators
    
    try {
      const lines = csvData.trim().split('\n');
      const header = lines[0];
      const headerParts = header.split(',').map(h => h.trim());
      const dateColumnIndex = headerParts.findIndex(h => h === dateColumnInfo.columnName);

      if (dateColumnIndex === -1) {
        throw new Error(`Date column "${dateColumnInfo.columnName}" not found in CSV header.`);
      }
      
      const startDate = new Date(selectedDateRange.from + 'T00:00:00Z');
      const endDate = new Date(selectedDateRange.to + 'T23:59:59Z');

      const filteredRows = lines.slice(1).filter(line => {
        const values = line.split(',');
        const dateStr = values[dateColumnIndex];
        if (!dateStr) return false;
        const rowDate = new Date(dateStr);
        return !isNaN(rowDate.getTime()) && rowDate >= startDate && rowDate <= endDate;
      });

      if (filteredRows.length === 0) {
        throw new Error("No data found in the selected date range. Please select a different range.");
      }

      const filteredCsv = [header, ...filteredRows].join('\n');
      const sampledFilteredCsv = sampleCsvData(filteredCsv);
      const result = await analyzeCsvData(sampledFilteredCsv, true, selectedDateRange, initialAnalysis?.visualizations.length); // Always analyze for dates on re-analysis
      
      // Preserve any chart customizations from the initial analysis
      if (initialAnalysis) {
        result.visualizations = result.visualizations.map((newVis, index) => ({
          ...newVis,
          ...initialAnalysis.visualizations[index] && { // only copy over if it exists
            colorPalette: initialAnalysis.visualizations[index].colorPalette,
            lineType: initialAnalysis.visualizations[index].lineType,
            barRadius: initialAnalysis.visualizations[index].barRadius,
            title: initialAnalysis.visualizations[index].title,
            description: initialAnalysis.visualizations[index].description,
            xKey: initialAnalysis.visualizations[index].xKey,
            yKeys: initialAnalysis.visualizations[index].yKeys,
          }
        }));
      }
      setAnalysis(result);

    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : 'An unknown error occurred during filtering.');
    } finally {
      setIsFiltering(false);
    }
  };

  const handleClearFilter = () => {
    if (!initialAnalysis) return;
    setAnalysis(initialAnalysis);
    if (initialAnalysis.dateColumnInfo) {
      setSelectedDateRange({
        from: initialAnalysis.dateColumnInfo.minDate,
        to: initialAnalysis.dateColumnInfo.maxDate
      });
    }
  };
  
  const handleExportCsv = () => {
    if (!csvData || fileNames.length === 0) return;
    const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      const downloadName = fileNames.length > 1 ? 'combined_dashboard_data.csv' : fileNames[0];
      link.setAttribute('download', downloadName);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleExportPagePng = async () => {
    const dashboardElement = document.getElementById('dashboard-content');
    if (!dashboardElement || isExportingPng) return;
  
    // Store original setting and force labels ON for this export
    const originalLabelSetting = pdfExportShowLabels;
    setPdfExportShowLabels(true);
    setIsExportingPng(true);
  
    // This delay allows React to re-render with labels enabled and theme changed before capture
    await new Promise(resolve => setTimeout(resolve, 100));
  
    const wasDark = document.documentElement.classList.contains('dark');
    if (wasDark) {
      document.documentElement.classList.remove('dark');
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  
    try {
      const scrollX = window.scrollX;
      const scrollY = window.scrollY;
  
      const canvas = await html2canvas(dashboardElement, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#f9fafb', // bg-gray-50
        logging: false,
        scrollX: scrollX,
        scrollY: scrollY,
      });
  
      const link = document.createElement('a');
      link.download = `${dashboardTitle.replace(/\s+/g, '_') || 'dashboard'}.png`;
      link.href = canvas.toDataURL('image/png');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
  
    } catch (error) {
      console.error("PNG page export failed:", error);
      setError("An error occurred while exporting the PNG. Please try again.");
    } finally {
      setIsExportingPng(false);
      // Restore the original label setting after export is complete
      setPdfExportShowLabels(originalLabelSetting);
      if (wasDark) {
        document.documentElement.classList.add('dark');
      }
    }
  };

  const handleGeneratePdf = async (options: PdfExportOptions) => {
    const dashboardElement = document.getElementById('dashboard-content');
    if (!dashboardElement || isDownloading || options.chartsToInclude.length === 0) return;
  
    setPdfExportShowLabels(options.showDataLabels);
    setIsPdfEditorOpen(false);
    setIsDownloading(true);
  
    const wasDark = document.documentElement.classList.contains('dark');
    if (wasDark) {
      document.documentElement.classList.remove('dark');
    }
    await new Promise(resolve => setTimeout(resolve, 100));
  
    let multiPageClone: HTMLElement | null = null;
  
    try {
      const scrollX = window.scrollX;
      const scrollY = window.scrollY;

      if (options.pageLayoutMode === 'single') {
        const singlePageClone = dashboardElement.cloneNode(true) as HTMLElement;
        singlePageClone.style.position = 'absolute';
        singlePageClone.style.left = '-9999px';
        singlePageClone.style.top = '0';
        singlePageClone.style.width = dashboardElement.offsetWidth + 'px';
        singlePageClone.style.height = 'auto';
        singlePageClone.style.backgroundColor = 'white';
        singlePageClone.style.padding = '24px';
        document.body.appendChild(singlePageClone);
        await new Promise(resolve => setTimeout(resolve, 50));
  
        const originalChartElements = Array.from(dashboardElement.querySelectorAll('[data-printable="chart-card"]')) as HTMLElement[];
        const chartContainerInClone = singlePageClone.querySelector('.grid.grid-cols-1.lg\\:grid-cols-2');
  
        if (chartContainerInClone) {
          chartContainerInClone.innerHTML = '';
          const chartsToPrint = options.chartsToInclude.map(chart => originalChartElements[chart.originalIndex]);
          chartsToPrint.forEach(chartEl => {
            chartContainerInClone.appendChild(chartEl.cloneNode(true));
          });
        }
  
        const canvas = await html2canvas(singlePageClone, {
          scale: 2,
          useCORS: true,
          logging: false,
          scrollX: scrollX,
          scrollY: scrollY,
        });
        document.body.removeChild(singlePageClone);
  
        const MARGIN = 10; // 10mm margin on each side
        const pdf = new jsPDF('p', 'mm', 'a4');

        const pageWidth = pdf.internal.pageSize.getWidth() - MARGIN * 2;
        const pageHeight = pdf.internal.pageSize.getHeight() - MARGIN * 2;

        const imgWidth = canvas.width;
        const imgHeight = canvas.height;
        const imgAspectRatio = imgWidth / imgHeight;

        let finalImgWidth, finalImgHeight;
        
        // Check if the image fits better scaled to width or height to fit within the page
        if ((pageWidth / imgAspectRatio) <= pageHeight) {
            // Fit to width
            finalImgWidth = pageWidth;
            finalImgHeight = pageWidth / imgAspectRatio;
        } else {
            // Fit to height
            finalImgHeight = pageHeight;
            finalImgWidth = pageHeight * imgAspectRatio;
        }

        // Center the image on the page
        const x = MARGIN + (pageWidth - finalImgWidth) / 2;
        const y = MARGIN + (pageHeight - finalImgHeight) / 2;

        pdf.addImage(canvas.toDataURL('image/png'), 'PNG', x, y, finalImgWidth, finalImgHeight);
        pdf.save(`${dashboardTitle.replace(/\s+/g, '_') || 'dashboard'}.pdf`);
      
      } else {
        // --- MULTI-PAGE LOGIC ---
        const marginMap = { small: 5, medium: 10, large: 15 };
        const pageMargin = marginMap[options.margin];
        const orientation = options.orientation === 'portrait' ? 'p' : 'l';
  
        multiPageClone = dashboardElement.cloneNode(true) as HTMLElement;
        multiPageClone.style.width = dashboardElement.offsetWidth + 'px';
        multiPageClone.style.position = 'absolute';
        multiPageClone.style.left = '-9999px';
        multiPageClone.style.top = '0px';
        document.body.appendChild(multiPageClone);
        
        // Enhance text styles for better PDF readability before capturing.
        applyPdfPrintStyles(multiPageClone);
        
        await new Promise(resolve => setTimeout(resolve, 50));
  
        const pdf = new jsPDF(orientation, 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        const contentWidth = pdfWidth - pageMargin * 2;
        const columnGap = 8;
        const rowGap = 8;
        let currentY = pageMargin;
  
        const canvasOptions = {
          scale: 3,
          useCORS: true,
          backgroundColor: '#ffffff',
          logging: false,
          scrollX: scrollX,
          scrollY: scrollY,
        };
  
        const addRow = async (elements: (HTMLElement | null)[]) => {
          if (elements.every(el => el === null)) return;
  
          const numColumns = elements.length;
          const colWidth = (contentWidth - columnGap * (numColumns - 1)) / numColumns;
          
          const canvases = await Promise.all(elements.map(el => el ? html2canvas(el, canvasOptions) : null));
          const heights = canvases.map(c => c ? c.height * (colWidth / c.width) : 0);
          const rowHeight = Math.max(...heights);
  
          if (currentY > pageMargin && currentY + rowHeight > pdfHeight - pageMargin) {
            pdf.addPage();
            currentY = pageMargin;
          }
  
          canvases.forEach((canvas, index) => {
            if (canvas) {
              pdf.addImage(canvas.toDataURL('image/png'), 'PNG', pageMargin + (colWidth + columnGap) * index, currentY, colWidth, heights[index]);
            }
          });
          currentY += rowHeight + rowGap;
        };
  
        const kpiGridElement = multiPageClone.querySelector('[data-printable="kpi-card-grid"]') as HTMLElement;
        const summaryElement = multiPageClone.querySelector('[data-printable="insight-card"] > div:nth-child(1)') as HTMLElement;
        const insightsElement = multiPageClone.querySelector('[data-printable="insight-card"] > div:nth-child(2)') as HTMLElement;
        
        const allChartElements = Array.from(multiPageClone.querySelectorAll('[data-printable="chart-card"]')) as HTMLElement[];
        const chartsToPrintElements = options.chartsToInclude.map(chart => allChartElements[chart.originalIndex]);
  
        pdf.setFontSize(22);
        pdf.setTextColor(30);
        pdf.setFont('helvetica', 'bold');
        pdf.text(dashboardTitle || 'Analysis Report', pageMargin, currentY + 5);
        currentY += 15;
  
        if (kpiGridElement) {
          const kpiCardElements = Array.from(kpiGridElement.children) as HTMLElement[];
          if (kpiCardElements.length > 0) {
            // Before rendering, modify KPI card styles to prevent large numbers from being cut off.
            kpiCardElements.forEach(card => {
                const valueElement = card.querySelector('p.text-2xl, p.text-3xl');
                if (valueElement) {
                    // Remove truncation and allow text to wrap.
                    valueElement.classList.remove('truncate');
                    const element = valueElement as HTMLElement;
                    element.style.whiteSpace = 'normal';
                    element.style.overflowWrap = 'break-word';
                    element.style.wordBreak = 'break-word'; // For long numbers without spaces
                    // Also, let's reduce the font-size slightly as a fallback.
                    element.style.fontSize = '1.75rem';
                    element.style.lineHeight = '2rem';
                }
            });
            // Use a fixed layout of 2 columns for portrait, up to 4 for landscape to avoid crowding.
            const kpiColumns = orientation === 'p' ? 2 : Math.min(kpiCardElements.length, 4);
            
            // Loop through KPI cards in chunks based on the number of columns and add each chunk as a row.
            for (let i = 0; i < kpiCardElements.length; i += kpiColumns) {
              const rowKPIs = kpiCardElements.slice(i, i + kpiColumns);
              await addRow(rowKPIs);
            }
          }
        }
        await addRow([summaryElement, insightsElement]);
        
        // Determine layout for charts based on user's selection
        let columnsPerPage: number;
        switch (options.layout) {
            case '1-col': columnsPerPage = 1; break;
            case '3-col': columnsPerPage = 3; break;
            case '2x2-grid': columnsPerPage = 2; break;
            case '3x2-grid': columnsPerPage = 3; break;
            case '2x3-grid': columnsPerPage = 2; break;
            case '2-col': 
            default: columnsPerPage = 2; break;
        }

        // Add all selected charts sequentially in rows, letting the addRow function handle page breaks automatically.
        // This is more efficient than the previous logic which forced a page break.
        for (let i = 0; i < chartsToPrintElements.length; i += columnsPerPage) {
            const rowCharts = chartsToPrintElements.slice(i, i + columnsPerPage);
            await addRow(rowCharts);
        }
  
        const pageCount = pdf.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
          pdf.setPage(i);
          pdf.setFontSize(9);
          pdf.setTextColor(150);
          pdf.text(`${dashboardTitle || 'Analysis Report'}`, pageMargin, pdfHeight - (pageMargin / 2), { align: 'left' });
          pdf.text(`Generated by Mentors Eduserv`, pdfWidth / 2, pdfHeight - (pageMargin / 2), { align: 'center' });
          pdf.text(`Page ${i} of ${pageCount}`, pdfWidth - pageMargin, pdfHeight - (pageMargin / 2), { align: 'right' });
        }
  
        pdf.save(`${dashboardTitle.replace(/\s+/g, '_') || 'dashboard'}.pdf`);
      }
    } catch (error) {
      console.error("PDF generation failed:", error);
      setError("An error occurred while generating the PDF. Please try again.");
    } finally {
      setIsDownloading(false);
      if (multiPageClone) document.body.removeChild(multiPageClone);
      if (wasDark) {
        document.documentElement.classList.add('dark');
      }
    }
  };

  const handleUpdateVisualization = (index: number, updatedVis: Visualization) => {
    const update = (prev: AnalysisResult | null) => {
        if (!prev) return null;
        const newVisualizations = [...prev.visualizations];
        newVisualizations[index] = updatedVis;
        return { ...prev, visualizations: newVisualizations };
    };
    setAnalysis(update);
    setInitialAnalysis(update); // Keep customizations even after clearing filters
  };

  const handleToggleComparisonChart = useCallback((index: number) => {
    setComparisonCharts(prev => {
        const newSet = new Set(prev);
        if (newSet.has(index)) {
            newSet.delete(index);
        } else {
            newSet.add(index);
        }
        return newSet;
    });
  }, []);

  const handleClearComparison = useCallback(() => {
      setComparisonCharts(new Set());
  }, []);

  const handleDeleteHistoryItem = useCallback((id: number) => {
    setAnalysisHistory(deleteAnalysisFromHistory(id));
  }, []);

  const handleClearHistory = useCallback(() => {
    clearAllHistory();
    setAnalysisHistory([]);
  }, []);

  const handleLoadFromHistory = useCallback((id: number) => {
    const itemToLoad = analysisHistory.find(item => item.id === id);
    if (itemToLoad) {
        resetState();
        setAnalysis(itemToLoad.analysis);
        setInitialAnalysis(itemToLoad.analysis);
        setFileNames(itemToLoad.fileNames);
        setDashboardTitle(itemToLoad.dashboardTitle);

        // Handle both old and new history item formats
        const type = itemToLoad.analysisType || (itemToLoad.csvData.startsWith('data:') ? 'visual' : 'csv');
        setAnalysisType(type);

        if (type === 'csv') {
          // For old items, this might be large, but there's nothing I can do about already-saved data.
          // For new items, this will be the smaller, sampled data.
          setCsvData(itemToLoad.csvData);
        } else { // 'visual'
          setCsvData(null);
        }
        
        if (itemToLoad.analysis.dateColumnInfo) {
            setDateColumnInfo(itemToLoad.analysis.dateColumnInfo);
            setSelectedDateRange({
                from: itemToLoad.analysis.dateColumnInfo.minDate,
                to: itemToLoad.analysis.dateColumnInfo.maxDate,
            });
        }
        setIsHistoryModalOpen(false);
    }
  }, [analysisHistory]);

  return (
    <div className={`min-h-screen font-sans antialiased text-gray-800 dark:text-gray-200 transition-colors duration-300 ${analysis || progress ? 'bg-gray-50/95 dark:bg-gray-950/95 backdrop-blur-sm' : 'bg-transparent'}`}>
      <main className="container mx-auto p-4 sm:p-6 md:p-8 relative z-10">
        <header className="flex justify-between items-start mb-6">
          <div className="flex items-center space-x-3">
            <LogoIcon className="h-8 w-8 text-orange-500 dark:text-orange-400" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                Data-Viz Dashboard
              </h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">by Mentors Eduserv</p>
            </div>
          </div>
          <div className="flex items-center space-x-2 sm:space-x-4">
            {analysis && <GlobalSearchBar query={globalSearchQuery} onQueryChange={setGlobalSearchQuery} />}
            <button
              onClick={() => setIsHistoryModalOpen(true)}
              className="flex items-center px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500"
              aria-label="View analysis history"
            >
              <HistoryIcon className="h-4 w-4 mr-0 sm:mr-2" />
              <span className="hidden sm:inline">History</span>
            </button>
            <button
              onClick={() => setIsAboutModalOpen(true)}
              className="flex items-center px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500"
              aria-label="About this application"
            >
              <InformationCircleIcon className="h-4 w-4 mr-0 sm:mr-2" />
              <span className="hidden sm:inline">About</span>
            </button>
            {analysis && (
              <>
                {analysisType === 'csv' && (
                    <button
                    onClick={handleExportCsv}
                    className="flex items-center px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500"
                    aria-label="Export raw data as CSV"
                    >
                    <ExportIcon className="h-4 w-4 mr-0 sm:mr-2" />
                    <span className="hidden sm:inline">CSV</span>
                    </button>
                )}
                <button
                  onClick={handleExportPagePng}
                  disabled={isDownloading || isExportingPng}
                  className="flex items-center px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 disabled:opacity-50 disabled:cursor-wait"
                  aria-label="Download dashboard as PNG"
                >
                  <ImageIcon className="h-4 w-4 mr-0 sm:mr-2" />
                  <span className="hidden sm:inline">{isExportingPng ? '...' : 'PNG'}</span>
                </button>
                <button
                  onClick={() => setIsPdfEditorOpen(true)}
                  disabled={isDownloading || isExportingPng}
                  className="flex items-center px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 disabled:opacity-50 disabled:cursor-wait"
                  aria-label="Download dashboard as PDF"
                >
                  <DownloadIcon className="h-4 w-4 mr-0 sm:mr-2" />
                  <span className="hidden sm:inline">{isDownloading ? '...' : 'PDF'}</span>
                </button>
                <button
                  onClick={resetState}
                  className="px-4 py-2 text-sm font-medium text-white bg-orange-600 rounded-md hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500"
                >
                  Start Over
                </button>
              </>
            )}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500"
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            >
              {theme === 'light' ? (
                <MoonIcon className="h-5 w-5" />
              ) : (
                <SunIcon className="h-5 w-5" />
              )}
            </button>
          </div>
        </header>

        {error && (
          <div className="bg-red-100 dark:bg-red-900/20 border-l-4 border-red-500 dark:border-red-400 text-red-700 dark:text-red-300 p-4 rounded-md my-6 flex items-center shadow-md" role="alert">
            <ErrorIcon className="h-6 w-6 mr-3 text-red-500" />
            <div>
                <p className="font-bold">Error</p>
                <p>{error}</p>
            </div>
          </div>
        )}

        {progress && <DashboardSkeleton progress={progress} />}
        
        {!progress && !analysis && (
          <FileUpload onStartAnalysis={handleStartAnalysis} />
        )}
        
        {analysis && (
          <div className="animate-fade-in">
             <ComparisonModal
                isOpen={isComparisonModalOpen}
                onClose={() => setIsComparisonModalOpen(false)}
                charts={Array.from(comparisonCharts).map(index => analysis.visualizations[index])}
                theme={theme}
            />
            <PdfEditorModal
              isOpen={isPdfEditorOpen}
              onClose={() => setIsPdfEditorOpen(false)}
              onDownload={handleGeneratePdf}
              visualizations={analysis.visualizations}
              isDownloading={isDownloading}
              dashboardTitle={dashboardTitle}
            />
            {dateColumnInfo && selectedDateRange && (
              <DateRangeFilter
                columnName={dateColumnInfo.columnName}
                minDate={dateColumnInfo.minDate}
                maxDate={dateColumnInfo.maxDate}
                selectedFrom={selectedDateRange.from}
                selectedTo={selectedDateRange.to}
                onFromChange={(date) => setSelectedDateRange(prev => ({...prev!, from: date}))}
                onToChange={(date) => setSelectedDateRange(prev => ({...prev!, to: date}))}
                onApply={handleDateFilterApply}
                onClear={handleClearFilter}
                isDisabled={isFiltering}
              />
            )}
            <Dashboard 
              data={analysis}
              rawCsv={analysisType === 'csv' ? csvData : null}
              theme={theme}
              title={dashboardTitle}
              onTitleChange={setDashboardTitle}
              showDataTable={showDataTable}
              onShowDataTableChange={setShowDataTable}
              onUpdateVisualization={handleUpdateVisualization}
              isPageExporting={isDownloading || isExportingPng}
              pdfExportShowLabels={pdfExportShowLabels}
              comparisonCharts={comparisonCharts}
              onToggleComparisonChart={handleToggleComparisonChart}
              isFiltering={isFiltering}
              globalSearchQuery={globalSearchQuery}
            />
          </div>
        )}
        <AboutModal isOpen={isAboutModalOpen} onClose={() => setIsAboutModalOpen(false)} />
        <HistoryModal 
            isOpen={isHistoryModalOpen}
            onClose={() => setIsHistoryModalOpen(false)}
            history={analysisHistory}
            onLoad={handleLoadFromHistory}
            onDelete={handleDeleteHistoryItem}
            onClearAll={handleClearHistory}
        />
        {analysis && comparisonCharts.size > 0 && (
            <div className="fixed bottom-0 left-0 right-0 z-40 p-4 animate-fade-in-up" data-html2canvas-ignore="true">
                <div className="container mx-auto">
                    <div className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm border border-gray-200/50 dark:border-gray-800/50 rounded-lg shadow-2xl p-4 flex items-center justify-between">
                        <p className="font-semibold text-gray-800 dark:text-white">
                            {comparisonCharts.size} chart{comparisonCharts.size > 1 ? 's' : ''} selected
                        </p>
                        <div className="flex items-center space-x-3">
                            <button
                                onClick={handleClearComparison}
                                className="flex items-center px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700"
                            >
                                <ClearIcon className="h-4 w-4 mr-2" /> Clear
                            </button>
                            <button
                                onClick={() => setIsComparisonModalOpen(true)}
                                disabled={comparisonCharts.size < 2}
                                className="px-4 py-2 text-sm font-medium text-white bg-orange-600 rounded-md hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Compare
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        )}
      </main>
    </div>
  );
};

export default App;
