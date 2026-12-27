import {ShieldCheck} from 'lucide-react';
import {usePreferences} from '../context/PreferencesContext.jsx';
import {useAuth} from '../context/AuthContext.jsx';
export default function AdminNoticePage(){const {t}=usePreferences();const {logout}=useAuth();return <main className="auth-page"><section className="auth-card"><div className="brand-mark"><ShieldCheck/></div><p className="eyebrow">MAMAMED · ACCESS</p><h1>{t('systemAdmin')}</h1><p className="muted">{t('noApiForAdmin')}</p><button className="button-secondary mt-4" onClick={logout}>{t('logout')}</button></section></main>;}
