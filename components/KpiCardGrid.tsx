import React from 'react';
import type { KPI } from '../types';
import { KpiIcon, TrendingUpIcon, TrendingDownIcon, CurrencyDollarIcon, UserGroupIcon, ChartBarIcon, PercentIcon, ClockIcon, HashtagIcon, ScaleIcon, BrandLogo, PlusIcon, MinusIcon } from './icons';
import HighlightMatches from './HighlightMatches';

interface KpiCardGridProps {
  kpis: KPI[];
  globalSearchQuery?: string;
}

interface KpiCardProps {
  kpi: KPI;
  gradientClass: string;
  globalSearchQuery?: string;
}

const KpiSymbol: React.FC<{ icon?: KPI['icon'] }> = ({ icon }) => {
    const className = "h-4 w-4 mr-2";
    switch (icon) {
        case 'currency':
            return <CurrencyDollarIcon className={className} />;
        case 'users':
            return <UserGroupIcon className={className} />;
        case 'growth':
            return <ChartBarIcon className={className} />;
        case 'percent':
            return <PercentIcon className={className} />;
        case 'count':
            return <HashtagIcon className={className} />;
        case 'time':
            return <ClockIcon className={className} />;
        case 'ratio':
            return <ScaleIcon className={className} />;
        case 'increment':
            return <PlusIcon className={className} />;
        case 'decrement':
            return <MinusIcon className={className} />;
        default:
            return <KpiIcon className={className} />;
    }
};

const TrendIcon: React.FC<{ trend: KPI['trend'] }> = ({ trend }) => {
    if (trend === 'up') {
      return <TrendingUpIcon className="h-5 w-5 text-green-300" />;
    }
    if (trend === 'down') {
      return <TrendingDownIcon className="h-5 w-5 text-red-300" />;
    }
    return <span className="h-5 w-5 text-gray-300 font-bold leading-none">-</span>;
};

const KpiCard: React.FC<KpiCardProps> = ({ kpi, gradientClass, globalSearchQuery = '' }) => {
    const textShadow = { textShadow: '0 1px 3px rgb(0 0 0 / 0.4)' };
    return (
        <div className={`kpi-card overflow-hidden rounded-lg shadow-lg p-4 flex flex-col justify-between h-full text-white transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 ${gradientClass}`}>
            <div>
                <p className="text-sm font-medium text-gray-200 flex items-center" style={textShadow}>
                    {kpi.logo ? <BrandLogo name={kpi.logo} className="h-5 w-5 mr-2" /> : <KpiSymbol icon={kpi.icon} />}
                    <HighlightMatches text={kpi.title} query={globalSearchQuery} />
                </p>
                <p className="font-kpi text-3xl sm:text-4xl font-bold text-white mt-1 leading-tight break-words" title={kpi.value} style={textShadow}>
                    <HighlightMatches text={kpi.value} query={globalSearchQuery} />
                </p>
            </div>
            {kpi.insight && (
                <div className="flex items-center text-sm text-gray-100 mt-2" style={textShadow}>
                    {kpi.trend && <TrendIcon trend={kpi.trend} />}
                    <p className="ml-2">
                        <HighlightMatches text={kpi.insight} query={globalSearchQuery} />
                    </p>
                </div>
            )}
        </div>
    );
};


const KpiCardGrid: React.FC<KpiCardGridProps> = ({ kpis, globalSearchQuery = '' }) => {
  if (!kpis || kpis.length === 0) return null;
  
  const gridCols = `grid-cols-2 md:grid-cols-${Math.min(kpis.length, 4)}`;
  const gradientClasses = [
    'kpi-gradient-1',
    'kpi-gradient-2',
    'kpi-gradient-3',
    'kpi-gradient-4',
  ];

  return (
    <div className={`grid ${gridCols} gap-4 sm:gap-6`} data-printable="kpi-card-grid">
      {kpis.map((kpi, index) => (
        <KpiCard 
          key={index} 
          kpi={kpi} 
          gradientClass={gradientClasses[index % gradientClasses.length]} 
          globalSearchQuery={globalSearchQuery} 
        />
      ))}
    </div>
  );
};

export default KpiCardGrid;