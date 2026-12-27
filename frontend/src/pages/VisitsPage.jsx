import { useEffect,useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import api,{getErrorMessage} from '../services/api.js';
import {usePreferences} from '../context/PreferencesContext.jsx';
import {useAuth} from '../context/AuthContext.jsx';

export default function VisitsPage(){
 const {t,language}=usePreferences();const {user}=useAuth();const [params,setParams]=useSearchParams();const [mothers,setMothers]=useState([]);const [motherId,setMotherId]=useState(params.get('motherId')||'');const [visits,setVisits]=useState([]);const [error,setError]=useState('');const [busy,setBusy]=useState(false);const [postponeId,setPostponeId]=useState(null);const [newDate,setNewDate]=useState('');
 const date=v=>v?new Intl.DateTimeFormat(language==='fr'?'fr-FR':'en-US',{dateStyle:'medium'}).format(new Date(`${v}T00:00:00`)):'—';
 const loadMothers=async()=>{try{const r=await api.get('/mothers');setMothers(r.data.data||[]);}catch(e){setError(getErrorMessage(e));}};
 const loadVisits=async id=>{if(!id){setVisits([]);return;}setBusy(true);setError('');try{const r=await api.get(`/visits/mother/${id}`);setVisits(r.data.data||[]);}catch(e){setError(getErrorMessage(e));}finally{setBusy(false);}};
 useEffect(()=>{loadMothers();},[]);useEffect(()=>{setParams(motherId?{motherId}:{});loadVisits(motherId);},[motherId]);
 const changeStatus=async(id,status)=>{setBusy(true);setError('');try{await api.patch(`/visits/${id}/status`,{status});await loadVisits(motherId);}catch(e){setError(getErrorMessage(e));setBusy(false);}};
 const postpone=async e=>{e.preventDefault();setBusy(true);try{await api.post(`/visits/${postponeId}/postpone`,{new_date:newDate});setPostponeId(null);setNewDate('');await loadVisits(motherId);}catch(e){setError(getErrorMessage(e));setBusy(false);}};
 const statusLabel=s=>({PLANNED:t('planned'),POSTPONED:t('postponed'),ATTENDED:t('attended'),ABSENT:t('absent'),CLOSED:t('closed')}[s]||s);const typeLabel=s=>({ANTENATAL:t('antenatal'),POSTNATAL:t('postnatal'),IMMUNIZATION:t('immunization')}[s]||s);
 return <div className="page-stack"><div className="page-heading"><div><p className="eyebrow">{t('workspace')}</p><h1>{t('visits')}</h1><p className="muted">{t('chooseMother')}</p></div><button className="button-secondary" onClick={()=>loadVisits(motherId)}><RefreshCw size={16}/>{t('refresh')}</button></div>
 <section className="panel filter-panel"><label className="select-label">{t('selectMother')}<select value={motherId} onChange={e=>setMotherId(e.target.value)}><option value="">—</option>{mothers.map(m=><option key={m.id} value={m.id}>{m.full_name} · {m.phone}</option>)}</select></label></section>
 {error&&<div className="alert-error">{error}</div>}{motherId&&<section className="panel overflow-hidden"><div className="table-wrap"><table><thead><tr><th>{t('visitType')}</th><th>{t('scheduledDate')}</th><th>{t('status')}</th><th>{t('actions')}</th></tr></thead><tbody>
 {busy?<tr><td colSpan="4">{t('loading')}</td></tr>:visits.map(v=><tr key={v.id}><td><strong>{language==='fr'?typeLabel(v.visit_type):(v.calendarRule?.label||typeLabel(v.visit_type))}</strong><small className="block muted">{typeLabel(v.visit_type)}</small></td><td>{date(v.scheduled_date)}</td><td><span className="status-chip status-muted">{statusLabel(v.status)}</span></td><td><div className="table-actions">{user?.role==='HEALTH_WORKER'&&['PLANNED','POSTPONED'].includes(v.status)&&<><button className="small-action" onClick={()=>changeStatus(v.id,'attended')}>{t('markAttended')}</button><button className="small-action" onClick={()=>changeStatus(v.id,'absent')}>{t('markAbsent')}</button><button className="small-action" onClick={()=>{setPostponeId(v.id);setNewDate('');}}>{t('postpone')}</button></>}</div></td></tr>)}
 {!busy&&!visits.length&&<tr><td colSpan="4" className="empty-cell">{t('noVisits')}</td></tr>}</tbody></table></div></section>}
 {postponeId&&<div className="modal-backdrop"><form className="panel modal-card form-stack" onSubmit={postpone}><h2>{t('postpone')}</h2><label>{t('newDate')}<input type="date" required min={new Date(Date.now()+86400000).toISOString().slice(0,10)} value={newDate} onChange={e=>setNewDate(e.target.value)}/></label><div className="form-actions"><button type="button" className="button-secondary" onClick={()=>setPostponeId(null)}>{t('cancel')}</button><button className="button-primary" disabled={busy}>{t('save')}</button></div></form></div>}
 </div>;
}
