import React, { useState } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';
import CreateQueryModal from './CreateQueryModel';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const handleCreateQuery = () => {
    setIsCreateModalOpen(true);
  };

  return (
    <>
      <div className="flex h-screen bg-gray-50">
        {/* Sidebar - Fixed width with proper scrolling */}
        <div className="w-64 flex-shrink-0 bg-white shadow-sm border-r border-gray-200 overflow-y-auto">
          <Sidebar onCreateQuery={handleCreateQuery} />
        </div>

        {/* Main content - Flexible width with proper scrolling */}
        <div className="flex-1 flex flex-col min-w-0"> {/* min-w-0 prevents flex overflow */}
          {/* Header - Fixed height */}
          <div className="flex-shrink-0">
            <Header />
          </div>

          {/* Main content - Scrollable */}
          <main className="flex-1 overflow-auto p-6 bg-gray-50">
            <div className="mx-auto"> {/* Container for consistent max width */}
              {children}
            </div>
          </main>
        </div>
      </div>

      {/* Create Query Modal */}
      <CreateQueryModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />
    </>
  );
};

export default Layout;