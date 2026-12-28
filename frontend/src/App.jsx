import { Navigate, Route, Routes } from 'react-router-dom';
import AppShell from './components/layout/AppShell.jsx';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import ChangePasswordPage from './pages/ChangePasswordPage.jsx';
import MothersPage from './pages/MothersPage.jsx';
import MotherFormPage from './pages/MotherFormPage.jsx';
import MotherDetailPage from './pages/MotherDetailPage.jsx';
import EditMotherPage from './pages/EditMotherPage.jsx';
import VisitsPage from './pages/VisitsPage.jsx';
import FollowUpsPage from './pages/FollowUpsPage.jsx';
import RemindersPage from './pages/RemindersPage.jsx';
import AdminPage from './pages/AdminPage.jsx';
import StaffPage from './pages/StaffPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/change-password" element={<ChangePasswordPage />} />

      <Route element={<ProtectedRoute roles={['HEALTH_WORKER', 'CLINIC_MANAGER']} />}>
        <Route element={<AppShell />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/mothers" element={<MothersPage />} />
          <Route path="/mothers/:id" element={<MotherDetailPage />} />
          <Route
            path="/mothers/:id/edit"
            element={<ProtectedRoute roles={['HEALTH_WORKER']} />}
          >
            <Route index element={<EditMotherPage />} />
          </Route>
          <Route path="/visits" element={<VisitsPage />} />
          <Route path="/follow-ups" element={<FollowUpsPage />} />
          <Route path="/reminders" element={<RemindersPage />} />
          <Route
            path="/staff"
            element={<ProtectedRoute roles={['CLINIC_MANAGER']} />}
          >
            <Route index element={<StaffPage />} />
          </Route>
          <Route
            path="/mothers/new"
            element={<ProtectedRoute roles={['HEALTH_WORKER']} />}
          >
            <Route index element={<MotherFormPage />} />
          </Route>
        </Route>
      </Route>

      <Route element={<ProtectedRoute roles={['SYSTEM_ADMIN']} />}>
        <Route element={<AppShell />}>
          <Route path="/admin" element={<AdminPage />} />
        </Route>
      </Route>

      <Route path="/admin-access" element={<Navigate to="/admin" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
