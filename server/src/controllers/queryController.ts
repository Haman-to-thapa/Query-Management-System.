import { Response } from 'express';
import { PriorityLevel, Query } from '../models/Query';
import { User } from '../models/User';
import { QueryCategory, Team } from '../models/Team';
import { SystemSettings } from '../models'; 
import { Types } from 'mongoose';
import { 
  CreateQueryRequest, 
  UpdateQueryRequest, 
  QueryFilters, 
  QueryListResponse, 
  QueryResponse,
  QueryRequest 
} from '../types/query';
import { AuthRequest } from '../types/auth';

// Helper function to calculate priority based on content
const calculatePriority = (content: string, subject?: string): PriorityLevel => {
  const text = (subject + ' ' + content).toLowerCase();
  
  // Priority rules (can be enhanced with ML later)
  if (text.includes('urgent') || text.includes('emergency') || text.includes('critical')) {
    return 'urgent';
  }
  if (text.includes('not working') || text.includes('broken') || text.includes('issue')) {
    return 'high';
  }
  if (text.includes('question') || text.includes('help')) {
    return 'medium';
  }
  
  return 'low';
};

// Helper function to auto-tag queries
const autoTagQuery = (content: string, subject?: string): string[] => {
  const text = (subject + ' ' + content).toLowerCase();
  const tags: string[] = [];

  // Basic auto-tagging rules
  if (text.includes('billing') || text.includes('payment') || text.includes('invoice')) {
    tags.push('billing');
  }
  if (text.includes('login') || text.includes('password') || text.includes('authentication')) {
    tags.push('authentication');
  }
  if (text.includes('feature') || text.includes('request')) {
    tags.push('feature-request');
  }
  if (text.includes('bug') || text.includes('error') || text.includes('not working')) {
    tags.push('bug');
  }
  if (text.includes('complaint') || text.includes('angry') || text.includes('disappointed')) {
    tags.push('complaint');
  }

  return tags;
};

// Helper function to auto-categorize queries
const autoCategorizeQuery = (content: string, subject?: string): QueryCategory => {
  const text = (subject + ' ' + content).toLowerCase();

  if (text.includes('complaint') || text.includes('angry') || text.includes('disappointed')) {
    return 'complaint';
  }
  if (text.includes('bug') || text.includes('error') || text.includes('not working')) {
    return 'bug';
  }
  if (text.includes('feature') || text.includes('request')) {
    return 'feature-request';
  }
  if (text.includes('billing') || text.includes('payment') || text.includes('invoice')) {
    return 'billing';
  }
  if (text.includes('how') || text.includes('what') || text.includes('why') || text.includes('question')) {
    return 'question';
  }

  return 'question'; // default category
};

export const createQuery = async (
  req: AuthRequest<{}, {}, CreateQueryRequest>,
  res: Response<QueryResponse>
): Promise<void> => {
  try {
    const { source, channel, content, subject, sender, metadata } = req.body;

    const priority = calculatePriority(content, subject);
    const tags = autoTagQuery(content, subject);
    const category = autoCategorizeQuery(content, subject);

    const query = await Query.create({
      source,
      channel,
      content,
      subject,
      sender,
      priority,
      tags,
      category,
      status: "new",
      metadata: {
        wordCount: content.split(/\s+/).length,
        hasAttachments: metadata?.hasAttachments || false,
        attachmentUrls: metadata?.attachmentUrls || [],
        language: "en",
        read: false,
        starred: false,
        ...metadata,
      },
      history: [
        {
          action: "created",
          description: "Query created automatically from channel",
          performedBy: req.user?._id || new Types.ObjectId(), // FIXED
          timestamp: new Date(),
        },
      ],
    });

    const populatedQuery = await Query.findById(query._id)
      .populate("assignedTo", "name email")
      .populate("team", "name");

    res.status(201).json({
      success: true,
      data: populatedQuery!,
    });
  } catch (error) {
    console.error("Create query error:", error);
    res.status(500).json({
      success: false,
      data: {} as any,
    });
  }
};

export const getQueries = async (
  req: AuthRequest<{}, {}, {}, QueryFilters>,
  res: Response<QueryListResponse>
): Promise<void> => {
  try {
    const {
      status,
      priority,
      source,
      category,
      assignedTo,
      team,
      tags,
      search,
      dateFrom,
      dateTo,
      page = 1,
      limit = 25
    } = req.query;

    // Build filter object
    const filter: any = {};

    if (status) {
      if (Array.isArray(status)) {
        filter.status = { $in: status };
      } else {
        filter.status = status;
      }
    }

    if (priority) {
      if (Array.isArray(priority)) {
        filter.priority = { $in: priority };
      } else {
        filter.priority = priority;
      }
    }

    if (source) {
      if (Array.isArray(source)) {
        filter.source = { $in: source };
      } else {
        filter.source = source;
      }
    }

    if (category) {
      if (Array.isArray(category)) {
        filter.category = { $in: category };
      } else {
        filter.category = category;
      }
    }

    if (assignedTo) {
      filter.assignedTo = assignedTo;
    }

    if (team) {
      filter.team = team;
    }

    if (tags) {
      if (Array.isArray(tags)) {
        filter.tags = { $in: tags };
      } else {
        filter.tags = tags;
      }
    }

    if (search) {
      filter.$or = [
        { content: { $regex: search, $options: 'i' } },
        { subject: { $regex: search, $options: 'i' } },
        { 'sender.name': { $regex: search, $options: 'i' } },
        { 'sender.email': { $regex: search, $options: 'i' } }
      ];
    }

    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
      if (dateTo) filter.createdAt.$lte = new Date(dateTo);
    }

    // Calculate pagination
    const pageNum = Math.max(1, parseInt(page as any));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit as any)));
    const skip = (pageNum - 1) * limitNum;

    // Get queries with pagination
    const [queries, total] = await Promise.all([
      Query.find(filter)
        .populate('assignedTo', 'name email avatar')
        .populate('team', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Query.countDocuments(filter)
    ]);

    res.status(200).json({
      success: true,
      data: queries,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    console.error('Get queries error:', error);
    res.status(500).json({
      success: false,
      data: [],
      pagination: {
        page: 1,
        limit: 25,
        total: 0,
        pages: 0
      }
    });
  }
};

export const getQuery = async (
  req: AuthRequest,
  res: Response<QueryResponse>
): Promise<void> => {
  try {
    const { id } = req.params;

    const query = await Query.findById(id)
      .populate('assignedTo', 'name email avatar')
      .populate('team', 'name');

    if (!query) {
      res.status(404).json({
        success: false,
        data: {} as any
      });
      return;
    }

    // Mark as read if not already
    if (!query.metadata.read) {
      query.metadata.read = true;
      await query.save();
    }

    res.status(200).json({
      success: true,
      data: query
    });
  } catch (error) {
    console.error('Get query error:', error);
    res.status(500).json({
      success: false,
      data: {} as any
    });
  }
};

export const updateQuery = async (
  req: AuthRequest<{ id: string }, {}, UpdateQueryRequest>,
  res: Response<QueryResponse>
): Promise<void> => {
  try {
    const { id } = req.params;
    const { status, priority, category, tags, assignedTo, team, note } = req.body;

    const query = await Query.findById(id);
    if (!query) {
      res.status(404).json({
        success: false,
        data: {} as any
      });
      return;
    }

    // Track changes for history
    const changes: any[] = [];
    const previousValues: any = {};

    if (status && status !== query.status) {
      previousValues.status = query.status;
      query.status = status;
      changes.push({ field: 'status', oldValue: previousValues.status, newValue: status });
    }

    if (priority && priority !== query.priority) {
      previousValues.priority = query.priority;
      query.priority = priority;
      changes.push({ field: 'priority', oldValue: previousValues.priority, newValue: priority });
    }

    if (category && category !== query.category) {
      previousValues.category = query.category;
      query.category = category;
      changes.push({ field: 'category', oldValue: previousValues.category, newValue: category });
    }

    if (tags) {
      previousValues.tags = [...query.tags];
      query.tags = tags;
      changes.push({ field: 'tags', oldValue: previousValues.tags, newValue: tags });
    }

    if (assignedTo && assignedTo !== query.assignedTo?.toString()) {
      previousValues.assignedTo = query.assignedTo;
      query.assignedTo = assignedTo as any;
      query.assignedAt = new Date();
      changes.push({ field: 'assignedTo', oldValue: previousValues.assignedTo, newValue: assignedTo });
    }

    if (team && team !== query.team?.toString()) {
      previousValues.team = query.team;
      query.team = team as any;
      changes.push({ field: 'team', oldValue: previousValues.team, newValue: team });
    }

    // Update resolvedAt if status changed to resolved/closed
    if (status && ['resolved', 'closed'].includes(status) && !query.resolvedAt) {
      query.resolvedAt = new Date();
      
      // Calculate response time in minutes
      if (query.assignedAt) {
        query.responseTime = Math.round(
          (query.resolvedAt.getTime() - query.assignedAt.getTime()) / (1000 * 60)
        );
      }
    }

    // Add history entry if there were changes
    if (changes.length > 0) {
      const action = changes.length === 1 ? `${changes[0].field}-changed` as any : 'updated';
      const description = changes.map(change => 
        `${change.field} changed from "${change.oldValue}" to "${change.newValue}"`
      ).join(', ');

      query.history.push({
        action,
        description,
        performedBy: req.user!._id,
        timestamp: new Date(),
        changes,
        note
      });
    }

    await query.save();

    // Get updated query with populated fields
    const updatedQuery = await Query.findById(id)
      .populate('assignedTo', 'name email avatar')
      .populate('team', 'name');

    res.status(200).json({
      success: true,
      data: updatedQuery!
    });
  } catch (error) {
    console.error('Update query error:', error);
    res.status(500).json({
      success: false,
      data: {} as any
    });
  }
};

export const deleteQuery = async (
  req: AuthRequest<{ id: string }>,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    const query = await Query.findByIdAndDelete(id);

    if (!query) {
      res.status(404).json({
        success: false,
        message: 'Query not found.'
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Query deleted successfully.'
    });
  } catch (error) {
    console.error('Delete query error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.'
    });
  }
};

export const getQueryStats = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const stats = await Query.aggregate([
      {
        $facet: {
          total: [{ $count: 'count' }],
          byStatus: [
            { $group: { _id: '$status', count: { $sum: 1 } } }
          ],
          byPriority: [
            { $group: { _id: '$priority', count: { $sum: 1 } } }
          ],
          bySource: [
            { $group: { _id: '$source', count: { $sum: 1 } } }
          ],
          byCategory: [
            { $group: { _id: '$category', count: { $sum: 1 } } }
          ],
          responseTime: [
            { $match: { responseTime: { $exists: true } } },
            { $group: { 
                _id: null, 
                avg: { $avg: '$responseTime' },
                min: { $min: '$responseTime' },
                max: { $max: '$responseTime' }
            }}
          ]
        }
      }
    ]);

    const result = {
      total: stats[0].total[0]?.count || 0,
      byStatus: stats[0].byStatus.reduce((acc: any, curr: any) => {
        acc[curr._id] = curr.count;
        return acc;
      }, {}),
      byPriority: stats[0].byPriority.reduce((acc: any, curr: any) => {
        acc[curr._id] = curr.count;
        return acc;
      }, {}),
      bySource: stats[0].bySource.reduce((acc: any, curr: any) => {
        acc[curr._id] = curr.count;
        return acc;
      }, {}),
      byCategory: stats[0].byCategory.reduce((acc: any, curr: any) => {
        acc[curr._id] = curr.count;
        return acc;
      }, {}),
      responseTime: stats[0].responseTime[0] || { avg: 0, min: 0, max: 0 }
    };

    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Get query stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.'
    });
  }
};