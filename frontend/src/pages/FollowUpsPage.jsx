import {useEffect,useState} from 'react';
import {PhoneCall,ClipboardCheck} from 'lucide-react';
import api,{getErrorMessage} from '../services/api.js';
import {usePreferences} from '../context/PreferencesContext.jsx';
import {useAuth} from '../context/AuthContext.jsx';

const outcomes=['CONTACTED','NO_ANSWER','RESCHEDULED','REFERRED','DECLINED','RESOLVED'];
const levels=['PHONE_CALL','SMS','WHATSAPP','IN_PERSON'];
export default function FollowUpsPage(){
 const {t,language}=usePreferences();const {user}=useAuth();const [cases,setCases]=useState([]);const [loading,setLoading]=useState(true);const [error,setError]=useState('');const [active,setActive]=useState(null);const [outcome,setOutcome]=useState('CONTACTED');const [level,setLevel]=useState('PHONE_CALL');const [note,setNote]=useState('');const [busy,setBusy]=useState(false);
 const load=async()=>{setLoading(true);setError('');try{const r=await api.get('/visits/follow-ups');setCases(r.data.data||[]);}catch(e){setError(getErrorMessage(e));}finally{setLoading(false);}};
 useEffect(()=>{load();},[]);
 const date=v=>v?new Intl.DateTimeFormat(language==='fr'?'fr-FR':'en-US',{dateStyle:'medium'}).format(new Date(`${v}T00:00:00`)):'—';
 const submit=async e=>{e.preventDefault();setBusy(true);setError('');try{await api.post(`/visits/follow-ups/${active.id}/attempts`,{outcome,level,note});setActive(null);setNote('');await load();}catch(e){setError(getErrorMessage(e));}finally{setBusy(false);}};
 const outcomeLabel=o=>({CONTACTED:t('contacted'),NO_ANSWER:t('noAnswer'),RESCHEDULED:t('rescheduled'),REFERRED:t('referred'),DECLINED:t('declined'),RESOLVED:t('resolved')}[o]||o);
 const levelLabel=l=>({PHONE_CALL:t('phoneCall'),SMS:t('sms'),WHATSAPP:t('whatsapp'),IN_PERSON:t('inPerson')}[l]||l);const caseStatus=s=>({OPEN:t('open'),IN_PROGRESS:t('inProgress'),RESOLVED:t('resolved'),CLOSED:t('closed')}[s]||s);
 return <div className="page-stack"><div className="page-heading"><div><p className="eyebrow">{t('workspace')}</p><h1>{t('followUpTitle')}</h1><p className="muted">{t('followUpSubtitle')}</p></div><span className="count-pill">{cases.length}</span></div>
 {error&&<div className="alert-error">{error}</div>}<div className="followup-grid">{loading?<div className="panel empty-cell">{t('loading')}</div>:cases.map(c=><article className="panel followup-card" key={c.id}><div className="flex-between"><span className="status-chip status-warn">{caseStatus(c.status)}</span><span className="muted text-xs">#{c.id}</span></div><h2>{c.visit?.mother?.full_name||t('mother')}</h2><p className="muted">{c.visit?.mother?.phone}</p><div className="followup-meta"><span>◷ {date(c.visit?.scheduled_date)}</span><span>{c.attempts_count||0} {language==='fr'?'tentative(s)':'attempt(s)'}</span></div>
 {c.attempts?.length>0&&<div className="attempt-history"><strong>{language==='fr'?'Dernière tentative':'Latest attempt'}</strong><span>{outcomeLabel(c.attempts[c.attempts.length-1].outcome)} · {levelLabel(c.attempts[c.attempts.length-1].level)}</span></div>}
 {user?.role==='HEALTH_WORKER'&&<button className="button-primary w-full mt-4" onClick={()=>setActive(c)}><PhoneCall size={16}/>{t('recordAttempt')}</button>}</article>)}
 {!loading&&!cases.length&&<div className="panel empty-state"><ClipboardCheck size={30}/><p>{t('noActiveFollowUps')}</p></div>}</div>
 {active&&<div className="modal-backdrop"><form className="panel modal-card form-stack" onSubmit={submit}><h2>{t('recordAttempt')}</h2><p className="muted">{active.visit?.mother?.full_name}</p><label>{t('outcome')}<select value={outcome} onChange={e=>setOutcome(e.target.value)}>{outcomes.map(o=><option key={o} value={o}>{outcomeLabel(o)}</option>)}</select></label><label>{t('contactMethod')}<select value={level} onChange={e=>setLevel(e.target.value)}>{levels.map(l=><option key={l} value={l}>{levelLabel(l)}</option>)}</select></label><label>{t('note')}<textarea rows="3" maxLength="2000" value={note} onChange={e=>setNote(e.target.value)}/></label><div className="form-actions"><button type="button" className="button-secondary" onClick={()=>setActive(null)}>{t('cancel')}</button><button className="button-primary" disabled={busy}>{busy?t('loading'):t('save')}</button></div></form></div>}
 </div>;
}
