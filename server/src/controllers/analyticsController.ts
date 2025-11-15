import { Response } from 'express';
import { Query } from '../models/Query';
import { Team } from '../models/Team';
import { User } from '../models/User';
import { Analytics } from '../models/Analytics';
import { AuthRequest } from '../types/auth';
import { 
  AnalyticsTimeRange, 
  AnalyticsOverview,
  QueryMetrics,
  ResponseTimeMetrics,
  TeamPerformance,
  AgentPerformance,
  SourceAnalytics,
  PriorityAnalytics,
  CategoryAnalytics,
  TimeSeriesData
} from '../types/analytics';

export const getAnalyticsOverview = async (
  req: AuthRequest<{}, {}, {}, { start?: string; end?: string; type?: string }>,
  res: Response
): Promise<void> => {
  try {
    const { start, end, type = 'last7days' } = req.query;
    
    // Calculate time range
    const timeRange = calculateTimeRange(type, start, end);
    
    // Build match filter for time range
    const timeFilter = {
      createdAt: {
        $gte: timeRange.start,
        $lte: timeRange.end
      }
    };

    // Execute all analytics queries in parallel
    const [
      queryMetrics,
      responseTimeMetrics,
      teamPerformance,
      agentPerformance,
      sourceAnalytics,
      priorityAnalytics,
      categoryAnalytics,
      hourlyDistribution,
      dailyTrends,
      topTags,
      sentimentDistribution
    ] = await Promise.all([
      getQueryMetrics(timeFilter),
      getResponseTimeMetrics(timeFilter),
      getTeamPerformance(timeFilter),
      getAgentPerformance(timeFilter),
      getSourceAnalytics(timeFilter),
      getPriorityAnalytics(timeFilter),
      getCategoryAnalytics(timeFilter),
      getHourlyDistribution(timeFilter),
      getDailyTrends(timeFilter),
      getTopTags(timeFilter),
      getSentimentDistribution(timeFilter)
    ]);

    const overview: AnalyticsOverview = {
      timeRange,
      queryMetrics,
      responseTimeMetrics,
      teamPerformance,
      agentPerformance,
      sourceAnalytics,
      priorityAnalytics,
      categoryAnalytics,
      hourlyDistribution,
      dailyTrends,
      topTags,
      sentimentDistribution
    };

    res.status(200).json({
      success: true,
      data: overview
    });
  } catch (error) {
    console.error('Get analytics overview error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error while fetching analytics.'
    });
  }
};

export const getQueryVolume = async (
  req: AuthRequest<{}, {}, {}, { start?: string; end?: string; interval?: string }>,
  res: Response
): Promise<void> => {
  try {
    const { start, end, interval = 'day' } = req.query;
    const timeRange = calculateTimeRange('custom', start, end);

    let groupFormat: string;
    switch (interval) {
      case 'hour':
        groupFormat = '%Y-%m-%d %H:00:00';
        break;
      case 'week':
        groupFormat = '%Y-%U';
        break;
      case 'month':
        groupFormat = '%Y-%m';
        break;
      default:
        groupFormat = '%Y-%m-%d';
    }

    const volumeData = await Query.aggregate([
      {
        $match: {
          createdAt: {
            $gte: timeRange.start,
            $lte: timeRange.end
          }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: groupFormat,
              date: '$createdAt'
            }
          },
          count: { $sum: 1 },
          new: {
            $sum: { $cond: [{ $eq: ['$status', 'new'] }, 1, 0] }
          },
          resolved: {
            $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] }
          },
          closed: {
            $sum: { $cond: [{ $eq: ['$status', 'closed'] }, 1, 0] }
          }
        }
      },
      {
        $sort: { _id: 1 }
      }
    ]);

    res.status(200).json({
      success: true,
      data: volumeData
    });
  } catch (error) {
    console.error('Get query volume error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.'
    });
  }
};

export const getResponseTimeTrends = async (
  req: AuthRequest<{}, {}, {}, { start?: string; end?: string }>,
  res: Response
): Promise<void> => {
  try {
    const { start, end } = req.query;
    const timeRange = calculateTimeRange('custom', start, end);

    const trends = await Query.aggregate([
      {
       $match: {
  resolvedAt: { 
    $exists: true,
    $gte: timeRange.start,
    $lte: timeRange.end
  },
  assignedAt: { $exists: true }
}

      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$resolvedAt'
            }
          },
          averageResponseTime: { $avg: '$responseTime' },
          medianResponseTime: { $avg: '$responseTime' }, // Simplified median
          queryCount: { $sum: 1 }
        }
      },
      {
        $sort: { _id: 1 }
      }
    ]);

    res.status(200).json({
      success: true,
      data: trends
    });
  } catch (error) {
    console.error('Get response time trends error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.'
    });
  }
};

export const exportAnalytics = async (
  req: AuthRequest<{}, {}, {}, { start?: string; end?: string; format?: string }>,
  res: Response
): Promise<void> => {
  try {
    const { start, end, format = 'json' } = req.query;
    const timeRange = calculateTimeRange('custom', start, end);

    // Get comprehensive data for export
    const exportData = await Query.find({
      createdAt: {
        $gte: timeRange.start,
        $lte: timeRange.end
      }
    })
    .populate('assignedTo', 'name email')
    .populate('team', 'name')
    .lean();

    if (format === 'csv') {
      // Convert to CSV
      const csvData = convertToCSV(exportData);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=analytics-${new Date().toISOString().split('T')[0]}.csv`);
      res.status(200).send(csvData);
    } else {
      res.status(200).json({
        success: true,
        data: exportData
      });
    }
  } catch (error) {
    console.error('Export analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.'
    });
  }
};

// Helper Functions

function calculateTimeRange(type: string, start?: string, end?: string): AnalyticsTimeRange {
  let startDate: Date;
  let endDate: Date = new Date();

  switch (type) {
    case 'today':
      startDate = new Date();
      startDate.setHours(0, 0, 0, 0);
      break;
    case 'yesterday':
      startDate = new Date();
      startDate.setDate(startDate.getDate() - 1);
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date(startDate);
      endDate.setHours(23, 59, 59, 999);
      break;
    case 'last7days':
      startDate = new Date();
      startDate.setDate(startDate.getDate() - 7);
      break;
    case 'last30days':
      startDate = new Date();
      startDate.setDate(startDate.getDate() - 30);
      break;
    case 'custom':
      startDate = start ? new Date(start) : new Date();
      startDate.setDate(startDate.getDate() - 7); // Default to 7 days if no start
      endDate = end ? new Date(end) : new Date();
      break;
    default:
      startDate = new Date();
      startDate.setDate(startDate.getDate() - 7);
  }

  return {
    start: startDate,
    end: endDate,
    type: type as any
  };
}

async function getQueryMetrics(timeFilter: any): Promise<QueryMetrics> {
  const metrics = await Query.aggregate([
    {
      $match: timeFilter
    },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        new: { $sum: { $cond: [{ $eq: ['$status', 'new'] }, 1, 0] } },
        assigned: { $sum: { $cond: [{ $eq: ['$status', 'assigned'] }, 1, 0] } },
        inProgress: { $sum: { $cond: [{ $eq: ['$status', 'in-progress'] }, 1, 0] } },
        resolved: { $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] } },
        closed: { $sum: { $cond: [{ $eq: ['$status', 'closed'] }, 1, 0] } }
      }
    }
  ]);

  return metrics[0] || {
    total: 0,
    new: 0,
    assigned: 0,
    inProgress: 0,
    resolved: 0,
    closed: 0
  };
}

async function getResponseTimeMetrics(timeFilter: any): Promise<ResponseTimeMetrics> {
  const metrics = await Query.aggregate([
    {
      $match: {
        ...timeFilter,
        responseTime: { $exists: true, $gt: 0 }
      }
    },
    {
      $group: {
        _id: null,
        average: { $avg: '$responseTime' },
        min: { $min: '$responseTime' },
        max: { $max: '$responseTime' },
        p95: { $avg: '$responseTime' }, // Simplified percentile
        p99: { $avg: '$responseTime' }, // Simplified percentile
        count: { $sum: 1 }
      }
    }
  ]);

  const result = metrics[0] || {
    average: 0,
    min: 0,
    max: 0,
    p95: 0,
    p99: 0,
    count: 0
  };

  // Calculate trend (simplified - compare with previous period)
  const previousStart = new Date(timeFilter.createdAt.$gte);
  previousStart.setDate(previousStart.getDate() - 7);
  const previousEnd = new Date(timeFilter.createdAt.$gte);

  const previousMetrics = await Query.aggregate([
    {
      $match: {
        createdAt: { $gte: previousStart, $lte: previousEnd },
        responseTime: { $exists: true, $gt: 0 }
      }
    },
    {
      $group: {
        _id: null,
        average: { $avg: '$responseTime' }
      }
    }
  ]);

  const previousAverage = previousMetrics[0]?.average || result.average;
  const trend = previousAverage > 0 ? ((result.average - previousAverage) / previousAverage) * 100 : 0;

  return {
    ...result,
    trend: Math.round(trend * 100) / 100,
    median: result.average // Simplified median
  };
}

async function getTeamPerformance(timeFilter: any): Promise<TeamPerformance[]> {
  const performance = await Query.aggregate([
    {
      $match: timeFilter
    },
    {
      $lookup: {
        from: 'teams',
        localField: 'team',
        foreignField: '_id',
        as: 'teamInfo'
      }
    },
    {
      $unwind: {
        path: '$teamInfo',
        preserveNullAndEmptyArrays: true
      }
    },
    {
      $group: {
        _id: '$team',
        teamName: { $first: '$teamInfo.name' },
        totalQueries: { $sum: 1 },
        assignedQueries: {
          $sum: { $cond: [{ $in: ['$status', ['assigned', 'in-progress']] }, 1, 0] }
        },
        resolvedQueries: {
          $sum: { $cond: [{ $in: ['$status', ['resolved', 'closed']] }, 1, 0] }
        },
        totalResponseTime: {
          $sum: { $cond: [{ $gt: ['$responseTime', 0] }, '$responseTime', 0] }
        },
        responseTimeCount: {
          $sum: { $cond: [{ $gt: ['$responseTime', 0] }, 1, 0] }
        }
      }
    },
    {
      $project: {
        teamId: '$_id',
        teamName: 1,
        totalQueries: 1,
        assignedQueries: 1,
        resolvedQueries: 1,
        averageResponseTime: {
          $cond: [
            { $gt: ['$responseTimeCount', 0] },
            { $divide: ['$totalResponseTime', '$responseTimeCount'] },
            0
          ]
        },
        resolutionRate: {
          $cond: [
            { $gt: ['$totalQueries', 0] },
            { $multiply: [{ $divide: ['$resolvedQueries', '$totalQueries'] }, 100] },
            0
          ]
        }
      }
    },
    {
      $sort: { totalQueries: -1 }
    }
  ]);

  return performance;
}

async function getAgentPerformance(timeFilter: any): Promise<AgentPerformance[]> {
  const performance = await Query.aggregate([
    {
      $match: {
        ...timeFilter,
        assignedTo: { $exists: true }
      }
    },
    {
      $lookup: {
        from: 'users',
        localField: 'assignedTo',
        foreignField: '_id',
        as: 'agentInfo'
      }
    },
    {
      $lookup: {
        from: 'teams',
        localField: 'team',
        foreignField: '_id',
        as: 'teamInfo'
      }
    },
    {
      $unwind: '$agentInfo'
    },
    {
      $unwind: {
        path: '$teamInfo',
        preserveNullAndEmptyArrays: true
      }
    },
    {
      $group: {
        _id: '$assignedTo',
        agentName: { $first: '$agentInfo.name' },
        teamName: { $first: '$teamInfo.name' },
        totalQueries: { $sum: 1 },
        assignedQueries: {
          $sum: { $cond: [{ $in: ['$status', ['assigned', 'in-progress']] }, 1, 0] }
        },
        resolvedQueries: {
          $sum: { $cond: [{ $in: ['$status', ['resolved', 'closed']] }, 1, 0] }
        },
        totalResponseTime: {
          $sum: { $cond: [{ $gt: ['$responseTime', 0] }, '$responseTime', 0] }
        },
        responseTimeCount: {
          $sum: { $cond: [{ $gt: ['$responseTime', 0] }, 1, 0] }
        }
      }
    },
    {
      $project: {
        agentId: '$_id',
        agentName: 1,
        teamName: 1,
        totalQueries: 1,
        assignedQueries: 1,
        resolvedQueries: 1,
        averageResponseTime: {
          $cond: [
            { $gt: ['$responseTimeCount', 0] },
            { $divide: ['$totalResponseTime', '$responseTimeCount'] },
            0
          ]
        },
        resolutionRate: {
          $cond: [
            { $gt: ['$totalQueries', 0] },
            { $multiply: [{ $divide: ['$resolvedQueries', '$totalQueries'] }, 100] },
            0
          ]
        },
        currentLoad: {
          $multiply: [{ $divide: ['$assignedQueries', '$totalQueries'] }, 100]
        }
      }
    },
    {
      $sort: { totalQueries: -1 }
    }
  ]);

  return performance;
}

async function getSourceAnalytics(timeFilter: any): Promise<SourceAnalytics[]> {
  const totalCount = await Query.countDocuments(timeFilter);
  
  const analytics = await Query.aggregate([
    {
      $match: timeFilter
    },
    {
      $group: {
        _id: '$source',
        count: { $sum: 1 },
        totalResponseTime: {
          $sum: { $cond: [{ $gt: ['$responseTime', 0] }, '$responseTime', 0] }
        },
        responseTimeCount: {
          $sum: { $cond: [{ $gt: ['$responseTime', 0] }, 1, 0] }
        },
        resolvedCount: {
          $sum: { $cond: [{ $in: ['$status', ['resolved', 'closed']] }, 1, 0] }
        }
      }
    },
    {
      $project: {
        source: '$_id',
        count: 1,
        percentage: {
          $multiply: [{ $divide: ['$count', totalCount] }, 100]
        },
        averageResponseTime: {
          $cond: [
            { $gt: ['$responseTimeCount', 0] },
            { $divide: ['$totalResponseTime', '$responseTimeCount'] },
            0
          ]
        },
        resolutionRate: {
          $cond: [
            { $gt: ['$count', 0] },
            { $multiply: [{ $divide: ['$resolvedCount', '$count'] }, 100] },
            0
          ]
        }
      }
    },
    {
      $sort: { count: -1 }
    }
  ]);

  return analytics;
}

async function getPriorityAnalytics(timeFilter: any): Promise<PriorityAnalytics[]> {
  const analytics = await Query.aggregate([
    {
      $match: timeFilter
    },
    {
      $group: {
        _id: '$priority',
        count: { $sum: 1 },
        totalResponseTime: {
          $sum: { $cond: [{ $gt: ['$responseTime', 0] }, '$responseTime', 0] }
        },
        responseTimeCount: {
          $sum: { $cond: [{ $gt: ['$responseTime', 0] }, 1, 0] }
        },
        slaBreachCount: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $gt: ['$responseTime', 0] },
                  { $eq: ['$priority', 'urgent'] },
                  { $gt: ['$responseTime', 60] }
                ]
              },
              1,
              {
                $cond: [
                  {
                    $and: [
                      { $gt: ['$responseTime', 0] },
                      { $eq: ['$priority', 'high'] },
                      { $gt: ['$responseTime', 240] }
                    ]
                  },
                  1,
                  0
                ]
              }
            ]
          }
        }
      }
    },
    {
      $project: {
        priority: '$_id',
        count: 1,
        percentage: {
          $multiply: [{ $divide: ['$count', await Query.countDocuments(timeFilter)] }, 100]
        },
        averageResponseTime: {
          $cond: [
            { $gt: ['$responseTimeCount', 0] },
            { $divide: ['$totalResponseTime', '$responseTimeCount'] },
            0
          ]
        },
        slaBreachRate: {
          $cond: [
            { $gt: ['$count', 0] },
            { $multiply: [{ $divide: ['$slaBreachCount', '$count'] }, 100] },
            0
          ]
        }
      }
    },
    {
      $sort: { count: -1 }
    }
  ]);

  return analytics;
}

async function getCategoryAnalytics(timeFilter: any): Promise<CategoryAnalytics[]> {
  const analytics = await Query.aggregate([
    {
      $match: timeFilter
    },
    {
      $group: {
        _id: '$category',
        count: { $sum: 1 },
        totalResponseTime: {
          $sum: { $cond: [{ $gt: ['$responseTime', 0] }, '$responseTime', 0] }
        },
        responseTimeCount: {
          $sum: { $cond: [{ $gt: ['$responseTime', 0] }, 1, 0] }
        }
      }
    },
    {
      $project: {
        category: '$_id',
        count: 1,
        percentage: {
          $multiply: [{ $divide: ['$count', await Query.countDocuments(timeFilter)] }, 100]
        },
        averageResponseTime: {
          $cond: [
            { $gt: ['$responseTimeCount', 0] },
            { $divide: ['$totalResponseTime', '$responseTimeCount'] },
            0
          ]
        }
      }
    },
    {
      $sort: { count: -1 }
    }
  ]);

  return analytics;
}

async function getHourlyDistribution(timeFilter: any): Promise<TimeSeriesData[]> {
  const distribution = await Query.aggregate([
    {
      $match: timeFilter
    },
    {
      $group: {
        _id: {
          $hour: '$createdAt'
        },
        count: { $sum: 1 }
      }
    },
    {
      $project: {
        timestamp: {
          $dateFromParts: {
            year: 2024,
            month: 1,
            day: 1,
            hour: '$_id'
          }
        },
        value: '$count'
      }
    },
    {
      $sort: { '_id': 1 }
    }
  ]);

  return distribution;
}

async function getDailyTrends(timeFilter: any): Promise<TimeSeriesData[]> {
  const trends = await Query.aggregate([
    {
      $match: timeFilter
    },
    {
      $group: {
        _id: {
          $dateToString: {
            format: '%Y-%m-%d',
            date: '$createdAt'
          }
        },
        count: { $sum: 1 }
      }
    },
    {
      $project: {
        timestamp: {
          $dateFromString: {
            dateString: '$_id'
          }
        },
        value: '$count'
      }
    },
    {
      $sort: { timestamp: 1 }
    }
  ]);

  return trends;
}

async function getTopTags(timeFilter: any): Promise<{ tag: string; count: number }[]> {
  const tags = await Query.aggregate([
    {
      $match: timeFilter
    },
    {
      $unwind: '$tags'
    },
    {
      $group: {
        _id: '$tags',
        count: { $sum: 1 }
      }
    },
    {
      $sort: { count: -1 }
    },
    {
      $limit: 10
    },
    {
      $project: {
        tag: '$_id',
        count: 1
      }
    }
  ]);

  return tags;
}

async function getSentimentDistribution(timeFilter: any): Promise<{ sentiment: string; count: number }[]> {
  const sentiment = await Query.aggregate([
    {
      $match: timeFilter
    },
    {
      $group: {
        _id: '$sentiment',
        count: { $sum: 1 }
      }
    },
    {
      $project: {
        sentiment: '$_id',
        count: 1
      }
    }
  ]);

  return sentiment;
}

function convertToCSV(data: any[]): string {
  if (data.length === 0) return '';

  const headers = Object.keys(data[0]).join(',');
  const rows = data.map(row => 
    Object.values(row).map(value => 
      typeof value === 'string' ? `"${value.replace(/"/g, '""')}"` : value
    ).join(',')
  );

  return [headers, ...rows].join('\n');
}