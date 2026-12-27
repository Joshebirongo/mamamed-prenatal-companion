import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';

export default function AppShell() {
  return (
    <div className="min-h-screen bg-[#f6f8fb] text-slate-800">
      <Sidebar />
      <div className="min-h-screen lg:pl-[260px]">
        <Topbar />
        <main className="mx-auto w-full max-w-[1440px] px-4 pb-10 pt-6 sm:px-6 lg:px-9 lg:pt-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
