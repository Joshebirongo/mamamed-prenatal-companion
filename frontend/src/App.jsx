import { Navigate, Route, Routes } from 'react-router-dom';
import AppShell from './components/layout/AppShell.jsx';
import DashboardPage from './pages/DashboardPage.jsx';

function ComingSoon({ title }) {
  return (
    <div className="surface-card flex min-h-64 flex-col items-center justify-center p-10 text-center">
      <span className="mb-3 rounded-2xl bg-teal-50 p-3 text-teal-700">MamaMed</span>
      <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
      <p className="mt-2 max-w-md text-sm text-slate-500">
        This workspace is being prepared. It will be connected to the MamaMed API as we build the frontend modules.
      </p>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/mothers" element={<ComingSoon title="Mother records" />} />
        <Route path="/visits" element={<ComingSoon title="Visit calendar" />} />
        <Route path="/follow-ups" element={<ComingSoon title="Missed-visit follow-ups" />} />
        <Route path="/reminders" element={<ComingSoon title="Reminder activity" />} />
        <Route path="/team" element={<ComingSoon title="Clinic team" />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  );
}
