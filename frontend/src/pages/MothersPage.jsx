import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, UserRound, ChevronRight } from 'lucide-react';
import api, { getErrorMessage } from '../services/api.js';
import { usePreferences } from '../context/PreferencesContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function MothersPage() {
  const { t, language } = usePreferences(); const { user } = useAuth();
  const [mothers,setMothers]=useState([]); const [query,setQuery]=useState(''); const [loading,setLoading]=useState(true); const [error,setError]=useState('');
  const load=async()=>{setLoading(true);setError('');try{const r=await api.get('/mothers');setMothers(r.data.data||[]);}catch(e){setError(getErrorMessage(e));}finally{setLoading(false);}};
  useEffect(()=>{load();},[]);
  const filtered=useMemo(()=>mothers.filter(m=>`${m.full_name||''} ${m.phone||''}`.toLowerCase().includes(query.toLowerCase())),[mothers,query]);
  const date=v=>v?new Intl.DateTimeFormat(language==='fr'?'fr-FR':'en-US',{dateStyle:'medium'}).format(new Date(`${v}T00:00:00`)):'—';
  return <div className="page-stack"><div className="page-heading"><div><p className="eyebrow">{t('workspace')}</p><h1>{t('mothers')}</h1><p className="muted">{t('patientPrivacy')}</p></div>{user?.role==='HEALTH_WORKER'&&<Link className="button-primary" to="/mothers/new"><Plus size={17}/>{t('registerMother')}</Link>}</div>
    <div className="toolbar"><div className="search-field"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={t('search')}/></div><span className="count-pill">{filtered.length}</span></div>
    {error&&<div className="alert-error">{error} <button onClick={load}>{t('retry')}</button></div>}
    <section className="panel overflow-hidden"><div className="table-wrap"><table><thead><tr><th>{t('mother')}</th><th>{t('phone')}</th><th>{t('dueDate')}</th><th>{t('status')}</th><th></th></tr></thead><tbody>
      {loading?<tr><td colSpan="5">{t('loading')}</td></tr>:filtered.map(m=><tr key={m.id}><td><div className="person-cell"><span className="avatar"><UserRound size={17}/></span><span><strong>{m.full_name}</strong><small>#{m.id}</small></span></div></td><td>{m.phone}</td><td>{date(m.expected_due_date)}</td><td><span className={`status-chip ${m.status==='ACTIVE'?'status-good':'status-muted'}`}>{m.status==='ACTIVE'?t('active'):t('archived')}</span></td><td><Link className="row-link" to={`/mothers/${m.id}`}>{t('view')} <ChevronRight size={15}/></Link></td></tr>)}
      {!loading&&!filtered.length&&<tr><td colSpan="5" className="empty-cell">{t('noMothers')}</td></tr>}
    </tbody></table></div></section>
  </div>;
}
