import React from 'react';
import { SummaryIcon, InsightIcon, TrendingUpIcon, TrendingDownIcon } from './icons';
import type { KeyInsights } from '../types';
import HighlightMatches from './HighlightMatches';

interface InsightCardProps {
  summary: string;
  insights: KeyInsights;
  globalSearchQuery?: string;
}

const InsightCard: React.FC<InsightCardProps> = ({ summary, insights, globalSearchQuery = '' }) => {
  return (
    <div className="card-gradient-border shadow-lg p-6 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6" data-printable="insight-card">
      <div className="md:pr-4">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3 flex items-center">
          <SummaryIcon className="h-6 w-6 mr-2 text-orange-500 dark:text-orange-400" />
          Data Summary
        </h2>
        <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
          <HighlightMatches text={summary} query={globalSearchQuery} />
        </p>
      </div>
      <div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3 flex items-center">
          <InsightIcon className="h-6 w-6 mr-2 text-orange-500 dark:text-orange-400" />
          Key Insights
        </h2>
        <div className="space-y-4">
          {insights.positive && insights.positive.length > 0 && (
            <div>
              <h3 className="text-md font-semibold text-green-600 dark:text-green-400 mb-2 flex items-center">
                <TrendingUpIcon className="h-5 w-5 mr-2" />
                Positive Findings
              </h3>
              <ul className="space-y-2">
                {insights.positive.map((insight, index) => (
                  <li key={`pos-${index}`} className="flex items-start">
                    <span className="text-green-500 font-bold mr-2 mt-1">&#8227;</span>
                    <p className="text-gray-600 dark:text-gray-300">
                      <HighlightMatches text={insight} query={globalSearchQuery} />
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {insights.negative && insights.negative.length > 0 && (
            <div>
              <h3 className="text-md font-semibold text-red-600 dark:text-red-400 mb-2 flex items-center">
                <TrendingDownIcon className="h-5 w-5 mr-2" />
                Areas for Improvement
              </h3>
              <ul className="space-y-2">
                {insights.negative.map((insight, index) => (
                  <li key={`neg-${index}`} className="flex items-start">
                    <span className="text-red-500 font-bold mr-2 mt-1">&#8227;</span>
                    <p className="text-gray-600 dark:text-gray-300">
                      <HighlightMatches text={insight} query={globalSearchQuery} />
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {(!insights.positive || insights.positive.length === 0) && (!insights.negative || insights.negative.length === 0) && (
              <p className="text-gray-500 dark:text-gray-400">No specific insights were generated.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default InsightCard;