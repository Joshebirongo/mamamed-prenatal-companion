import { ArrowUpRight, CalendarDays, Clock3, Plus, Sparkles } from 'lucide-react';
import StatCard from '../components/common/StatCard.jsx';
import UpcomingVisits from '../components/tables/UpcomingVisits.jsx';
import { dashboardStats, upcomingVisits } from '../data/dashboard.js';

export default function DashboardPage() {
  return (
    <div className="space-y-7">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><div className="mb-2 inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.13em] text-teal-700"><Sparkles size={12} /> {new Intl.DateTimeFormat('en', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())}</div><h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[30px]">Your clinic at a glance</h1><p className="mt-1.5 text-sm text-slate-500">A clearer view of care, visits and follow-ups.</p></div>
        <button className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white shadow-lg shadow-teal-900/10 transition hover:bg-teal-800"><Plus size={17} /> Register a mother</button>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {dashboardStats.map((item, index) => <StatCard key={item.label} item={item} index={index} />)}
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <div className="surface-card overflow-hidden bg-gradient-to-br from-[#0d625d] to-[#124c58] p-6 text-white sm:p-7">
          <div className="flex items-start justify-between"><div><span className="rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-teal-50">Care overview</span><h2 className="mt-4 max-w-sm text-xl font-semibold leading-7 sm:text-2xl">Every visit is a chance to make a difference.</h2><p className="mt-2 max-w-md text-sm leading-6 text-teal-50/75">Keep track of the mothers who need attention and help every family stay connected to care.</p></div><div className="hidden rounded-2xl bg-white/10 p-3 sm:block"><HeartMark /></div></div>
          <div className="mt-7 flex flex-wrap items-center gap-5"><div><p className="text-3xl font-bold">86%</p><p className="mt-1 text-[11px] text-teal-50/70">Visit attendance this month</p></div><div className="h-10 w-px bg-white/20" /><div><p className="text-3xl font-bold">34</p><p className="mt-1 text-[11px] text-teal-50/70">Mothers due this week</p></div><button className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-white/90 hover:text-white">View insights <ArrowUpRight size={14} /></button></div>
          <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/15"><div className="h-full w-[86%] rounded-full bg-[#9de2d2]" /></div>
        </div>

        <div className="surface-card p-6">
          <div className="flex items-center justify-between"><div><h2 className="font-semibold text-slate-900">Today’s focus</h2><p className="mt-1 text-xs text-slate-400">A few things to keep in view</p></div><span className="rounded-xl bg-amber-50 p-2.5 text-amber-700"><Clock3 size={18} /></span></div>
          <div className="mt-5 space-y-4">
            <div className="flex gap-3"><span className="mt-0.5 h-2 w-2 rounded-full bg-amber-400" /><div className="flex-1"><p className="text-sm font-semibold text-slate-800">3 missed visits need follow-up</p><p className="mt-1 text-xs leading-5 text-slate-400">Review the follow-up list and record contact attempts.</p></div><ArrowUpRight size={15} className="text-slate-300" /></div>
            <div className="flex gap-3"><span className="mt-0.5 h-2 w-2 rounded-full bg-teal-500" /><div className="flex-1"><p className="text-sm font-semibold text-slate-800">18 visits scheduled today</p><p className="mt-1 text-xs leading-5 text-slate-400">6 visits have already been completed.</p></div><ArrowUpRight size={15} className="text-slate-300" /></div>
            <div className="flex gap-3"><span className="mt-0.5 h-2 w-2 rounded-full bg-blue-500" /><div className="flex-1"><p className="text-sm font-semibold text-slate-800">Reminder check-in</p><p className="mt-1 text-xs leading-5 text-slate-400">Review the latest reminder processing activity.</p></div><ArrowUpRight size={15} className="text-slate-300" /></div>
          </div>
        </div>
      </section>

      <UpcomingVisits visits={upcomingVisits} />
      <p className="text-center text-[11px] text-slate-400">MamaMed helps clinics keep maternal and newborn care connected.</p>
    </div>
  );
}

function HeartMark() {
  return <div className="grid h-12 w-12 place-items-center rounded-xl border border-white/15 text-2xl">♡</div>;
}
