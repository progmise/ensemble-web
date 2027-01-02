import { useEffect, useRef, useState } from 'react';

// Closes an open popover on outside mousedown or Escape — the dismiss half
// of the button+popover pattern shared by Select/DateField/TimeField.
export function usePopoverDismiss(ref, open, close) {
  const cb = useRef(close);
  useEffect(() => { cb.current = close; });
  useEffect(() => {
    if (!open) return undefined;
    const off = (e) => { if (!ref.current?.contains(e.target)) cb.current(); };
    const esc = (e) => { if (e.key === 'Escape') cb.current(); };
    document.addEventListener('mousedown', off);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', off);
      document.removeEventListener('keydown', esc);
    };
  }, [ref, open]);
}

// True when an open popover anchored under `ref` should flip upwards: the
// nearest scrollable ancestor (or the viewport) leaves less than `needed`
// px below and more room above than below.
export function useDropUp(ref, open, needed = 240) {
  const [up, setUp] = useState(false);
  useEffect(() => {
    if (!open) return;
    const el = ref.current;
    if (!el) return;
    let box = el.parentElement;
    while (box && !(box.scrollHeight > box.clientHeight
        && /(auto|scroll)/.test(getComputedStyle(box).overflowY)))
      box = box.parentElement;
    const limit = box ? box.getBoundingClientRect()
      : { top: 0, bottom: window.innerHeight };
    const r = el.getBoundingClientRect();
    const below = limit.bottom - r.bottom;
    setUp(below < needed && r.top - limit.top > below);
  }, [open, ref, needed]);
  return up;
}
