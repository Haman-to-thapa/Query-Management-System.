import { Query } from '../models/Query';
import { SystemSettings } from '../models'; 
import { PriorityScore, PriorityFactor } from '../types/prioity'
import { EscalationRule } from '../types/prioity';
 
export class PriorityScoringEngine {
  private static instance: PriorityScoringEngine;

  public static getInstance(): PriorityScoringEngine {
    if (!PriorityScoringEngine.instance) {
      PriorityScoringEngine.instance = new PriorityScoringEngine();
    }
    return PriorityScoringEngine.instance;
  }

  async calculatePriorityScore(query: any): Promise<PriorityScore> {
    const factors: PriorityFactor[] = [];
    let totalScore = 0;

    // 1. Keyword-based scoring
    const keywordScore = this.calculateKeywordScore(query.content, query.subject);
    factors.push({
      type: 'keyword',
      description: 'Priority keywords detected',
      score: keywordScore,
      weight: 0.4
    });
    totalScore += keywordScore * 0.4;

    // 2. Sentiment analysis
    const sentimentScore = this.calculateSentimentScore(query.content);
    factors.push({
      type: 'sentiment',
      description: 'Message sentiment analysis',
      score: sentimentScore,
      weight: 0.2
    });
    totalScore += sentimentScore * 0.2;

    // 3. Sender analysis
    const senderScore = await this.calculateSenderScore(query.sender);
    factors.push({
      type: 'sender',
      description: 'Sender importance analysis',
      score: senderScore,
      weight: 0.15
    });
    totalScore += senderScore * 0.15;

    // 4. Content complexity
    const complexityScore = this.calculateComplexityScore(query.content);
    factors.push({
      type: 'content',
      description: 'Content complexity analysis',
      score: complexityScore,
      weight: 0.1
    });
    totalScore += complexityScore * 0.1;

    // 5. Time-based factors
    const timeScore = this.calculateTimeScore(query.createdAt);
    factors.push({
      type: 'time',
      description: 'Time-sensitive analysis',
      score: timeScore,
      weight: 0.15
    });
    totalScore += timeScore * 0.15;

    // Normalize score to 0-100
    totalScore = Math.min(100, Math.max(0, totalScore));

    // Determine priority level
    const level = this.scoreToPriorityLevel(totalScore);

    return {
      score: Math.round(totalScore),
      level,
      factors,
      confidence: this.calculateConfidence(factors)
    };
  }

  private calculateKeywordScore(content: string, subject?: string): number {
    const text = (subject + ' ' + content).toLowerCase();
    let score = 0;

    // Urgent keywords (high impact)
    const urgentKeywords = [
      'urgent', 'emergency', 'critical', 'asap', 'immediately', 'now',
      'broken', 'down', 'outage', 'not working', 'failed', 'error'
    ];
    
    // High priority keywords
    const highPriorityKeywords = [
      'important', 'issue', 'problem', 'help', 'support', 'assistance',
      'cannot', "can't", 'unable', 'stuck', 'blocked'
    ];
    
    // Medium priority keywords  
    const mediumPriorityKeywords = [
      'question', 'inquiry', 'info', 'information', 'clarification',
      'how to', 'tutorial', 'guide'
    ];

    urgentKeywords.forEach(keyword => {
      if (text.includes(keyword)) score += 10;
    });

    highPriorityKeywords.forEach(keyword => {
      if (text.includes(keyword)) score += 5;
    });

    mediumPriorityKeywords.forEach(keyword => {
      if (text.includes(keyword)) score += 2;
    });

    // Cap at 30 for keyword score
    return Math.min(30, score);
  }

  private calculateSentimentScore(content: string): number {
    const text = content.toLowerCase();
    
    const negativeWords = [
      'terrible', 'awful', 'horrible', 'bad', 'poor', 'disappointed',
      'angry', 'frustrated', 'upset', 'annoyed', 'hate', 'worst'
    ];
    
    const positiveWords = [
      'great', 'awesome', 'amazing', 'excellent', 'good', 'perfect',
      'thanks', 'thank you', 'love', 'happy', 'pleased', 'best'
    ];

    let negativeCount = 0;
    let positiveCount = 0;

    negativeWords.forEach(word => {
      if (text.includes(word)) negativeCount++;
    });

    positiveWords.forEach(word => {
      if (text.includes(word)) positiveCount++;
    });

    // Negative sentiment increases priority
    if (negativeCount > positiveCount) {
      return Math.min(20, negativeCount * 3);
    }
    
    // Positive sentiment slightly decreases priority
    if (positiveCount > negativeCount) {
      return Math.max(0, 10 - (positiveCount * 1));
    }

    return 5; // Neutral
  }

  private async calculateSenderScore(sender: any): Promise<number> {
    let score = 5; // Default score

    // Check if sender is VIP
    if (sender.isVIP) {
      score += 10;
    }

    // Check sender history for repeat queries
    const senderQueries = await Query.countDocuments({
      $or: [
        { 'sender.email': sender.email },
        { 'sender.platformId': sender.platformId }
      ],
      createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } // Last 7 days
    });

    if (senderQueries > 5) {
      score += 5; // Frequent sender
    }

    // Sender with company domain might be internal (higher priority)
    if (sender.email && sender.email.includes('@company.com')) {
      score += 3;
    }

    return Math.min(20, score);
  }

  private calculateComplexityScore(content: string): number {
    const wordCount = content.split(/\s+/).length;
    const sentenceCount = content.split(/[.!?]+/).length - 1;
    
    // More complex content (longer, more sentences) gets higher priority
    let score = 0;
    
    if (wordCount > 200) score += 8;
    else if (wordCount > 100) score += 5;
    else if (wordCount > 50) score += 3;
    
    if (sentenceCount > 5) score += 4;
    
    return Math.min(15, score);
  }

  private calculateTimeScore(createdAt: Date): number {
    const now = new Date();
    const created = new Date(createdAt);
    const hoursSinceCreation = (now.getTime() - created.getTime()) / (1000 * 60 * 60);
    
    // Older queries get higher priority if not assigned
    if (hoursSinceCreation > 24) return 15;
    if (hoursSinceCreation > 12) return 10;
    if (hoursSinceCreation > 6) return 7;
    if (hoursSinceCreation > 3) return 5;
    if (hoursSinceCreation > 1) return 3;
    
    return 1;
  }

  private scoreToPriorityLevel(score: number): 'low' | 'medium' | 'high' | 'urgent' {
    if (score >= 80) return 'urgent';
    if (score >= 60) return 'high';
    if (score >= 30) return 'medium';
    return 'low';
  }

  private calculateConfidence(factors: PriorityFactor[]): number {
    const totalWeight = factors.reduce((sum, factor) => sum + factor.weight, 0);
    const weightedScore = factors.reduce((sum, factor) => 
      sum + (factor.score * factor.weight), 0
    );
    
    return Math.round((weightedScore / (totalWeight * 10)) * 100); // Convert to percentage
  }

  async shouldEscalate(query: any, priorityScore: PriorityScore): Promise<boolean> {
    // Check if query meets escalation criteria
    const settings = await SystemSettings.findOne();
    const escalationRules = settings?.escalationRules || [];

    for (const rule of escalationRules) {
      if (!rule.enabled) continue;

      let conditionsMet = true;

      for (const condition of rule.conditions) {
        const fieldValue = this.getFieldValue(query, condition.field);
        
        if (!this.evaluateCondition(fieldValue, condition.operator, condition.value)) {
          conditionsMet = false;
          break;
        }
      }

      if (conditionsMet) {
        return true;
      }
    }

    return false;
  }

  private getFieldValue(query: any, fieldPath: string): any {
    const parts = fieldPath.split('.');
    let value = query;
    
    for (const part of parts) {
      value = value[part];
      if (value === undefined) break;
    }
    
    return value;
  }

  private evaluateCondition(value: any, operator: string, expected: any): boolean {
    switch (operator) {
      case '>':
        return value > expected;
      case '>=':
        return value >= expected;
      case '<':
        return value < expected;
      case '<=':
        return value <= expected;
      case '==':
        return value == expected;
      case 'contains':
        return String(value).toLowerCase().includes(String(expected).toLowerCase());
      default:
        return false;
    }
  }
}