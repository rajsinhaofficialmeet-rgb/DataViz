
import React from 'react';

interface LoaderProps {
  progress: {
    percentage: number;
    message: string;
  };
}

const Loader: React.FC<LoaderProps> = ({ progress }) => {
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (progress.percentage / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center text-center mt-10 max-w-lg mx-auto">
      <div className="relative w-24 h-24">
        <svg className="absolute top-0 left-0 w-full h-full" viewBox="0 0 100 100">
          <circle
            className="text-gray-200 dark:text-gray-700"
            strokeWidth="8"
            stroke="currentColor"
            fill="transparent"
            r={radius}
            cx="50"
            cy="50"
          />
          <circle
            className="text-orange-500"
            strokeWidth="8"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            stroke="currentColor"
            fill="transparent"
            r={radius}
            cx="50"
            cy="50"
            style={{
              transform: 'rotate(-90deg)',
              transformOrigin: '50% 50%',
              transition: 'stroke-dashoffset 0.3s ease',
            }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-2xl font-bold text-gray-800 dark:text-gray-200">
            {`${Math.round(progress.percentage)}%`}
          </span>
        </div>
      </div>
      <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200 mt-6">Analyzing Data...</h2>
      <p className="text-gray-500 dark:text-gray-400">{progress.message}</p>
    </div>
  );
};

export default Loader;