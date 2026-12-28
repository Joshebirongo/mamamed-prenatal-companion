import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Navigate, useLocation } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { PreferencesProvider } from './context/PreferencesContext.jsx';
import './index.css';

function RootRouter() {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();

  // Keep the administrator on the password-change screen when required.
  // Otherwise, send system administrators directly to the admin dashboard.
  if (
    isAuthenticated &&
    user?.role === 'SYSTEM_ADMIN' &&
    !['/admin', '/change-password'].includes(location.pathname)
  ) {
    return <Navigate to="/admin" replace />;
  }

  return <App />;
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <PreferencesProvider>
      <AuthProvider>
        <BrowserRouter>
          <RootRouter />
        </BrowserRouter>
      </AuthProvider>
    </PreferencesProvider>
  </React.StrictMode>
);
