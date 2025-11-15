import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { queryService, type Query, type QueryFilters } from '../services/queryService';
import { useAuth } from '../contexts/AuthContext';
import { taggingService } from '../services/taggingService';

const Inbox: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [selectedQuery, setSelectedQuery] = useState<Query | null>(null);
  const [filters, setFilters] = useState<QueryFilters>({
    status: '',
    priority: '',
    source: '',
    assignedTo: user?.role === 'agent' ? user._id : '',
    page: 1,
    limit: 25
  });
  const [searchTerm, setSearchTerm] = useState('');

  // Fetch queries
  const { data: queriesData, isLoading } = useQuery(
    ['queries', filters],
    () => queryService.getQueries(filters),
    {
      keepPreviousData: true,
      refetchInterval: 30000, // Refresh every 30 seconds
    }
  );

  // Update query mutation
  const updateQueryMutation = useMutation(
    ({ id, data }: { id: string; data: any }) => queryService.updateQuery(id, data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['queries']);
        if (selectedQuery) {
          queryClient.invalidateQueries(['query', selectedQuery._id]);
        }
      },
    }
  );

  // Add these mutations for auto-tagging
  const autoTagMutation = useMutation(
    (queryId: string) => taggingService.autoTagQuery(queryId),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['queries']);
        if (selectedQuery) {
          queryClient.invalidateQueries(['query', selectedQuery._id]);
        }
      },
    }
  );

  const bulkAutoTagMutation = useMutation(
    (queryIds: string[]) => taggingService.bulkAutoTag(queryIds),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['queries']);
      },
    }
  );

  // Add these functions to handle tagging:
  const handleAutoTag = async (queryId: string) => {
    await autoTagMutation.mutateAsync(queryId);
  };

  const handleBulkAutoTag = async () => {
    const queryIds = queries.map(q => q._id);
    await bulkAutoTagMutation.mutateAsync(queryIds);
  };

  const queries = queriesData?.data || [];
  const pagination = queriesData?.pagination;

  // Apply search with debounce
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setFilters(prev => ({
        ...prev,
        search: searchTerm || undefined,
        page: 1 // Reset to first page when searching
      }));
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchTerm]);

  const handleFilterChange = (key: keyof QueryFilters, value: any) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined,
      page: 1 // Reset to first page when filters change
    }));
  };

  const handleStatusChange = async (queryId: string, newStatus: string) => {
    await updateQueryMutation.mutateAsync({
      id: queryId,
      data: { status: newStatus }
    });
  };

  const handlePriorityChange = async (queryId: string, newPriority: string) => {
    await updateQueryMutation.mutateAsync({
      id: queryId,
      data: { priority: newPriority }
    });
  };

  const handleAssignToMe = async (queryId: string) => {
    await updateQueryMutation.mutateAsync({
      id: queryId,
      data: {
        assignedTo: user?._id,
        status: 'assigned'
      }
    });
  };

  const handlePageChange = (newPage: number) => {
    setFilters(prev => ({ ...prev, page: newPage }));
  };

  const statusOptions = ['new', 'assigned', 'in-progress', 'resolved', 'closed'];
  const priorityOptions = ['low', 'medium', 'high', 'urgent'];
  const sourceOptions = ['email', 'twitter', 'facebook', 'instagram', 'chat', 'community', 'other'];

  return (
    <div className="h-full flex">
      {/* Sidebar - Query List */}
      <div className="w-1/2 border-r border-gray-200 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-gray-200">
          <h1 className="text-2xl font-bold text-gray-900">Inbox</h1>
          <p className="text-gray-600">Manage all incoming queries</p>
        </div>

        {/* Filters */}
        <div className="p-4 border-b border-gray-200 space-y-3">
          {/* Search */}
          <div>
            <input
              type="text"
              placeholder="Search queries..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full input-field"
            />
          </div>

          {/* Filter Row 1 */}
          <div className="grid grid-cols-3 gap-2">
            <select
              value={filters.status || ''}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              className="input-field text-sm"
            >
              <option value="">All Status</option>
              {statusOptions.map(status => (
                <option key={status} value={status}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </option>
              ))}
            </select>

            <select
              value={filters.priority || ''}
              onChange={(e) => handleFilterChange('priority', e.target.value)}
              className="input-field text-sm"
            >
              <option value="">All Priority</option>
              {priorityOptions.map(priority => (
                <option key={priority} value={priority}>
                  {priority.charAt(0).toUpperCase() + priority.slice(1)}
                </option>
              ))}
            </select>

            <select
              value={filters.source || ''}
              onChange={(e) => handleFilterChange('source', e.target.value)}
              className="input-field text-sm"
            >
              <option value="">All Sources</option>
              {sourceOptions.map(source => (
                <option key={source} value={source}>
                  {source.charAt(0).toUpperCase() + source.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {/* Assigned To Filter - Only for managers/admins */}
          {(user?.role === 'admin' || user?.role === 'manager') && (
            <div>
              <select
                value={filters.assignedTo || ''}
                onChange={(e) => handleFilterChange('assignedTo', e.target.value)}
                className="input-field text-sm"
              >
                <option value="">All Agents</option>
                <option value="unassigned">Unassigned</option>
                <option value={user._id}>Assigned to Me</option>
              </select>
            </div>
          )}

          {/* Add tagging buttons to the filter section */}
          <div className="flex justify-between items-center pt-2 border-t border-gray-200">
            <span className="text-sm text-gray-600">
              {queries.length} queries shown
            </span>
            <div className="flex space-x-2">
              <button
                onClick={handleBulkAutoTag}
                disabled={bulkAutoTagMutation.isLoading || queries.length === 0}
                className="btn-primary text-sm py-1 px-3 disabled:opacity-50"
              >
                {bulkAutoTagMutation.isLoading ? 'Tagging...' : 'Auto-Tag All'}
              </button>
            </div>
          </div>
        </div>

        {/* Query List */}
        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="flex items-center justify-center h-32">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
            </div>
          ) : queries.length === 0 ? (
            <div className="flex items-center justify-center h-32 text-gray-500">
              No queries found
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {queries.map((query) => (
                <div
                  key={query._id}
                  className={`p-4 cursor-pointer hover:bg-gray-50 transition-colors ${selectedQuery?._id === query._id ? 'bg-blue-50 border-r-2 border-blue-600' : ''
                    } ${!query.metadata.read ? 'bg-orange-50' : ''}`}
                  onClick={() => setSelectedQuery(query)}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <span className="text-lg">
                        {queryService.getSourceIcon(query.source)}
                      </span>
                      <div>
                        <h3 className="font-medium text-gray-900 text-sm line-clamp-1">
                          {query.subject || query.content.substring(0, 50)}...
                        </h3>
                        <p className="text-xs text-gray-500">
                          From: {query.sender.name}
                          {query.sender.email && ` (${query.sender.email})`}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end space-y-1">
                      <span className={`text-xs px-2 py-1 rounded-full ${queryService.getPriorityColor(query.priority)}`}>
                        {query.priority}
                      </span>
                      <span className="text-xs text-gray-500">
                        {new Date(query.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <p className="text-gray-700 text-sm mb-3 line-clamp-2">
                    {query.content}
                  </p>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className={`text-xs px-2 py-1 rounded ${queryService.getStatusColor(query.status)}`}>
                        {query.status}
                      </span>
                      {query.tags.slice(0, 2).map(tag => (
                        <span key={tag} className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
                          {tag}
                        </span>
                      ))}
                      {query.tags.length > 2 && (
                        <span className="text-xs text-gray-500">
                          +{query.tags.length - 2} more
                        </span>
                      )}
                    </div>

                    {query.assignedTo && (
                      <div className="flex items-center space-x-1">
                        <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center">
                          <span className="text-white text-xs font-medium">
                            {query.assignedTo.name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pagination */}
        {pagination && pagination.pages > 1 && (
          <div className="p-4 border-t border-gray-200 flex items-center justify-between">
            <div className="text-sm text-gray-500">
              Showing {(pagination.page - 1) * pagination.limit + 1} to{' '}
              {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
              {pagination.total} results
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={pagination.page === 1}
                className="px-3 py-1 text-sm border border-gray-300 rounded disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={pagination.page === pagination.pages}
                className="px-3 py-1 text-sm border border-gray-300 rounded disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Main Content - Query Details */}
      <div className="w-1/2 flex flex-col">
        {selectedQuery ? (
          <>
            {/* Query Header */}
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h2 className="text-xl font-bold text-gray-900 mb-2">
                    {selectedQuery.subject || 'No Subject'}
                  </h2>
                  <div className="flex items-center space-x-3 mb-2">
                    <span className="text-2xl">
                      {queryService.getSourceIcon(selectedQuery.source)}
                    </span>
                    <div>
                      <p className="font-medium text-gray-900">
                        From: {selectedQuery.sender.name}
                      </p>
                      {selectedQuery.sender.email && (
                        <p className="text-gray-600 text-sm">{selectedQuery.sender.email}</p>
                      )}
                      {selectedQuery.sender.phone && (
                        <p className="text-gray-600 text-sm">{selectedQuery.sender.phone}</p>
                      )}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500">
                    {new Date(selectedQuery.createdAt).toLocaleString()}
                  </p>
                  <div className="flex items-center space-x-2 mt-2">
                    <span className={`px-2 py-1 rounded text-sm ${queryService.getPriorityColor(selectedQuery.priority)}`}>
                      {selectedQuery.priority}
                    </span>
                    <span className={`px-2 py-1 rounded text-sm ${queryService.getStatusColor(selectedQuery.status)}`}>
                      {selectedQuery.status}
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="flex flex-wrap gap-2">
                {/* Status Update */}
                <select
                  value={selectedQuery.status}
                  onChange={(e) => handleStatusChange(selectedQuery._id, e.target.value)}
                  className="input-field text-sm"
                  disabled={updateQueryMutation.isLoading}
                >
                  {statusOptions.map(status => (
                    <option key={status} value={status}>
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </option>
                  ))}
                </select>

                {/* Priority Update */}
                <select
                  value={selectedQuery.priority}
                  onChange={(e) => handlePriorityChange(selectedQuery._id, e.target.value)}
                  className="input-field text-sm"
                  disabled={updateQueryMutation.isLoading}
                >
                  {priorityOptions.map(priority => (
                    <option key={priority} value={priority}>
                      {priority.charAt(0).toUpperCase() + priority.slice(1)}
                    </option>
                  ))}
                </select>

                {/* Assign to Me */}
                {!selectedQuery.assignedTo && (
                  <button
                    onClick={() => handleAssignToMe(selectedQuery._id)}
                    disabled={updateQueryMutation.isLoading}
                    className="btn-primary text-sm py-1 px-3"
                  >
                    Assign to Me
                  </button>
                )}

                {/* Add auto-tag button to query details view */}
                <button
                  onClick={() => handleAutoTag(selectedQuery._id)}
                  disabled={autoTagMutation.isLoading}
                  className="btn-secondary text-sm py-1 px-3"
                >
                  {autoTagMutation.isLoading ? 'Tagging...' : 'Re-tag'}
                </button>

                {selectedQuery.assignedTo && (
                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                    <span>Assigned to:</span>
                    <div className="flex items-center space-x-1">
                      <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center">
                        <span className="text-white text-xs font-medium">
                          {selectedQuery.assignedTo.name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <span>{selectedQuery.assignedTo.name}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Query Content */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="prose max-w-none mb-6">
                <p className="text-gray-700 whitespace-pre-wrap">{selectedQuery.content}</p>
              </div>

              {/* Tags */}
              {selectedQuery.tags.length > 0 && (
                <div className="mb-6">
                  <h3 className="font-medium text-gray-900 mb-2">Tags</h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedQuery.tags.map(tag => (
                      <span key={tag} className="bg-blue-100 text-blue-800 text-sm px-2 py-1 rounded">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Metadata */}
              <div className="grid grid-cols-2 gap-4 text-sm mb-6">
                <div>
                  <span className="font-medium text-gray-900">Category:</span>
                  <span className="ml-2 text-gray-600 capitalize">{selectedQuery.category}</span>
                </div>
                <div>
                  <span className="font-medium text-gray-900">Word Count:</span>
                  <span className="ml-2 text-gray-600">{selectedQuery.metadata.wordCount}</span>
                </div>
                <div>
                  <span className="font-medium text-gray-900">Language:</span>
                  <span className="ml-2 text-gray-600">{selectedQuery.metadata.language}</span>
                </div>
                <div>
                  <span className="font-medium text-gray-900">Sentiment:</span>
                  <span className="ml-2 text-gray-600 capitalize">{selectedQuery.sentiment || 'neutral'}</span>
                </div>
              </div>

              {/* History */}
              <div>
                <h3 className="font-medium text-gray-900 mb-4">Activity History</h3>
                <div className="space-y-3">
                  {selectedQuery.history.map((history, index) => (
                    <div key={index} className="flex items-start space-x-3">
                      <div className="w-2 h-2 bg-blue-600 rounded-full mt-2"></div>
                      <div className="flex-1">
                        <p className="text-sm text-gray-900">{history.description}</p>
                        <p className="text-xs text-gray-500">
                          {new Date(history.timestamp).toLocaleString()}
                        </p>
                        {history.note && (
                          <p className="text-sm text-gray-700 mt-1 bg-gray-50 p-2 rounded">
                            {history.note}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-500">
            Select a query to view details
          </div>
        )}
      </div>
    </div>
  );
};

export default Inbox;