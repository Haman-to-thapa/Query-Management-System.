import React, { useState } from 'react';
import { useMutation, useQueryClient } from 'react-query';
import { queryService, type CreateQueryData } from '../services/queryService';
interface CreateQueryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CreateQueryModal: React.FC<CreateQueryModalProps> = ({ isOpen, onClose }) => {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState<CreateQueryData>({
    source: 'email',
    channel: '',
    content: '',
    subject: '',
    sender: {
      name: '',
      email: ''
    }
  });

  const createQueryMutation = useMutation(queryService.createQuery, {
    onSuccess: () => {
      queryClient.invalidateQueries(['queries']);
      handleClose();
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createQueryMutation.mutate(formData);
  };

  const handleClose = () => {
    setFormData({
      source: 'email',
      channel: '',
      content: '',
      subject: '',
      sender: {
        name: '',
        email: ''
      }
    });
    onClose();
  };

  if (!isOpen) return null;

  const sourceOptions = [
    { value: 'email', label: 'Email', icon: '📧' },
    { value: 'twitter', label: 'Twitter', icon: '🐦' },
    { value: 'facebook', label: 'Facebook', icon: '📘' },
    { value: 'instagram', label: 'Instagram', icon: '📷' },
    { value: 'chat', label: 'Chat', icon: '💬' },
    { value: 'community', label: 'Community', icon: '👥' },
    { value: 'other', label: 'Other', icon: '📄' }
  ];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900">Create New Query</h2>
          <p className="text-gray-600">Add a new customer query to the system</p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Source Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Source
            </label>
            <div className="grid grid-cols-4 gap-2">
              {sourceOptions.map((source) => (
                <button
                  key={source.value}
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, source: source.value }))}
                  className={`p-3 border rounded-lg text-center transition-colors ${formData.source === source.value
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-300 hover:border-gray-400'
                    }`}
                >
                  <div className="text-2xl mb-1">{source.icon}</div>
                  <div className="text-sm text-gray-700">{source.label}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Channel */}
          <div>
            <label htmlFor="channel" className="block text-sm font-medium text-gray-700 mb-2">
              Channel
            </label>
            <input
              type="text"
              id="channel"
              value={formData.channel}
              onChange={(e) => setFormData(prev => ({ ...prev, channel: e.target.value }))}
              className="input-field"
              placeholder="e.g., support@company.com, @company_support"
              required
            />
          </div>

          {/* Sender Information */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="senderName" className="block text-sm font-medium text-gray-700 mb-2">
                Sender Name
              </label>
              <input
                type="text"
                id="senderName"
                value={formData.sender.name}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  sender: { ...prev.sender, name: e.target.value }
                }))}
                className="input-field"
                placeholder="Customer name"
                required
              />
            </div>
            <div>
              <label htmlFor="senderEmail" className="block text-sm font-medium text-gray-700 mb-2">
                Sender Email (optional)
              </label>
              <input
                type="email"
                id="senderEmail"
                value={formData.sender.email || ''}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  sender: { ...prev.sender, email: e.target.value }
                }))}
                className="input-field"
                placeholder="customer@example.com"
              />
            </div>
          </div>

          {/* Subject */}
          <div>
            <label htmlFor="subject" className="block text-sm font-medium text-gray-700 mb-2">
              Subject (optional)
            </label>
            <input
              type="text"
              id="subject"
              value={formData.subject || ''}
              onChange={(e) => setFormData(prev => ({ ...prev, subject: e.target.value }))}
              className="input-field"
              placeholder="Brief subject line"
            />
          </div>

          {/* Content */}
          <div>
            <label htmlFor="content" className="block text-sm font-medium text-gray-700 mb-2">
              Message Content
            </label>
            <textarea
              id="content"
              value={formData.content}
              onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
              className="input-field resize-none"
              rows={6}
              placeholder="Enter the customer's message here..."
              required
            />
          </div>

          {/* Form Actions */}
          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={handleClose}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createQueryMutation.isLoading}
              className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {createQueryMutation.isLoading ? 'Creating...' : 'Create Query'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateQueryModal;