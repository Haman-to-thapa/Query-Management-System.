import React, { useEffect, useState } from 'react';
import { useQuery } from 'react-query';
import { queryService } from '../services/queryService';
import type { Query, QueryStats } from '../services/queryService';

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<QueryStats | null>(null);
  const [recentQueries, setRecentQueries] = useState<Query[]>([]);

  // Fetch query statistics
  const { data: statsData } = useQuery('queryStats', queryService.getQueryStats, {
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Fetch recent queries
  const { data: queriesData } = useQuery(
    ['recentQueries'],
    () => queryService.getQueries({ limit: 5, page: 1 }),
    {
      refetchInterval: 30000,
    }
  );

  useEffect(() => {
    if (statsData) {
      setStats(statsData.data);
    }
  }, [statsData]);

  useEffect(() => {
    if (queriesData) {
      setRecentQueries(queriesData.data);
    }
  }, [queriesData]);

  const statsCards = [
    {
      name: 'Total Queries',
      value: stats?.total.toString() || '0',
      change: '+12%',
      color: 'blue'
    },
    {
      name: 'Pending',
      value: stats?.byStatus?.new?.toString() || '0',
      change: '-5%',
      color: 'yellow'
    },
    {
      name: 'Urgent',
      value: stats?.byPriority?.urgent?.toString() || '0',
      change: '+25%',
      color: 'red'
    },
    {
      name: 'Avg Response Time',
      value: stats?.responseTime ? `${Math.round(stats.responseTime.avg)}m` : '0m',
      change: '-15%',
      color: 'green'
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600 mt-2">Overview of your query management system</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statsCards.map((stat) => (
          <div key={stat.name} className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">{stat.name}</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{stat.value}</p>
              </div>
              <div className={`px-2 py-1 rounded-full text-xs font-medium ${stat.change.startsWith('+') ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                }`}>
                {stat.change}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Recent Queries */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Recent Queries</h2>
          <div className="space-y-4">
            {recentQueries.map((query) => (
              <div key={query._id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <span className="text-sm font-medium text-gray-900">
                      {queryService.getSourceIcon(query.source)}
                    </span>
                    <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
                      {query.source}
                    </span>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full ${queryService.getPriorityColor(query.priority)}`}>
                    {query.priority}
                  </span>
                </div>
                <p className="text-gray-700 text-sm mb-3 line-clamp-2">{query.content}</p>
                <div className="flex items-center justify-between">
                  <span className={`text-xs px-2 py-1 rounded ${queryService.getStatusColor(query.status)}`}>
                    {query.status}
                  </span>
                  <span className="text-xs text-gray-500">
                    {new Date(query.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
            {recentQueries.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                No queries found
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h2>
          <div className="space-y-3">
            <button className="w-full flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
              <div className="flex items-center space-x-3">
                <span className="text-lg">📥</span>
                <span className="font-medium text-gray-900">View Inbox</span>
              </div>
              <span className="text-gray-400">→</span>
            </button>

            <button className="w-full flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
              <div className="flex items-center space-x-3">
                <span className="text-lg">🏷️</span>
                <span className="font-medium text-gray-900">Manage Tags</span>
              </div>
              <span className="text-gray-400">→</span>
            </button>

            <button className="w-full flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
              <div className="flex items-center space-x-3">
                <span className="text-lg">📊</span>
                <span className="font-medium text-gray-900">View Analytics</span>
              </div>
              <span className="text-gray-400">→</span>
            </button>
          </div>

          {/* Source Distribution */}
          <div className="mt-6">
            <h3 className="font-medium text-gray-900 mb-3">Query Sources</h3>
            <div className="space-y-2">
              {stats?.bySource && Object.entries(stats.bySource).map(([source, count]) => (
                <div key={source} className="flex items-center justify-between text-sm">
                  <div className="flex items-center space-x-2">
                    <span>{queryService.getSourceIcon(source)}</span>
                    <span className="capitalize">{source}</span>
                  </div>
                  <span className="font-medium text-gray-900">{count}</span>
                </div>
              ))}
            </div>
          </div>
          // Add this section to the existing Dashboard component:

          {/* Analytics Preview */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900">Quick Analytics</h2>
              <a href="/analytics" className="text-blue-600 hover:text-blue-700 text-sm font-medium">
                View Full Analytics →
              </a>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900">{stats?.total || 0}</div>
                <div className="text-sm text-gray-600">Total Queries</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {stats ? Math.round((stats.byStatus?.resolved + stats.byStatus?.closed) / stats.total * 100) : 0}%
                </div>
                <div className="text-sm text-gray-600">Resolved</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">{stats?.byPriority?.urgent || 0}</div>
                <div className="text-sm text-gray-600">Urgent</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">
                  {stats?.responseTime ? Math.round(stats.responseTime.avg) : 0}m
                </div>
                <div className="text-sm text-gray-600">Avg Response</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;