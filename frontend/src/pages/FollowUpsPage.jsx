import { useEffect, useState } from 'react';
import { PhoneCall, ClipboardCheck, AlertTriangle, CalendarClock } from 'lucide-react';
import api, { getErrorMessage } from '../services/api.js';
import { usePreferences } from '../context/PreferencesContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const outcomes = ['CONTACTED', 'NO_ANSWER', 'WRONG_NUMBER', 'RESCHEDULED', 'REFERRED', 'DECLINED', 'RESOLVED'];
const levels = ['PHONE_CALL', 'SMS', 'WHATSAPP', 'IN_PERSON'];

export default function FollowUpsPage() {
  const { t, language } = usePreferences();
  const { user } = useAuth();
  const [cases, setCases] = useState([]);
  const [toConfirm, setToConfirm] = useState([]);
  const [notReached, setNotReached] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [active, setActive] = useState(null);
  const [outcome, setOutcome] = useState('CONTACTED');
  const [level, setLevel] = useState('PHONE_CALL');
  const [note, setNote] = useState('');
  const [newDate, setNewDate] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true); setError('');
    try {
      const requests = [api.get('/visits/follow-ups'), api.get('/visits/status-to-confirm')];
      if (user?.role === 'CLINIC_MANAGER') requests.push(api.get('/visits/follow-ups/not-reached'));
      const responses = await Promise.all(requests);
      setCases(responses[0].data.data || []);
      setToConfirm(responses[1].data.data || []);
      setNotReached(responses[2]?.data.data || []);
    } catch (e) { setError(getErrorMessage(e)); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [user?.role]);

  const date = (value) => value ? new Intl.DateTimeFormat(language === 'fr' ? 'fr-FR' : 'en-US', { dateStyle: 'medium' }).format(new Date(`${value}T00:00:00`)) : '—';
  const daysElapsed = (value) => value ? Math.max(0, Math.floor((Date.now() - new Date(`${value}T00:00:00Z`).getTime()) / 86400000)) : 0;
  const outcomeLabel = (value) => ({ CONTACTED: t('contacted'), NO_ANSWER: t('noAnswer'), WRONG_NUMBER: 'Wrong number', RESCHEDULED: t('rescheduled'), REFERRED: t('referred'), DECLINED: t('declined'), RESOLVED: t('resolved') }[value] || value);
  const levelLabel = (value) => ({ PHONE_CALL: t('phoneCall'), SMS: t('sms'), WHATSAPP: t('whatsapp'), IN_PERSON: t('inPerson') }[value] || value);
  const caseStatus = (value) => ({ OPEN: t('open'), IN_PROGRESS: t('inProgress'), RESOLVED: t('resolved'), NOT_REACHED: 'Not reached', CLOSED: t('closed') }[value] || value);

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError('');
    try {
      await api.post(`/visits/follow-ups/${active.id}/attempts`, {
        outcome, level, note, ...(outcome === 'RESCHEDULED' ? { new_date: newDate } : {}),
      });
      setActive(null); setNote(''); setNewDate(''); await load();
    } catch (e2) { setError(getErrorMessage(e2)); }
    finally { setBusy(false); }
  };

  return <div className="page-stack">
    <div className="page-heading"><div><p className="eyebrow">{t('workspace')}</p><h1>{t('followUpTitle')}</h1><p className="muted">{t('followUpSubtitle')}</p></div><span className="count-pill">{cases.length}</span></div>
    {error && <div className="alert-error">{error}</div>}
    <section>
      <div className="flex items-center gap-2"><CalendarClock size={18}/><h2>Status to confirm</h2><span className="count-pill">{toConfirm.length}</span></div>
      <p className="muted">Visits past their scheduled date that have not yet been marked attended or absent. They are not counted as missed visits.</p>
      <div className="followup-grid">{loading ? <div className="panel empty-cell">{t('loading')}</div> : toConfirm.map(v => <article className="panel followup-card" key={v.id}><span className="status-chip status-warn">Status to confirm</span><h3>{v.mother?.full_name}</h3><p className="muted">{v.mother?.phone}</p><div className="followup-meta"><span>{date(v.scheduled_date)}</span><span>{v.visit_type}</span></div></article>)}
      {!loading && !toConfirm.length && <div className="panel empty-state"><ClipboardCheck size={24}/><p>No visits need confirmation.</p></div>}</div>
    </section>

    <section>
      <div className="flex items-center gap-2"><PhoneCall size={18}/><h2>{t('followUpTitle')}</h2></div>
      <div className="followup-grid">{loading ? <div className="panel empty-cell">{t('loading')}</div> : cases.map(item => <article className="panel followup-card" key={item.id}>
        <div className="flex-between"><span className="status-chip status-warn">{caseStatus(item.status)}</span><span className="muted text-xs">#{item.id}</span></div>
        <h2>{item.visit?.mother?.full_name || t('mother')}</h2><p className="muted">{item.visit?.mother?.phone}</p>
        <div className="followup-meta"><span>◷ {date(item.visit?.scheduled_date)}</span><span>{daysElapsed(item.visit?.scheduled_date)} days elapsed</span><span>{item.attempts_count || 0} {t('attempts')}</span></div>
        {item.attempts?.length > 0 && <div className="attempt-history"><strong>{t('latestAttempt')}</strong><span>{outcomeLabel(item.attempts[item.attempts.length - 1].outcome)} · {levelLabel(item.attempts[item.attempts.length - 1].level)}</span></div>}
        {user?.role === 'HEALTH_WORKER' && <button className="button-primary w-full mt-4" onClick={() => { setActive(item); setOutcome('CONTACTED'); }}><PhoneCall size={16}/>{t('recordAttempt')}</button>}
      </article>)}
      {!loading && !cases.length && <div className="panel empty-state"><ClipboardCheck size={30}/><p>{t('noActiveFollowUps')}</p></div>}</div>
    </section>

    {user?.role === 'CLINIC_MANAGER' && <section>
      <div className="flex items-center gap-2"><AlertTriangle size={18}/><h2>Not reached — manager review</h2><span className="count-pill">{notReached.length}</span></div>
      <div className="followup-grid">{notReached.map(item => <article className="panel followup-card" key={item.id}><span className="status-chip status-muted">Not reached</span><h3>{item.visit?.mother?.full_name}</h3><p className="muted">{item.visit?.mother?.phone}</p><div className="followup-meta"><span>{date(item.visit?.scheduled_date)}</span><span>{item.attempts_count} attempts</span></div></article>)}
      {!loading && !notReached.length && <div className="panel empty-state"><p>No not-reached cases.</p></div>}</div>
    </section>}

    {active && <div className="modal-backdrop"><form className="panel modal-card form-stack" onSubmit={submit}>
      <h2>{t('recordAttempt')}</h2><p className="muted">{active.visit?.mother?.full_name}</p>
      <label>{t('outcome')}<select value={outcome} onChange={e => setOutcome(e.target.value)}>{outcomes.map(value => <option key={value} value={value}>{outcomeLabel(value)}</option>)}</select></label>
      {outcome === 'RESCHEDULED' && <label>New appointment date<input type="date" required min={new Date(Date.now() + 86400000).toISOString().slice(0, 10)} value={newDate} onChange={e => setNewDate(e.target.value)}/></label>}
      <label>{t('contactMethod')}<select value={level} onChange={e => setLevel(e.target.value)}>{levels.map(value => <option key={value} value={value}>{levelLabel(value)}</option>)}</select></label>
      <label>{t('note')}<textarea rows="3" maxLength="2000" value={note} onChange={e => setNote(e.target.value)}/><small className="helper-text">Record the contact outcome only. Do not include medical or other sensitive health details.</small></label>
      <div className="form-actions"><button type="button" className="button-secondary" onClick={() => setActive(null)}>{t('cancel')}</button><button className="button-primary" disabled={busy}>{busy ? t('loading') : t('save')}</button></div>
    </form></div>}
  </div>;
}
