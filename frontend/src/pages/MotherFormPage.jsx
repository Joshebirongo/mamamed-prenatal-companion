import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import api, { getErrorMessage } from '../services/api.js';
import { usePreferences } from '../context/PreferencesContext.jsx';

export default function MotherFormPage() {
  const {t}=usePreferences(); const navigate=useNavigate();
  const [form,setForm]=useState({full_name:'',phone:'',expected_due_date:'',birth_date:'',consent_given:false,consent_channel:'SMS'});
  const [error,setError]=useState('');const [busy,setBusy]=useState(false);
  const update=(key,value)=>setForm(old=>({...old,[key]:value}));
  const submit=async e=>{e.preventDefault();setError('');setBusy(true);const payload={full_name:form.full_name.trim(),phone:form.phone.trim(),consent_given:form.consent_given,consent_channel:form.consent_channel};if(form.expected_due_date)payload.expected_due_date=form.expected_due_date;if(form.birth_date)payload.birth_date=form.birth_date;try{const r=await api.post('/mothers',payload);const created=r.data.data;const id=created.mother?.id||created.id;navigate(id?`/mothers/${id}`:'/mothers');}catch(err){setError(getErrorMessage(err));}finally{setBusy(false);}};
  return <div className="page-stack narrow"><Link className="back-link" to="/mothers"><ArrowLeft size={16}/>{t('back')}</Link><div className="page-heading"><div><p className="eyebrow">{t('mothers')}</p><h1>{t('registerMother')}</h1></div></div>
    <form className="panel form-panel form-stack" onSubmit={submit}><label>{t('fullName')}<input required value={form.full_name} onChange={e=>update('full_name',e.target.value)}/></label><label>{t('phone')}<input required type="tel" value={form.phone} onChange={e=>update('phone',e.target.value)} placeholder="+243..."/></label><div className="form-divider"><span>{t('or')}</span></div><label>{t('dueDate')}<input type="date" value={form.expected_due_date} onChange={e=>update('expected_due_date',e.target.value)} disabled={Boolean(form.birth_date)}/></label><label>{t('birthDate')}<input type="date" value={form.birth_date} onChange={e=>update('birth_date',e.target.value)} disabled={Boolean(form.expected_due_date)}/></label><label>{t('consentChannel')}<select value={form.consent_channel} onChange={e=>update('consent_channel',e.target.value)}><option value="SMS">{t('sms')}</option><option value="WHATSAPP">{t('whatsapp')}</option></select></label><label className="check-row"><input type="checkbox" checked={form.consent_given} onChange={e=>update('consent_given',e.target.checked)}/><span>{t('consent')}</span></label>
      {error&&<div className="alert-error">{error}</div>}<div className="form-actions"><Link className="button-secondary" to="/mothers">{t('cancel')}</Link><button className="button-primary" disabled={busy||!form.consent_given||(!form.expected_due_date&&!form.birth_date)}>{busy?t('loading'):t('save')}</button></div>
    </form></div>;
}
