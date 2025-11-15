import { Response } from 'express';
import { Team } from '../models/Team';
import { User } from '../models/User';
import { Query } from '../models/Query';
import { AuthRequest } from '../types/auth';
import { CreateTeamRequest, UpdateTeamRequest, TeamStats } from '../types/team';
import { Types } from 'mongoose';

export const createTeam = async (
  req: AuthRequest<{}, {}, CreateTeamRequest>,
  res: Response
): Promise<void> => {
  try {
    const { name, description, teamLead, assignedTags, assignedCategories, slaTarget } = req.body;

    // Check if team name already exists
    const existingTeam = await Team.findOne({ name });
    if (existingTeam) {
      res.status(400).json({
        success: false,
        message: 'Team name already exists.'
      });
      return;
    }

    // Verify team lead exists
    const leadUser = await User.findById(teamLead);
    if (!leadUser) {
      res.status(400).json({
        success: false,
        message: 'Team lead user not found.'
      });
      return;
    }

    // Create team
    const team = await Team.create({
      name,
      description,
      teamLead,
      assignedTags: assignedTags || [],
      assignedCategories: assignedCategories || [],
      slaTarget: slaTarget || 1440,
      members: [teamLead], // Add team lead as first member
      isActive: true
    });

    // Update team lead's team assignment
    await User.findByIdAndUpdate(teamLead, { team: team._id });

    const populatedTeam = await Team.findById(team._id)
      .populate('teamLead', 'name email')
      .populate('members', 'name email role');

    res.status(201).json({
      success: true,
      message: 'Team created successfully.',
      data: populatedTeam
    });
  } catch (error) {
    console.error('Create team error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error while creating team.'
    });
  }
};

export const getTeams = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { includeStats = 'false' } = req.query;

    const teams = await Team.find()
      .populate('teamLead', 'name email avatar')
      .populate('members', 'name email role avatar')
      .sort({ createdAt: -1 });

    if (includeStats === 'true') {
      const teamsWithStats = await Promise.all(
        teams.map(async (team) => {
          const stats = await getTeamStats(team._id);
          return {
            ...team.toObject(),
            stats
          };
        })
      );

      res.status(200).json({
        success: true,
        data: teamsWithStats
      });
    } else {
      res.status(200).json({
        success: true,
        data: teams
      });
    }
  } catch (error) {
    console.error('Get teams error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error while fetching teams.'
    });
  }
};

export const getTeam = async (
  req: AuthRequest<{ id: string }>,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    const team = await Team.findById(id)
      .populate('teamLead', 'name email avatar')
      .populate('members', 'name email role avatar lastLogin');

    if (!team) {
      res.status(404).json({
        success: false,
        message: 'Team not found.'
      });
      return;
    }

    const stats = await getTeamStats(id);
    const teamWithStats = {
      ...team.toObject(),
      stats
    };

    res.status(200).json({
      success: true,
      data: teamWithStats
    });
  } catch (error) {
    console.error('Get team error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.'
    });
  }
};

export const updateTeam = async (
  req: AuthRequest<{ id: string }, {}, UpdateTeamRequest>,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const team = await Team.findById(id);
    if (!team) {
      res.status(404).json({
        success: false,
        message: 'Team not found.'
      });
      return;
    }

    // If changing team lead, update the user's team assignment
  if (updateData.teamLead && updateData.teamLead) {

      // Remove old team lead from members if they were only there as lead
      await User.findByIdAndUpdate(team.teamLead, { team: null });
      
      // Add new team lead to members if not already there
      if (!team.members.includes(updateData.teamLead as any)) {
        team.members.push(updateData.teamLead as any);
      }
      
      // Update new team lead's team assignment
      await User.findByIdAndUpdate(updateData.teamLead, { team: id });
    }

    const updatedTeam = await Team.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    )
    .populate('teamLead', 'name email avatar')
    .populate('members', 'name email role avatar');

    res.status(200).json({
      success: true,
      message: 'Team updated successfully.',
      data: updatedTeam
    });
  } catch (error) {
    console.error('Update team error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.'
    });
  }
};

export const deleteTeam = async (
  req: AuthRequest<{ id: string }>,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    const team = await Team.findById(id);
    if (!team) {
      res.status(404).json({
        success: false,
        message: 'Team not found.'
      });
      return;
    }

    // Remove team assignment from all members
    await User.updateMany(
      { _id: { $in: team.members } },
      { $unset: { team: 1 } }
    );

    // Reassign queries to unassigned or delete based on your business logic
    await Query.updateMany(
      { team: id },
      { $unset: { team: 1, assignedTo: 1 }, status: 'new' }
    );

    await Team.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: 'Team deleted successfully.'
    });
  } catch (error) {
    console.error('Delete team error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.'
    });
  }
};

export const addTeamMember = async (
  req: AuthRequest<{ id: string }, {}, { userId: string }>,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { userId } = req.body;

    const team = await Team.findById(id);
    if (!team) {
      res.status(404).json({
        success: false,
        message: 'Team not found.'
      });
      return;
    }

    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({
        success: false,
        message: 'User not found.'
      });
      return;
    }

    // Check if user is already in the team
    if (team.members.includes(userId as any)) {
      res.status(400).json({
        success: false,
        message: 'User is already a member of this team.'
      });
      return;
    }

    // Add user to team
    team.members.push(userId as any);
    await team.save();

    // Update user's team assignment
    user.team = new Types.ObjectId(id);

    await user.save();

    const updatedTeam = await Team.findById(id)
      .populate('teamLead', 'name email avatar')
      .populate('members', 'name email role avatar');

    res.status(200).json({
      success: true,
      message: 'Team member added successfully.',
      data: updatedTeam
    });
  } catch (error) {
    console.error('Add team member error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.'
    });
  }
};

export const removeTeamMember = async (
  req: AuthRequest<{ id: string; userId: string }>,
  res: Response
): Promise<void> => {
  try {
    const { id, userId } = req.params;

    const team = await Team.findById(id);
    if (!team) {
      res.status(404).json({
        success: false,
        message: 'Team not found.'
      });
      return;
    }

    // Check if user is the team lead
if (team.teamLead && String(team.teamLead) === String(userId)) {

      res.status(400).json({
        success: false,
        message: 'Cannot remove team lead. Assign a new team lead first.'
      });
      return;
    }

    // Remove user from team
    team.members = team.members.filter(member => member.toString() !== userId);
    await team.save();

    // Remove team assignment from user
    await User.findByIdAndUpdate(userId, { $unset: { team: 1 } });

    // Unassign queries assigned to this user in this team
    await Query.updateMany(
      { team: id, assignedTo: userId },
      { $unset: { assignedTo: 1 }, status: 'new' }
    );

    const updatedTeam = await Team.findById(id)
      .populate('teamLead', 'name email avatar')
      .populate('members', 'name email role avatar');

    res.status(200).json({
      success: true,
      message: 'Team member removed successfully.',
      data: updatedTeam
    });
  } catch (error) {
    console.error('Remove team member error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.'
    });
  }
};

export const getAvailableUsers = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const users = await User.find({
      $or: [
        { team: { $exists: false } },
        { team: null },
        { role: 'admin' } // Admins might not be assigned to teams
      ],
      isActive: true,
      role: { $in: ['agent', 'manager'] }
    }).select('name email role avatar');

    res.status(200).json({
      success: true,
      data: users
    });
  } catch (error) {
    console.error('Get available users error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.'
    });
  }
};

export const getTeamPerformance = async (
  req: AuthRequest<{ id: string }>,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    const team = await Team.findById(id);
    if (!team) {
      res.status(404).json({
        success: false,
        message: 'Team not found.'
      });
      return;
    }

    const last30Days = new Date();
    last30Days.setDate(last30Days.getDate() - 30);

    const performance = await Query.aggregate([
      {
        $match: {
          team: team._id,
          createdAt: { $gte: last30Days }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$createdAt'
            }
          },
          totalQueries: { $sum: 1 },
          resolvedQueries: {
            $sum: { $cond: [{ $in: ['$status', ['resolved', 'closed']] }, 1, 0] }
          },
          totalResponseTime: {
            $sum: { $cond: [{ $gt: ['$responseTime', 0] }, '$responseTime', 0] }
          },
          responseTimeCount: {
            $sum: { $cond: [{ $gt: ['$responseTime', 0] }, 1, 0] }
          }
        }
      },
      {
        $sort: { _id: 1 }
      },
      {
        $project: {
          date: '$_id',
          totalQueries: 1,
          resolvedQueries: 1,
          resolutionRate: {
            $cond: [
              { $gt: ['$totalQueries', 0] },
              { $multiply: [{ $divide: ['$resolvedQueries', '$totalQueries'] }, 100] },
              0
            ]
          },
          averageResponseTime: {
            $cond: [
              { $gt: ['$responseTimeCount', 0] },
              { $divide: ['$totalResponseTime', '$responseTimeCount'] },
              0
            ]
          }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      data: performance
    });
  } catch (error) {
    console.error('Get team performance error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.'
    });
  }
};

// Helper function to get team statistics
async function getTeamStats(teamId: any): Promise<TeamStats> {
  const now = new Date();
  const last30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const stats = await Query.aggregate([
    {
      $match: {
        team: teamId,
        createdAt: { $gte: last30Days }
      }
    },
    {
      $group: {
        _id: null,
        totalQueries: { $sum: 1 },
        activeQueries: {
          $sum: { $cond: [{ $in: ['$status', ['new', 'assigned', 'in-progress']] }, 1, 0] }
        },
        resolvedQueries: {
          $sum: { $cond: [{ $in: ['$status', ['resolved', 'closed']] }, 1, 0] }
        },
        totalResponseTime: {
          $sum: { $cond: [{ $gt: ['$responseTime', 0] }, '$responseTime', 0] }
        },
        responseTimeCount: {
          $sum: { $cond: [{ $gt: ['$responseTime', 0] }, 1, 0] }
        }
      }
    }
  ]);

  const team = await Team.findById(teamId);
  const memberCount = team?.members?.length || 0;

  const result = stats[0] || {
    totalQueries: 0,
    activeQueries: 0,
    resolvedQueries: 0,
    totalResponseTime: 0,
    responseTimeCount: 0
  };

  return {
    teamId: teamId.toString(),
    totalQueries: result.totalQueries,
    activeQueries: result.activeQueries,
    averageResponseTime: result.responseTimeCount > 0 ? result.totalResponseTime / result.responseTimeCount : 0,
    resolutionRate: result.totalQueries > 0 ? (result.resolvedQueries / result.totalQueries) * 100 : 0,
    memberCount,
    currentLoad: result.totalQueries > 0 ? (result.activeQueries / result.totalQueries) * 100 : 0
  };
}