import { Navigate, Route, Routes } from 'react-router-dom';
import AppShell from './components/layout/AppShell.jsx';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import LoginPage from './pages/LoginPage.jsx';
import ChangePasswordPage from './pages/ChangePasswordPage.jsx';
import AdminNoticePage from './pages/AdminNoticePage.jsx';
function FoundationPage(){return <section className="page-stack"><h1>MamaMed workspace</h1><p className="muted">Clinic features are being delivered in their dedicated issues.</p></section>;}
export default function App(){return <Routes><Route path="/login" element={<LoginPage/>}/><Route path="/change-password" element={<ChangePasswordPage/>}/><Route element={<ProtectedRoute roles={['HEALTH_WORKER','CLINIC_MANAGER']}/>}><Route element={<AppShell/>}><Route path="/" element={<Navigate to="/dashboard" replace/>}/><Route path="/dashboard" element={<FoundationPage/>}/></Route></Route><Route element={<ProtectedRoute/>}><Route path="/admin-access" element={<AdminNoticePage/>}/></Route><Route path="*" element={<Navigate to="/" replace/>}/></Routes>;}
