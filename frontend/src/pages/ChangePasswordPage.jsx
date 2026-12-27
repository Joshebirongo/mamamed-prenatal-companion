import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { usePreferences } from '../context/PreferencesContext.jsx';
import { getErrorMessage } from '../services/api.js';

export default function ChangePasswordPage() {
  const { isAuthenticated, changePassword, logout } = useAuth(); const { t } = usePreferences(); const navigate = useNavigate();
  const [currentPassword,setCurrent]=useState(''); const [newPassword,setNew]=useState(''); const [confirm,setConfirm]=useState(''); const [error,setError]=useState(''); const [busy,setBusy]=useState(false);
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  const submit=async e=>{e.preventDefault();setError('');if(newPassword!==confirm)return setError(t('passwordMismatch'));setBusy(true);try{await changePassword(currentPassword,newPassword);navigate('/dashboard',{replace:true});}catch(err){setError(getErrorMessage(err));}finally{setBusy(false);}};
  return <main className="auth-page"><section className="auth-card"><div className="brand-mark">M</div><p className="eyebrow">MAMAMED · {t('security')}</p><h1>{t('changePassword')}</h1><p className="muted">{t('mandatoryPassword')}</p>
    <form onSubmit={submit} className="form-stack"><label>{t('currentPassword')}<input type="password" required autoComplete="current-password" value={currentPassword} onChange={e=>setCurrent(e.target.value)}/></label><label>{t('newPassword')}<input type="password" minLength="8" required autoComplete="new-password" value={newPassword} onChange={e=>setNew(e.target.value)}/></label><label>{t('confirmPassword')}<input type="password" minLength="8" required autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)}/></label>{error&&<div className="alert-error">{error}</div>}<button className="button-primary" disabled={busy}>{busy?t('loading'):t('changePassword')}</button></form><button className="text-button mt-4" onClick={logout}>{t('logout')}</button>
  </section></main>;
}
