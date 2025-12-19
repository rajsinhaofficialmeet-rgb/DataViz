import React, { useState, useMemo, useEffect, useRef } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { SearchIcon, SortAscIcon, SortDescIcon, ExportIcon, ImageIcon, DownloadIcon } from './icons';
import HighlightMatches from './HighlightMatches';

interface DataTableProps {
  rawCsv: string;
  className?: string;
  globalSearchQuery?: string;
}

type SortConfig = {
  key: string | null;
  direction: 'ascending' | 'descending';
};

const DataTable: React.FC<DataTableProps> = ({ rawCsv, className = '', globalSearchQuery = '' }) => {
  const [headers, setHeaders] = useState<string[]>([]);
  const [data, setData] = useState<Record<string, string>[]>([]);
  const [filter, setFilter] = useState('');
  const [sortConfig, setSortConfig] = useState<SortConfig>({ key: null, direction: 'ascending' });
  const [downloadingFormat, setDownloadingFormat] = useState<'csv' | 'png' | 'pdf' | null>(null);
  const tableRef = useRef<HTMLTableElement>(null);

  useEffect(() => {
    if (!rawCsv) return;

    const lines = rawCsv.trim().split('\n');
    const headerRow = lines[0].split(',').map(h => h.trim());
    const parsedData = lines.slice(1).map(line => {
      // A simple CSV parser that handles values with commas inside quotes
      const values = [];
      let currentVal = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
          values.push(currentVal.trim());
          currentVal = '';
        } else {
          currentVal += char;
        }
      }
      values.push(currentVal.trim());

      const row: Record<string, string> = {};
      headerRow.forEach((header, index) => {
        row[header] = values[index] || '';
      });
      return row;
    });

    setHeaders(headerRow);
    setData(parsedData);
    if(headerRow.length > 0) {
      setSortConfig({ key: headerRow[0], direction: 'ascending' }); // Default sort by first column
    }

  }, [rawCsv]);

  const filteredData = useMemo(() => {
    let searchableData = [...data];

    if (filter) {
      const lowercasedFilter = filter.toLowerCase();
      searchableData = searchableData.filter(row => {
        return Object.values(row).some(value =>
          String(value).toLowerCase().includes(lowercasedFilter)
        );
      });
    }

    return searchableData;
  }, [data, filter]);
  
  const sortedData = useMemo(() => {
    let sortableData = [...filteredData];
    if (sortConfig.key !== null) {
      sortableData.sort((a, b) => {
        const aVal = a[sortConfig.key!];
        const bVal = b[sortConfig.key!];

        // Attempt to convert to numbers for numeric sorting
        const aNum = parseFloat(aVal?.replace(/,/g, ''));
        const bNum = parseFloat(bVal?.replace(/,/g, ''));

        let comparison = 0;
        if (!isNaN(aNum) && !isNaN(bNum)) {
          // Both are numbers
          if (aNum < bNum) comparison = -1;
          if (aNum > bNum) comparison = 1;
        } else {
          // One or both are strings, sort as strings
          if (aVal < bVal) comparison = -1;
          if (aVal > bVal) comparison = 1;
        }
        
        return sortConfig.direction === 'ascending' ? comparison : -comparison;
      });
    }
    return sortableData;
  }, [filteredData, sortConfig]);

  const requestSort = (key: string) => {
    let direction: 'ascending' | 'descending' = 'ascending';
    if (sortConfig.key === key && sortConfig.direction === 'ascending') {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
  };
  
  const getClassNamesFor = (name: string) => {
    if (!sortConfig.key) {
      return;
    }
    return sortConfig.key === name ? sortConfig.direction : undefined;
  };

  const handleDownloadCsv = () => {
    if (!rawCsv) return;
    setDownloadingFormat('csv');
    const blob = new Blob([rawCsv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'raw_data.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setDownloadingFormat(null);
  };

  const captureTableAsCanvas = async () => {
    const originalTable = tableRef.current;
    if (!originalTable) return null;

    // Clone the table to capture it in a clean state, which helps prevent html2canvas errors.
    const tableClone = originalTable.cloneNode(true) as HTMLElement;

    // Style the clone for capture: off-screen but rendered.
    tableClone.style.position = 'absolute';
    tableClone.style.left = '-9999px';
    tableClone.style.top = '0px';
    // Ensure the clone has a defined width to prevent layout issues.
    tableClone.style.width = `${originalTable.offsetWidth}px`;

    // Append to body to make it part of the main DOM tree.
    document.body.appendChild(tableClone);
    
    // Brief delay to ensure styles are applied and rendered.
    await new Promise(resolve => setTimeout(resolve, 50));

    const wasDark = document.documentElement.classList.contains('dark');
    if (wasDark) {
      document.documentElement.classList.remove('dark');
      await new Promise(resolve => setTimeout(resolve, 100)); // allow for re-render
    }
    
    let canvas: HTMLCanvasElement | null = null;
    try {
        canvas = await html2canvas(tableClone, {
          scale: 2,
          useCORS: true,
          backgroundColor: '#ffffff',
        });
    } finally {
        // Cleanup: remove the theme override and the cloned element.
        if (wasDark) {
          document.documentElement.classList.add('dark');
        }
        document.body.removeChild(tableClone);
    }
    
    return canvas;
  };

  const handleDownloadPng = async () => {
    setDownloadingFormat('png');
    try {
      const canvas = await captureTableAsCanvas();
      if (canvas) {
        const link = document.createElement('a');
        link.download = 'data_table.png';
        link.href = canvas.toDataURL('image/png');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } catch (error) {
        console.error("PNG export of table failed:", error);
    } finally {
        setDownloadingFormat(null);
    }
  };

  const handleDownloadPdf = async () => {
    setDownloadingFormat('pdf');
    try {
        const canvas = await captureTableAsCanvas();
        if (canvas) {
            const MARGIN = 10; // 10mm margin
            const pdf = new jsPDF('l', 'mm', 'a4'); // landscape
            
            const pageWidth = pdf.internal.pageSize.getWidth() - MARGIN * 2;
            const pageHeight = pdf.internal.pageSize.getHeight() - MARGIN * 2;

            const imgWidth = canvas.width;
            const imgHeight = canvas.height;
            const aspectRatio = imgWidth / imgHeight;

            let finalImgWidth, finalImgHeight;
            if ((pageWidth / aspectRatio) <= pageHeight) {
                // Fit to width
                finalImgWidth = pageWidth;
                finalImgHeight = pageWidth / aspectRatio;
            } else {
                // Fit to height
                finalImgHeight = pageHeight;
                finalImgWidth = pageHeight * aspectRatio;
            }

            const x = MARGIN + (pageWidth - finalImgWidth) / 2;
            const y = MARGIN + (pageHeight - finalImgHeight) / 2;
            
            pdf.addImage(canvas.toDataURL('image/png'), 'PNG', x, y, finalImgWidth, finalImgHeight);
            pdf.save('data_table.pdf');
        }
    } catch (error) {
        console.error("PDF export of table failed:", error);
    } finally {
        setDownloadingFormat(null);
    }
  };

  if (data.length === 0) {
    return null;
  }

  return (
    <div data-html2canvas-ignore="true" className={`bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow-lg p-4 sm:p-6 ${className}`}>
      <div className="flex flex-col sm:flex-row justify-between items-center mb-4 gap-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Raw Data Table
        </h3>
        <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
            <div className="relative w-full sm:w-64">
              <input
                type="text"
                placeholder="Filter data..."
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="pl-10 pr-4 py-2 w-full border border-gray-300 dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-orange-500"
                aria-label="Filter data table"
              />
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <SearchIcon className="h-5 w-5 text-gray-400" />
              </div>
            </div>
            <div className="flex items-center gap-2">
                <button onClick={handleDownloadCsv} disabled={!!downloadingFormat} className="flex items-center px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 disabled:opacity-50 disabled:cursor-wait">
                    <ExportIcon className="h-4 w-4 mr-2" />
                    {downloadingFormat === 'csv' ? '...' : 'CSV'}
                </button>
                <button onClick={handleDownloadPng} disabled={!!downloadingFormat} className="flex items-center px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 disabled:opacity-50 disabled:cursor-wait">
                    <ImageIcon className="h-4 w-4 mr-2" />
                    {downloadingFormat === 'png' ? '...' : 'PNG'}
                </button>
                <button onClick={handleDownloadPdf} disabled={!!downloadingFormat} className="flex items-center px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 disabled:opacity-50 disabled:cursor-wait">
                    <DownloadIcon className="h-4 w-4 mr-2" />
                    {downloadingFormat === 'pdf' ? '...' : 'PDF'}
                </button>
            </div>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table ref={tableRef} className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-800">
            <tr>
              {headers.map((header) => (
                <th
                  key={header}
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider cursor-pointer select-none group"
                  onClick={() => requestSort(header)}
                >
                  <div className="flex items-center">
                    <span>{header.replace(/_/g, ' ')}</span>
                    <span className="ml-2">
                      {getClassNamesFor(header) === 'ascending' ? (
                        <SortAscIcon className="h-4 w-4" />
                      ) : getClassNamesFor(header) === 'descending' ? (
                        <SortDescIcon className="h-4 w-4" />
                      ) : (
                        <SortAscIcon className="h-4 w-4 text-gray-300 dark:text-gray-600 group-hover:text-gray-400 dark:group-hover:text-gray-500 transition-colors" />
                      )}
                    </span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
            {sortedData.map((row, rowIndex) => (
              <tr key={rowIndex} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                {headers.map((header) => (
                  <td key={header} className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-300">
                    <HighlightMatches text={row[header]} query={globalSearchQuery} />
                  </td>
                ))}
              </tr>
            ))}
             {sortedData.length === 0 && (
                <tr>
                    <td colSpan={headers.length} className="text-center py-10 text-gray-500 dark:text-gray-400">
                        No results found for "{filter}"
                    </td>
                </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default DataTable;