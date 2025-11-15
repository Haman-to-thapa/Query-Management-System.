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
  trend: number; // percentage change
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