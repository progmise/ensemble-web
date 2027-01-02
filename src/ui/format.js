// Shared display formatting — pure helpers, no react imports.

// 'YYYY-MM-DD[...]' → 'dd/mm/aaaa'. Slices the date part instead of
// new Date(iso): 'YYYY-MM-DD' parses as UTC midnight, which renders the
// previous day in negative-offset timezones.
export const dateOnly = (iso) => {
  const d = `${iso || ''}`.slice(0, 10);
  return d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : '—';
};

export const initials = (s = '') =>
  (s.split(/[\s-_]+/).filter(Boolean).map((w) => w[0]).join('') || s || '?')
    .slice(0, 2).toUpperCase();
