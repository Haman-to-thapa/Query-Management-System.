import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { teamService, type Team, type AvailableUser, type CreateTeamData } from '../services/teamService';
import { useAuth } from '../contexts/AuthContext';

const TeamsManagement: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<'list' | 'create' | 'details'>('list');
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [availableUsers, setAvailableUsers] = useState<AvailableUser[]>([]);
  const [newTeam, setNewTeam] = useState<CreateTeamData>({
    name: '',
    description: '',
    teamLead: '',
    assignedTags: [],
    assignedCategories: [],
    slaTarget: 1440
  });

  // Fetch teams
  const { data: teamsData, isLoading } = useQuery('teams',
    () => teamService.getTeams(true),
    {
      enabled: activeTab === 'list'
    }
  );

  // Fetch available users with better error handling
  const { data: usersData, isLoading: usersLoading } = useQuery(
    'availableUsers',
    teamService.getAvailableUsers,
    {
      enabled: activeTab === 'create' || activeTab === 'details',
      onSuccess: (data) => {
        setAvailableUsers(data?.data || []);
      },
      onError: (error) => {
        console.error('Error fetching users:', error);
        setAvailableUsers([]);
      }
    }
  );

  // Mutations
  const createTeamMutation = useMutation(teamService.createTeam, {
    onSuccess: () => {
      queryClient.invalidateQueries('teams');
      setActiveTab('list');
      setNewTeam({
        name: '',
        description: '',
        teamLead: '',
        assignedTags: [],
        assignedCategories: [],
        slaTarget: 1440
      });
    },
    onError: (error) => {
      console.error('Error creating team:', error);
      alert('Failed to create team. Please try again.');
    }
  });

  const deleteTeamMutation = useMutation(teamService.deleteTeam, {
    onSuccess: () => {
      queryClient.invalidateQueries('teams');
    },
    onError: (error) => {
      console.error('Error deleting team:', error);
      alert('Failed to delete team. Please try again.');
    }
  });

  useEffect(() => {
    if (usersData) {
      setAvailableUsers(usersData.data || []);
    }
  }, [usersData]);

  const teams = teamsData?.data || [];

  // More flexible role check
  const canManageTeams = user && (user.role === 'admin' || user.role === 'manager' || user.role === 'super-admin');

  const handleCreateTeam = () => {
    if (!newTeam.name.trim()) {
      alert('Please enter a team name');
      return;
    }
    if (!newTeam.teamLead) {
      alert('Please select a team lead');
      return;
    }
    createTeamMutation.mutate(newTeam);
  };

  const handleDeleteTeam = (teamId: string) => {
    if (window.confirm('Are you sure you want to delete this team? This action cannot be undone.')) {
      deleteTeamMutation.mutate(teamId);
    }
  };

  const handleViewTeam = (team: Team) => {
    setSelectedTeam(team);
    setActiveTab('details');
  };

  const categoryOptions = [
    'question', 'request', 'complaint', 'feedback', 'bug',
    'feature-request', 'billing', 'technical', 'other'
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Teams Management</h1>
          <p className="text-gray-600 mt-2">Manage teams and member assignments</p>
        </div>

        {canManageTeams ? (
          <button
            onClick={() => setActiveTab('create')}
            className="btn-primary"
          >
            Create New Team
          </button>
        ) : (
          <div className="text-sm text-gray-500 bg-gray-100 px-3 py-2 rounded">
            Contact administrator to create teams
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('list')}
            className={`whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'list'
              ? 'border-blue-500 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
          >
            All Teams
          </button>

          {canManageTeams && (
            <button
              onClick={() => setActiveTab('create')}
              className={`whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'create'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              Create Team
            </button>
          )}
        </nav>
      </div>

      {/* Teams List */}
      {activeTab === 'list' && (
        <div className="space-y-6">
          {isLoading ? (
            <div className="flex items-center justify-center h-32">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : teams.length === 0 ? (
            <div className="card text-center py-12">
              <div className="text-4xl mb-4">👥</div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No teams created yet</h3>
              <p className="text-gray-600 mb-4">Get started by creating your first team.</p>
              {canManageTeams ? (
                <button
                  onClick={() => setActiveTab('create')}
                  className="btn-primary"
                >
                  Create Team
                </button>
              ) : (
                <p className="text-gray-500">Contact an administrator to create teams</p>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {teams.map((team) => (
                <TeamCard
                  key={team._id}
                  team={team}
                  onView={handleViewTeam}
                  onDelete={handleDeleteTeam}
                  canManage={canManageTeams || false}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Create Team Form */}
      {activeTab === 'create' && (
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Create New Team</h2>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Team Name *
                </label>
                <input
                  type="text"
                  value={newTeam.name}
                  onChange={(e) => setNewTeam(prev => ({ ...prev, name: e.target.value }))}
                  className="input-field"
                  placeholder="Enter team name"
                />
                {!newTeam.name.trim() && (
                  <p className="text-red-500 text-sm mt-1">Team name is required</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Team Lead *
                </label>
                <select
                  value={newTeam.teamLead}
                  onChange={(e) => setNewTeam(prev => ({ ...prev, teamLead: e.target.value }))}
                  className="input-field"
                  disabled={usersLoading}
                >
                  <option value="">
                    {usersLoading ? 'Loading users...' : 'Select Team Lead'}
                  </option>
                  {availableUsers.map(user => (
                    <option key={user._id} value={user._id}>
                      {user.name} ({user.email})
                    </option>
                  ))}
                </select>
                {usersLoading && (
                  <p className="text-blue-500 text-sm mt-1">Loading available users...</p>
                )}
                {!usersLoading && availableUsers.length === 0 && (
                  <p className="text-red-500 text-sm mt-1">No users available for team lead</p>
                )}
                {!newTeam.teamLead && !usersLoading && availableUsers.length > 0 && (
                  <p className="text-red-500 text-sm mt-1">Please select a team lead</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description
              </label>
              <textarea
                value={newTeam.description}
                onChange={(e) => setNewTeam(prev => ({ ...prev, description: e.target.value }))}
                className="input-field resize-none"
                rows={3}
                placeholder="Enter team description"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  SLA Target (minutes)
                </label>
                <input
                  type="number"
                  value={newTeam.slaTarget}
                  onChange={(e) => setNewTeam(prev => ({ ...prev, slaTarget: parseInt(e.target.value) || 1440 }))}
                  className="input-field"
                  min="1"
                />
                <p className="text-sm text-gray-500 mt-1">
                  {teamService.formatSLA(newTeam.slaTarget)}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Assigned Categories
                </label>
                <select
                  multiple
                  value={newTeam.assignedCategories}
                  onChange={(e) => setNewTeam(prev => ({
                    ...prev,
                    assignedCategories: Array.from(e.target.selectedOptions, option => option.value)
                  }))}
                  className="input-field h-32"
                >
                  {categoryOptions.map(category => (
                    <option key={category} value={category}>
                      {category.charAt(0).toUpperCase() + category.slice(1)}
                    </option>
                  ))}
                </select>
                <p className="text-sm text-gray-500 mt-1">
                  Hold Ctrl to select multiple categories
                </p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Assigned Tags
              </label>
              <input
                type="text"
                value={newTeam.assignedTags.join(', ')}
                onChange={(e) => setNewTeam(prev => ({
                  ...prev,
                  assignedTags: e.target.value.split(',').map(tag => tag.trim()).filter(tag => tag)
                }))}
                className="input-field"
                placeholder="Enter tags separated by commas"
              />
            </div>

            <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
              <button
                onClick={() => setActiveTab('list')}
                className="btn-secondary"
                disabled={createTeamMutation.isLoading}
              >
                Cancel
              </button>
              <button
                onClick={handleCreateTeam}
                disabled={!newTeam.name.trim() || !newTeam.teamLead || createTeamMutation.isLoading}
                className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {createTeamMutation.isLoading ? 'Creating...' : 'Create Team'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Team Details */}
      {activeTab === 'details' && selectedTeam && (
        <TeamDetails
          team={selectedTeam}
          onBack={() => setActiveTab('list')}
          availableUsers={availableUsers}
        />
      )}
    </div>
  );
};

// Team Card Component
const TeamCard: React.FC<{
  team: Team;
  onView: (team: Team) => void;
  onDelete: (teamId: string) => void;
  canManage: boolean;
}> = ({ team, onView, onDelete, canManage }) => {
  return (
    <div className="card hover:shadow-md transition-shadow cursor-pointer">
      <div onClick={() => onView(team)}>
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">{team.name}</h3>
            <p className="text-gray-600 text-sm mt-1">{team.description}</p>
          </div>
          <span className={`px-2 py-1 rounded-full text-xs ${team.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
            }`}>
            {team.isActive ? 'Active' : 'Inactive'}
          </span>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">Team Lead:</span>
            <span className="font-medium text-gray-900">{team.teamLead.name}</span>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">Members:</span>
            <span className="font-medium text-gray-900">{team.members.length}</span>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">SLA Target:</span>
            <span className="font-medium text-gray-900">
              {teamService.formatSLA(team.slaTarget)}
            </span>
          </div>

          {team.stats && (
            <>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Active Queries:</span>
                <span className="font-medium text-gray-900">{team.stats.activeQueries}</span>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Resolution Rate:</span>
                <span className={`font-medium ${teamService.getResolutionRateColor(team.stats.resolutionRate)}`}>
                  {Math.round(team.stats.resolutionRate)}%
                </span>
              </div>

              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className={`h-2 rounded-full ${teamService.getLoadColor(team.stats.currentLoad)}`}
                  style={{ width: `${Math.min(100, team.stats.currentLoad)}%` }}
                ></div>
              </div>
            </>
          )}
        </div>
      </div>

      {canManage && (
        <div className="flex justify-end space-x-2 mt-4 pt-4 border-t border-gray-200">
          <button
            onClick={() => onView(team)}
            className="text-blue-600 hover:text-blue-800 text-sm font-medium"
          >
            View Details
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(team._id);
            }}
            className="text-red-600 hover:text-red-800 text-sm font-medium"
          >
            Delete
          </button>
        </div>
      )}
    </div>
  );
};

// Team Details Component
const TeamDetails: React.FC<{
  team: Team;
  onBack: () => void;
  availableUsers: AvailableUser[];
}> = ({ team, onBack, availableUsers }) => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [newMemberId, setNewMemberId] = useState('');

  const addMemberMutation = useMutation(
    ({ teamId, userId }: { teamId: string; userId: string }) =>
      teamService.addTeamMember(teamId, userId),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('teams');
        queryClient.invalidateQueries('availableUsers');
        setNewMemberId('');
      },
      onError: (error) => {
        console.error('Error adding member:', error);
        alert('Failed to add team member. Please try again.');
      }
    }
  );

  const removeMemberMutation = useMutation(
    ({ teamId, userId }: { teamId: string; userId: string }) =>
      teamService.removeTeamMember(teamId, userId),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('teams');
        queryClient.invalidateQueries('availableUsers');
      },
      onError: (error) => {
        console.error('Error removing member:', error);
        alert('Failed to remove team member. Please try again.');
      }
    }
  );

  const handleAddMember = () => {
    if (newMemberId) {
      addMemberMutation.mutate({ teamId: team._id, userId: newMemberId });
    }
  };

  const handleRemoveMember = (userId: string) => {
    if (window.confirm('Are you sure you want to remove this member from the team?')) {
      removeMemberMutation.mutate({ teamId: team._id, userId });
    }
  };

  const canManage = user && (user.role === 'admin' || user.role === 'manager' || user.role === 'super-admin');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <button
            onClick={onBack}
            className="text-blue-600 hover:text-blue-800 font-medium mb-2"
          >
            ← Back to Teams
          </button>
          <h2 className="text-2xl font-bold text-gray-900">{team.name}</h2>
          <p className="text-gray-600">{team.description}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Team Information */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Info */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Team Information</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium text-gray-700">Team Lead:</span>
                <p className="text-gray-900">{team.teamLead.name}</p>
                <p className="text-gray-500">{team.teamLead.email}</p>
              </div>
              <div>
                <span className="font-medium text-gray-700">SLA Target:</span>
                <p className="text-gray-900">{teamService.formatSLA(team.slaTarget)}</p>
              </div>
              <div>
                <span className="font-medium text-gray-700">Status:</span>
                <span className={`px-2 py-1 rounded-full text-xs ${team.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                  }`}>
                  {team.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              <div>
                <span className="font-medium text-gray-700">Created:</span>
                <p className="text-gray-900">
                  {new Date(team.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>
          </div>

          {/* Assigned Categories & Tags */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Assigned Categories</h3>
              <div className="flex flex-wrap gap-2">
                {team.assignedCategories.length > 0 ? (
                  team.assignedCategories.map(category => (
                    <span
                      key={category}
                      className="px-2 py-1 bg-blue-100 text-blue-800 text-sm rounded-full"
                    >
                      {category}
                    </span>
                  ))
                ) : (
                  <p className="text-gray-500 text-sm">No categories assigned</p>
                )}
              </div>
            </div>

            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Assigned Tags</h3>
              <div className="flex flex-wrap gap-2">
                {team.assignedTags.length > 0 ? (
                  team.assignedTags.map(tag => (
                    <span
                      key={tag}
                      className="px-2 py-1 bg-green-100 text-green-800 text-sm rounded-full"
                    >
                      #{tag}
                    </span>
                  ))
                ) : (
                  <p className="text-gray-500 text-sm">No tags assigned</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Team Members */}
        <div className="space-y-6">
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Team Members</h3>
              <span className="bg-gray-100 text-gray-600 px-2 py-1 rounded-full text-sm">
                {team.members.length}
              </span>
            </div>

            <div className="space-y-3">
              {team.members.map(member => (
                <div key={member._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                      <span className="text-white text-sm font-medium">
                        {member.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{member.name}</p>
                      <p className="text-xs text-gray-500">{member.role}</p>
                    </div>
                  </div>

                  {canManage && member._id !== team.teamLead._id && (
                    <button
                      onClick={() => handleRemoveMember(member._id)}
                      className="text-red-600 hover:text-red-800 text-sm"
                      disabled={removeMemberMutation.isLoading}
                    >
                      Remove
                    </button>
                  )}

                  {member._id === team.teamLead._id && (
                    <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                      Lead
                    </span>
                  )}
                </div>
              ))}
            </div>

            {canManage && (
              <div className="mt-4 pt-4 border-t border-gray-200">
                <div className="flex space-x-2">
                  <select
                    value={newMemberId}
                    onChange={(e) => setNewMemberId(e.target.value)}
                    className="input-field flex-1 text-sm"
                    disabled={addMemberMutation.isLoading}
                  >
                    <option value="">Add team member...</option>
                    {availableUsers.map(user => (
                      <option key={user._id} value={user._id}>
                        {user.name} ({user.email})
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={handleAddMember}
                    disabled={!newMemberId || addMemberMutation.isLoading}
                    className="btn-primary text-sm px-3 disabled:opacity-50"
                  >
                    {addMemberMutation.isLoading ? 'Adding...' : 'Add'}
                  </button>
                </div>
                {availableUsers.length === 0 && (
                  <p className="text-gray-500 text-sm mt-2">No users available to add</p>
                )}
              </div>
            )}
          </div>

          {/* Team Stats */}
          {team.stats && (
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Team Performance</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Total Queries:</span>
                  <span className="font-medium text-gray-900">{team.stats.totalQueries}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Active Queries:</span>
                  <span className="font-medium text-gray-900">{team.stats.activeQueries}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Avg Response Time:</span>
                  <span className="font-medium text-gray-900">
                    {teamService.formatSLA(team.stats.averageResponseTime)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Resolution Rate:</span>
                  <span className={`font-medium ${teamService.getResolutionRateColor(team.stats.resolutionRate)}`}>
                    {Math.round(team.stats.resolutionRate)}%
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TeamsManagement;