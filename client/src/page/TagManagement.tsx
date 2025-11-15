import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { type TaggingRule, taggingService } from '../services/taggingService';


taggingService
import { useAuth } from '../contexts/AuthContext';

const TagManagement: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<'rules' | 'popular' | 'analyzer'>('rules');
  const [rules, setRules] = useState<TaggingRule[]>([]);
  const [newRule, setNewRule] = useState<Partial<TaggingRule>>({
    field: 'content',
    operator: 'contains',
    value: '',
    tags: []
  });
  const [tagInput, setTagInput] = useState('');

  // Fetch tagging rules
  const { data: rulesData } = useQuery('taggingRules', taggingService.getTaggingRules, {
    enabled: user?.role === 'admin' || user?.role === 'manager'
  });

  // Fetch popular tags
  const { data: popularTagsData } = useQuery('popularTags', taggingService.getPopularTags);

  // Update rules mutation
  const updateRulesMutation = useMutation(taggingService.updateTaggingRules, {
    onSuccess: () => {
      queryClient.invalidateQueries('taggingRules');
    }
  });

  useEffect(() => {
    if (rulesData) {
      setRules(rulesData.data);
    }
  }, [rulesData]);

  const popularTags = popularTagsData?.data || [];

  const handleAddRule = () => {
    if (!newRule.value || !newRule.tags || newRule.tags.length === 0) return;

    const updatedRules = [...rules, newRule as TaggingRule];
    setRules(updatedRules);
    updateRulesMutation.mutate(updatedRules);

    setNewRule({
      field: 'content',
      operator: 'contains',
      value: '',
      tags: []
    });
    setTagInput('');
  };

  const handleRemoveRule = (index: number) => {
    const updatedRules = rules.filter((_, i) => i !== index);
    setRules(updatedRules);
    updateRulesMutation.mutate(updatedRules);
  };

  const handleAddTag = () => {
    if (tagInput.trim() && !newRule.tags?.includes(tagInput.trim())) {
      setNewRule(prev => ({
        ...prev,
        tags: [...(prev.tags || []), tagInput.trim()]
      }));
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setNewRule(prev => ({
      ...prev,
      tags: prev.tags?.filter(tag => tag !== tagToRemove) || []
    }));
  };

  const operatorOptions = [
    { value: 'contains', label: 'Contains' },
    { value: 'equals', label: 'Equals' },
    { value: 'startsWith', label: 'Starts With' },
    { value: 'endsWith', label: 'Ends With' },
    { value: 'regex', label: 'Regex' }
  ];

  const fieldOptions = [
    { value: 'content', label: 'Content' },
    { value: 'subject', label: 'Subject' },
    { value: 'sender.name', label: 'Sender Name' },
    { value: 'sender.email', label: 'Sender Email' }
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Tag Management</h1>
        <p className="text-gray-600 mt-2">Manage auto-tagging rules and analyze content</p>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'rules', name: 'Tagging Rules', enabled: user?.role === 'admin' || user?.role === 'manager' },
            { id: 'popular', name: 'Popular Tags' },
            { id: 'analyzer', name: 'Content Analyzer' }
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

      {/* Tagging Rules Tab */}
      {activeTab === 'rules' && (
        <div className="space-y-6">
          {/* Add New Rule Form */}
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Add New Tagging Rule</h2>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-3">
                <label className="block text-sm font-medium text-gray-700 mb-2">Field</label>
                <select
                  value={newRule.field}
                  onChange={(e) => setNewRule(prev => ({ ...prev, field: e.target.value }))}
                  className="input-field"
                >
                  {fieldOptions.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">Operator</label>
                <select
                  value={newRule.operator}
                  onChange={(e) => setNewRule(prev => ({ ...prev, operator: e.target.value as any }))}
                  className="input-field"
                >
                  {operatorOptions.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <label className="block text-sm font-medium text-gray-700 mb-2">Value</label>
                <input
                  type="text"
                  value={newRule.value}
                  onChange={(e) => setNewRule(prev => ({ ...prev, value: e.target.value }))}
                  className="input-field"
                  placeholder="Text to match..."
                />
              </div>

              <div className="md:col-span-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Tags</label>
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleAddTag()}
                    className="input-field flex-1"
                    placeholder="Add tag..."
                  />
                  <button
                    onClick={handleAddTag}
                    className="btn-primary whitespace-nowrap"
                  >
                    Add Tag
                  </button>
                </div>

                {/* Selected Tags */}
                <div className="flex flex-wrap gap-2 mt-2">
                  {newRule.tags?.map(tag => (
                    <span
                      key={tag}
                      className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                    >
                      {tag}
                      <button
                        onClick={() => handleRemoveTag(tag)}
                        className="ml-1 hover:text-blue-600"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4">
              <button
                onClick={handleAddRule}
                disabled={!newRule.value || !newRule.tags || newRule.tags.length === 0}
                className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Add Rule
              </button>
            </div>
          </div>

          {/* Existing Rules */}
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Existing Tagging Rules</h2>
            {rules.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No tagging rules configured.</p>
            ) : (
              <div className="space-y-4">
                {rules.map((rule, index) => (
                  <div key={index} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center space-x-4 text-sm">
                        <span className="font-medium text-gray-900">If</span>
                        <span className="bg-gray-100 px-2 py-1 rounded">{rule.field}</span>
                        <span className="font-medium text-gray-900">{rule.operator}</span>
                        <span className="bg-gray-100 px-2 py-1 rounded">"{rule.value}"</span>
                        <span className="font-medium text-gray-900">then add tags:</span>
                        <div className="flex flex-wrap gap-1">
                          {rule.tags.map(tag => (
                            <span
                              key={tag}
                              className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleRemoveRule(index)}
                      className="text-red-600 hover:text-red-800 ml-4"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Popular Tags Tab */}
      {activeTab === 'popular' && (
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Popular Tags</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {popularTags.map(tag => (
              <div
                key={tag._id}
                className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-900">{tag._id}</span>
                  <span className="text-sm text-gray-500 bg-gray-100 px-2 py-1 rounded">
                    {tag.count} queries
                  </span>
                </div>
              </div>
            ))}
          </div>
          {popularTags.length === 0 && (
            <p className="text-gray-500 text-center py-8">No tag data available.</p>
          )}
        </div>
      )}

      {/* Content Analyzer Tab */}
      {activeTab === 'analyzer' && (
        <ContentAnalyzer />
      )}
    </div>
  );
};

// Content Analyzer Component
const ContentAnalyzer: React.FC = () => {
  const [content, setContent] = useState('');
  const [subject, setSubject] = useState('');
  const [analysis, setAnalysis] = useState<any>(null);

  const handleAnalyze = () => {
    const result = taggingService.analyzeContent(content, subject);
    setAnalysis(result);
  };

  return (
    <div className="card">
      <h2 className="text-xl font-semibold text-gray-900 mb-4">Content Analyzer</h2>
      <p className="text-gray-600 mb-6">Preview how the auto-tagging system will analyze your content.</p>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Subject (Optional)</label>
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
            rows={6}
            placeholder="Enter content to analyze..."
          />
        </div>

        <button
          onClick={handleAnalyze}
          disabled={!content.trim()}
          className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Analyze Content
        </button>

        {analysis && (
          <div className="mt-6 p-4 border border-gray-200 rounded-lg bg-gray-50">
            <h3 className="font-medium text-gray-900 mb-4">Analysis Results</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-medium text-gray-700 mb-2">Detected Tags</h4>
                <div className="flex flex-wrap gap-2">
                  {analysis.tags.map((tag: string) => (
                    <span
                      key={tag}
                      className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                    >
                      {tag}
                    </span>
                  ))}
                  {analysis.tags.length === 0 && (
                    <span className="text-gray-500 text-sm">No tags detected</span>
                  )}
                </div>
              </div>

              <div>
                <h4 className="font-medium text-gray-700 mb-2">Other Detections</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Category:</span>
                    <span className="font-medium capitalize">{analysis.category}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Priority:</span>
                    <span className="font-medium capitalize">{analysis.priority}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Sentiment:</span>
                    <span className="font-medium capitalize">{analysis.sentiment}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TagManagement;