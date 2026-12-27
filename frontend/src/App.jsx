import { Route, Routes } from 'react-router-dom';
import AppShell from './components/layout/AppShell.jsx';
function FoundationPage(){return <section className="page-stack"><h1>MamaMed workspace</h1><p className="muted">Frontend foundation is ready. Feature pages are delivered in their dedicated branches.</p></section>;}
export default function App(){return <Routes><Route element={<AppShell/>}><Route path="*" element={<FoundationPage/>}/></Route></Routes>;}
