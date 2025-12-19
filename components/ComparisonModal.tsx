
import React from 'react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, AreaChart, Area, ScatterChart, Scatter,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Treemap,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell
} from 'recharts';
import type { Visualization } from '../types';
import { CloseIcon } from './icons';

const colorPalettes: { [key: string]: string[] } = {
  default: ['#fb923c', '#34d399', '#fbbf24', '#f87171', '#a78bfa', '#f472b6', '#22d3ee', '#a3e635'],
  cool: ['#22d3ee', '#3b82f6', '#8b5cf6', '#a78bfa', '#34d399', '#60a5fa', '#d8b4fe', '#93c5fd'],
  warm: ['#f97316', '#ef4444', '#f59e0b', '#fb923c', '#f87171', '#fbbf24', '#fdba74', '#fca5a5'],
  monochromatic: ['#fed7aa', '#fdba74', '#fb923c', '#f97316', '#ea580c', '#c2410c', '#9a3412', '#7c2d12'],
};
const defaultPalette = colorPalettes.default;

// Fix: The entire function is replaced to address a type error and a data transformation issue.
// The original code incorrectly tried to access `yKey` (singular) from the `Visualization` type, which has `yKeys` (plural).
// It also assumed the data was in a {key, value} format, which was not the case, causing charts to fail to render.
// The new version correctly accesses `yKeys`, takes the first key for comparison, and transforms the data to the expected format.
const renderComparisonChart = (vis: Visualization, theme: 'light' | 'dark') => {
    const { type, data, xKey, yKeys, colorPalette: visColorPalette, lineType, barRadius } = vis;
    const yKey = yKeys?.[0]; // For comparison, we only use the first yKey.

    const palette = colorPalettes[visColorPalette || 'default'] || defaultPalette;
    const chartColor = palette[0];
    const axisColor = theme === 'dark' ? '#a1a1aa' : '#6b7280';
    const gridColor = theme === 'dark' ? '#404040' : '#e5e7eb';

    const transformedData = (xKey && yKey) ? data.map(item => ({
        key: item[xKey],
        value: item[yKey]
    })) : [];
    
    const SimpleTooltip = ({ active, payload, label }: any) => {
        if (active && payload && payload.length) {
          const point = payload[0].payload;
          const name = point.key || label || point.name;
          const value = payload[0].value;
          const formattedValue = typeof value === 'number' ? value.toLocaleString() : value;
          const color = payload[0].color || point.fill || chartColor;
          return (
            <div className="p-2 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border border-gray-200 dark:border-gray-700 rounded-md shadow-lg text-sm">
              <p className="font-bold text-gray-800 dark:text-gray-200">{vis.title}</p>
              <p className="text-gray-600 dark:text-gray-400">{`${xKey}: ${name}`}</p>
              <p style={{ color }}>{`${yKey}: ${formattedValue}`}</p>
            </div>
          );
        }
        return null;
      };

    switch(type) {
        case 'BAR_CHART':
            return (
                <ResponsiveContainer>
                    <BarChart data={transformedData} syncId="comparison">
                        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                        <XAxis dataKey="key" stroke={axisColor} fontSize={12} />
                        <YAxis stroke={axisColor} fontSize={12} />
                        <Tooltip content={<SimpleTooltip />} />
                        <Bar dataKey="value" name={yKey} fill={chartColor} radius={[barRadius ?? 4, barRadius ?? 4, 0, 0]} />
                    </BarChart>
                </ResponsiveContainer>
            );
        case 'LINE_CHART':
             return (
                <ResponsiveContainer>
                    <LineChart data={transformedData} syncId="comparison">
                        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                        <XAxis dataKey="key" stroke={axisColor} fontSize={12} />
                        <YAxis stroke={axisColor} fontSize={12} />
                        <Tooltip content={<SimpleTooltip />} />
                        <Line type={lineType ?? 'monotone'} dataKey="value" name={yKey} stroke={chartColor} dot={false} />
                    </LineChart>
                </ResponsiveContainer>
             );
        case 'AREA_CHART':
            return (
                <ResponsiveContainer>
                    <AreaChart data={transformedData} syncId="comparison">
                        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                        <XAxis dataKey="key" stroke={axisColor} fontSize={12} />
                        <YAxis stroke={axisColor} fontSize={12} />
                        <Tooltip content={<SimpleTooltip />} />
                        <Area type={lineType ?? 'monotone'} dataKey="value" name={yKey} stroke={chartColor} fill={chartColor} fillOpacity={0.3} />
                    </AreaChart>
                </ResponsiveContainer>
            );
        case 'SCATTER_CHART':
            return (
                <ResponsiveContainer>
                    <ScatterChart syncId="comparison">
                        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                        <XAxis type="category" dataKey="key" name={xKey} stroke={axisColor} fontSize={12} />
                        <YAxis type="number" dataKey="value" name={yKey} stroke={axisColor} fontSize={12} />
                        <Tooltip content={<SimpleTooltip />} cursor={{ strokeDasharray: '3 3' }} />
                        <Scatter name={yKey} data={transformedData} fill={chartColor} />
                    </ScatterChart>
                </ResponsiveContainer>
            );
        default:
            return <div className="flex items-center justify-center h-full text-center text-gray-500 dark:text-gray-400 p-4">Comparison view not supported for '{type.replace(/_/g, ' ').toLowerCase()}' chart type.</div>;
    }
}

interface ComparisonModalProps {
    isOpen: boolean;
    onClose: () => void;
    charts: Visualization[];
    theme: 'light' | 'dark';
}

const ComparisonModal: React.FC<ComparisonModalProps> = ({ isOpen, onClose, charts, theme }) => {
    if (!isOpen) return null;

    const gridCols = `grid-cols-1 ${charts.length > 1 ? 'lg:grid-cols-2' : ''} ${charts.length > 2 ? 'xl:grid-cols-3' : ''}`;
    
    return (
        <div className="fixed inset-0 bg-gray-900 bg-opacity-80 flex items-center justify-center z-50 transition-opacity animate-fade-in" aria-labelledby="modal-title" role="dialog" aria-modal="true" onClick={onClose}>
            <div className="bg-gray-100 dark:bg-gray-950 rounded-lg shadow-2xl w-full h-full max-w-screen-2xl max-h-screen transform transition-all flex flex-col" onClick={(e) => e.stopPropagation()}>
                <div className="p-4 flex-shrink-0 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
                    <h2 id="modal-title" className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">Compare Charts</h2>
                    <button onClick={onClose} className="p-1 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-orange-500" aria-label="Close"><CloseIcon className="h-6 w-6" /></button>
                </div>
                <div className="flex-grow overflow-y-auto p-4 sm:p-6">
                    <div className={`grid ${gridCols} gap-6`}>
                        {charts.map((vis, index) => (
                            <div key={index} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow-lg p-4 sm:p-6 flex flex-col h-[400px]">
                                <h3 className="flex-shrink-0 text-md font-semibold text-gray-900 dark:text-white truncate">{vis.title}</h3>
                                <div className="flex-grow mt-2">
                                    {renderComparisonChart(vis, theme)}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ComparisonModal;
