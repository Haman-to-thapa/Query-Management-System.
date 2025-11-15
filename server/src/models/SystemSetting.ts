import mongoose, { Schema, Document, Types } from 'mongoose';

// Types
export type PriorityLevel = 'low' | 'medium' | 'high' | 'urgent';

export interface IPriorityRule {
  field: string;
  operator: 'contains' | 'equals' | 'startsWith' | 'endsWith';
  value: string;
  priority: PriorityLevel;
  score: number;
}

export interface ITaggingRule {
  field: string;
  operator: 'contains' | 'equals' | 'regex';
  value: string;
  tags: string[];
}

export interface IEscalationRule {
  _id?: string;
  name: string;
  condition: 'priority-based' | 'time-based' | 'sla-based' | 'manual';
  priorityLevel: 'low' | 'medium' | 'high' | 'urgent';
  conditions: {
    field: string;
    operator: '>' | '>=' | '<' | '<=' | '==' | 'contains';
    value: any;
  }[];
  timeout?: number;  
  targetTeam: string;
  enabled: boolean;
  actions: ('reassign' | 'notify' | 'escalate' | 'sla-breach')[];
  notificationMessage?: string;
}

export interface ISystemSettings extends Document {
  _id: Types.ObjectId;
  autoAssignment: {
    enabled: boolean;
    method: 'round-robin' | 'load-based' | 'skill-based';
  };
  priorityRules: IPriorityRule[];
  taggingRules: ITaggingRule[];
  escalationRules: IEscalationRule[];
  sla: {
    urgent: number;
    high: number;
    medium: number;
    low: number;
  };
  businessHours: {
    timezone: string;
    startTime: string;
    endTime: string;
    days: number[];
  };
  createdAt: Date;
  updatedAt: Date;
}

// Sub-schemas
const PriorityRuleSchema = new Schema<IPriorityRule>({
  field: {
    type: String,
    required: true
  },
  operator: {
    type: String,
    enum: ['contains', 'equals', 'startsWith', 'endsWith'],
    required: true
  },
  value: {
    type: String,
    required: true
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    required: true
  },
  score: {
    type: Number,
    default: 0
  }
});

const TaggingRuleSchema = new Schema<ITaggingRule>({
  field: {
    type: String,
    required: true
  },
  operator: {
    type: String,
    enum: ['contains', 'equals', 'regex'],
    required: true
  },
  value: {
    type: String,
    required: true
  },
  tags: [{
    type: String,
    required: true
  }]
});

const ConditionSchema = new Schema({
  field: {
    type: String,
    required: true
  },
  operator: {
    type: String,
    enum: ['>', '>=', '<', '<=', '==', 'contains'],
    required: true
  },
  value: {
    type: Schema.Types.Mixed,
    required: true
  }
});

const EscalationRuleSchema = new Schema<IEscalationRule>({
  name: {
    type: String,
    required: true
  },
  condition: {
    type: String,
    enum: ['priority-based', 'time-based', 'sla-based', 'manual'],
    required: true
  },
  priorityLevel: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    required: true
  },
  conditions: [ConditionSchema],
  timeout: {
    type: Number,
    required: false
  },
  targetTeam: {
    type: String, // Changed from ObjectId to String to match your usage
    required: true
  },
  enabled: {
    type: Boolean,
    default: true
  },
  actions: [{
    type: String,
    enum: ['reassign', 'notify', 'escalate', 'sla-breach']
  }],
  notificationMessage: {
    type: String,
    required: false
  }
});

// Main SystemSettings Schema
const SystemSettingsSchema = new Schema<ISystemSettings>({
  autoAssignment: {
    enabled: {
      type: Boolean,
      default: false
    },
    method: {
      type: String,
      enum: ['round-robin', 'load-based', 'skill-based'],
      default: 'round-robin'
    }
  },
  priorityRules: [PriorityRuleSchema],
  taggingRules: [TaggingRuleSchema],
  escalationRules: [EscalationRuleSchema],
  sla: {
    urgent: {
      type: Number,
      default: 60
    },
    high: {
      type: Number,
      default: 240
    },
    medium: {
      type: Number,
      default: 480
    },
    low: {
      type: Number,
      default: 1440
    }
  },
  businessHours: {
    timezone: {
      type: String,
      default: 'UTC'
    },
    startTime: {
      type: String,
      default: '09:00'
    },
    endTime: {
      type: String,
      default: '17:00'
    },
    days: {
      type: [Number],
      default: [1, 2, 3, 4, 5]
    }
  }
}, {
  timestamps: true
});

// Only one system settings document should exist
SystemSettingsSchema.index({}, { unique: true });

export const SystemSettings = mongoose.model<ISystemSettings>('SystemSettings', SystemSettingsSchema);