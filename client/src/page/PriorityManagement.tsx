import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
// import { priorityService, PriorityScore, EscalationRule } from '../services/priorityService';
import { useAuth } from '../contexts/AuthContext';
import { priorityService, type EscalationRule, type PriorityScore } from '../services/priorityService';

const PriorityManagement: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<'analyzer' | 'rules' | 'stats'>('analyzer');
  const [content, setContent] = useState('');
  const [subject, setSubject] = useState('');
  const [analysis, setAnalysis] = useState<PriorityScore | null>(null);
  const [escalationRules, setEscalationRules] = useState<EscalationRule[]>([]);
  const [newRule, setNewRule] = useState<Partial<EscalationRule>>({
    name: '',
    condition: 'priority-based',
    priorityLevel: 'high',
    conditions: [],
    targetTeam: '',
    enabled: true,
    actions: ['escalate']
  });

  // Fetch escalation rules
  const { data: rulesData } = useQuery('escalationRules', priorityService.getEscalationRules, {
    enabled: user?.role === 'admin' || user?.role === 'manager'
  });

  // Fetch escalation stats
  const { data: statsData } = useQuery('escalationStats', priorityService.getEscalationStats, {
    enabled: user?.role === 'admin' || user?.role === 'manager'
  });

  // Update rules mutation
  const updateRulesMutation = useMutation(priorityService.updateEscalationRules, {
    onSuccess: () => {
      queryClient.invalidateQueries('escalationRules');
    }
  });

  useEffect(() => {
    if (rulesData) {
      setEscalationRules(rulesData.data);
    }
  }, [rulesData]);

  const handleAnalyze = async () => {
    // For demo purposes, we'll simulate analysis
    // In real app, this would call the API with actual query data
    const mockAnalysis: PriorityScore = {
      score: 75,
      level: 'high',
      confidence: 85,
      factors: [
        {
          type: 'keyword',
          description: 'Urgent keywords detected',
          score: 25,
          weight: 0.4
        },
        {
          type: 'sentiment',
          description: 'Negative sentiment detected',
          score: 18,
          weight: 0.2
        },
        {
          type: 'content',
          description: 'Complex content analysis',
          score: 12,
          weight: 0.1
        },
        {
          type: 'time',
          description: 'Time-sensitive content',
          score: 15,
          weight: 0.15
        },
        {
          type: 'sender',
          description: 'Sender importance',
          score: 5,
          weight: 0.15
        }
      ]
    };

    setAnalysis(mockAnalysis);
  };

  const handleAddRule = () => {
    if (!newRule.name || !newRule.targetTeam) return;

    const updatedRules = [...escalationRules, newRule as EscalationRule];
    setEscalationRules(updatedRules);
    updateRulesMutation.mutate(updatedRules);

    setNewRule({
      name: '',
      condition: 'priority-based',
      priorityLevel: 'high',
      conditions: [],
      targetTeam: '',
      enabled: true,
      actions: ['escalate']
    });
  };

  const handleRemoveRule = (index: number) => {
    const updatedRules = escalationRules.filter((_, i) => i !== index);
    setEscalationRules(updatedRules);
    updateRulesMutation.mutate(updatedRules);
  };

  const stats = statsData?.data || [];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Priority & Escalation</h1>
        <p className="text-gray-600 mt-2">Manage priority scoring and escalation rules</p>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'analyzer', name: 'Priority Analyzer' },
            { id: 'rules', name: 'Escalation Rules', enabled: user?.role === 'admin' || user?.role === 'manager' },
            { id: 'stats', name: 'Escalation Stats', enabled: user?.role === 'admin' || user?.role === 'manager' }
          ].filter(tab => tab.enabled !== false).map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm ${activeTab === tab.id
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              {tab.name}
            </button>
          ))}
        </nav>
      </div>

      {/* Priority Analyzer Tab */}
      {activeTab === 'analyzer' && (
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Priority Analyzer</h2>
          <p className="text-gray-600 mb-6">
            Test how the priority scoring engine analyzes content to determine query priority.
          </p>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Subject</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="input-field"
                placeholder="Enter subject..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Content</label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="input-field resize-none"
                rows={8}
                placeholder="Enter content to analyze..."
              />
            </div>

            <button
              onClick={handleAnalyze}
              disabled={!content.trim()}
              className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Analyze Priority
            </button>

            {analysis && (
              <div className="mt-6 p-6 border border-gray-200 rounded-lg bg-gray-50">
                <h3 className="font-medium text-gray-900 mb-4">Priority Analysis Results</h3>

                {/* Priority Summary */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                  <div className="text-center">
                    <div className={`text-4xl mb-2 ${priorityService.getPriorityColor(analysis.level).replace('bg-', 'text-')}`}>
                      {priorityService.getPriorityIcon(analysis.level)}
                    </div>
                    <div className="text-sm font-medium text-gray-900 capitalize">{analysis.level}</div>
                    <div className="text-2xl font-bold text-gray-900">{analysis.score}/100</div>
                  </div>

                  <div className="text-center">
                    <div className="text-2xl mb-2">🎯</div>
                    <div className="text-sm font-medium text-gray-900">Confidence</div>
                    <div className="text-2xl font-bold text-gray-900">{analysis.confidence}%</div>
                  </div>

                  <div className="text-center">
                    <div className="text-2xl mb-2">⚡</div>
                    <div className="text-sm font-medium text-gray-900">Recommended SLA</div>
                    <div className="text-lg font-bold text-gray-900">
                      {analysis.level === 'urgent' ? '1 hour' :
                        analysis.level === 'high' ? '4 hours' :
                          analysis.level === 'medium' ? '8 hours' : '24 hours'}
                    </div>
                  </div>
                </div>

                {/* Scoring Factors */}
                <div>
                  <h4 className="font-medium text-gray-900 mb-3">Scoring Factors</h4>
                  <div className="space-y-3">
                    {analysis.factors.map((factor, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-white rounded-lg border">
                        <div>
                          <div className="font-medium text-gray-900">{factor.description}</div>
                          <div className="text-sm text-gray-500 capitalize">{factor.type}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-medium text-gray-900">{factor.score} pts</div>
                          <div className="text-sm text-gray-500">{factor.weight * 100}% weight</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Escalation Rules Tab */}
      {activeTab === 'rules' && (
        <div className="space-y-6">
          {/* Add New Rule Form */}
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Add Escalation Rule</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Rule Name</label>
                <input
                  type="text"
                  value={newRule.name}
                  onChange={(e) => setNewRule(prev => ({ ...prev, name: e.target.value }))}
                  className="input-field"
                  placeholder="e.g., High Priority Escalation"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Condition Type</label>
                <select
                  value={newRule.condition}
                  onChange={(e) => setNewRule(prev => ({ ...prev, condition: e.target.value as any }))}
                  className="input-field"
                >
                  <option value="priority-based">Priority Based</option>
                  <option value="time-based">Time Based</option>
                  <option value="sla-based">SLA Based</option>
                  <option value="manual">Manual</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Priority Level</label>
                <select
                  value={newRule.priorityLevel}
                  onChange={(e) => setNewRule(prev => ({ ...prev, priorityLevel: e.target.value as any }))}
                  className="input-field"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Target Team</label>
                <input
                  type="text"
                  value={newRule.targetTeam}
                  onChange={(e) => setNewRule(prev => ({ ...prev, targetTeam: e.target.value }))}
                  className="input-field"
                  placeholder="Team ID or name"
                />
              </div>
            </div>

            <div className="flex items-center mb-4">
              <input
                type="checkbox"
                checked={newRule.enabled}
                onChange={(e) => setNewRule(prev => ({ ...prev, enabled: e.target.checked }))}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <label className="ml-2 block text-sm text-gray-900">Rule Enabled</label>
            </div>

            <button
              onClick={handleAddRule}
              disabled={!newRule.name || !newRule.targetTeam}
              className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Add Escalation Rule
            </button>
          </div>

          {/* Existing Rules */}
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Existing Escalation Rules</h2>

            {escalationRules.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No escalation rules configured.</p>
            ) : (
              <div className="space-y-4">
                {escalationRules.map((rule, index) => (
                  <div key={index} className="p-4 border border-gray-200 rounded-lg">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h3 className="font-medium text-gray-900">{rule.name}</h3>
                        <p className="text-sm text-gray-500 capitalize">
                          {rule.condition} • {rule.priorityLevel} priority
                        </p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className={`px-2 py-1 rounded text-xs ${rule.enabled ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                          {rule.enabled ? 'Enabled' : 'Disabled'}
                        </span>
                        <button
                          onClick={() => handleRemoveRule(index)}
                          className="text-red-600 hover:text-red-800"
                        >
                          Remove
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="font-medium">Target Team:</span>
                        <span className="ml-2 text-gray-600">{rule.targetTeam}</span>
                      </div>
                      <div>
                        <span className="font-medium">Actions:</span>
                        <span className="ml-2 text-gray-600">{rule.actions.join(', ')}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Escalation Stats Tab */}
      {activeTab === 'stats' && (
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Escalation Statistics</h2>

          {stats.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No escalation data available.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {stats.map((stat: any, index: number) => (
                <div key={index} className="p-4 border border-gray-200 rounded-lg">
                  <div className="text-center">
                    <div className={`text-2xl mb-2 ${priorityService.getPriorityColor(stat._id)}`}>
                      {priorityService.getPriorityIcon(stat._id)}
                    </div>
                    <h3 className="font-medium text-gray-900 capitalize">{stat._id} Priority</h3>
                    <div className="mt-2 space-y-1">
                      <div className="text-sm text-gray-600">Escalations: {stat.count}</div>
                      <div className="text-sm text-gray-600">
                        Avg Time: {Math.round(stat.averageTimeToEscalate)}min
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PriorityManagement;