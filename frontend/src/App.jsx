import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import ProviderDashboard from './pages/ProviderDashboard';
import CreateRequest from './pages/CreateRequest';
import ReviewerDashboard from './pages/ReviewerDashboard';
import RequestDetails from './pages/RequestDetails';
import AdminDashboard from './pages/AdminDashboard';
import UserManagement from './pages/UserManagement';
import RequestAssignment from './pages/RequestAssignment';

import './App.css';

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          {/* Public Auth routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
 
          {/* Protected routes wrapped with Sidebar & Navbar Layout */}
          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              {/* Provider-only routes */}
              <Route element={<ProtectedRoute allowedRoles={['PROVIDER']} />}>
                <Route path="/provider/dashboard" element={<ProviderDashboard />} />
                <Route path="/provider/create-request" element={<CreateRequest />} />
              </Route>
 
              {/* Reviewer-only routes */}
              <Route element={<ProtectedRoute allowedRoles={['REVIEWER']} />}>
                <Route path="/reviewer/dashboard" element={<ReviewerDashboard />} />
              </Route>
 
              {/* Admin-only routes */}
              <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
                <Route path="/admin/dashboard" element={<AdminDashboard />} />
                <Route path="/admin/users" element={<UserManagement />} />
                <Route path="/admin/requests" element={<RequestAssignment />} />
              </Route>

              {/* Shared Protected routes (both roles can view request details) */}
              <Route path="/requests/:id" element={<RequestDetails />} />
            </Route>
          </Route>

          {/* Fallback redirects */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}
