import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { AuthProvider } from './context/AuthContext';
import { DashboardProvider } from './context/DashboardContext';
import ProtectedRoute from './components/Layout/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import IncidentReportPage from './pages/IncidentReportPage';
import ReportsPage from './pages/ReportsPage';
import IncidentDetailPage from './pages/IncidentDetailPage';
import RecipientRegistryPage from './pages/RecipientRegistryPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={
            <ProtectedRoute>
              <DashboardProvider>
                <DashboardPage />
              </DashboardProvider>
            </ProtectedRoute>
          } />
          <Route path="/report" element={
            <ProtectedRoute roles={['admin', 'security_commander', 'community_reporter']}>
              <DashboardProvider>
                <IncidentReportPage />
              </DashboardProvider>
            </ProtectedRoute>
          } />
          <Route path="/reports" element={
            <ProtectedRoute roles={['admin', 'security_commander']}>
              <DashboardProvider>
                <ReportsPage />
              </DashboardProvider>
            </ProtectedRoute>
          } />
          <Route path="/incident-detail" element={
            <ProtectedRoute>
              <DashboardProvider>
                <IncidentDetailPage />
              </DashboardProvider>
            </ProtectedRoute>
          } />
          <Route path="/recipients" element={
            <ProtectedRoute roles={['admin', 'security_commander']}>
              <DashboardProvider>
                <RecipientRegistryPage />
              </DashboardProvider>
            </ProtectedRoute>
          } />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      <ToastContainer
        position="top-right"
        autoClose={5000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        theme="dark"
        toastStyle={{ background: '#1e293b', color: '#e2e8f0', border: '1px solid #334155' }}
      />
    </AuthProvider>
  );
}
