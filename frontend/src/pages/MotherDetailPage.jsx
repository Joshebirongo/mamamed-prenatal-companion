import { useEffect,useState } from 'react';
import { Link,useParams } from 'react-router-dom';
import { ArrowLeft, Baby, CalendarDays, Phone, ShieldCheck } from 'lucide-react';
import api,{getErrorMessage} from '../services/api.js';
import {usePreferences} from '../context/PreferencesContext.jsx';
import {useAuth} from '../context/AuthContext.jsx';

export default function MotherDetailPage(){
 const {id}=useParams();const {t,language}=usePreferences();const {user}=useAuth();const [mother,setMother]=useState(null);const [error,setError]=useState('');const [busy,setBusy]=useState(false);const [birthDate,setBirthDate]=useState('');
 const load=async()=>{try{const r=await api.get(`/mothers/${id}`);setMother(r.data.data);}catch(e){setError(getErrorMessage(e));}};useEffect(()=>{load();},[id]);
 const date=v=>v?new Intl.DateTimeFormat(language==='fr'?'fr-FR':'en-US',{dateStyle:'long'}).format(new Date(`${v}T00:00:00`)):'—';
 const withdraw=async()=>{if(!window.confirm(t('withdrawConsent')+'?'))return;setBusy(true);try{await api.post(`/mothers/${id}/consent/withdraw`);await load();}catch(e){setError(getErrorMessage(e));}finally{setBusy(false);}};
 const addBirth=async e=>{e.preventDefault();setBusy(true);setError('');try{await api.post(`/mothers/${id}/children`,{birth_date:birthDate});setBirthDate('');await load();}catch(e){setError(getErrorMessage(e));}finally{setBusy(false);}};
 if(error&&!mother)return <div className="alert-error">{error}</div>;if(!mother)return <div className="muted">{t('loading')}</div>;
 return <div className="page-stack"><Link className="back-link" to="/mothers"><ArrowLeft size={16}/>{t('back')}</Link><div className="page-heading"><div><p className="eyebrow">{t('mothers')} · #{mother.id}</p><h1>{mother.full_name}</h1><p className="muted">{mother.status==='ACTIVE'?t('active'):t('archived')}</p></div><div className="flex items-center gap-2">{user?.role==='HEALTH_WORKER'&&mother.status==='ACTIVE'&&<Link className="button-secondary" to={`/mothers/${id}/edit`}>{t('edit')}</Link>}<span className={`status-chip ${mother.status==='ACTIVE'?'status-good':'status-muted'}`}>{mother.status==='ACTIVE'?t('active'):t('archived')}</span></div></div>
  {error&&<div className="alert-error">{error}</div>}<div className="detail-grid"><section className="panel detail-card"><h2>{t('details')}</h2><div className="detail-line"><Phone/><span><small>{t('phone')}</small><strong>{mother.phone}</strong></span></div><div className="detail-line"><CalendarDays/><span><small>{t('dueDate')}</small><strong>{date(mother.expected_due_date)}</strong></span></div><div className="detail-line"><ShieldCheck/><span><small>{t('consent')}</small><strong>{mother.status==='ACTIVE'?t('active'):t('archived')}</strong></span></div>{user?.role==='HEALTH_WORKER'&&mother.status==='ACTIVE'&&<button className="button-danger mt-5" onClick={withdraw} disabled={busy}>{t('withdrawConsent')}</button>}</section>
  {user?.role==='HEALTH_WORKER'&&mother.status==='ACTIVE'&&(!mother.children||mother.children.length===0)&&<section className="panel detail-card"><h2>{t('addBirth')}</h2><p className="muted">{t('birthDate')}</p><form className="form-stack mt-4" onSubmit={addBirth}><label>{t('birthDate')}<input type="date" required value={birthDate} onChange={e=>setBirthDate(e.target.value)}/></label><button className="button-primary" disabled={busy}><Baby size={16}/>{t('addBirth')}</button></form><p className="helper-text">{t('recordBirthHelp')}</p></section>}</div>
  <section className="panel detail-card"><h2>{t('visits')}</h2><Link className="button-secondary mt-3" to={`/visits?motherId=${mother.id}`}>{t('visits')}</Link></section></div>;
}
