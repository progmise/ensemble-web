// Sortable/paginated table furniture — shared by the registry tables
// (components, applications, members, teams, releases).
import { useCallback, useEffect, useState } from 'react';

// Sortable-column state: header click cycles asc → desc → cleared.
// `sortBy` applies the active column's value extractor (COLUMNS-style
// [{key, value}]); missing/empty values always sort last.
export function useSort(initial) {
  const [sort, setSort] = useState({ key: null, dir: 1, ...initial });
  const cycle = (key) => setSort((s) =>
    s.key !== key ? { key, dir: 1 } : s.dir === 1 ? { key, dir: -1 } : { key: null, dir: 1 });
  const sortBy = useCallback((rows, columns) => {
    const col = columns.find((c) => c.key === sort.key);
    if (!col?.value) return rows;
    return [...rows].sort((a, b) => {
      const va = col.value(a);
      const vb = col.value(b);
      if (va == null || va === '') return 1;
      if (vb == null || vb === '') return -1;
      return String(va).localeCompare(String(vb)) * sort.dir;
    });
  }, [sort]);
  return { sort, cycle, sortBy };
}

// Paginated slice of a row list — page resets to 1 when the caller's
// deps (search/filters) or the page size change.
export function usePager(rows, resetDeps = []) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  // oxlint-disable-next-line react-hooks/set-state-in-effect, react-hooks/exhaustive-deps — reset keyed by caller deps
  useEffect(() => setPage(1), [...resetDeps, pageSize]);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, pages);
  const visible = rows.slice((safePage - 1) * pageSize, safePage * pageSize);
  const from = rows.length ? (safePage - 1) * pageSize + 1 : 0;
  const to = (safePage - 1) * pageSize + visible.length;
  return { visible, pages, safePage, pageSize, setPageSize, setPage,
    from, to, total: rows.length };
}
