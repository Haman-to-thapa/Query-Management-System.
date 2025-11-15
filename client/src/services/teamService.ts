import { api } from './api';

export interface Team {
  _id: string;
  name: string;
  description: string;
  teamLead: {
    _id: string;
    name: string;
    email: string;
    avatar?: string;
  };
  members: Array<{
    _id: string;
    name: string;
    email: string;
    role: string;
    avatar?: string;
    lastLogin?: string;
  }>;
  assignedTags: string[];
  assignedCategories: string[];
  slaTarget: number;
  isActive: boolean;
  stats?: TeamStats;
  createdAt: string;
  updatedAt: string;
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

export interface CreateTeamData {
  name: string;
  description: string;
  teamLead: string;
  assignedTags: string[];
  assignedCategories: string[];
  slaTarget: number;
}

export interface UpdateTeamData {
  name?: string;
  description?: string;
  teamLead?: string;
  assignedTags?: string[];
  assignedCategories?: string[];
  slaTarget?: number;
  isActive?: boolean;
}

export interface AvailableUser {
  _id: string;
  name: string;
  email: string;
  role: string;
  avatar?: string;
}

export const teamService = {
  // Team CRUD operations
  async createTeam(data: CreateTeamData): Promise<{ success: boolean; data: Team }> {
    const response = await api.post('/teams', data);
    return response.data;
  },

  async getTeams(includeStats: boolean = false): Promise<{ success: boolean; data: Team[] }> {
    const response = await api.get('/teams', { params: { includeStats } });
    return response.data;
  },

  async getTeam(id: string): Promise<{ success: boolean; data: Team }> {
    const response = await api.get(`/teams/${id}`);
    return response.data;
  },

  async updateTeam(id: string, data: UpdateTeamData): Promise<{ success: boolean; data: Team }> {
    const response = await api.put(`/teams/${id}`, data);
    return response.data;
  },

  async deleteTeam(id: string): Promise<{ success: boolean; message: string }> {
    const response = await api.delete(`/teams/${id}`);
    return response.data;
  },

  // Team member management
  async addTeamMember(teamId: string, userId: string): Promise<{ success: boolean; data: Team }> {
    const response = await api.post(`/teams/${teamId}/members`, { userId });
    return response.data;
  },

  async removeTeamMember(teamId: string, userId: string): Promise<{ success: boolean; data: Team }> {
    const response = await api.delete(`/teams/${teamId}/members/${userId}`);
    return response.data;
  },

  // Utility functions
  async getAvailableUsers(): Promise<{ success: boolean; data: AvailableUser[] }> {
    const response = await api.get('/teams/available/users');
    return response.data;
  },

  async getTeamPerformance(teamId: string): Promise<{ success: boolean; data: any[] }> {
    const response = await api.get(`/teams/${teamId}/performance`);
    return response.data;
  },

  // Utility functions for UI
  formatSLA(slaTarget: number): string {
    if (slaTarget < 60) {
      return `${slaTarget}m`;
    } else if (slaTarget < 1440) {
      return `${Math.round(slaTarget / 60)}h`;
    } else {
      return `${Math.round(slaTarget / 1440)}d`;
    }
  },

  getLoadColor(load: number): string {
    if (load < 50) return 'bg-green-500';
    if (load < 80) return 'bg-yellow-500';
    return 'bg-red-500';
  },

  getResolutionRateColor(rate: number): string {
    if (rate >= 80) return 'text-green-600';
    if (rate >= 60) return 'text-yellow-600';
    return 'text-red-600';
  }
};