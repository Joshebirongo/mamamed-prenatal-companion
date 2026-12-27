import { ArrowUpRight, Users, CalendarCheck, HeartPulse, MessageCircle } from 'lucide-react';

const icons = [Users, CalendarCheck, HeartPulse, MessageCircle];
const tones = {
  teal: 'bg-teal-50 text-teal-700',
  blue: 'bg-blue-50 text-blue-700',
  amber: 'bg-amber-50 text-amber-700',
  violet: 'bg-violet-50 text-violet-700',
};

export default function StatCard({ item, index }) {
  const Icon = icons[index % icons.length];
  return (
    <article className="surface-card p-5">
      <div className="flex items-start justify-between">
        <div className={`grid h-10 w-10 place-items-center rounded-xl ${tones[item.tone]}`}><Icon size={19} /></div>
        <ArrowUpRight size={17} className="text-slate-300" />
      </div>
      <p className="mt-5 text-sm font-medium text-slate-500">{item.label}</p>
      <div className="mt-1 flex items-end justify-between gap-2"><p className="text-[28px] font-bold tracking-tight text-slate-900">{item.value}</p><span className="pb-1 text-[11px] font-semibold text-slate-400">{item.change}</span></div>
    </article>
  );
}
