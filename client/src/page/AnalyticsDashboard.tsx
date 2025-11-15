import React, { useState, useEffect } from 'react';
import { useQuery } from 'react-query';
import { analyticsService, type AnalyticsOverview } from '../services/analyticsService';

const AnalyticsDashboard: React.FC = () => {
  const [timeRange, setTimeRange] = useState<'today' | 'last7days' | 'last30days' | 'custom'>('last7days');
  const [analytics, setAnalytics] = useState<AnalyticsOverview | null>(null);

  const { data: analyticsData, isLoading } = useQuery(
    ['analytics', timeRange],
    () => analyticsService.getAnalyticsOverview({ type: timeRange }),
    {
      refetchInterval: 30000, // Refresh every 30 seconds
    }
  );

  useEffect(() => {
    if (analyticsData) {
      setAnalytics(analyticsData.data);
    }
  }, [analyticsData]);

  if (isLoading || !analytics) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading analytics...</p>
        </div>
      </div>
    );
  }

  const {
    queryMetrics,
    responseTimeMetrics,
    teamPerformance,
    agentPerformance,
    sourceAnalytics,
    priorityAnalytics,
    categoryAnalytics,
    topTags,
    sentimentDistribution
  } = analytics;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Analytics Dashboard</h1>
          <p className="text-gray-600 mt-2">
            {analyticsService.formatTimeRange(analytics.timeRange)}
          </p>
        </div>

        <div className="mt-4 sm:mt-0">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value as any)}
            className="input-field"
          >
            <option value="today">Today</option>
            <option value="last7days">Last 7 Days</option>
            <option value="last30days">Last 30 Days</option>
          </select>
        </div>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Total Queries"
          value={queryMetrics.total}
          trend={0}
          icon="📊"
          color="blue"
        />
        <MetricCard
          title="Avg Response Time"
          value={analyticsService.formatResponseTime(responseTimeMetrics.average)}
          trend={responseTimeMetrics.trend}
          icon="⏱️"
          color="green"
        />
        <MetricCard
          title="Resolution Rate"
          value={`${Math.round((queryMetrics.resolved + queryMetrics.closed) / queryMetrics.total * 100)}%`}
          trend={5.2}
          icon="✅"
          color="purple"
        />
        <MetricCard
          title="Active Queries"
          value={queryMetrics.assigned + queryMetrics.inProgress}
          trend={-2.1}
          icon="🔥"
          color="orange"
        />
      </div>

      {/* Charts and Detailed Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Query Status Distribution */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Query Status</h2>
          <div className="space-y-3">
            {[
              { label: 'New', value: queryMetrics.new, color: 'bg-blue-500' },
              { label: 'Assigned', value: queryMetrics.assigned, color: 'bg-yellow-500' },
              { label: 'In Progress', value: queryMetrics.inProgress, color: 'bg-purple-500' },
              { label: 'Resolved', value: queryMetrics.resolved, color: 'bg-green-500' },
              { label: 'Closed', value: queryMetrics.closed, color: 'bg-gray-500' }
            ].map((status) => (
              <div key={status.label} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className={`w-3 h-3 rounded-full ${status.color}`}></div>
                  <span className="text-sm font-medium text-gray-700">{status.label}</span>
                </div>
                <div className="text-right">
                  <span className="text-sm font-medium text-gray-900">{status.value}</span>
                  <span className="text-xs text-gray-500 ml-2">
                    ({Math.round((status.value / queryMetrics.total) * 100)}%)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Source Distribution */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Query Sources</h2>
          <div className="space-y-3">
            {sourceAnalytics.map((source) => (
              <div key={source.source} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <span className="text-lg">{getSourceIcon(source.source)}</span>
                  <span className="text-sm font-medium text-gray-700 capitalize">
                    {source.source}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-sm font-medium text-gray-900">{source.count}</span>
                  <span className="text-xs text-gray-500 ml-2">
                    ({Math.round(source.percentage)}%)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Team Performance */}
      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Team Performance</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead>
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Team
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total Queries
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Avg Response Time
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Resolution Rate
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Current Load
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {teamPerformance.map((team) => (
                <tr key={team.teamId} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm font-medium text-gray-900">
                    {team.teamName || 'Unassigned'}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900">
                    {team.totalQueries}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900">
                    {analyticsService.formatResponseTime(team.averageResponseTime)}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900">
                    <div className="flex items-center">
                      <span>{Math.round(team.resolutionRate)}%</span>
                      <div className="ml-2 w-20 bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-green-600 h-2 rounded-full"
                          style={{ width: `${team.resolutionRate}%` }}
                        ></div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900">
                    <div className="flex items-center">
                      <span>{Math.round((team.assignedQueries / team.totalQueries) * 100)}%</span>
                      <div className="ml-2 w-20 bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full"
                          style={{ width: `${(team.assignedQueries / team.totalQueries) * 100}%` }}
                        ></div>
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Additional Analytics Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Priority Analytics */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Priority Distribution</h2>
          <div className="space-y-3">
            {priorityAnalytics.map((priority) => (
              <div key={priority.priority} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <span className={`text-sm px-2 py-1 rounded-full ${getPriorityColor(priority.priority)}`}>
                    {priority.priority}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-sm font-medium text-gray-900">{priority.count}</span>
                  <span className="text-xs text-gray-500 ml-2">
                    ({Math.round(priority.percentage)}%)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Tags */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Top Tags</h2>
          <div className="space-y-2">
            {topTags.map((tag, index) => (
              <div key={tag.tag} className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">#{tag.tag}</span>
                <span className="text-sm text-gray-900 bg-gray-100 px-2 py-1 rounded">
                  {tag.count}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Sentiment Analysis */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Sentiment Analysis</h2>
          <div className="space-y-3">
            {sentimentDistribution.map((sentiment) => (
              <div key={sentiment.sentiment} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <span className="text-lg">{getSentimentIcon(sentiment.sentiment)}</span>
                  <span className="text-sm font-medium text-gray-700 capitalize">
                    {sentiment.sentiment || 'unknown'}
                  </span>
                </div>
                <span className="text-sm text-gray-900">{sentiment.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Export Section */}
      <div className="card">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Export Analytics</h2>
            <p className="text-gray-600 mt-1">Download comprehensive analytics data</p>
          </div>
          <button
            onClick={() => analyticsService.exportAnalytics({ type: timeRange, format: 'csv' })}
            className="btn-primary"
          >
            Export CSV
          </button>
        </div>
      </div>
    </div>
  );
};

// Helper Components
const MetricCard: React.FC<{
  title: string;
  value: string | number;
  trend: number;
  icon: string;
  color: string;
}> = ({ title, value, trend, icon, color }) => {
  const trendColor = analyticsService.getTrendColor(trend);
  const trendIcon = analyticsService.getTrendIcon(trend);

  return (
    <div className="card">
      <div className="flex items-center">
        <div className={`p-3 rounded-lg bg-${color}-100 text-${color}-600`}>
          <span className="text-2xl">{icon}</span>
        </div>
        <div className="ml-4 flex-1">
          <h3 className="text-sm font-medium text-gray-600">{title}</h3>
          <div className="flex items-baseline">
            <p className="text-2xl font-semibold text-gray-900">{value}</p>
            <span className={`ml-2 text-sm ${trendColor}`}>
              {trendIcon} {Math.abs(trend).toFixed(1)}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

// Helper functions
function getSourceIcon(source: string): string {
  const icons: Record<string, string> = {
    email: '📧',
    twitter: '🐦',
    facebook: '📘',
    instagram: '📷',
    chat: '💬',
    community: '👥',
    other: '📄'
  };
  return icons[source] || icons.other;
}

function getPriorityColor(priority: string): string {
  const colors: Record<string, string> = {
    low: 'bg-gray-100 text-gray-800',
    medium: 'bg-yellow-100 text-yellow-800',
    high: 'bg-orange-100 text-orange-800',
    urgent: 'bg-red-100 text-red-800'
  };
  return colors[priority] || colors.medium;
}

function getSentimentIcon(sentiment: string): string {
  const icons: Record<string, string> = {
    positive: '😊',
    negative: '😠',
    neutral: '😐'
  };
  return icons[sentiment] || icons.neutral;
}

export default AnalyticsDashboard;