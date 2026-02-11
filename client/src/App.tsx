import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { LoginForm, RegisterForm, ProtectedRoute } from './components/auth';
import { Layout } from './components/layout';
import { Dashboard } from './components/dashboard';
import { RiskEditor } from './components/risks';
import { WorkbookView } from './components/workbook';

const App: React.FC = () => {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={<LoginForm />} />
      <Route path="/register" element={<RegisterForm />} />

      {/* Protected routes with layout */}
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/risks/new" element={<RiskEditor />} />
        <Route path="/risks/:id" element={<RiskEditor />} />
        <Route path="/workbook" element={<WorkbookView />} />
      </Route>

      {/* Default redirect */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

export default App;
