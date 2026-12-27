import { useState } from 'react';
import { Activity, Baby, Eye, EyeOff, HeartPulse } from 'lucide-react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { usePreferences } from '../context/PreferencesContext.jsx';
import { getErrorMessage } from '../services/api.js';

export default function LoginPage() {
  const { login, isAuthenticated, user } = useAuth();
  const { t, language, setLanguage, theme, toggleTheme } = usePreferences();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (isAuthenticated) return <Navigate to={user?.must_change_password ? '/change-password' : '/dashboard'} replace />;
  const submit = async (event) => {
    event.preventDefault(); setError(''); setBusy(true);
    try { const account = await login(email, password); navigate(account.must_change_password ? '/change-password' : '/dashboard', { replace: true }); }
    catch (err) { setError(getErrorMessage(err)); } finally { setBusy(false); }
  };
  return <main className="auth-page"><div className="auth-top-controls"><button className="icon-button" onClick={() => setLanguage(language === 'en' ? 'fr' : 'en')}>{language === 'en' ? 'FR' : 'EN'}</button><button className="icon-button" onClick={toggleTheme}>{theme === 'dark' ? '☀' : '☾'}</button></div>
    <section className="auth-card"><div className="brand-mark"><Baby size={27}/></div><p className="eyebrow">MAMAMED · {t('tagline')}</p><h1>{t('signIn')}</h1><p className="muted">{t('tagline')}</p>
      <form onSubmit={submit} className="form-stack"><label>{t('email')}<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@clinic.org"/></label>
        <label>{t('password')}<span className="password-wrap"><input type={showPassword?'text':'password'} autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/><button type="button" className="password-toggle" onClick={()=>setShowPassword(v=>!v)}>{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></span></label>
        {error&&<div className="alert-error" role="alert">{error}</div>}<button className="button-primary w-full" disabled={busy}>{busy?t('loading'):t('login')}</button>
      </form><div className="auth-foot"><HeartPulse size={16}/>{t('patientPrivacy')}</div>
    </section><p className="auth-caption"><Activity size={14}/>{t('tagline')}</p></main>;
}
