import { useCallback, useEffect, useMemo, useState } from 'react';
import { dateOnly, initials } from '../../format.js';
import { usePager, useSort } from '../../components/table.js';
import { getApplication, addApplicationMember }
  from '../../../infrastructure/api/catalogApi.js';
import { SearchRow, Pager } from '../../components/Feedback.jsx';
import { SortIco } from '../../components/Icons.jsx';

const ROLES = ['developer', 'technical-lead', 'product-owner'];

const COLUMNS = [
  { key: 'name', label: 'Nombre completo',
    value: (am) => am.members?.full_name || am.github_username },
  { key: 'username', label: 'Usuario', value: (am) => am.github_username },
  { key: 'email', label: 'Email', value: (am) => am.members?.email || '' },
  { key: 'roles', label: 'Roles', value: (am) => (am.roles || []).join(' ') },
  { key: 'added', label: 'Fecha de registro',
    value: (am) => am.added_at || '' },
];



// "Miembros de la aplicación" — per-app roles. Platform access comes from
// the members registry; here each member gets a role scoped to this app.
export default function ApplicationMembers({ name, members = [], onGoMembers }) {
  const [row, setRow] = useState(null);   // null = loading, false = not found
  const [showForm, setShowForm] = useState(false);
  const [q, setQ] = useState('');
  const { sort, cycle, sortBy } = useSort({ key: 'name', dir: 1 });

  const reload = useCallback(
    () => getApplication(name).then(setRow).catch(() => setRow(false)), [name]);
  useEffect(() => { reload(); }, [reload]);

  const rows = useMemo(() => {
    const lq = q.toLowerCase();
    const list = (row?.application_members || []).filter((am) => !lq
      || (am.members?.full_name || '').toLowerCase().includes(lq)
      || am.github_username.toLowerCase().includes(lq)
      || (am.members?.email || '').toLowerCase().includes(lq));
    return sortBy(list, COLUMNS);
  }, [row, q, sortBy]);

  const pager = usePager(rows, [q]);
  const { visible } = pager;

  if (row === false)
    return <div className="card"><p className="alert-error">Aplicación no encontrada.</p></div>;
  if (!row)
    return <div className="card"><p className="muted">Cargando…</p></div>;

  const ams = row.application_members || [];
  const inApp = new Set(ams.map((am) => am.github_username));
  const candidates = members.filter((m) => !inApp.has(m.github_username));

  return (
    <>
      <div className="detail-head">
        <h2 className="detail-title">Equipo</h2>
      </div>
      <div className="card">
      <p className="tbl-legend" style={{ marginTop: 0 }}>Buscar miembro</p>
      <SearchRow q={q} setQ={setQ}
        placeholder="Nombre, email o usuario"
        action={
          <button className="btn btn-primary" style={{ marginLeft: 'auto' }}
            onClick={() => setShowForm(true)}>Agregar miembro +</button>
        } />
      <p className="tbl-legend">Miembros del equipo</p>
      <table>
        <thead>
          <tr>
            {COLUMNS.map((c) => (
              <th key={c.key} className="th-sort" onClick={() => cycle(c.key)}>
                {c.label}<SortIco column={c.key} sort={sort} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visible.map((am) => (
            <tr key={am.github_username}>
              <td>
                <span className="member-name">
                  <span className="avatar">{initials(am.members?.full_name || am.github_username)}</span>
                  <strong>{am.members?.full_name || am.github_username}</strong>
                </span>
              </td>
              <td>{am.github_username}</td>
              <td>{am.members?.email || '—'}</td>
              <td>
                {(am.roles || []).map((r) => (
                  <span key={r} className={`role-chip ${r}`}>{r}</span>
                ))}
              </td>
              <td>{dateOnly(am.added_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length &&
        <p className="muted">{ams.length
          ? 'Sin miembros para esa búsqueda.' : 'La aplicación aún no tiene miembros.'}</p>}
      <Pager pager={pager} />
      {showForm && (
        <MemberModal appName={name} candidates={candidates}
          onGoMembers={onGoMembers}
          onClose={() => setShowForm(false)} onAdded={reload} />
      )}
      </div>
    </>
  );
}

function MemberModal({ appName, candidates, onGoMembers, onClose, onAdded }) {
  const [form, setForm] = useState({ github_username: '', roles: ['developer'] });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const toggle = (r) => setForm((f) => ({
    ...f,
    roles: f.roles.includes(r)
      ? f.roles.filter((x) => x !== r) : [...f.roles, r],
  }));

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await addApplicationMember(appName, form);
      onAdded?.();
      onClose();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Agregar miembro</h2>
          <button className="btn btn-outline" onClick={onClose}>✕</button>
        </div>
        {error && <div className="alert-error">{error}</div>}
        <div className="form">
          <label className="field">
            <span>Miembro *</span>
            <select value={form.github_username}
              onChange={(e) => setForm((f) => ({ ...f, github_username: e.target.value }))}>
              <option value="">Seleccionar…</option>
              {candidates.map((m) => (
                <option key={m.github_username} value={m.github_username}>
                  {m.full_name} ({m.github_username})
                </option>
              ))}
            </select>
            {!candidates.length &&
              <small className="muted">
                Sin miembros disponibles — primero hay que darles acceso a la
                plataforma.{' '}
                <a className="linklike" onClick={onGoMembers}>Registrarlos en Miembros</a>
              </small>}
          </label>
          <label className="field">
            <span>Roles *</span>
            <span className="role-opts">
              {ROLES.map((r) => (
                <label key={r} className="role-opt">
                  <input type="checkbox" checked={form.roles.includes(r)}
                    onChange={() => toggle(r)} />
                  {' '}{r}
                </label>
              ))}
            </span>
            <small className="muted">
              developer: cert/pre · technical-lead y product-owner: también pro
            </small>
          </label>
        </div>
        <div className="modal-foot">
          <button className="btn-text btn-cancel" onClick={onClose}>Cancelar</button>
          <button className="btn-text btn-next"
            disabled={!form.github_username || !form.roles.length || busy}
            onClick={submit}>
            {busy ? 'Agregando…' : 'Agregar'}
          </button>
        </div>
      </div>
    </div>
  );
}
