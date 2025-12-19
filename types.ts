

export enum VisualizationType {
    BAR_CHART = 'BAR_CHART',
    LINE_CHART = 'LINE_CHART',
    PIE_CHART = 'PIE_CHART',
    AREA_CHART = 'AREA_CHART',
    SCATTER_CHART = 'SCATTER_CHART',
    RADAR_CHART = 'RADAR_CHART',
    TREEMAP = 'TREEMAP',
    GROUPED_BAR_CHART = 'GROUPED_BAR_CHART',
    STACKED_BAR_CHART = 'STACKED_BAR_CHART',
    GAUGE_CHART = 'GAUGE_CHART',
}

export interface ChartDataItem {
    [key: string]: string | number;
}

export interface Visualization {
    title: string;
    type: VisualizationType;
    description: string;
    data: ChartDataItem[];
    xKey?: string;
    yKeys?: string[];
    colorPalette?: string;
    lineType?: 'monotone' | 'linear' | 'step';
    barRadius?: number;
}

export interface DateColumnInfo {
    columnName: string;
    minDate: string; // YYYY-MM-DD
    maxDate: string; // YYYY-MM-DD
}

export interface KeyInsights {
    positive: string[];
    negative: string[];
}

export interface KPI {
    title: string;
    value: string;
    insight?: string;
    trend?: 'up' | 'down' | 'neutral';
    icon?: 'currency' | 'users' | 'growth' | 'percent' | 'count' | 'generic' | 'ratio' | 'time' | 'increment' | 'decrement';
    logo?: string;
}

export interface AnalysisResult {
    summary: string;
    keyInsights: KeyInsights;
    visualizations: Visualization[];
    dateColumnInfo?: DateColumnInfo | null;
    kpis: KPI[];
}

export interface PdfChart {
  title: string;
  originalIndex: number;
}

export interface PdfExportOptions {
  orientation: 'portrait' | 'landscape';
  margin: 'small' | 'medium' | 'large';
  layout: '1-col' | '2-col' | '3-col' | '2x2-grid' | '3x2-grid' | '2x3-grid';
  chartsToInclude: PdfChart[];
  pageLayoutMode: 'single' | 'multiple';
  showDataLabels: boolean;
}

export interface HistoryItem {
  id: number;
  timestamp: string;
  fileNames: string[];
  dashboardTitle: string;
  analysis: AnalysisResult;
  csvData: string;
  analysisType: 'csv' | 'visual';
}