import { Bell, ChevronDown, Menu, Search } from 'lucide-react';

export default function Topbar() {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/90 backdrop-blur-xl">
      <div className="flex h-[76px] items-center justify-between px-4 sm:px-6 lg:px-9">
        <div className="flex items-center gap-3">
          <button className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 lg:hidden" aria-label="Open navigation"><Menu size={21} /></button>
          <div><p className="text-xs font-medium text-slate-400">Clinic workspace / <span className="text-slate-600">Overview</span></p><p className="mt-0.5 text-sm font-semibold text-slate-800">Good morning, Health team</p></div>
        </div>
        <div className="flex items-center gap-2 sm:gap-4">
          <button className="hidden h-10 w-52 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 text-left text-xs text-slate-400 md:flex"><Search size={15} /> Search records...</button>
          <button className="relative rounded-xl p-2.5 text-slate-500 hover:bg-slate-100" aria-label="Notifications"><Bell size={19} /><span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" /></button>
          <div className="hidden h-8 w-px bg-slate-200 sm:block" />
          <button className="flex items-center gap-2 rounded-xl p-1.5 hover:bg-slate-50"><span className="grid h-9 w-9 place-items-center rounded-full bg-[#e2f2ef] text-xs font-bold text-teal-800">JM</span><span className="hidden text-left sm:block"><span className="block text-xs font-semibold text-slate-800">Clinic Manager</span><span className="block text-[11px] text-slate-400">Goma Medical Clinic</span></span><ChevronDown size={15} className="hidden text-slate-400 sm:block" /></button>
        </div>
      </div>
    </header>
  );
}
