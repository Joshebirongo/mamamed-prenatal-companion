import { Activity, CalendarDays, HeartHandshake, LayoutDashboard, MessageCircle, Settings2, Users, Baby } from 'lucide-react';
import { NavLink } from 'react-router-dom';

const primaryLinks = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/mothers', label: 'Mother records', icon: Users },
  { to: '/visits', label: 'Visit calendar', icon: CalendarDays },
  { to: '/follow-ups', label: 'Follow-ups', icon: HeartHandshake },
  { to: '/reminders', label: 'Reminders', icon: MessageCircle },
];

export default function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[260px] flex-col border-r border-slate-200/80 bg-white px-5 py-6 lg:flex">
      <div className="flex items-center gap-3 px-2">
        <div className="grid h-11 w-11 place-items-center rounded-2xl bg-teal-700 text-white shadow-lg shadow-teal-900/15">
          <Baby size={23} strokeWidth={2.2} />
        </div>
        <div>
          <div className="text-[21px] font-bold tracking-tight text-slate-900">MamaMed<span className="text-teal-600">.</span></div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">Maternal care</div>
        </div>
      </div>

      <div className="mt-11 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Workspace</div>
      <nav className="mt-3 space-y-1">
        {primaryLinks.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}>
            <Icon size={18} strokeWidth={1.9} />
            <span>{label}</span>
            {label === 'Follow-ups' && <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">3</span>}
          </NavLink>
        ))}
      </nav>

      <div className="mt-9 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Clinic</div>
      <nav className="mt-3 space-y-1">
        <NavLink to="/team" className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}>
          <Settings2 size={18} strokeWidth={1.9} /><span>Team & access</span>
        </NavLink>
      </nav>

      <div className="mt-auto rounded-2xl bg-[#f0f8f7] p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-teal-900"><Activity size={16} /> Care that connects</div>
        <p className="mt-2 text-xs leading-5 text-teal-800/75">Keeping mothers, health workers and clinics in touch at every step.</p>
      </div>
      <div className="mt-5 flex items-center gap-3 border-t border-slate-100 px-2 pt-5">
        <div className="grid h-9 w-9 place-items-center rounded-full bg-teal-100 text-xs font-bold text-teal-800">GM</div>
        <div className="min-w-0"><div className="truncate text-sm font-semibold text-slate-800">Goma Medical Clinic</div><div className="text-xs text-slate-400">Clinic workspace</div></div>
      </div>
    </aside>
  );
}
