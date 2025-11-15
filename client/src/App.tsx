import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from 'react-query';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Dashboard from './page/Dashboard';
import Inbox from './page/inbox';
import Login from './page/Login';
import Layout from './compoents/Layout';
import ProtectedRoute from './compoents/ProtectedRoute';
import TagManagement from './page/TagManagement';
import PriorityManagement from './page/PriorityManagement';
import AnalyticsDashboard from './page/AnalyticsDashboard';
import TeamsManagement from './page/TeamsManagement';

const queryClient = new QueryClient();

const AppRoutes: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={!isAuthenticated ? <Login /> : <Navigate to="/" replace />}
      />
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <Layout>
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/inbox" element={<Inbox />} />
                <Route path="/teams" element={<TeamsManagement />} />
                <Route path="/settings" element={<div>Settings Page - Coming Soon</div>} />
                <Route path="/tags" element={<TagManagement />} />
                <Route path="/priority" element={<PriorityManagement />} />
                <Route path="/analytics" element={<AnalyticsDashboard />} />
              </Routes>
            </Layout>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
};

const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Router>
          <div className="App">
            <AppRoutes />
          </div>
        </Router>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;