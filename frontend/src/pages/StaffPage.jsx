import { useEffect, useState } from 'react';
import { Plus, RefreshCw, Users } from 'lucide-react';
import api, { getErrorMessage } from '../services/api.js';

export default function StaffPage() {
  const [staff, setStaff] = useState([]);
  const [audit, setAudit] = useState([]);
  const [auditFilters, setAuditFilters] = useState({ user_id: '', action: '', from: '', to: '' });
  const [email, setEmail] = useState('');
  const [temporaryPassword, setTemporaryPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true); setError('');
    try { const params = new URLSearchParams(); Object.entries(auditFilters).forEach(([key, value]) => { if (value) params.set(key, value); }); const [people, history] = await Promise.all([api.get('/staff'), api.get(`/visits/audit-logs?${params.toString()}`)]); setStaff(people.data.data || []); setAudit(history.data.data || []); }
    catch (e) { setError(getErrorMessage(e)); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault(); setError(''); setNotice(''); setTemporaryPassword('');
    try {
      const response = await api.post('/staff', { email });
      setTemporaryPassword(response.data.data.temporary_password);
      setNotice('Account created. Share the temporary password securely; it must be changed at first login.');
      setEmail(''); await load();
    } catch (e2) { setError(getErrorMessage(e2)); }
  };
  const toggle = async (person) => {
    setError(''); setNotice('');
    try {
      await api.patch(`/staff/${person.id}`, { is_active: !person.is_active });
      setNotice(`Account ${person.is_active ? 'deactivated' : 'activated'}.`);
      await load();
    } catch (e) { setError(getErrorMessage(e)); }
  };

  return <div className="page-stack">
    <div className="page-heading"><div><p className="eyebrow">CLINIC WORKSPACE</p><h1>Staff accounts</h1><p className="muted">Create and deactivate health worker accounts for your clinic.</p></div><button className="button-secondary" onClick={load} disabled={loading}><RefreshCw size={16}/> Refresh</button></div>
    {error && <div className="alert-error">{error}</div>}
    {notice && <div className="alert-info">{notice}</div>}
    {temporaryPassword && <section className="panel" style={{ padding: 16 }}><strong>Temporary password — copy it now</strong><code style={{ display: 'block', padding: 12, marginTop: 8, userSelect: 'all', fontSize: 16 }}>{temporaryPassword}</code></section>}
    <section className="panel" style={{ padding: 18 }}>
      <h2>Create a health worker account</h2>
      <form onSubmit={create} style={{ display: 'flex', gap: 12, alignItems: 'end', flexWrap: 'wrap', marginTop: 14 }}>
        <label style={{ display: 'grid', gap: 6, minWidth: 260 }}>Email address<input className="form-input" type="email" required value={email} onChange={e => setEmail(e.target.value)} style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border, #d8dee9)' }}/></label>
        <button className="button-primary" type="submit"><Plus size={16}/> Create account</button>
      </form>
    </section>
    <section className="panel" style={{ padding: 18 }}>
      <div className="flex items-center gap-2"><Users size={18}/><h2>Clinic health workers</h2></div>
      <div className="table-wrap"><table><thead><tr><th>Email</th><th>Status</th><th>Must change password</th><th>Action</th></tr></thead><tbody>
        {loading ? <tr><td colSpan="4">Loading…</td></tr> : staff.map(person => <tr key={person.id}><td>{person.email}</td><td>{person.is_active ? 'Active' : 'Inactive'}</td><td>{person.must_change_password ? 'Yes' : 'No'}</td><td><button className="button-secondary" onClick={() => toggle(person)}>{person.is_active ? 'Deactivate' : 'Activate'}</button></td></tr>)}
        {!loading && staff.length === 0 && <tr><td colSpan="4" className="empty-cell">No staff accounts found.</td></tr>}
      </tbody></table></div>
    </section>
    <section className="panel" style={{ padding: 18 }}>
      <h2>Clinic access and modification history</h2>
      <p className="muted">Read-only activity for accounts assigned to this clinic. Patient field values are not displayed.</p>
      <form onSubmit={e => { e.preventDefault(); load(); }} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', margin: '14px 0' }}>
        <label>User ID<input value={auditFilters.user_id} onChange={e => setAuditFilters({ ...auditFilters, user_id: e.target.value })}/></label>
        <label>Action<input value={auditFilters.action} onChange={e => setAuditFilters({ ...auditFilters, action: e.target.value })}/></label>
        <label>From<input type="date" value={auditFilters.from} onChange={e => setAuditFilters({ ...auditFilters, from: e.target.value })}/></label>
        <label>To<input type="date" value={auditFilters.to} onChange={e => setAuditFilters({ ...auditFilters, to: e.target.value })}/></label>
        <button className="button-primary">Apply filters</button>
        <button className="button-secondary" type="button" onClick={() => { const empty = { user_id: '', action: '', from: '', to: '' }; setAuditFilters(empty); api.get('/visits/audit-logs').then(r => setAudit(r.data.data || [])); }}>Clear</button>
      </form>
      <div className="table-wrap"><table><thead><tr><th>Date</th><th>User</th><th>Action</th><th>Entity</th></tr></thead><tbody>
        {audit.map(item => <tr key={item.id}><td>{new Date(item.created_at).toLocaleString()}</td><td>{item.user?.email || '—'}</td><td>{item.action}</td><td>{item.entity}</td></tr>)}
        {!audit.length && <tr><td colSpan="4" className="empty-cell">No activity recorded.</td></tr>}
      </tbody></table></div>
    </section>
  </div>;
}
