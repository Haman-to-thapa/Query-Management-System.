import { api } from './api';

export interface PriorityScore {
  score: number;
  level: 'low' | 'medium' | 'high' | 'urgent';
  factors: PriorityFactor[];
  confidence: number;
}

export interface PriorityFactor {
  type: 'keyword' | 'sentiment' | 'sender' | 'history' | 'time' | 'content';
  description: string;
  score: number;
  weight: number;
}

export interface EscalationRule {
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

export const priorityService = {
  // Analyze query priority
  async analyzePriority(queryId: string): Promise<{ success: boolean; data: PriorityScore }> {
    const response = await api.get(`/priority/analyze/${queryId}`);
    return response.data;
  },

  // Update query priority
  async updatePriority(queryId: string, priority: string): Promise<{ success: boolean; data: any }> {
    const response = await api.put(`/priority/update/${queryId}`, { priority });
    return response.data;
  },

  // Bulk update priorities
  async bulkUpdatePriority(queryIds: string[], priority: string): Promise<{ success: boolean; data: any }> {
    const response = await api.post('/priority/bulk-update', { queryIds, priority });
    return response.data;
  },

  // Escalation rules
  async getEscalationRules(): Promise<{ success: boolean; data: EscalationRule[] }> {
    const response = await api.get('/priority/escalation/rules');
    return response.data;
  },

  async updateEscalationRules(rules: EscalationRule[]): Promise<{ success: boolean; data: EscalationRule[] }> {
    const response = await api.put('/priority/escalation/rules', { rules });
    return response.data;
  },

  // Trigger escalation check
  async triggerEscalationCheck(): Promise<{ success: boolean; message: string }> {
    const response = await api.post('/priority/escalation/check');
    return response.data;
  },

  // Get escalation stats
  async getEscalationStats(): Promise<{ success: boolean; data: any }> {
    const response = await api.get('/priority/escalation/stats');
    return response.data;
  },

  // Utility functions
  getPriorityColor(priority: string): string {
    const colors: Record<string, string> = {
      low: 'bg-gray-100 text-gray-800',
      medium: 'bg-yellow-100 text-yellow-800',
      high: 'bg-orange-100 text-orange-800',
      urgent: 'bg-red-100 text-red-800'
    };
    return colors[priority] || colors.medium;
  },

  getPriorityIcon(priority: string): string {
    const icons: Record<string, string> = {
      low: '🔵',
      medium: '🟡',
      high: '🟠',
      urgent: '🔴'
    };
    return icons[priority] || icons.medium;
  },

  calculateSLARemaining(createdAt: string, priority: string): { remaining: number; percentage: number; breached: boolean } {
    const created = new Date(createdAt);
    const now = new Date();
    const elapsed = (now.getTime() - created.getTime()) / (1000 * 60); // minutes

    const slaTimes: Record<string, number> = {
      urgent: 60,    // 1 hour
      high: 240,     // 4 hours
      medium: 480,   // 8 hours
      low: 1440      // 24 hours
    };

    const slaTime = slaTimes[priority] || 480;
    const remaining = Math.max(0, slaTime - elapsed);
    const percentage = Math.max(0, Math.min(100, (remaining / slaTime) * 100));
    const breached = elapsed > slaTime;

    return { remaining, percentage, breached };
  }
};