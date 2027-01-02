import { mergeCatalog } from '../../../domain/component.js';
import { retryProvision } from '../../../infrastructure/api/catalogApi.js';
import { StatusPill, Pager } from '../../components/Feedback.jsx';
import { GhIcon, PrIcon, SortIco } from '../../components/Icons.jsx';
import { dateOnly } from '../../format.js';
import { usePager, useSort } from '../../components/table.js';

// Sortable columns — keys map to a value extractor (missing values last).
const COLUMNS = [
  { key: 'name', label: 'Nombre', value: (c) => c.name },
  { key: 'shortname', label: 'Nombre corto', value: (c) => c.db?.shortname },
  { key: 'plantilla', label: 'Plantilla', value: (c) => c._tpl },
  { key: 'creado', label: 'Creado', value: (c) => c.db?.created_at },
  { key: 'herramientas', label: 'Herramientas' },           // icons — not sortable
  { key: 'estado', label: 'Estado', value: (c) => c.db?.status },
];

export default function ComponentsTable({ manifest, catalog, templates = [], q, filters, onChanged, onOpen }) {
  const { sort, cycle, sortBy } = useSort({ key: 'name', dir: 1 });
  const tplName = (t) => templates.find((x) => x.name === t)?.display_name || t;
  const kindOf = (name) => templates.find((t) => t.name === name)?.kind;

  const rows = sortBy(mergeCatalog(manifest.components, catalog)
    .map((c) => ({ ...c, _tpl: c.db ? tplName(c.db.template) : '' }))
    .filter((c) => (!q
      || c.name.toLowerCase().includes(q)
      || c.repo.toLowerCase().includes(q)
      || (c.db?.shortname || '').toLowerCase().includes(q)
      || (c.db?.template || '').toLowerCase().includes(q))
      && (!filters.plantilla || c.db?.template === filters.plantilla)
      && (!filters.estado || c.db?.status === filters.estado)),
    COLUMNS);
  const pager = usePager(rows, [q, filters]);
  const { visible } = pager;

  return (
    <>
      <p className="tbl-legend">Visualización de los componentes</p>
      <table>
        <thead>
          <tr>
            {COLUMNS.map((c) => (
              <th key={c.key}
                className={c.value ? 'th-sort' : ''}
                onClick={c.value ? () => cycle(c.key) : undefined}>
                {c.label}{c.value && <SortIco column={c.key} sort={sort} />}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visible.map((c) => {
            const kind = c.db ? kindOf(c.db.template) : 'app';
            return (
              <tr key={c.name}>
                <td><button className="linklike" onClick={() => onOpen(c.name)}><strong>{c.name}</strong></button></td>
                <td><code>{c.db?.shortname || '—'}</code></td>
                <td>{c.db
                  ? <>{c._tpl}{' '}
                      <span className={`chip${kind === 'lib' ? '' : ' chip-teal'}`}>{kind || '?'}</span></>
                  : <span className="muted">—</span>}</td>
                <td><span className="muted">{dateOnly(c.db?.created_at)}</span></td>
                <td><span className="tools">
                  <a href={`https://github.com/${c.repo}`} target="_blank" rel="noreferrer"
                     title={c.repo}>{GhIcon}</a>
                  {c.db?.manifest_pr &&
                    <a href={`https://github.com/progmise/${c.db.application}-app-model/pull/${c.db.manifest_pr}`}
                       target="_blank" rel="noreferrer"
                       title={`PR de registro #${c.db.manifest_pr}`}>{PrIcon}</a>}
                </span></td>
                <td>{c.db
                  ? <>
                      <StatusPill status={c.db.status} />
                      {c.db.status === 'failed' &&
                        <button className="btn btn-outline" style={{ padding: '2px 10px', marginLeft: 8 }}
                          title="Reintentar provisioning"
                          onClick={() => retryProvision(c.name).then(onChanged).catch(onChanged)}>↻</button>}
                    </>
                  : <span className="muted">—</span>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {!rows.length && <p className="muted">Sin componentes para ese filtro.</p>}
      <Pager pager={pager} />
    </>
  );
}
