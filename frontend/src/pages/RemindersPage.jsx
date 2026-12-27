import {useState} from 'react';
import {BellRing,ShieldCheck,AlertCircle} from 'lucide-react';
import api,{getErrorMessage} from '../services/api.js';
import {usePreferences} from '../context/PreferencesContext.jsx';
import {useAuth} from '../context/AuthContext.jsx';

export default function RemindersPage(){
 const {t}=usePreferences();const {user}=useAuth();const [result,setResult]=useState(null);const [error,setError]=useState('');const [busy,setBusy]=useState(false);
 const process=async()=>{setBusy(true);setError('');setResult(null);try{const r=await api.post('/visits/reminders/process');setResult(r.data.data||{});}catch(e){setError(getErrorMessage(e));}finally{setBusy(false);}};
 return <div className="page-stack narrow"><div className="page-heading"><div><p className="eyebrow">{t('workspace')}</p><h1>{t('reminderTitle')}</h1><p className="muted">{t('reminderDescription')}</p></div></div>
 <section className="panel reminder-panel"><div className="reminder-icon"><BellRing size={26}/></div><h2>{t('processReminders')}</h2><p className="muted">{t('reminderDescription')}</p>{user?.role==='HEALTH_WORKER'?<button className="button-primary mt-5" onClick={process} disabled={busy}>{busy?t('loading'):t('processReminders')}</button>:<div className="alert-info mt-4">{t('noPermission')}</div>}
 {error&&<div className="alert-error mt-4">{error}</div>}{result&&<div className="result-box mt-5"><div className="flex items-center gap-2"><ShieldCheck size={18}/><strong>{t('simulated')}</strong></div><div className="result-stats"><span><strong>{result.processed??result.sent??0}</strong>{t('processed')}</span><span><strong>{result.results?.filter(item=>item.status==='cancelled').length??0}</strong>{t('cancelled')}</span><span><strong>{result.skipped??0}</strong>{t('skipped')}</span></div><p className="helper-text">{t('noProviderContacted')}</p></div>}
 <div className="alert-info mt-5"><AlertCircle size={17}/><span>{t('reminderDescription')}</span></div></section></div>;
}
