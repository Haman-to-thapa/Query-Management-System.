import { Request } from 'express';
import { Types } from 'mongoose';

export interface CreateTeamRequest {
  name: string;
  description: string;
  teamLead: string;
  assignedTags: string[];
  assignedCategories: string[];
  slaTarget: number;
}

export interface UpdateTeamRequest {
  name?: string;
  description?: string;
  teamLead?: string;
  assignedTags?: string[];
  assignedCategories?: string[];
  slaTarget?: number;
  isActive?: boolean;
}

export interface TeamMember {
  userId: string;
  userName: string;
  userEmail: string;
  role: string;
  joinDate: Date;
}

export interface TeamStats {
  teamId: string;
  totalQueries: number;
  activeQueries: number;
  averageResponseTime: number;
  resolutionRate: number;
  memberCount: number;
  currentLoad: number;
}

export interface TeamRequest extends Request {
  team?: any;
}