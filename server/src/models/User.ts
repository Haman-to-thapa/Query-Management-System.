import mongoose, { Schema, Document, Types } from 'mongoose';

// Types
export type UserRole = 'admin' | 'agent' | 'manager' | 'viewer';

export interface IUserPreferences {
  notifications: {
    email: boolean;
    push: boolean;
    desktop: boolean;
  };
  autoAssign: boolean;
  defaultView: 'list' | 'grid';
  itemsPerPage: number;
}

export interface IUser extends Document {
  _id: Types.ObjectId;
  email: string;
  name: string;
  password: string;
  role: UserRole;
  team?: Types.ObjectId;
  isActive: boolean;
  permissions: string[];
  avatar?: string;
  lastLogin?: Date;
  preferences: IUserPreferences;
  createdAt: Date;
  updatedAt: Date;
}

// Schema
const UserPreferencesSchema = new Schema<IUserPreferences>({
  notifications: {
    email: { type: Boolean, default: true },
    push: { type: Boolean, default: true },
    desktop: { type: Boolean, default: true }
  },
  autoAssign: { type: Boolean, default: false },
  defaultView: { type: String, enum: ['list', 'grid'], default: 'list' },
  itemsPerPage: { type: Number, default: 25 }
});

const UserSchema = new Schema<IUser>({
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
    password: {
    type: String,
    required: true,
    minlength: 6
  },
  role: {
    type: String,
    enum: ['admin', 'agent', 'manager', 'viewer'],
    default: 'agent'
  },
  team: {
    type: Schema.Types.ObjectId,
    ref: 'Team'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  permissions: [{
    type: String
  }],
  avatar: {
    type: String
  },
  lastLogin: {
    type: Date
  },
  preferences: {
    type: UserPreferencesSchema,
    default: () => ({})
  }
}, {
  timestamps: true
});

// Indexes
UserSchema.index({ email: 1 });
UserSchema.index({ team: 1 });
UserSchema.index({ role: 1 });
UserSchema.index({ isActive: 1 });

export const User = mongoose.model<IUser>('User', UserSchema);