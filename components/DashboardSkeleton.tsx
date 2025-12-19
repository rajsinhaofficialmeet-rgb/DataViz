
import React from 'react';
import Loader from './Loader';

interface DashboardSkeletonProps {
  progress: {
    percentage: number;
    message: string;
  };
}

const InsightCardSkeleton: React.FC = () => (
  <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow-lg p-6 animate-pulse">
    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
      <div>
        <div className="h-6 w-1/3 bg-gray-200 dark:bg-gray-700 rounded"></div>
        <div className="mt-3 space-y-2">
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded"></div>
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-5/6"></div>
        </div>
      </div>
      <div>
        <div className="h-6 w-1/3 bg-gray-200 dark:bg-gray-700 rounded"></div>
        <div className="mt-3 space-y-2">
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-5/6"></div>
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-2/3"></div>
        </div>
      </div>
    </div>
  </div>
);

const ChartCardSkeleton: React.FC = () => (
  <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow-lg p-4 sm:p-6 h-[450px] animate-pulse">
    <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2 mt-2"></div>
    <div className="h-[320px] bg-gray-200 dark:bg-gray-700 rounded-md mt-4"></div>
  </div>
);

const DashboardSkeleton: React.FC<DashboardSkeletonProps> = ({ progress }) => {
  return (
    <div className="animate-fade-in">
      <Loader progress={progress} />
      <div className="space-y-6 mt-8">
        <div className="h-8 w-2/3 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
        <InsightCardSkeleton />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCardSkeleton />
          <ChartCardSkeleton />
          <ChartCardSkeleton />
          <ChartCardSkeleton />
        </div>
      </div>
    </div>
  );
};

export default DashboardSkeleton;
