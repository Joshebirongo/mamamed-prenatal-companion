import {Activity,CalendarDays,HeartHandshake,LayoutDashboard,MessageCircle,Users,Baby,X,ShieldCheck,UserCog} from 'lucide-react';
import {NavLink} from 'react-router-dom';
import {usePreferences} from '../../context/PreferencesContext.jsx';
import {useAuth} from '../../context/AuthContext.jsx';

export default function Sidebar({open,onClose}) {
  const {t}=usePreferences();
  const {user}=useAuth();
  const isAdmin=user?.role==='SYSTEM_ADMIN';
  const roleLabel=user?.role==='HEALTH_WORKER'?t('healthWorker'):user?.role==='CLINIC_MANAGER'?t('clinicManager'):t('systemAdmin');
  const clinicLinks=[
    {to:'/dashboard',label:t('overview'),icon:LayoutDashboard},
    {to:'/mothers',label:t('mothers'),icon:Users},
    {to:'/visits',label:t('visits'),icon:CalendarDays},
    {to:'/follow-ups',label:t('followUps'),icon:HeartHandshake},
    {to:'/reminders',label:t('reminders'),icon:MessageCircle},
  ];
  const adminLinks=[{to:'/admin',label:t('administration'),icon:ShieldCheck}];
  const links=isAdmin?adminLinks:user?.role==='CLINIC_MANAGER'?[...clinicLinks,{to:'/staff',label:t('staffAccounts'),icon:UserCog}]:clinicLinks;
  return <aside className={`sidebar ${open?'sidebar-open':''}`}>
    <div className="sidebar-brand">
      <span className="brand-mark"><Baby size={24}/></span>
      <span><strong>MamaMed<span>.</span></strong><small>{t('tagline')}</small></span>
      <button type="button" className="sidebar-close" onClick={onClose} aria-label="Close navigation"><X size={19}/></button>
    </div>
    <p className="sidebar-label">{isAdmin?t('administration'):t('workspace')}</p>
    <nav className="sidebar-nav">{links.map(({to,label,icon:Icon})=><NavLink key={to} to={to} onClick={onClose} className={({isActive})=>`nav-link ${isActive?'active':''}`}><Icon size={18}/><span>{label}</span></NavLink>)}</nav>
    <div className="sidebar-bottom">
      <div className="care-note"><Activity size={17}/><strong>{t('appName')}</strong><p>{t('tagline')}</p></div>
      <div className="sidebar-user"><span className="avatar">{(user?.email||'U').slice(0,1).toUpperCase()}</span><span><strong>{user?.email||'—'}</strong><small>{roleLabel}</small></span></div>
    </div>
  </aside>;
}
