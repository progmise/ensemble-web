import { useCallback, useEffect, useMemo, useState } from 'react';
import { getTeam, addTeamMember } from '../../../infrastructure/api/catalogApi.js';
import { SearchRow, Pager } from '../../components/Feedback.jsx';
import { SortIco } from '../../components/Icons.jsx';
import { initials } from '../../format.js';
import { usePager, useSort } from '../../components/table.js';


const COLUMNS = [
  { key: 'name', label: 'Miembro',
    value: (tm) => tm.members?.full_name || tm.github_username },
  { key: 'username', label: 'Usuario', value: (tm) => tm.github_username },
  { key: 'role', label: 'Rol', value: (tm) => (tm.owner ? 'Propietario' : 'Miembro') },
];

// "Miembros del equipo" — member list of one team + add-member flow.
export default function TeamMembers({ id, members = [], onGoMembers }) {
  const [row, setRow] = useState(null);   // null = loading, false = not found
  const [showForm, setShowForm] = useState(false);
  const [q, setQ] = useState('');
  const { sort, cycle, sortBy } = useSort({ key: 'name', dir: 1 });

  const reload = useCallback(
    () => getTeam(id).then(setRow).catch(() => setRow(false)), [id]);
  useEffect(() => { reload(); }, [reload]);

  const rows = useMemo(() => {
    const lq = q.toLowerCase();
    const list = (row?.team_members || []).filter((tm) => !lq
      || (tm.members?.full_name || '').toLowerCase().includes(lq)
      || tm.github_username.toLowerCase().includes(lq));
    return sortBy(list, COLUMNS);
  }, [row, q, sortBy]);

  const pager = usePager(rows, [q]);
  const { visible } = pager;

  if (row === false)
    return <div className="card"><p className="alert-error">Equipo no encontrado.</p></div>;
  if (!row)
    return <div className="card"><p className="muted">Cargando…</p></div>;

  const tms = row.team_members || [];
  const inTeam = new Set(tms.map((t) => t.github_username));
  const candidates = members.filter((m) => !inTeam.has(m.github_username));

  return (
    <div className="card">
      <p className="card-label">Buscar miembro del equipo</p>
      <SearchRow q={q} setQ={setQ} placeholder="Buscar miembro"
        action={
          <button className="btn btn-primary" style={{ marginLeft: 'auto' }}
            onClick={() => setShowForm(true)}>Agregar miembro +</button>
        } />
      <p className="tbl-legend">Buscar por nombre o usuario</p>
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
          {visible.map((tm) => (
            <tr key={tm.github_username}>
              <td>
                <span className="member-name">
                  <span className="avatar">{initials(tm.members?.full_name || tm.github_username)}</span>
                  <strong>{tm.members?.full_name || tm.github_username}</strong>
                </span>
              </td>
              <td><code>{tm.github_username}</code></td>
              <td>{tm.owner ? 'Propietario' : 'Miembro'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length &&
        <p className="muted">{tms.length
          ? 'Sin miembros para esa búsqueda.' : 'El equipo aún no tiene miembros.'}</p>}
      <Pager pager={pager} />
      {showForm && (
        <MemberModal teamId={row.id} candidates={candidates}
          onGoMembers={onGoMembers}
          onClose={() => setShowForm(false)} onAdded={reload} />
      )}
    </div>
  );
}

function MemberModal({ teamId, candidates, onGoMembers, onClose, onAdded }) {
  const [form, setForm] = useState({ github_username: '', owner: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await addTeamMember(teamId, form);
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
                Sin miembros disponibles — los equipos solo adjuntan miembros del
                registro.{' '}
                <a className="linklike" onClick={onGoMembers}>Registrarlos en Miembros</a>
              </small>}
          </label>
          <label className="field">
            <span>
              <input type="checkbox" checked={form.owner}
                onChange={(e) => setForm((f) => ({ ...f, owner: e.target.checked }))} />
              {' '}Propietario
            </span>
          </label>
        </div>
        <div className="modal-foot">
          <button className="btn-text btn-cancel" onClick={onClose}>Cancelar</button>
          <button className="btn-text btn-next"
            disabled={!form.github_username || busy} onClick={submit}>
            {busy ? 'Agregando…' : 'Agregar'}
          </button>
        </div>
      </div>
    </div>
  );
}
