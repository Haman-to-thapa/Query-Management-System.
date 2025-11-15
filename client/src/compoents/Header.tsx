import React from 'react';
import { useAuth } from '../contexts/AuthContext';

const Header: React.FC = () => {
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
  };

  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"> {/* Consistent padding */}
        <div className="flex items-center justify-between h-16"> {/* Fixed height */}
          <div className="flex-1 min-w-0"> {/* Allows truncation */}
            <h1 className="text-2xl font-bold text-gray-900 truncate">Query Management System</h1>
            <p className="text-gray-600 text-sm truncate">Unified inbox for all audience channels</p>
          </div>

          <div className="flex items-center space-x-4 ml-4">
            <div className="text-right min-w-0 hidden sm:block"> {/* Hide on small screens */}
              <p className="font-medium text-gray-900 truncate">{user?.name}</p>
              <p className="text-sm text-gray-600 capitalize truncate">{user?.role}</p>
            </div>
            <div className="relative group">
              <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center cursor-pointer flex-shrink-0">
                <span className="text-white font-medium text-sm">
                  {user?.name?.charAt(0).toUpperCase()}
                </span>
              </div>

              {/* Dropdown Menu */}
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-10">
                <div className="p-3 border-b border-gray-100">
                  <p className="font-medium text-gray-900 text-sm truncate">{user?.name}</p>
                  <p className="text-xs text-gray-600 truncate">{user?.email}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-b-lg"
                >
                  Sign out
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;