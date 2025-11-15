import { Response } from 'express';
import { Query } from '../models/Query';
import { SystemSettings } from '../models';
import { PriorityScoringEngine } from '../services/priorityService';
import { EscalationService } from '../services/escalationService';
import { AuthRequest } from '../types/auth';
import { EscalationRule } from '../types/prioity';

export const analyzePriority = async (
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

    const scoringEngine = PriorityScoringEngine.getInstance();
    const priorityScore = await scoringEngine.calculatePriorityScore(query);

    res.status(200).json({
      success: true,
      data: priorityScore
    });
  } catch (error) {
    console.error('Priority analysis error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during priority analysis.'
    });
  }
};

export const updatePriority = async (
  req: AuthRequest<{ id: string }, {}, { priority: string }>,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { priority } = req.body;

    const query = await Query.findById(id);
    if (!query) {
      res.status(404).json({
        success: false,
        message: 'Query not found.'
      });
      return;
    }

    const oldPriority = query.priority;
    query.priority = priority as any;

    // Add to history
    query.history.push({
      action: 'priority-changed',
      description: `Priority changed from ${oldPriority} to ${priority}`,
      performedBy: req.user!._id,
      timestamp: new Date(),
      changes: [
        { field: 'priority', oldValue: oldPriority, newValue: priority }
      ]
    });

    await query.save();

    const updatedQuery = await Query.findById(id)
      .populate('assignedTo', 'name email')
      .populate('team', 'name');

    res.status(200).json({
      success: true,
      message: 'Priority updated successfully.',
      data: updatedQuery
    });
  } catch (error) {
    console.error('Update priority error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.'
    });
  }
};

export const getEscalationRules = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const settings = await SystemSettings.findOne();
    
    res.status(200).json({
      success: true,
      data: settings?.escalationRules || []
    });
  } catch (error) {
    console.error('Get escalation rules error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.'
    });
  }
};

export const updateEscalationRules = async (
  req: AuthRequest<{}, {}, { rules: EscalationRule[] }>,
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
      { $set: { escalationRules: rules } },
      { new: true, upsert: true }
    );

    res.status(200).json({
      success: true,
      message: 'Escalation rules updated successfully.',
      data: settings.escalationRules
    });
  } catch (error) {
    console.error('Update escalation rules error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.'
    });
  }
};

export const triggerEscalationCheck = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const escalationService = EscalationService.getInstance();
    await escalationService.checkForEscalations();

    res.status(200).json({
      success: true,
      message: 'Escalation check completed successfully.'
    });
  } catch (error) {
    console.error('Trigger escalation check error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.'
    });
  }
};

export const getEscalationStats = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const escalationService = EscalationService.getInstance();
    const stats = await escalationService.getEscalationStats();

    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Get escalation stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.'
    });
  }
};

export const bulkUpdatePriority = async (
  req: AuthRequest<{}, {}, { queryIds: string[], priority: string }>,
  res: Response
): Promise<void> => {
  try {
    const { queryIds, priority } = req.body;

    if (!queryIds || !Array.isArray(queryIds)) {
      res.status(400).json({
        success: false,
        message: 'Query IDs array and priority are required.'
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
          const oldPriority = query.priority;
          query.priority = priority as any;

          query.history.push({
            action: 'priority-changed',
            description: `Bulk priority change from ${oldPriority} to ${priority}`,
            performedBy: req.user!._id,
            timestamp: new Date()
          });

          await query.save();
          results.successful++;
        } else {
          results.failed++;
        }
      } catch (error) {
        results.failed++;
      }
    }

    res.status(200).json({
      success: true,
      message: `Bulk priority update completed. Successful: ${results.successful}, Failed: ${results.failed}`,
      data: results
    });
  } catch (error) {
    console.error('Bulk priority update error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.'
    });
  }
};