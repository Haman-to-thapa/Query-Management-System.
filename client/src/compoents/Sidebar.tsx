import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

interface SidebarProps {
  onCreateQuery?: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ onCreateQuery }) => {
  const { user } = useAuth();
  const [isCreating, setIsCreating] = useState(false);

  // Update navigation array:
  // Update navigation array:
  const navigation = [
    { name: 'Dashboard', href: '/', icon: '📊' },
    { name: 'Inbox', href: '/inbox', icon: '📥' },
    { name: 'Tag Management', href: '/tags', icon: '🏷️' },
    { name: 'Priority & Escalation', href: '/priority', icon: '🔥' },
    { name: 'Analytics', href: '/analytics', icon: '📈' },
    { name: 'Teams', href: '/teams', icon: '👥' },
    { name: 'Settings', href: '/settings', icon: '⚙️' },
  ];

  const handleCreateQuery = () => {
    if (onCreateQuery) {
      onCreateQuery();
    }
  };

  return (
    <div className="w-64 bg-white shadow-sm border-r border-gray-200 flex flex-col">
      <div className="p-6">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold">Q</span>
          </div>
          <span className="text-xl font-bold text-gray-900">QuerySys</span>
        </div>
      </div>

      {/* Create Query Button */}
      <div className="px-4 mb-6">
        <button
          onClick={handleCreateQuery}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center space-x-2"
        >
          <span>+</span>
          <span>New Query</span>
        </button>
      </div>

      <nav className="mt-2 px-4 flex-1">
        <ul className="space-y-2">
          {navigation.map((item) => (
            <li key={item.name}>
              <NavLink
                to={item.href}
                className={({ isActive }) =>
                  `flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors duration-200 ${isActive
                    ? 'bg-blue-50 text-blue-700 border-r-2 border-blue-700'
                    : 'text-gray-700 hover:bg-gray-100'
                  }`
                }
              >
                <span className="text-lg">{item.icon}</span>
                <span className="font-medium">{item.name}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Quick Stats */}
      <div className="mt-8 px-4">
        <div className="bg-blue-50 rounded-lg p-4">
          <h3 className="font-medium text-blue-900 mb-2">Quick Stats</h3>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-blue-700">Your Open</span>
              <span className="font-medium text-blue-900">
                {user?.role === 'agent' ? '5' : '24'}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-blue-700">Urgent</span>
              <span className="font-medium text-blue-900">3</span>
            </div>
          </div>
        </div>
      </div>

      {/* User Info */}
      <div className="p-4 border-t border-gray-200">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
            <span className="text-white text-sm font-medium">
              {user?.name?.charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">
              {user?.name}
            </p>
            <p className="text-xs text-gray-500 capitalize">
              {user?.role}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;