import { api } from './api';

export interface TaggingRule {
  field: string;
  operator: 'contains' | 'equals' | 'startsWith' | 'endsWith' | 'regex';
  value: string;
  tags: string[];
}

export interface PopularTag {
  _id: string;
  count: number;
}

export interface AutoTaggingResult {
  tags: string[];
  category: string;
  priority: string;
  sentiment: string;
}

export const taggingService = {
  // Auto-tag a single query
  async autoTagQuery(queryId: string): Promise<{ success: boolean; data: any }> {
    const response = await api.post(`/tagging/auto-tag/${queryId}`);
    return response.data;
  },

  // Bulk auto-tag multiple queries
  async bulkAutoTag(queryIds: string[]): Promise<{ success: boolean; data: any }> {
    const response = await api.post('/tagging/bulk-auto-tag', { queryIds });
    return response.data;
  },

  // Get tagging rules
  async getTaggingRules(): Promise<{ success: boolean; data: TaggingRule[] }> {
    const response = await api.get('/tagging/rules');
    return response.data;
  },

  // Update tagging rules
  async updateTaggingRules(rules: TaggingRule[]): Promise<{ success: boolean; data: TaggingRule[] }> {
    const response = await api.put('/tagging/rules', { rules });
    return response.data;
  },

  // Get popular tags
  async getPopularTags(): Promise<{ success: boolean; data: PopularTag[] }> {
    const response = await api.get('/tagging/popular');
    return response.data;
  },

  // Apply custom tagging rules to a query
  async applyCustomTaggingRules(queryId: string, rules: TaggingRule[]): Promise<{ success: boolean; data: any }> {
    const response = await api.post(`/tagging/custom-rules/${queryId}`, { rules });
    return response.data;
  },

  // Analyze content without saving (for preview)
  analyzeContent(content: string, subject?: string): AutoTaggingResult {
    const text = (subject + ' ' + content).toLowerCase();
    const tags: string[] = [];
    let category = 'question';
    let priority = 'medium';
    let sentiment = 'neutral';

    // Simplified version of backend analysis for preview
    if (text.includes('urgent') || text.includes('emergency')) priority = 'urgent';
    if (text.includes('not working') || text.includes('broken')) priority = 'high';
    if (text.includes('complaint') || text.includes('angry')) category = 'complaint';
    if (text.includes('bug') || text.includes('error')) category = 'bug';
    if (text.includes('billing') || text.includes('payment')) category = 'billing';

    // Basic tagging
    if (text.includes('login')) tags.push('authentication');
    if (text.includes('mobile')) tags.push('mobile');
    if (text.includes('web')) tags.push('web');
    if (text.includes('feature')) tags.push('feature-request');

    return {
      tags: [...new Set(tags)],
      category,
      priority,
      sentiment
    };
  }
};