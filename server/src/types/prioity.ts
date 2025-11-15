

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


export interface SLABreach {
  queryId: string;
  ruleId: string;
  breachTime: Date;
  expectedResolution: Date;
  actualResolution?: Date;
  severity: 'warning' | 'critical';
}