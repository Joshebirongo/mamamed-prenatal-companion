import { ArrowUpRight, MoreHorizontal } from 'lucide-react';

const statusStyles = {
  Arrived: 'bg-emerald-50 text-emerald-700',
  Confirmed: 'bg-blue-50 text-blue-700',
  Pending: 'bg-amber-50 text-amber-700',
};

export default function UpcomingVisits({ visits }) {
  return (
    <section className="surface-card overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5 sm:px-6">
        <div><h2 className="font-semibold text-slate-900">Upcoming visits</h2><p className="mt-1 text-xs text-slate-400">Your clinic schedule for today</p></div>
        <button className="flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900">View calendar <ArrowUpRight size={14} /></button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[620px] text-left">
          <thead className="bg-slate-50/80 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400"><tr><th className="px-6 py-3">Mother</th><th className="px-4 py-3">Visit type</th><th className="px-4 py-3">Time</th><th className="px-4 py-3">Status</th><th className="px-5 py-3" /></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {visits.map((visit) => <tr key={visit.id} className="hover:bg-slate-50/70">
              <td className="px-6 py-4"><div className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-full bg-[#e8f3f1] text-[11px] font-bold text-teal-800">{visit.initials}</span><span><span className="block text-sm font-semibold text-slate-800">{visit.name}</span><span className="mt-0.5 block text-[11px] text-slate-400">{visit.id}</span></span></div></td>
              <td className="px-4 py-4 text-xs text-slate-500">{visit.type}</td><td className="px-4 py-4 text-xs font-semibold text-slate-700">{visit.time}</td>
              <td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${statusStyles[visit.status]}`}>{visit.status}</span></td>
              <td className="px-5 py-4 text-right"><button className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100" aria-label={`More options for ${visit.name}`}><MoreHorizontal size={17} /></button></td>
            </tr>)}
          </tbody>
        </table>
      </div>
    </section>
  );
}
