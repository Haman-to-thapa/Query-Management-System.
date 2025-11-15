import { api } from './api';

export interface CreateQueryData {
  source: string;
  channel: string;
  content: string;
  subject?: string;
  sender: {
    name: string;
    email?: string;
    phone?: string;
    platformId?: string;
  };
  metadata?: {
    hasAttachments?: boolean;
    attachmentUrls?: string[];
  };
}

export interface UpdateQueryData {
  status?: string;
  priority?: string;
  category?: string;
  tags?: string[];
  assignedTo?: string;
  team?: string;
  note?: string;
}

export interface QueryFilters {
  status?: string | string[];
  priority?: string | string[];
  source?: string | string[];
  category?: string | string[];
  assignedTo?: string;
  team?: string;
  tags?: string | string[];
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}

export interface Query {
  _id: string;
  source: string;
  channel: string;
  content: string;
  subject?: string;
  sender: {
    name: string;
    email?: string;
    phone?: string;
    platformId?: string;
    location?: string;
    isVIP?: boolean;
  };
  status: string;
  priority: string;
  category: string;
  tags: string[];
  sentiment?: string;
  assignedTo?: {
    _id: string;
    name: string;
    email: string;
    avatar?: string;
  };
  team?: {
    _id: string;
    name: string;
  };
  assignedAt?: string;
  resolvedAt?: string;
  responseTime?: number;
  history: any[];
  metadata: {
    wordCount: number;
    hasAttachments: boolean;
    attachmentUrls?: string[];
    language: string;
    read: boolean;
    starred: boolean;
    followUp?: string;
    slaDeadline?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface QueryListResponse {
  success: boolean;
  data: Query[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface QueryResponse {
  success: boolean;
  data: Query;
}

export interface QueryStats {
  total: number;
  byStatus: Record<string, number>;
  byPriority: Record<string, number>;
  bySource: Record<string, number>;
  byCategory: Record<string, number>;
  responseTime: {
    avg: number;
    min: number;
    max: number;
  };
}

export const queryService = {
  // Create a new query
  async createQuery(data: CreateQueryData): Promise<QueryResponse> {
    const response = await api.post<QueryResponse>('/queries', data);
    return response.data;
  },

  // Get all queries with filters
  async getQueries(filters: QueryFilters = {}): Promise<QueryListResponse> {
    const params = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        if (Array.isArray(value)) {
          value.forEach(v => params.append(key, v));
        } else {
          params.append(key, value.toString());
        }
      }
    });

    const response = await api.get<QueryListResponse>(`/queries?${params}`);
    return response.data;
  },

  // Get a single query by ID
  async getQuery(id: string): Promise<QueryResponse> {
    const response = await api.get<QueryResponse>(`/queries/${id}`);
    return response.data;
  },

  // Update a query
  async updateQuery(id: string, data: UpdateQueryData): Promise<QueryResponse> {
    const response = await api.put<QueryResponse>(`/queries/${id}`, data);
    return response.data;
  },

  // Delete a query
  async deleteQuery(id: string): Promise<void> {
    await api.delete(`/queries/${id}`);
  },

  // Get query statistics
  async getQueryStats(): Promise<{ success: boolean; data: QueryStats }> {
    const response = await api.get('/queries/stats');
    return response.data;
  },

  // Utility functions for UI
  getPriorityColor(priority: string): string {
    const colors: Record<string, string> = {
      low: 'bg-gray-100 text-gray-800',
      medium: 'bg-yellow-100 text-yellow-800',
      high: 'bg-orange-100 text-orange-800',
      urgent: 'bg-red-100 text-red-800'
    };
    return colors[priority] || colors.low;
  },

  getStatusColor(status: string): string {
    const colors: Record<string, string> = {
      new: 'bg-blue-100 text-blue-800',
      assigned: 'bg-yellow-100 text-yellow-800',
      'in-progress': 'bg-purple-100 text-purple-800',
      resolved: 'bg-green-100 text-green-800',
      closed: 'bg-gray-100 text-gray-800'
    };
    return colors[status] || colors.new;
  },

  getSourceIcon(source: string): string {
    const icons: Record<string, string> = {
      email: '📧',
      twitter: '🐦',
      facebook: '📘',
      instagram: '📷',
      chat: '💬',
      community: '👥',
      other: '📄'
    };
    return icons[source] || icons.other;
  },
  async getMyQueries(filters: QueryFilters = {}): Promise<QueryListResponse> {
    const response = await api.get<QueryListResponse>('/queries', {
      params: { ...filters, assignedTo: 'me' }
    });
    return response.data;
  },
  async getUnassignedQueries(filters: QueryFilters = {}): Promise<QueryListResponse> {
    const response = await api.get<QueryListResponse>('/queries', {
      params: { ...filters, assignedTo: 'unassigned' }
    });
    return response.data;
  },
  async addNoteToQuery(id: string, note: string): Promise<QueryResponse> {
    const response = await api.put<QueryResponse>(`/queries/${id}`, { note });
    return response.data;
  },
  async toggleStarQuery(id: string, starred: boolean): Promise<QueryResponse> {
    const response = await api.put<QueryResponse>(`/queries/${id}`, {
      metadata: { starred }
    });
    return response.data;
  },
  async markAsRead(id: string, read: boolean): Promise<QueryResponse> {
    const response = await api.put<QueryResponse>(`/queries/${id}`, {
      metadata: { read }
    });
    return response.data;
  }
};