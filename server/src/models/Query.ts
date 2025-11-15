import mongoose, { Schema, Document, Types } from 'mongoose';

// Types
export type QuerySource = 'email' | 'twitter' | 'facebook' | 'instagram' | 'chat' | 'community' | 'other';
export type QueryStatus = 'new' | 'assigned' | 'in-progress' | 'resolved' | 'closed';
export type PriorityLevel = 'low' | 'medium' | 'high' | 'urgent';
export type QueryCategory = 'question' | 'request' | 'complaint' | 'feedback' | 'bug' | 'feature-request' | 'billing' | 'technical' | 'other';
// Add the missing action types
export type HistoryAction = 'created' | 'assigned' | 'status-changed' | 'priority-changed' | 'note-added' | 'resolved' | 'reopened' | 'auto-tagged' | 'custom-tagged';
export type SentimentType = 'positive' | 'negative' | 'neutral';

export interface ISender {
  name: string;
  email?: string;
  phone?: string;
  platformId?: string;
  location?: string;
  isVIP?: boolean;
}

export interface IQueryHistory {
  _id?: Types.ObjectId;
  action: HistoryAction;
  description: string;
  performedBy: Types.ObjectId;
  timestamp: Date;
  changes?: Array<{
    field: string;
    oldValue: any;
    newValue: any;
  }>;
  note?: string;
}

export interface IQueryMetadata {
  wordCount: number;
  hasAttachments: boolean;
  attachmentUrls?: string[];
  language: string;
  read: boolean;
  starred: boolean;
  followUp?: Date;
  slaDeadline?: Date;
}

export interface IQuery extends Document {
  _id: Types.ObjectId;
  source: QuerySource;
  channel: string;
  content: string;
  subject?: string;
  sender: ISender;
  status: QueryStatus;
  priority: PriorityLevel;
  category: QueryCategory;
  tags: string[];
  sentiment?: SentimentType;
  assignedTo?: Types.ObjectId;
  team?: Types.ObjectId;
  assignedAt?: Date;
  resolvedAt?: Date;
  responseTime?: number;
  history: IQueryHistory[];
  metadata: IQueryMetadata;
  createdAt: Date;
  updatedAt: Date;
}

// Sub-schemas
const SenderSchema = new Schema<ISender>({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    trim: true,
    lowercase: true
  },
  phone: {
    type: String,
    trim: true
  },
  platformId: {
    type: String
  },
  location: {
    type: String
  },
  isVIP: {
    type: Boolean,
    default: false
  }
});

const QueryHistorySchema = new Schema<IQueryHistory>({
  action: {
    type: String,
    enum: ['created', 'assigned', 'status-changed', 'priority-changed', 'note-added','escalated','sla-breach', 'resolved', 'reopened', 'auto-tagged', 'custom-tagged'],
    required: true
  },
  description: {
    type: String,
    required: true
  },
  performedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: false
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  changes: [{
    field: String,
    oldValue: Schema.Types.Mixed,
    newValue: Schema.Types.Mixed
  }],
  note: {
    type: String
  }
});

const QueryMetadataSchema = new Schema<IQueryMetadata>({
  wordCount: {
    type: Number,
    default: 0
  },
  hasAttachments: {
    type: Boolean,
    default: false
  },
  attachmentUrls: [{
    type: String
  }],
  language: {
    type: String,
    default: 'en'
  },
  read: {
    type: Boolean,
    default: false
  },
  starred: {
    type: Boolean,
    default: false
  },
  followUp: {
    type: Date
  },
  slaDeadline: {
    type: Date
  }
});

// Main Query Schema
const QuerySchema = new Schema<IQuery>({
  source: {
    type: String,
    enum: ['email', 'twitter', 'facebook', 'instagram', 'chat', 'community', 'other'],
    required: true
  },
  channel: {
    type: String,
    required: true,
    trim: true
  },
  content: {
    type: String,
    required: true,
    trim: true
  },
  subject: {
    type: String,
    trim: true
  },
  sender: {
    type: SenderSchema,
    required: true
  },
  status: {
    type: String,
    enum: ['new', 'assigned', 'in-progress', 'resolved', 'closed'],
    default: 'new'
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  category: {
    type: String,
    enum: ['question', 'request', 'complaint', 'feedback', 'bug', 'feature-request', 'billing', 'technical', 'other'],
    default: 'question'
  },
  tags: [{
    type: String,
    trim: true
  }],
  sentiment: {
    type: String,
    enum: ['positive', 'negative', 'neutral']
  },
  assignedTo: {
    type: Schema.Types.ObjectId,
    ref: 'User'
  },
  team: {
    type: Schema.Types.ObjectId,
    ref: 'Team'
  },
  assignedAt: {
    type: Date
  },
  resolvedAt: {
    type: Date
  },
  responseTime: {
    type: Number
  },
  history: [QueryHistorySchema],
  metadata: {
    type: QueryMetadataSchema,
    default: () => ({})
  }
}, {
  timestamps: true
});

// Indexes
QuerySchema.index({ status: 1, priority: 1 });
QuerySchema.index({ assignedTo: 1, status: 1 });
QuerySchema.index({ team: 1, status: 1 });
QuerySchema.index({ source: 1, createdAt: -1 });
QuerySchema.index({ 'sender.email': 1 });
QuerySchema.index({ tags: 1 });
QuerySchema.index({ category: 1 });
QuerySchema.index({ createdAt: -1 });

export const Query = mongoose.model<IQuery>('Query', QuerySchema);