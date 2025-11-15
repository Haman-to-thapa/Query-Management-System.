import mongoose, { Schema, Document, Types } from 'mongoose';

// Types
export type QueryStatus = 'new' | 'assigned' | 'in-progress' | 'resolved' | 'closed';
export type PriorityLevel = 'low' | 'medium' | 'high' | 'urgent';
export type QuerySource = 'email' | 'twitter' | 'facebook' | 'instagram' | 'chat' | 'community' | 'other';
export type QueryCategory = 'question' | 'request' | 'complaint' | 'feedback' | 'bug' | 'feature-request' | 'billing' | 'technical' | 'other';

export interface ITeamPerformance {
  teamId: Types.ObjectId;
  teamName: string;
  totalQueries: number;
  avgResponseTime: number;
  resolutionRate: number;
  satisfactionScore?: number;
}

export interface IAgentPerformance {
  userId: Types.ObjectId;
  userName: string;
  totalQueries: number;
  avgResponseTime: number;
  resolutionRate: number;
}

export interface IAnalytics extends Document {
  _id: Types.ObjectId;
  period: {
    start: Date;
    end: Date;
  };
  totalQueries: number;
  averageResponseTime: number;
  resolutionRate: number;
  queriesByStatus: Map<QueryStatus, number>;
  queriesByPriority: Map<PriorityLevel, number>;
  queriesBySource: Map<QuerySource, number>;
  queriesByCategory: Map<QueryCategory, number>;
  queriesByTag: Map<string, number>;
  teamPerformance: ITeamPerformance[];
  agentPerformance: IAgentPerformance[];
  createdAt: Date;
  updatedAt: Date;
}

// Sub-schemas
const TeamPerformanceSchema = new Schema<ITeamPerformance>({
  teamId: {
    type: Schema.Types.ObjectId,
    ref: 'Team',
    required: true
  },
  teamName: {
    type: String,
    required: true
  },
  totalQueries: {
    type: Number,
    default: 0
  },
  avgResponseTime: {
    type: Number,
    default: 0
  },
  resolutionRate: {
    type: Number,
    default: 0
  },
  satisfactionScore: {
    type: Number
  }
});

const AgentPerformanceSchema = new Schema<IAgentPerformance>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  userName: {
    type: String,
    required: true
  },
  totalQueries: {
    type: Number,
    default: 0
  },
  avgResponseTime: {
    type: Number,
    default: 0
  },
  resolutionRate: {
    type: Number,
    default: 0
  }
});

// Main Analytics Schema
const AnalyticsSchema = new Schema<IAnalytics>({
  period: {
    start: {
      type: Date,
      required: true
    },
    end: {
      type: Date,
      required: true
    }
  },
  totalQueries: {
    type: Number,
    default: 0
  },
  averageResponseTime: {
    type: Number,
    default: 0
  },
  resolutionRate: {
    type: Number,
    default: 0
  },
  queriesByStatus: {
    type: Map,
    of: Number,
    default: new Map()
  },
  queriesByPriority: {
    type: Map,
    of: Number,
    default: new Map()
  },
  queriesBySource: {
    type: Map,
    of: Number,
    default: new Map()
  },
  queriesByCategory: {
    type: Map,
    of: Number,
    default: new Map()
  },
  queriesByTag: {
    type: Map,
    of: Number,
    default: new Map()
  },
  teamPerformance: [TeamPerformanceSchema],
  agentPerformance: [AgentPerformanceSchema]
}, {
  timestamps: true
});

// Indexes
AnalyticsSchema.index({ 'period.start': 1, 'period.end': 1 });

export const Analytics = mongoose.model<IAnalytics>('Analytics', AnalyticsSchema);