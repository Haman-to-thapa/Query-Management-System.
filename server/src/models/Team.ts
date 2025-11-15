import mongoose, { Schema, Document, Types } from 'mongoose';

// Types
export type QueryCategory = 'question' | 'request' | 'complaint' | 'feedback' | 'bug' | 'feature-request' | 'billing' | 'technical' | 'other';

export interface ITeam extends Document {
  _id: Types.ObjectId | string;
  name: string;
  description: string;
  members: Array<Types.ObjectId | string>;
  teamLead: Types.ObjectId | string | null;
  assignedTags: string[];
  assignedCategories: QueryCategory[];
  slaTarget: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}


// Schema
const TeamSchema = new Schema<ITeam>({
  name: {
    type: String,
    required: true,
    trim: true,
    unique: true
  },
  description: {
    type: String,
    trim: true
  },
  members: [{
    type: Schema.Types.ObjectId,
    ref: 'User'
  }],
  teamLead: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: false
  },
  assignedTags: [{
    type: String,
    trim: true
  }],
  assignedCategories: [{
    type: String,
    enum: ['question', 'request', 'complaint', 'feedback', 'bug', 'feature-request', 'billing', 'technical', 'other']
  }],
  slaTarget: {
    type: Number,
    default: 1440
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes
TeamSchema.index({ name: 1 });
TeamSchema.index({ isActive: 1 });

export const Team = mongoose.model<ITeam>('Team', TeamSchema);