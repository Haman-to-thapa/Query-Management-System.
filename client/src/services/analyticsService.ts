import { api } from './api';

export interface AnalyticsTimeRange {
  start: Date;
  end: Date;
  type: 'today' | 'yesterday' | 'last7days' | 'last30days' | 'custom';
}

export interface QueryMetrics {
  total: number;
  new: number;
  assigned: number;
  inProgress: number;
  resolved: number;
  closed: number;
}

export interface ResponseTimeMetrics {
  average: number;
  median: number;
  p95: number;
  p99: number;
  min: number;
  max: number;
  trend: number;
}

export interface TeamPerformance {
  teamId: string;
  teamName: string;
  totalQueries: number;
  assignedQueries: number;
  resolvedQueries: number;
  averageResponseTime: number;
  resolutionRate: number;
  satisfactionScore?: number;
}

export interface AgentPerformance {
  agentId: string;
  agentName: string;
  teamName: string;
  totalQueries: number;
  assignedQueries: number;
  resolvedQueries: number;
  averageResponseTime: number;
  resolutionRate: number;
  currentLoad: number;
}

export interface SourceAnalytics {
  source: string;
  count: number;
  percentage: number;
  averageResponseTime: number;
  resolutionRate: number;
}

export interface PriorityAnalytics {
  priority: string;
  count: number;
  percentage: number;
  averageResponseTime: number;
  slaBreachRate: number;
}

export interface CategoryAnalytics {
  category: string;
  count: number;
  percentage: number;
  averageResponseTime: number;
}

export interface TimeSeriesData {
  timestamp: Date;
  value: number;
}

export interface AnalyticsOverview {
  timeRange: AnalyticsTimeRange;
  queryMetrics: QueryMetrics;
  responseTimeMetrics: ResponseTimeMetrics;
  teamPerformance: TeamPerformance[];
  agentPerformance: AgentPerformance[];
  sourceAnalytics: SourceAnalytics[];
  priorityAnalytics: PriorityAnalytics[];
  categoryAnalytics: CategoryAnalytics[];
  hourlyDistribution: TimeSeriesData[];
  dailyTrends: TimeSeriesData[];
  topTags: { tag: string; count: number }[];
  sentimentDistribution: { sentiment: string; count: number }[];
}

export const analyticsService = {
  // Get comprehensive analytics overview
  async getAnalyticsOverview(params?: { start?: string; end?: string; type?: "today" | "last7days" | "last30days" | "custom"; format?: string }
): Promise<{ success: boolean; data: AnalyticsOverview }> {
    const response = await api.get('/analytics/overview', { params });
    return response.data;
  },

  // Get query volume data
  async getQueryVolume(params?: {
    start?: string;
    end?: string;
    interval?: string;
  }): Promise<{ success: boolean; data: any[] }> {
    const response = await api.get('/analytics/query-volume', { params });
    return response.data;
  },

  // Get response time trends
  async getResponseTimeTrends(params?: {
    start?: string;
    end?: string;
  }): Promise<{ success: boolean; data: any[] }> {
    const response = await api.get('/analytics/response-time-trends', { params });
    return response.data;
  },

  // Export analytics data
  async exportAnalytics(params?:{ start?: string; end?: string; type?: "today" | "last7days" | "last30days" | "custom"; format?: string }
): Promise<Blob> {
    const response = await api.get('/analytics/export', {
      params,
      responseType: 'blob'
    });
    return response.data;
  },

  // Utility functions for charts
  formatTimeRange(timeRange: AnalyticsTimeRange): string {
    const formatDate = (date: Date) => date.toLocaleDateString();
    
    switch (timeRange.type) {
      case 'today':
        return 'Today';
      case 'yesterday':
        return 'Yesterday';
      case 'last7days':
        return 'Last 7 Days';
      case 'last30days':
        return 'Last 30 Days';
      case 'custom':
        return `${formatDate(timeRange.start)} - ${formatDate(timeRange.end)}`;
      default:
        return 'Last 7 Days';
    }
  },

  getPercentageChange(current: number, previous: number): number {
    if (previous === 0) return 0;
    return ((current - previous) / previous) * 100;
  },

  formatResponseTime(minutes: number): string {
    if (minutes < 60) {
      return `${Math.round(minutes)}m`;
    } else if (minutes < 1440) {
      return `${Math.round(minutes / 60)}h`;
    } else {
      return `${Math.round(minutes / 1440)}d`;
    }
  },

  getTrendColor(trend: number): string {
    if (trend > 0) return 'text-green-600';
    if (trend < 0) return 'text-red-600';
    return 'text-gray-600';
  },

  getTrendIcon(trend: number): string {
    if (trend > 0) return '↗️';
    if (trend < 0) return '↘️';
    return '→';
  }
};