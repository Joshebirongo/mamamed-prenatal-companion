import { useEffect, useState } from 'react';
import { BellRing, ShieldCheck, AlertCircle, RefreshCw } from 'lucide-react';
import api, { getErrorMessage } from '../services/api.js';
import { usePreferences } from '../context/PreferencesContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function RemindersPage() {
  const { t, language } = usePreferences();
  const { user } = useAuth();
  const [result, setResult] = useState(null);
  const [logs, setLogs] = useState([]);
  const [filters, setFilters] = useState({ status: '', from: '', to: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async (nextFilters = filters) => {
    setError('');
    try {
      const params = new URLSearchParams({ limit: '100' });
      Object.entries(nextFilters).forEach(([key, value]) => { if (value) params.set(key, value); });
      setLogs((await api.get(`/visits/reminders?${params.toString()}`)).data.data || []);
    }
    catch (e) { setError(getErrorMessage(e)); }
  };
  useEffect(() => { load(); }, []);

  const process = async () => {
    setBusy(true); setError(''); setResult(null);
    try {
      const response = await api.post('/visits/reminders/process');
      setResult(response.data.data || {});
      await load();
    } catch (e) { setError(getErrorMessage(e)); }
    finally { setBusy(false); }
  };

  const date = (value) => value ? new Intl.DateTimeFormat(language === 'fr' ? 'fr-FR' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : '—';
  const statusLabel = (value) => ({ scheduled: t('scheduled'), sent: t('simulatedSent'), failed: t('failed'), cancelled: t('cancelled') }[value] || value);

  return <div className="page-stack">
    <div className="page-heading"><div><p className="eyebrow">{t('workspace')}</p><h1>{t('reminderTitle')}</h1><p className="muted">{t('reminderDescription')}</p></div><button className="button-secondary" onClick={load}><RefreshCw size={16}/> Refresh</button></div>
    {error && <div className="alert-error">{error}</div>}
    {user?.role === 'HEALTH_WORKER' && <section className="panel reminder-panel">
      <div className="reminder-icon"><BellRing size={26}/></div><h2>{t('processReminders')}</h2><p className="muted">{t('reminderDescription')}</p>
      <button className="button-primary mt-5" onClick={process} disabled={busy}>{busy ? t('loading') : t('processReminders')}</button>
      {result && <div className="result-box mt-5"><div className="flex items-center gap-2"><ShieldCheck size={18}/><strong>{t('simulated')}</strong></div><div className="result-stats"><span><strong>{result.processed ?? 0}</strong>{t('processed')}</span><span><strong>{result.results?.filter(item => item.status === 'cancelled').length ?? 0}</strong>{t('cancelled')}</span></div><p className="helper-text">{t('noProviderContacted')}</p></div>}
      <div className="alert-info mt-5"><AlertCircle size={17}/><span>Delivery is simulated. No SMS or WhatsApp provider is contacted by this MVP.</span></div>
    </section>}
    <section className="panel" style={{ padding: 18 }}>
      <div className="flex-between"><h2>{t('reminderLog')}</h2><span className="count-pill">{logs.length}</span></div>
      <form onSubmit={e => { e.preventDefault(); load(); }} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', margin: '14px 0' }}>
        <label>Status<select value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value })}><option value="">All</option><option value="scheduled">{t('scheduled')}</option><option value="sent">{t('simulatedSent')}</option><option value="failed">{t('failed')}</option><option value="cancelled">{t('cancelled')}</option></select></label>
        <label >{t('from')}<input type="date" value={filters.from} onChange={e => setFilters({ ...filters, from: e.target.value })}/></label>
        <label >{t('to')}<input type="date" value={filters.to} onChange={e => setFilters({ ...filters, to: e.target.value })}/></label>
        <button className="button-primary" type="submit" >{t('applyFilters')}</button>
        <button className="button-secondary" type="button" onClick={() => { const empty = { status: '', from: '', to: '' }; setFilters(empty); load(empty); }} >{t('clearFilters')}</button>
      </form>
      <div className="table-wrap"><table><thead><tr><th>Mother</th><th>Visit</th><th>Reminder</th><th>Scheduled at</th><th>Status</th><th>{t('attemptsLabel')}</th></tr></thead><tbody>
        {logs.map(log => <tr key={log.id}><td>{log.visit?.mother?.full_name || '—'}</td><td>{log.visit?.visit_type} · {log.visit?.scheduled_date}</td><td>D-{log.offset_days}</td><td>{date(log.scheduled_at)}</td><td>{statusLabel(log.status)}</td><td>{log.attempts}</td></tr>)}
        {!logs.length && <tr><td colSpan="6" className="empty-cell">{t('noRecords')}</td></tr>}
      </tbody></table></div>
    </section>
  </div>;
}
