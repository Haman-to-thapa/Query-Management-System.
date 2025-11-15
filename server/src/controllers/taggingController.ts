import { Response } from 'express';
import { Query } from '../models/Query';
import { SystemSettings } from '../models';
import { AuthRequest } from '../types/auth';
import { QueryCategory, PriorityLevel, SentimentType, HistoryAction } from '../models/Query';

// Enhanced auto-tagging with ML-like capabilities
export const analyzeContent = (content: string, subject?: string): {
  tags: string[];
  category: QueryCategory;
  priority: PriorityLevel;
  sentiment: SentimentType;
} => {
  const text = (subject + ' ' + content).toLowerCase();
  const tags: string[] = [];
  let category: QueryCategory = 'question';
  let priority: PriorityLevel = 'medium';
  let sentiment: SentimentType = 'neutral';

  // Sentiment Analysis
  const positiveWords = ['great', 'awesome', 'amazing', 'excellent', 'good', 'perfect', 'thanks', 'thank you', 'love', 'happy'];
  const negativeWords = ['terrible', 'awful', 'horrible', 'bad', 'poor', 'disappointed', 'angry', 'frustrated', 'upset', 'not working'];
  
  const positiveCount = positiveWords.filter(word => text.includes(word)).length;
  const negativeCount = negativeWords.filter(word => text.includes(word)).length;
  
  if (negativeCount > positiveCount) sentiment = 'negative';
  else if (positiveCount > negativeCount) sentiment = 'positive';

  // Priority Detection
  const urgentKeywords = ['urgent', 'emergency', 'critical', 'asap', 'immediately', 'broken', 'down'];
  const highPriorityKeywords = ['not working', 'issue', 'problem', 'error', 'bug', 'failed'];
  const lowPriorityKeywords = ['question', 'inquiry', 'info', 'information', 'curious'];
  
  if (urgentKeywords.some(keyword => text.includes(keyword))) priority = 'urgent';
  else if (highPriorityKeywords.some(keyword => text.includes(keyword))) priority = 'high';
  else if (lowPriorityKeywords.some(keyword => text.includes(keyword))) priority = 'low';

  // Category Detection
  if (text.includes('complaint') || text.includes('angry') || text.includes('disappointed')) {
    category = 'complaint';
    tags.push('complaint');
  }
  if (text.includes('bug') || text.includes('error') || text.includes('not working') || text.includes('crash')) {
    category = 'bug';
    tags.push('bug', 'technical');
  }
  if (text.includes('feature') || text.includes('request') || text.includes('suggestion')) {
    category = 'feature-request';
    tags.push('feature-request', 'enhancement');
  }
  if (text.includes('billing') || text.includes('payment') || text.includes('invoice') || text.includes('refund')) {
    category = 'billing';
    tags.push('billing', 'payment');
  }
  if (text.includes('login') || text.includes('password') || text.includes('authentication') || text.includes('sign in')) {
    tags.push('authentication', 'security');
  }
  if (text.includes('mobile') || text.includes('android') || text.includes('ios') || text.includes('phone')) {
    tags.push('mobile');
  }
  if (text.includes('web') || text.includes('browser') || text.includes('chrome') || text.includes('firefox')) {
    tags.push('web', 'browser');
  }

  // Content-based tagging
  if (text.includes('how to') || text.includes('tutorial') || text.includes('guide')) {
    tags.push('how-to', 'documentation');
  }
  if (text.includes('price') || text.includes('cost') || text.includes('pricing')) {
    tags.push('pricing');
  }
  if (text.includes('account') || text.includes('profile') || text.includes('user')) {
    tags.push('account');
  }

  // Remove duplicates and return
  return {
    tags: [...new Set(tags)],
    category,
    priority,
    sentiment
  };
};

export const autoTagQuery = async (
  req: AuthRequest<{ id: string }>,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    const query = await Query.findById(id);
    if (!query) {
      res.status(404).json({
        success: false,
        message: 'Query not found.'
      });
      return;
    }

    // Analyze content
    const analysis = analyzeContent(query.content, query.subject);

    // Update query with new tags and analysis
    query.tags = [...new Set([...query.tags, ...analysis.tags])];
    query.category = analysis.category;
    query.priority = analysis.priority;
    query.sentiment = analysis.sentiment;

    // Add to history
    query.history.push({
      action: 'auto-tagged' as HistoryAction,
      description: `Auto-tagged with: ${analysis.tags.join(', ')}`,
      performedBy: req.user!._id,
      timestamp: new Date(),
      changes: [
        { field: 'tags', oldValue: query.tags, newValue: [...new Set([...query.tags, ...analysis.tags])] },
        { field: 'category', oldValue: query.category, newValue: analysis.category },
        { field: 'priority', oldValue: query.priority, newValue: analysis.priority },
        { field: 'sentiment', oldValue: query.sentiment, newValue: analysis.sentiment }
      ]
    });

    await query.save();

    const updatedQuery = await Query.findById(id)
      .populate('assignedTo', 'name email')
      .populate('team', 'name');

    res.status(200).json({
      success: true,
      message: 'Query auto-tagged successfully.',
      data: updatedQuery
    });
  } catch (error) {
    console.error('Auto-tagging error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during auto-tagging.'
    });
  }
};

export const bulkAutoTag = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { queryIds } = req.body;

    if (!queryIds || !Array.isArray(queryIds)) {
      res.status(400).json({
        success: false,
        message: 'Query IDs array is required.'
      });
      return;
    }

    const results = {
      successful: 0,
      failed: 0,
      details: [] as any[]
    };

    for (const queryId of queryIds) {
      try {
        const query = await Query.findById(queryId);
        if (query) {
          const analysis = analyzeContent(query.content, query.subject);
          
          query.tags = [...new Set([...query.tags, ...analysis.tags])];
          query.category = analysis.category;
          query.priority = analysis.priority;
          query.sentiment = analysis.sentiment;

          query.history.push({
            action: 'auto-tagged' as HistoryAction,
            description: `Bulk auto-tagged with: ${analysis.tags.join(', ')}`,
            performedBy: req.user!._id,
            timestamp: new Date()
          });

          await query.save();
          results.successful++;
          results.details.push({
            queryId,
            status: 'success',
            tagsAdded: analysis.tags
          });
        } else {
          results.failed++;
          results.details.push({
            queryId,
            status: 'failed',
            error: 'Query not found'
          });
        }
      } catch (error: any) {
        results.failed++;
        results.details.push({
          queryId,
          status: 'failed',
          error: error.message
        });
      }
    }

    res.status(200).json({
      success: true,
      message: `Bulk auto-tagging completed. Successful: ${results.successful}, Failed: ${results.failed}`,
      data: results
    });
  } catch (error) {
    console.error('Bulk auto-tagging error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during bulk auto-tagging.'
    });
  }
};

export const getTaggingRules = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const settings = await SystemSettings.findOne();
    
    res.status(200).json({
      success: true,
      data: settings?.taggingRules || []
    });
  } catch (error) {
    console.error('Get tagging rules error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.'
    });
  }
};

export const updateTaggingRules = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { rules } = req.body;

    if (!Array.isArray(rules)) {
      res.status(400).json({
        success: false,
        message: 'Rules array is required.'
      });
      return;
    }

    const settings = await SystemSettings.findOneAndUpdate(
      {},
      { $set: { taggingRules: rules } },
      { new: true, upsert: true }
    );

    res.status(200).json({
      success: true,
      message: 'Tagging rules updated successfully.',
      data: settings.taggingRules
    });
  } catch (error) {
    console.error('Update tagging rules error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.'
    });
  }
};

export const getPopularTags = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const popularTags = await Query.aggregate([
      { $unwind: '$tags' },
      { $group: { _id: '$tags', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 20 }
    ]);

    res.status(200).json({
      success: true,
      data: popularTags
    });
  } catch (error) {
    console.error('Get popular tags error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.'
    });
  }
};

export const applyCustomTaggingRules = async (
  req: AuthRequest<{ id: string }>,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { rules } = req.body;

    const query = await Query.findById(id);
    if (!query) {
      res.status(404).json({
        success: false,
        message: 'Query not found.'
      });
      return;
    }

    const newTags: string[] = [];
    const text = (query.subject + ' ' + query.content).toLowerCase();

    // Apply custom rules
    rules.forEach((rule: any) => {
      const { field, operator, value, tags } = rule;
      
      let matches = false;
      const fieldValue = field === 'content' ? text : query[field as keyof typeof query]?.toString().toLowerCase();

      switch (operator) {
        case 'contains':
          matches = fieldValue.includes(value.toLowerCase());
          break;
        case 'equals':
          matches = fieldValue === value.toLowerCase();
          break;
        case 'startsWith':
          matches = fieldValue.startsWith(value.toLowerCase());
          break;
        case 'endsWith':
          matches = fieldValue.endsWith(value.toLowerCase());
          break;
        case 'regex':
          matches = new RegExp(value, 'i').test(fieldValue);
          break;
      }

      if (matches) {
        newTags.push(...tags);
      }
    });

    // Update query tags
    const oldTags = [...query.tags];
    query.tags = [...new Set([...query.tags, ...newTags])];

    // Add to history if tags changed
    if (newTags.length > 0) {
      query.history.push({
        action: 'custom-tagged' as HistoryAction,
        description: `Applied custom tagging rules. Added: ${newTags.join(', ')}`,
        performedBy: req.user!._id,
        timestamp: new Date(),
        changes: [
          { field: 'tags', oldValue: oldTags, newValue: query.tags }
        ]
      });

      await query.save();
    }

    const updatedQuery = await Query.findById(id)
      .populate('assignedTo', 'name email')
      .populate('team', 'name');

    res.status(200).json({
      success: true,
      message: 'Custom tagging rules applied successfully.',
      data: {
        query: updatedQuery,
        tagsAdded: newTags
      }
    });
  } catch (error) {
    console.error('Apply custom tagging rules error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.'
    });
  }
};