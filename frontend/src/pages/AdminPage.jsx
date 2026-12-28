import { useEffect, useState } from 'react';
import { Building2, Users, CalendarDays, Settings, ClipboardList, Plus, RefreshCw } from 'lucide-react';
import api, { getErrorMessage } from '../services/api.js';

const tabs = [
  ['clinics', 'Clinics', Building2],
  ['users', 'Accounts', Users],
  ['rules', 'Calendar rules', CalendarDays],
  ['settings', 'System settings', Settings],
  ['audit', 'Audit history', ClipboardList],
];
const fieldStyle = { display: 'grid', gap: 6, minWidth: 180 };
const inputStyle = { width: '100%', padding: '10px 12px', border: '1px solid var(--border, #d8dee9)', borderRadius: 8, background: 'var(--surface, white)', color: 'inherit' };
const buttonStyle = { display: 'inline-flex', alignItems: 'center', gap: 7, padding: '9px 13px', border: 0, borderRadius: 8, cursor: 'pointer' };

export default function AdminPage() {
  const [tab, setTab] = useState('clinics');
  const [clinics, setClinics] = useState([]);
  const [users, setUsers] = useState([]);
  const [rules, setRules] = useState([]);
  const [settings, setSettings] = useState({});
  const [logs, setLogs] = useState([]);
  const [auditFilters, setAuditFilters] = useState({ user_id: '', action: '', from: '', to: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [temporaryPassword, setTemporaryPassword] = useState('');
  const [clinicForm, setClinicForm] = useState({ name: '', city: '' });
  const [userForm, setUserForm] = useState({ email: '', role: 'CLINIC_MANAGER', clinic_id: '' });
  const [ruleForm, setRuleForm] = useState({ visit_type: 'ANTENATAL', label: '', offset_days: -196 });
  const [settingsForm, setSettingsForm] = useState({});

  const load = async (selected = tab) => {
    setLoading(true); setError(''); setNotice('');
    try {
      if (selected === 'clinics') setClinics((await api.get('/admin/clinics')).data.data || []);
      if (selected === 'users') {
        const [u, c] = await Promise.all([api.get('/admin/users'), api.get('/admin/clinics')]);
        setUsers(u.data.data || []); setClinics(c.data.data || []);
      }
      if (selected === 'rules') setRules((await api.get('/admin/calendar-rules')).data.data || []);
      if (selected === 'settings') {
        const values = (await api.get('/admin/settings')).data.data || {};
        setSettings(values); setSettingsForm(values);
      }
      if (selected === 'audit') { const params = new URLSearchParams({ limit: '100' }); Object.entries(auditFilters).forEach(([key, value]) => { if (value) params.set(key, value); }); setLogs((await api.get(`/admin/audit-logs?${params.toString()}`)).data.data || []); }
    } catch (e) { setError(getErrorMessage(e)); }
    finally { setLoading(false); }
  };
  useEffect(() => { load('clinics'); }, []);

  const run = async (action, success) => {
    setError(''); setNotice(''); setTemporaryPassword('');
    try { await action(); setNotice(success); await load(tab); }
    catch (e) { setError(getErrorMessage(e)); }
  };
  const createClinic = (e) => {
    e.preventDefault();
    run(() => api.post('/admin/clinics', clinicForm), 'Clinic created successfully.').then(() => setClinicForm({ name: '', city: '' }));
  };
  const createUser = async (e) => {
    e.preventDefault(); setError(''); setNotice('');
    try {
      const response = await api.post('/admin/users', {
        email: userForm.email, role: userForm.role,
        clinic_id: userForm.role === 'CLINIC_MANAGER' ? Number(userForm.clinic_id) : null,
      });
      setTemporaryPassword(response.data.data.temporary_password);
      setNotice('Account created. Copy the temporary password now; it will not be shown again.');
      setUserForm({ ...userForm, email: '' }); await load('users');
    } catch (e2) { setError(getErrorMessage(e2)); }
  };
  const createRule = (e) => {
    e.preventDefault();
    const anchor = ruleForm.visit_type === 'ANTENATAL' ? 'EDD' : 'DOB';
    run(() => api.post('/admin/calendar-rules', { ...ruleForm, anchor, offset_days: Number(ruleForm.offset_days) }), 'Calendar rule created successfully.');
  };
  const saveSettings = (e) => {
    e.preventDefault();
    run(() => api.patch('/admin/settings', settingsForm), 'System settings updated successfully.');
  };
  const toggle = (url, active, label) => run(() => api.patch(url, { is_active: !active }), `${label} ${active ? 'deactivated' : 'activated'}.`);

  return <div className="page-stack">
    <div className="page-heading"><div><p className="eyebrow">MAMAMED · PLATFORM</p><h1>System administration</h1><p className="muted">Manage clinics, staff access, calendar rules, settings and platform audit history.</p></div><button className="button-secondary" style={buttonStyle} onClick={() => load()} disabled={loading}><RefreshCw size={16}/> Refresh</button></div>
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      {tabs.map(([id, label, Icon]) => <button key={id} onClick={() => { setTab(id); load(id); }} className={tab === id ? 'button-primary' : 'button-secondary'} style={buttonStyle}><Icon size={16}/>{label}</button>)}
    </div>
    {error && <div className="alert-error">{error}</div>}
    {notice && <div className="alert-info">{notice}</div>}
    {temporaryPassword && <section className="panel" style={{ padding: 16 }}><strong>Temporary password — copy it now</strong><code style={{ display: 'block', padding: 12, marginTop: 8, userSelect: 'all', fontSize: 16 }}>{temporaryPassword}</code></section>}
    {loading && <p className="muted">Loading administration data…</p>}

    {tab === 'clinics' && <section className="panel" style={{ padding: 18 }}>
      <h2>Register a clinic</h2>
      <form onSubmit={createClinic} style={{ display: 'flex', gap: 12, flexWrap: 'wrap', margin: '14px 0 24px' }}>
        <label style={fieldStyle}>Clinic name<input style={inputStyle} required maxLength="150" value={clinicForm.name} onChange={e => setClinicForm({ ...clinicForm, name: e.target.value })}/></label>
        <label style={fieldStyle}>City<input style={inputStyle} required maxLength="100" value={clinicForm.city} onChange={e => setClinicForm({ ...clinicForm, city: e.target.value })}/></label>
        <button className="button-primary" style={{ ...buttonStyle, alignSelf: 'end' }}><Plus size={16}/> Add clinic</button>
      </form>
      <DataTable headers={['Clinic', 'City', 'Status', 'Action']} rows={clinics.map(c => [c.name, c.city, c.is_active ? 'Active' : 'Inactive', <button className="button-secondary" style={buttonStyle} onClick={() => toggle(`/admin/clinics/${c.id}`, c.is_active, 'Clinic')}>{c.is_active ? 'Deactivate' : 'Activate'}</button>])}/>
    </section>}

    {tab === 'users' && <section className="panel" style={{ padding: 18 }}>
      <h2>Create a clinic manager or NGO officer</h2>
      <form onSubmit={createUser} style={{ display: 'flex', gap: 12, flexWrap: 'wrap', margin: '14px 0 24px' }}>
        <label style={fieldStyle}>Email<input style={inputStyle} type="email" required value={userForm.email} onChange={e => setUserForm({ ...userForm, email: e.target.value })}/></label>
        <label style={fieldStyle}>Role<select style={inputStyle} value={userForm.role} onChange={e => setUserForm({ ...userForm, role: e.target.value })}><option value="CLINIC_MANAGER">Clinic manager</option><option value="NGO_OFFICER">NGO officer (V2)</option></select></label>
        {userForm.role === 'CLINIC_MANAGER' && <label style={fieldStyle}>Clinic<select style={inputStyle} required value={userForm.clinic_id} onChange={e => setUserForm({ ...userForm, clinic_id: e.target.value })}><option value="">Select clinic</option>{clinics.filter(c => c.is_active).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}
        <button className="button-primary" style={{ ...buttonStyle, alignSelf: 'end' }}><Plus size={16}/> Create account</button>
      </form>
      <DataTable headers={['Email', 'Role', 'Clinic', 'Status', 'Action']} rows={users.map(u => [u.email, u.role?.name || '—', u.clinic?.name || '—', u.is_active ? 'Active' : 'Inactive', <button className="button-secondary" style={buttonStyle} onClick={() => toggle(`/admin/users/${u.id}`, u.is_active, 'Account')}>{u.is_active ? 'Deactivate' : 'Activate'}</button>])}/>
    </section>}

    {tab === 'rules' && <section className="panel" style={{ padding: 18 }}>
      <h2>Add a visit calendar rule</h2>
      <form onSubmit={createRule} style={{ display: 'flex', gap: 12, flexWrap: 'wrap', margin: '14px 0 24px' }}>
        <label style={fieldStyle}>Visit type<select style={inputStyle} value={ruleForm.visit_type} onChange={e => setRuleForm({ ...ruleForm, visit_type: e.target.value })}><option>ANTENATAL</option><option>POSTNATAL</option><option>IMMUNIZATION</option></select></label>
        <label style={fieldStyle}>Label<input style={inputStyle} required maxLength="80" value={ruleForm.label} onChange={e => setRuleForm({ ...ruleForm, label: e.target.value })}/></label>
        <label style={fieldStyle}>Offset in days<input style={inputStyle} type="number" required value={ruleForm.offset_days} onChange={e => setRuleForm({ ...ruleForm, offset_days: e.target.value })}/></label>
        <button className="button-primary" style={{ ...buttonStyle, alignSelf: 'end' }}><Plus size={16}/> Add rule</button>
      </form>
      <DataTable headers={['Type', 'Label', 'Anchor', 'Offset', 'Status', 'Action']} rows={rules.map(r => [r.visit_type, r.label, r.anchor, r.offset_days, r.is_active ? 'Active' : 'Inactive', <button className="button-secondary" style={buttonStyle} onClick={() => toggle(`/admin/calendar-rules/${r.id}`, r.is_active, 'Rule')}>{r.is_active ? 'Deactivate' : 'Activate'}</button>])}/>
    </section>}

    {tab === 'settings' && <section className="panel" style={{ padding: 18 }}>
      <h2>Operational settings</h2><p className="muted">Times use the server's configured timezone. Reminder delivery remains simulated in this MVP.</p>
      <form onSubmit={saveSettings} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 16, marginTop: 16 }}>
        {Object.entries(settingsForm).map(([key, value]) => <label key={key} style={fieldStyle}>{key.replaceAll('_', ' ')}<input style={inputStyle} type="number" min={key === 'REMINDER_RETRY_LIMIT' ? 0 : 1} max={key === 'FOLLOW_UP_MAX_ATTEMPTS' ? 10 : key === 'REMINDER_RETRY_LIMIT' ? 5 : 23} value={value} onChange={e => setSettingsForm({ ...settingsForm, [key]: e.target.value })}/></label>)}
        <div><button className="button-primary" style={buttonStyle}>Save settings</button></div>
      </form>
    </section>}

    {tab === 'audit' && <section className="panel" style={{ padding: 18 }}>
      <h2>Platform activity</h2><p className="muted">This view deliberately excludes old/new field values and mother health or contact information.</p>
      <form onSubmit={e => { e.preventDefault(); load('audit'); }} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', margin: '14px 0' }}>
        <label style={fieldStyle}>User ID<input style={inputStyle} value={auditFilters.user_id} onChange={e => setAuditFilters({ ...auditFilters, user_id: e.target.value })}/></label>
        <label style={fieldStyle}>Action<input style={inputStyle} value={auditFilters.action} onChange={e => setAuditFilters({ ...auditFilters, action: e.target.value })}/></label>
        <label style={fieldStyle}>From<input style={inputStyle} type="date" value={auditFilters.from} onChange={e => setAuditFilters({ ...auditFilters, from: e.target.value })}/></label>
        <label style={fieldStyle}>To<input style={inputStyle} type="date" value={auditFilters.to} onChange={e => setAuditFilters({ ...auditFilters, to: e.target.value })}/></label>
        <button className="button-primary" style={{ ...buttonStyle, alignSelf: 'end' }}>Apply filters</button>
        <button className="button-secondary" type="button" style={{ ...buttonStyle, alignSelf: 'end' }} onClick={() => { const empty = { user_id: '', action: '', from: '', to: '' }; setAuditFilters(empty); api.get('/admin/audit-logs?limit=100').then(r => setLogs(r.data.data || [])); }}>Clear</button>
      </form>
      <DataTable headers={['Date', 'User', 'Action', 'Entity', 'Record ID']} rows={logs.map(l => [new Date(l.created_at).toLocaleString(), l.user?.email || 'System', l.action, l.entity, l.entity_id || '—'])}/>
    </section>}
  </div>;
}

function DataTable({ headers, rows }) {
  return <div className="table-wrap"><table><thead><tr>{headers.map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>) : <tr><td colSpan={headers.length} className="empty-cell">No records found.</td></tr>}</tbody></table></div>;
}
