import React, { useState, useEffect, useRef, useMemo } from 'react';
import html2canvas from 'html2canvas';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, AreaChart, Area, ScatterChart, Scatter,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Treemap,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell, LabelList
} from 'recharts';
import { Visualization, VisualizationType, ChartDataItem } from '../types';
import { SettingsIcon, CloseIcon, ImageIcon, PlusCircleIcon, CheckCircleIcon } from './icons';

interface ChartCardProps {
  visualization: Visualization;
  index: number;
  theme: 'light' | 'dark';
  onUpdate: (updatedVis: Visualization) => void;
  isPageExporting?: boolean;
  pdfExportShowLabels?: boolean;
  isSelected: boolean;
  onSelect: () => void;
  isFiltering?: boolean;
  globalSearchQuery?: string;
}

const colorPalettes: { [key: string]: string[] } = {
  default: ['#fb923c', '#34d399', '#fbbf24', '#f87171', '#a78bfa', '#f472b6', '#22d3ee', '#a3e635'],
  cool: ['#22d3ee', '#3b82f6', '#8b5cf6', '#a78bfa', '#34d399', '#60a5fa', '#d8b4fe', '#93c5fd'],
  warm: ['#f97316', '#ef4444', '#f59e0b', '#fb923c', '#f87171', '#fbbf24', '#fdba74', '#fca5a5'],
  monochromatic: ['#fed7aa', '#fdba74', '#fb923c', '#f97316', '#ea580c', '#c2410c', '#9a3412', '#7c2d12'],
};

const defaultPalette = colorPalettes.default;

const GlowDefs = ({ id, color, stdDeviation = 4, opacity = 0.7 }: { id: string; color: string; stdDeviation?: number; opacity?: number; }) => (
    <defs>
        <filter id={id} x="-50%" y="-50%" width="200%" height="200%">
            <feDropShadow dx="0" dy="0" stdDeviation={stdDeviation} floodColor={color} floodOpacity={opacity} />
        </filter>
    </defs>
);

const CustomTreemapLegend = ({ data, activeItem, onItemClick, theme, palette, xKey }: { data: ChartDataItem[], activeItem: string | null, onItemClick: (key: string) => void, theme: 'light' | 'dark', palette: string[], xKey?: string }) => (
    <div className="flex flex-wrap justify-center items-center gap-x-4 gap-y-1 mt-3 text-xs text-gray-600 dark:text-gray-400">
        {data.map((entry, index) => (
            <div
                key={`legend-${index}`}
                onClick={() => onItemClick(entry[xKey || 'key'] as string)}
                className="flex items-center cursor-pointer p-1 rounded-md transition-all"
                style={{
                    opacity: activeItem === null || activeItem === entry[xKey || 'key'] ? 1 : 0.5,
                    backgroundColor: activeItem === entry[xKey || 'key'] ? (theme === 'dark' ? 'rgba(251, 146, 60, 0.2)' : 'rgba(251, 146, 60, 0.1)') : 'transparent'
                }}
            >
                <div
                    className="w-3 h-3 mr-1.5 rounded-sm"
                    style={{ backgroundColor: palette[index % palette.length] }}
                />
                <span>{entry[xKey || 'key']}</span>
            </div>
        ))}
        {activeItem && (
            <button
                onClick={() => onItemClick(activeItem)}
                className="text-orange-500 dark:text-orange-400 hover:text-orange-600 dark:hover:text-orange-300 ml-2"
                aria-label="Clear selection"
            >
                (Clear)
            </button>
        )}
    </div>
);

const renderChart = (vis: Visualization, theme: 'light' | 'dark', seriesOpacity: { [key: string]: number }, handleSeriesLegendClick: (o: any) => void, isExporting: boolean = false, pdfExportShowLabels?: boolean, index?: number) => {
    const { type, data, xKey, yKeys = [], colorPalette, lineType, barRadius } = vis;
    
    const palette = colorPalettes[colorPalette || 'default'] || defaultPalette;
    const chartColor = palette[0];

    const uniqueId = `vis-${index ?? Math.random()}`;
    const filterId = `glow-${uniqueId}`;

    const effectiveTheme = isExporting ? 'light' : theme;
    
    const axisColor = effectiveTheme === 'dark' ? '#a1a1aa' : '#6b7280';
    const gridColor = effectiveTheme === 'dark' ? '#404040' : '#e5e7eb';
    const dataLabelColor = effectiveTheme === 'dark' ? '#d4d4d8' : '#3f3f46';
    const showLabelsOnExport = isExporting && (pdfExportShowLabels !== false);
    const labelListStyle = { fill: dataLabelColor, fontSize: isExporting ? 9 : 11, fontFamily: 'sans-serif' };

    const [inactivePieItems, setInactivePieItems] = useState<Set<string>>(new Set());
    const [activeTreemapItem, setActiveTreemapItem] = useState<string | null>(null);

    const handlePieLegendClick = (o: any) => {
        const { value } = o;
        setInactivePieItems(prev => {
            const newSet = new Set(prev);
            if (newSet.has(value)) newSet.delete(value);
            else newSet.add(value);
            return newSet;
        });
    };

    const handleTreemapLegendClick = (key: string) => {
        setActiveTreemapItem(prev => (prev === key ? null : key));
    };

    const TooltipBaseStyle = "p-2 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border border-gray-200 dark:border-gray-700 rounded-md shadow-lg text-sm";
    const TooltipLabelStyle = "font-bold text-gray-800 dark:text-gray-200";

    const CustomTooltip = ({ active, payload, label }: any) => {
      if (active && payload && payload.length) {
        return (
          <div className={TooltipBaseStyle}>
            <p className={TooltipLabelStyle}>{xKey ? `${xKey}: ${label}` : vis.title}</p>
            {payload.map((pld: any, i: number) => (
              <p key={i} className="intro" style={{ color: pld.color || pld.fill }}>{`${pld.name}: ${typeof pld.value === 'number' ? pld.value.toLocaleString() : pld.value}`}</p>
            ))}
          </div>
        );
      }
      return null;
    };
    
    switch (type) {
      case VisualizationType.BAR_CHART:
      case VisualizationType.GROUPED_BAR_CHART:
      case VisualizationType.STACKED_BAR_CHART:
        return (
          <ResponsiveContainer>
            <BarChart data={data} margin={{ top: 20, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <XAxis dataKey={xKey} name={xKey} stroke={axisColor} fontSize={12} tickLine={false} axisLine={false} />
              <YAxis name={yKeys.join(', ')} stroke={axisColor} fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: effectiveTheme === 'dark' ? 'rgba(128, 128, 128, 0.1)' : 'rgba(128, 128, 128, 0.2)'}} />
              <Legend onClick={handleSeriesLegendClick} />
              {yKeys.map((yKey, i) => (
                <Bar key={yKey} dataKey={yKey} name={yKey} fill={palette[i % palette.length]} radius={[barRadius ?? 4, barRadius ?? 4, 0, 0]} stackId={type === VisualizationType.STACKED_BAR_CHART ? 'a' : undefined} fillOpacity={seriesOpacity[yKey] ?? 1}>
                   {(i === yKeys.length - 1 && (showLabelsOnExport || (!isExporting && data.length < 15)) && type !== 'GROUPED_BAR_CHART') && 
                     <LabelList dataKey={yKey} position="top" style={labelListStyle} formatter={(val: number) => val.toLocaleString()} />
                   }
                </Bar>
              ))}
            </BarChart>
          </ResponsiveContainer>
        );
      case VisualizationType.LINE_CHART:
      case VisualizationType.AREA_CHART:
        const ChartComponent = type === 'LINE_CHART' ? LineChart : AreaChart;
        const SeriesComponent = type === 'LINE_CHART' ? Line : Area;
        return (
          <ResponsiveContainer>
            <ChartComponent data={data} margin={{ top: 20, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <XAxis dataKey={xKey} name={xKey} stroke={axisColor} fontSize={12} tickLine={false} axisLine={false}/>
              <YAxis name={yKeys.join(', ')} stroke={axisColor} fontSize={12} tickLine={false} axisLine={false}/>
              <Tooltip content={<CustomTooltip />} />
              <Legend onClick={handleSeriesLegendClick} />
              {yKeys.map((yKey, i) => {
                 const color = palette[i % palette.length];
                 const gradientId = `gradient-${uniqueId}-${i}`;
                 return (
                    <React.Fragment key={yKey}>
                        <defs>
                            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor={color} stopOpacity={0.9}/>
                                <stop offset="95%" stopColor={color} stopOpacity={0.2}/>
                            </linearGradient>
                            <filter id={`${filterId}-${i}`} x="-50%" y="-50%" width="200%" height="200%">
                                <feDropShadow dx="0" dy="0" stdDeviation="3" floodColor={color} floodOpacity="0.75" />
                            </filter>
                        </defs>
                        <SeriesComponent 
                            type={lineType ?? 'monotone'} 
                            dataKey={yKey} 
                            name={yKey} 
                            stroke={color} 
                            fill={type === 'AREA_CHART' ? `url(#${gradientId})` : 'none'} 
                            strokeWidth={2.5} 
                            dot={{ r: 4, fill: color, stroke: effectiveTheme === 'dark' ? '#111827' : '#fff', strokeWidth: 2 }} 
                            activeDot={{ r: 7, fill: color, stroke: effectiveTheme === 'dark' ? '#111827' : '#fff', strokeWidth: 3 }} 
                            strokeOpacity={seriesOpacity[yKey] ?? 1} 
                            fillOpacity={seriesOpacity[yKey] ?? 1} 
                            filter={`url(#${filterId}-${i})`}
                        />
                    </React.Fragment>
                 )
              })}
            </ChartComponent>
          </ResponsiveContainer>
        );
      case VisualizationType.PIE_CHART:
        const RADIAN = Math.PI / 180;
        const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
            if (isExporting && !showLabelsOnExport) return null;
            if (!isExporting && percent < 0.05) return null;
            const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
            const x = cx + radius * Math.cos(-midAngle * RADIAN);
            const y = cy + radius * Math.sin(-midAngle * RADIAN);
            return (
                <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={isExporting ? 10 : 12} fontWeight="bold" fontFamily="sans-serif">
                    {`${(percent * 100).toFixed(0)}%`}
                </text>
            );
        };
        return (
          <ResponsiveContainer>
            <PieChart>
              <GlowDefs id={filterId} color={chartColor} opacity={0.5} stdDeviation={6} />
              <Pie data={data} dataKey={yKeys[0]} nameKey={xKey} cx="50%" cy="50%" outerRadius="80%" labelLine={false} label={renderCustomizedLabel} filter={`url(#${filterId})`}>
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={palette[index % palette.length]} stroke={effectiveTheme === 'dark' ? '#1c1c21' : '#fff'} strokeWidth={2} style={{ opacity: inactivePieItems.has(entry[xKey||''] as string) ? 0.3 : 1, transition: 'opacity 0.3s ease' }}/>
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend onClick={handlePieLegendClick} wrapperStyle={{ fontSize: '12px' }} />
            </PieChart>
          </ResponsiveContainer>
        );
      case VisualizationType.SCATTER_CHART:
        return (
          <ResponsiveContainer>
            <ScatterChart>
              <GlowDefs id={filterId} color={chartColor} stdDeviation={5} opacity={0.8} />
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <XAxis type="category" dataKey={xKey} name={xKey} stroke={axisColor} fontSize={12} tickLine={false} axisLine={false} />
              <YAxis type="number" dataKey={yKeys[0]} name={yKeys[0]} stroke={axisColor} fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} cursor={{ strokeDasharray: '3 3' }} />
              <Legend onClick={handleSeriesLegendClick} />
              <Scatter name={yKeys[0]} data={data} fill={chartColor} fillOpacity={seriesOpacity[yKeys[0]] ?? 1} filter={`url(#${filterId})`}>
                {showLabelsOnExport && <LabelList dataKey={yKeys[0]} style={{ ...labelListStyle, fontSize: 9 }} formatter={(val: number) => val.toLocaleString()} />}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        );
      case VisualizationType.RADAR_CHART:
        return (
          <ResponsiveContainer>
            <RadarChart cx="50%" cy="50%" outerRadius="80%" data={data}>
              <GlowDefs id={filterId} color={chartColor} />
              <PolarGrid stroke={gridColor} />
              <PolarAngleAxis dataKey={xKey} stroke={axisColor} fontSize={12} />
              <PolarRadiusAxis angle={30} domain={[0, 'auto']} stroke={axisColor} fontSize={12} />
              <Tooltip content={<CustomTooltip />} />
              <Legend onClick={handleSeriesLegendClick} />
              <Radar name={yKeys[0]} dataKey={yKeys[0]} stroke={chartColor} fill={chartColor} fillOpacity={0.6 * (seriesOpacity[yKeys[0]] ?? 1)} filter={`url(#${filterId})`}>
                {(showLabelsOnExport || (!isExporting && data.length < 12)) && <LabelList dataKey={yKeys[0]} style={labelListStyle} formatter={(val: number) => val.toLocaleString()} />}
              </Radar>
            </RadarChart>
          </ResponsiveContainer>
        );
      case VisualizationType.TREEMAP:
        const treemapData = data.map(item => ({ name: item[xKey || ''] as string, size: Number(item[yKeys[0] || '']) || 0 }));
        const CustomizedContent = (props: any) => {
            const { depth, x, y, width, height, index, name, size } = props;
            const itemKey = name;
            const isActive = activeTreemapItem === null || activeTreemapItem === itemKey;
            const showLabels = (width > 80 && height > 40) || showLabelsOnExport;
            const treemapGradientId = `treemap-grad-${uniqueId}-${index}`;
            return (
                <g>
                    <defs>
                        <linearGradient id={treemapGradientId} x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor={palette[index % palette.length]} stopOpacity="1" />
                            <stop offset="100%" stopColor={palette[index % palette.length]} stopOpacity="0.6" />
                        </linearGradient>
                    </defs>
                    <rect x={x} y={y} width={width} height={height} style={{ fill: `url(#${treemapGradientId})`, stroke: effectiveTheme === 'dark' ? '#1c1c21' : '#fff', strokeWidth: 2, strokeOpacity: 1, opacity: isActive ? 1 : 0.3, transition: 'opacity 0.3s ease, fill 0.3s ease' }} filter={`url(#${filterId})`} />
                    {showLabels && ( <text x={x + width / 2} y={y + height / 2} textAnchor="middle" fill={effectiveTheme === 'dark' ? '#fff' : '#111'} fontFamily="sans-serif" style={{ pointerEvents: 'none', opacity: isActive ? 1 : 0, transition: 'opacity 0.3s ease' }} > <tspan dy="-0.5em" fontSize={isExporting ? 10 : 14} x={x + width / 2}> {name} </tspan> <tspan x={x + width / 2} dy="1.2em" fontSize={isExporting ? 8 : 12} opacity={0.8}> {typeof size === 'number' ? size.toLocaleString() : ''} </tspan> </text> )}
                </g>
            );
        };
        return (
          <div className="w-full h-full flex flex-col">
            <div className="flex-1 min-h-0">
              <ResponsiveContainer>
                <Treemap data={treemapData} dataKey="size" aspectRatio={4 / 3} stroke="#fff" fill={chartColor} content={<CustomizedContent />}>
                  <defs><filter id={filterId} x="-50%" y="-50%" width="200%" height="200%"> <feDropShadow dx="0" dy="0" stdDeviation="3" floodColor="#eab308" floodOpacity="0.6" /> </filter> </defs>
                  <Tooltip content={<CustomTooltip />} />
                </Treemap>
              </ResponsiveContainer>
            </div>
            <CustomTreemapLegend data={data} activeItem={activeTreemapItem} onItemClick={handleTreemapLegendClick} theme={effectiveTheme} palette={palette} xKey={xKey} />
          </div>
        );
        case VisualizationType.GAUGE_CHART:
            const { value = 0, maxValue = 100, unit = '' } = (data?.[0] || {}) as { value?: number, maxValue?: number, unit?: string };
            const percent = maxValue > 0 ? (value / maxValue) * 100 : 0;
            const endAngle = 180 - (percent / 100) * 180;
            const gaugeData = [{ value: 1 }];
            return (
                <div className="w-full h-full flex flex-col items-center justify-center">
                    <ResponsiveContainer width="100%" height="60%">
                        <PieChart>
                            <Pie data={gaugeData} dataKey="value" stroke="none" startAngle={180} endAngle={0} cx="50%" cy="80%" innerRadius="70%" outerRadius="100%" fill="url(#gaugeGradient)" />
                            <Pie data={[{value: 1}]} dataKey="value" stroke="none" startAngle={180} endAngle={endAngle} cx="50%" cy="80%" innerRadius="70%" outerRadius="100%" fill={gridColor} isAnimationActive={false} />
                            <defs>
                                <linearGradient id="gaugeGradient" x1="0" y1="0" x2="1" y2="0">
                                    <stop offset="0%" stopColor={palette[1]} />
                                    <stop offset="50%" stopColor={palette[2]} />
                                    <stop offset="100%" stopColor={palette[3]} />
                                </linearGradient>
                            </defs>
                        </PieChart>
                    </ResponsiveContainer>
                    <div className="text-center -mt-8">
                        <p className="text-4xl font-bold text-gray-800 dark:text-white">
                          {value.toLocaleString()}{unit}
                        </p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          out of {maxValue.toLocaleString()}
                        </p>
                    </div>
                </div>
            );
      default:
        return <div className="text-center text-gray-500 dark:text-gray-400">Unsupported chart type: {type}</div>;
    }
};

const ChartSettingsModal: React.FC<{
  isOpen: boolean; onClose: () => void; onSave: () => void;
  editedVis: Visualization; setEditedVis: (vis: Visualization) => void;
  renderChartPreview: () => React.ReactNode; theme: 'light' | 'dark';
}> = ({ isOpen, onClose, onSave, editedVis, setEditedVis, renderChartPreview, theme }) => {
    if (!isOpen) return null;

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setEditedVis({ ...editedVis, [e.target.name]: e.target.value });
    };

    const handleNumericInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setEditedVis({ ...editedVis, [e.target.name]: e.target.valueAsNumber });
    }

    const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setEditedVis({ ...editedVis, [e.target.name]: e.target.value });
    }

    return (
        <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center z-50 transition-opacity animate-fade-in" aria-labelledby="modal-title" role="dialog" aria-modal="true" onClick={onClose}>
            <div className="bg-white dark:bg-gray-900 rounded-lg shadow-xl w-full max-w-4xl transform transition-all flex flex-col max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
                <div className="p-4 sm:p-6 flex-shrink-0 border-b border-gray-200 dark:border-gray-800 flex items-start justify-between">
                    <div>
                        <h2 id="modal-title" className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">Edit Chart</h2>
                        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">Customize your chart's appearance and labels.</p>
                    </div>
                    <button onClick={onClose} className="p-1 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-orange-500" aria-label="Close"><CloseIcon className="h-6 w-6" /></button>
                </div>
                <div className="flex-grow overflow-y-auto grid grid-cols-1 lg:grid-cols-2 gap-6 p-4 sm:p-6">
                    <div className="space-y-6">
                        <div>
                            <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Chart Title</label>
                            <input type="text" name="title" id="title" value={editedVis.title} onChange={handleInputChange} className="mt-1 block w-full input-style" />
                        </div>
                        <div>
                            <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Description</label>
                            <textarea name="description" id="description" value={editedVis.description} onChange={handleInputChange} rows={2} className="mt-1 block w-full input-style" />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="xKey" className="block text-sm font-medium text-gray-700 dark:text-gray-300">X-Axis Label</label>
                                <input type="text" name="xKey" id="xKey" value={editedVis.xKey || ''} onChange={handleInputChange} className="mt-1 block w-full input-style" disabled={!editedVis.xKey} />
                            </div>
                            {editedVis.yKeys && editedVis.yKeys.length === 1 && (
                                <div>
                                    <label htmlFor="yKey" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Y-Axis Label</label>
                                    <input type="text" name="yKey" id="yKey" value={editedVis.yKeys[0]} onChange={e => setEditedVis({...editedVis, yKeys: [e.target.value]})} className="mt-1 block w-full input-style" />
                                </div>
                            )}
                        </div>
                        {editedVis.yKeys && editedVis.yKeys.length > 1 && (
                           <div>
                             <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Y-Axis Series</label>
                             <div className="mt-1 space-y-2">
                               {editedVis.yKeys.map((yKey, i) => <input key={i} type="text" value={yKey} onChange={(e) => {
                                    const newYKeys = [...(editedVis.yKeys || [])];
                                    newYKeys[i] = e.target.value;
                                    setEditedVis({...editedVis, yKeys: newYKeys});
                               }} className="block w-full input-style" />)}
                             </div>
                           </div>
                        )}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Color Palette</label>
                            <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
                                {Object.keys(colorPalettes).map(paletteName => (
                                    <div key={paletteName}>
                                        <input type="radio" id={paletteName} name="colorPalette" value={paletteName} checked={editedVis.colorPalette === paletteName || (paletteName === 'default' && !editedVis.colorPalette)} onChange={handleInputChange} className="sr-only" />
                                        <label htmlFor={paletteName} className={`flex items-center p-2 rounded-lg cursor-pointer border-2 transition-all ${editedVis.colorPalette === paletteName || (paletteName === 'default' && !editedVis.colorPalette) ? 'border-orange-500 bg-orange-50 dark:bg-orange-900/20' : 'border-gray-300 dark:border-gray-700 hover:border-orange-400'}`}>
                                            <div className="flex -space-x-1">
                                                {colorPalettes[paletteName].slice(0, 4).map(color => <div key={color} className="w-4 h-4 rounded-full border-2 border-white dark:border-gray-800" style={{ backgroundColor: color }}></div>)}
                                            </div>
                                            <span className="ml-2 text-sm capitalize">{paletteName}</span>
                                        </label>
                                    </div>
                                ))}
                            </div>
                        </div>
                        {(editedVis.type === VisualizationType.LINE_CHART || editedVis.type === VisualizationType.AREA_CHART) && (
                            <div>
                                <label htmlFor="lineType" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Line Style</label>
                                <select id="lineType" name="lineType" value={editedVis.lineType || 'monotone'} onChange={handleSelectChange} className="mt-1 block w-full input-style capitalize">
                                    <option value="monotone">Smooth</option>
                                    <option value="linear">Linear</option>
                                    <option value="step">Step</option>
                                </select>
                            </div>
                        )}
                        {editedVis.type === VisualizationType.BAR_CHART && (
                            <div>
                                <label htmlFor="barRadius" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Bar Corner Radius ({editedVis.barRadius ?? 4})</label>
                                <input type="range" id="barRadius" name="barRadius" min="0" max="12" value={editedVis.barRadius ?? 4} onChange={handleNumericInputChange} className="mt-1 block w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer" />
                            </div>
                        )}
                    </div>
                    <div className="bg-gray-50 dark:bg-gray-950/50 rounded-lg p-2 flex flex-col min-h-[300px]">
                        <p className="text-sm font-medium text-center text-gray-500 dark:text-gray-400 mb-2">Live Preview</p>
                        <div className="flex-grow">
                            {renderChartPreview()}
                        </div>
                    </div>
                </div>
                <div className="p-4 flex-shrink-0 bg-gray-50 dark:bg-gray-950/50 border-t border-gray-200 dark:border-gray-800 flex justify-end space-x-3">
                    <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500">Cancel</button>
                    <button type="button" onClick={onSave} className="px-4 py-2 text-sm font-medium text-white bg-orange-600 rounded-md hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500">Save Changes</button>
                </div>
                <style>{`.input-style { border-radius: 0.375rem; border: 1px solid; width: 100%; padding: 0.5rem 0.75rem; } .dark .input-style { background-color: #1f2937; border-color: #4b5563; } .input-style { background-color: #ffffff; border-color: #d1d5db; } .input-style:focus { outline: 2px solid transparent; outline-offset: 2px; --tw-ring-color: #f97316; box-shadow: 0 0 0 2px var(--tw-ring-color); border-color: var(--tw-ring-color); }`}</style>
            </div>
        </div>
    )
}

const ChartCard: React.FC<ChartCardProps> = ({ visualization, index, theme, onUpdate, isPageExporting, pdfExportShowLabels, isSelected, onSelect, isFiltering, globalSearchQuery = '' }) => {
  const [seriesOpacity, setSeriesOpacity] = useState<{ [key: string]: number }>({});
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [editedVis, setEditedVis] = useState(visualization);
  const [isExporting, setIsExporting] = useState(false);
  const chartCardRef = useRef<HTMLDivElement>(null);
  const isCurrentlyExporting = isPageExporting || isExporting;

  const isMatch = useMemo(() => {
    if (!globalSearchQuery) return true;
    const query = globalSearchQuery.toLowerCase();
    
    if (visualization.title.toLowerCase().includes(query) || visualization.description.toLowerCase().includes(query)) {
      return true;
    }
    
    for (const item of visualization.data) {
        if (Object.values(item).some(val => String(val).toLowerCase().includes(query))) {
            return true;
        }
    }

    return false;
  }, [globalSearchQuery, visualization]);


  useEffect(() => {
    if (!isSettingsOpen) {
      setEditedVis(visualization);
    }
  }, [visualization, isSettingsOpen]);

  useEffect(() => {
    // Reset opacity when visualization data changes
    setSeriesOpacity({});
  }, [visualization]);

  const handleOpenSettings = () => {
    setEditedVis(visualization);
    setIsSettingsOpen(true);
  };

  const handleSaveSettings = () => {
    onUpdate(editedVis);
    setIsSettingsOpen(false);
  };
  
  const handleSeriesLegendClick = (o: any) => {
    const { dataKey } = o;
    setSeriesOpacity(prev => ({ ...prev, [dataKey]: (prev[dataKey] === 1 || prev[dataKey] === undefined) ? 0.3 : 1 }));
  };

  const handleExportPng = async () => {
    if (!chartCardRef.current || isExporting) return;

    setIsExporting(true);
    await new Promise(resolve => setTimeout(resolve, 50)); // Wait for re-render with labels
    
    const chartCardElement = chartCardRef.current;
    
    // Temporarily hide action buttons during capture to avoid them appearing in the export
    const buttons = chartCardElement.querySelectorAll('.chart-action-button');
    buttons.forEach(btn => ((btn as HTMLElement).style.visibility = 'hidden'));

    try {
      const canvas = await html2canvas(chartCardElement, {
        scale: 3, // Higher scale for better image quality
        useCORS: true,
        backgroundColor: theme === 'dark' ? '#1f2937' : '#ffffff', // bg-gray-900 or bg-white
        logging: false,
      });

      const link = document.createElement('a');
      // Sanitize filename to remove invalid characters
      const sanitizedTitle = visualization.title.replace(/[\s/\\?%*:|"<>]/g, '_');
      link.download = `${sanitizedTitle || 'chart'}.png`;
      link.href = canvas.toDataURL('image/png');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

    } catch (error) {
      console.error("PNG export failed:", error);
    } finally {
      // Restore button visibility
      buttons.forEach(btn => ((btn as HTMLElement).style.visibility = 'visible'));
      setIsExporting(false);
    }
  };
  
  return (
    <div ref={chartCardRef} className={`card-gradient-border shadow-lg p-4 sm:p-6 flex flex-col h-[450px] transition-all duration-300 ${isSelected ? 'ring-2 ring-orange-500' : ''} ${!isMatch && globalSearchQuery ? 'opacity-40 focus-within:opacity-100 hover:opacity-100' : 'opacity-100'}`} data-printable="chart-card">
      <div className="flex-shrink-0 flex justify-between items-start">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{visualization.title}</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{visualization.description}</p>
        </div>
        <div className="flex items-center space-x-1">
            <button
                onClick={onSelect}
                className="chart-action-button p-2 -mt-2 rounded-full text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500"
                aria-label={isSelected ? "Deselect for comparison" : "Select for comparison"}
            >
                {isSelected ? <CheckCircleIcon className="h-5 w-5 text-orange-500" /> : <PlusCircleIcon className="h-5 w-5" />}
            </button>
            <button
                onClick={handleExportPng}
                disabled={isExporting}
                className="chart-action-button p-2 -mt-2 rounded-full text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 disabled:opacity-50 disabled:cursor-wait"
                aria-label="Export Chart as PNG"
            >
                {isExporting ? (
                    <span className="h-5 w-5 block animate-spin rounded-full border-2 border-t-transparent border-current" />
                ) : (
                    <ImageIcon className="h-5 w-5" />
                )}
            </button>
            <button onClick={handleOpenSettings} className="chart-action-button p-2 -mt-2 -mr-2 rounded-full text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500" aria-label="Edit Chart">
                <SettingsIcon className="h-5 w-5" />
            </button>
        </div>
      </div>
      <div className="relative flex-grow mt-4">
        {isFiltering && (
          <div className="absolute inset-0 bg-white/70 dark:bg-gray-900/70 backdrop-blur-sm flex items-center justify-center z-10 rounded-lg transition-opacity animate-fade-in">
              <div className="flex flex-col items-center">
                  <span className="h-6 w-6 block animate-spin rounded-full border-4 border-t-transparent border-orange-500" />
                  <p className="mt-3 text-sm font-medium text-gray-600 dark:text-gray-300">Updating Data...</p>
              </div>
          </div>
        )}
        <div className={`h-full w-full transition-opacity ${isFiltering ? 'opacity-20' : 'opacity-100'}`}>
          {renderChart(visualization, theme, seriesOpacity, handleSeriesLegendClick, isCurrentlyExporting, pdfExportShowLabels, index)}
        </div>
      </div>
       <ChartSettingsModal 
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSave={handleSaveSettings}
        editedVis={editedVis}
        setEditedVis={setEditedVis}
        renderChartPreview={() => renderChart(editedVis, theme, {}, () => {}, false, undefined, index)}
        theme={theme}
      />
    </div>
  );
};

export default ChartCard;