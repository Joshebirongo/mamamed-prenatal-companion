import {useEffect,useState} from 'react';
import {Link,useNavigate,useParams} from 'react-router-dom';
import {ArrowLeft} from 'lucide-react';
import api,{getErrorMessage} from '../services/api.js';
import {usePreferences} from '../context/PreferencesContext.jsx';

export default function EditMotherPage(){const {id}=useParams();const {t}=usePreferences();const navigate=useNavigate();const [form,setForm]=useState({full_name:'',phone:'',expected_due_date:''});const [loading,setLoading]=useState(true);const [busy,setBusy]=useState(false);const [error,setError]=useState('');
 useEffect(()=>{api.get(`/mothers/${id}`).then(r=>{const m=r.data.data;setForm({full_name:m.full_name||'',phone:m.phone||'',expected_due_date:m.expected_due_date||''});}).catch(e=>setError(getErrorMessage(e))).finally(()=>setLoading(false));},[id]);
 const update=(k,v)=>setForm(s=>({...s,[k]:v}));const submit=async e=>{e.preventDefault();setBusy(true);setError('');try{await api.put(`/mothers/${id}`,{full_name:form.full_name.trim(),phone:form.phone.trim(),expected_due_date:form.expected_due_date||null});navigate(`/mothers/${id}`);}catch(e){setError(getErrorMessage(e));}finally{setBusy(false);}};
 return <div className="page-stack narrow"><Link className="back-link" to={`/mothers/${id}`}><ArrowLeft size={16}/>{t('back')}</Link><div className="page-heading"><div><p className="eyebrow">{t('mothers')} · #{id}</p><h1>{t('edit')}</h1></div></div>{loading?<p className="muted">{t('loading')}</p>:<form className="panel form-panel form-stack" onSubmit={submit}><label>{t('fullName')}<input required value={form.full_name} onChange={e=>update('full_name',e.target.value)}/></label><label>{t('phone')}<input required type="tel" value={form.phone} onChange={e=>update('phone',e.target.value)}/></label><label>{t('dueDate')}<input type="date" value={form.expected_due_date} onChange={e=>update('expected_due_date',e.target.value)}/></label>{error&&<div className="alert-error">{error}</div>}<div className="form-actions"><Link className="button-secondary" to={`/mothers/${id}`}>{t('cancel')}</Link><button className="button-primary" disabled={busy}>{busy?t('loading'):t('save')}</button></div></form>}</div>;
}
