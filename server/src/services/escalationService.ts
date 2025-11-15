// src/services/escalationService.ts
import { Query } from '../models/Query';
import { Team } from '../models/Team';
import { SystemSettings } from '../models'; 
import type { EscalationRule } from '../types/prioity';

export class EscalationService {
  private static instance: EscalationService;

  public static getInstance(): EscalationService {
    if (!EscalationService.instance) {
      EscalationService.instance = new EscalationService();
    }
    return EscalationService.instance;
  }

  async checkForEscalations(): Promise<void> {
    try {
      console.log('🔍 Checking for query escalations...');
      
      // Get all active escalation rules
      const settings = await SystemSettings.findOne();
      const escalationRules = settings?.escalationRules || [];

      // Get queries that might need escalation
      const queries = await Query.find({
        status: { $in: ['new', 'assigned', 'in-progress'] }
      }).populate('assignedTo team');

      let escalationCount = 0;

      for (const query of queries) {
        for (const rule of escalationRules) {
          if (!rule.enabled) continue;

          if (await this.shouldEscalateQuery(query, rule)) {
            await this.escalateQuery(query, rule);
            escalationCount++;
            break; // Only escalate once per query check
          }
        }

        // Check for SLA breaches
        await this.checkSLABreach(query);
      }

      if (escalationCount > 0) {
        console.log(`🚨 Escalated ${escalationCount} queries`);
      } else {
        console.log('✅ No queries need escalation at this time');
      }
    } catch (error) {
      console.error('Escalation check error:', error);
    }
  }

  private async shouldEscalateQuery(query: any, rule: EscalationRule): Promise<boolean> {
    // Check if rule is enabled
    if (!rule.enabled) return false;

    // Check if query was already escalated recently (prevent loops)
    const recentEscalation = query.history.find((h: any) => 
      h.action === 'escalated' && 
      new Date(h.timestamp) > new Date(Date.now() - 30 * 60 * 1000) // 30 minutes
    );
    
    if (recentEscalation) {
      return false;
    }

    // Check if query already in target team
    if (query.team?.toString() === rule.targetTeam) {
      return false;
    }

    // Check rule conditions
    for (const condition of rule.conditions) {
      const fieldValue = this.getFieldValue(query, condition.field);
      
      if (!this.evaluateCondition(fieldValue, condition.operator, condition.value)) {
        return false;
      }
    }

    // Additional checks for time-based rules
    if (rule.condition === 'time-based' && rule.timeout) {
      const createdAt = new Date(query.createdAt);
      const now = new Date();
      const timeElapsed = (now.getTime() - createdAt.getTime()) / (1000 * 60); // minutes
      
      if (timeElapsed < rule.timeout) {
        return false; // Not enough time elapsed
      }
    }

    return true;
  }

  private async escalateQuery(query: any, rule: EscalationRule): Promise<void> {
    console.log(`🚨 Escalating query ${query._id} using rule: ${rule.name}`);
    
    const previousTeam = query.team;
    const previousAssignee = query.assignedTo;

    // Update query with escalation
    query.team = rule.targetTeam;
    query.assignedTo = null; // Unassign for team reassignment
    
    // Only increase priority if rule has higher priority
    const priorityLevels = { low: 0, medium: 1, high: 2, urgent: 3 };
    const currentPriority = priorityLevels[query.priority as keyof typeof priorityLevels] || 0;
    const rulePriority = priorityLevels[rule.priorityLevel];
    
    if (rulePriority > currentPriority) {
      query.priority = rule.priorityLevel;
    }

    // Add to history
    query.history.push({
      action: 'escalated',
      description: `Query escalated via rule: ${rule.name}. ${rule.notificationMessage || 'Automated escalation.'}`,
      performedBy: undefined,
      timestamp: new Date(),
      changes: [
        { field: 'team', oldValue: previousTeam, newValue: rule.targetTeam },
        { field: 'assignedTo', oldValue: previousAssignee, newValue: null },
        { field: 'priority', oldValue: query.priority, newValue: query.priority }
      ]
    });

    await query.save();
    await this.sendEscalationNotifications(query, rule, previousTeam);
  }

  private async checkSLABreach(query: any): Promise<void> {
    const settings = await SystemSettings.findOne();
    if (!settings?.sla) return;

    // Type-safe access to SLA time
    const priority = query.priority as keyof typeof settings.sla;
    const slaTime = settings.sla[priority];
    
    if (!slaTime) return;

    const createdAt = new Date(query.createdAt);
    const now = new Date();
    const timeElapsed = (now.getTime() - createdAt.getTime()) / (1000 * 60); // minutes

    // Check if SLA is breached
    if (timeElapsed > slaTime && !query.resolvedAt) {
      // Check if not already breached
      const existingBreach = query.history.find((h: any) => 
        h.action === 'sla-breach'
      );

      if (!existingBreach) {
        query.history.push({
          action: 'sla-breach',
          description: `SLA breached for ${query.priority} priority. Expected resolution within ${slaTime} minutes.`,
          performedBy: undefined,
          timestamp: new Date()
        });

        await query.save();
        console.log(`⏰ SLA breach detected for query ${query._id}`);
      }
    }
  }

  private async sendEscalationNotifications(query: any, rule: EscalationRule, previousTeam: any): Promise<void> {
    console.log(`📢 Escalation Notification:`);
    console.log(`   Query: ${query._id}`);
    console.log(`   Rule: ${rule.name}`);
    console.log(`   From Team: ${previousTeam?.name || previousTeam}`);
    console.log(`   To Team: ${rule.targetTeam}`);
    console.log(`   Priority: ${rule.priorityLevel}`);
    console.log(`   Message: ${rule.notificationMessage || 'Automated escalation'}`);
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
       if (expected === 'null') {
        return value === null || value === undefined;
      }
        return value == expected;
      case 'contains':
        return String(value).toLowerCase().includes(String(expected).toLowerCase());
      case 'in':
        return Array.isArray(expected) && expected.includes(value);
      default:
        return false;
    }
  }

  async getEscalationStats(): Promise<any> {
    const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);
    
    const stats = await Query.aggregate([
      {
        $match: {
          'history.action': 'escalated',
          'history.timestamp': { $gte: last24Hours }
        }
      },
      {
        $unwind: '$history'
      },
      {
        $match: {
          'history.action': 'escalated',
          'history.timestamp': { $gte: last24Hours }
        }
      },
      {
        $group: {
          _id: '$priority',
          count: { $sum: 1 },
          averageTimeToEscalate: {
            $avg: {
              $divide: [
                { $subtract: ['$history.timestamp', '$createdAt'] },
                1000 * 60 // Convert to minutes
              ]
            }
          }
        }
      }
    ]);

    return stats;
  }
}