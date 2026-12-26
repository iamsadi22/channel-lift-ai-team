import { KeyboardEvent, ReactNode, useEffect, useId, useState } from 'react';
import { Modal, SearchField, SearchSymbolIcon, Tooltip } from '@channel-lift/ui';
import { ORDERS, PRODUCTS, STORE } from './data';
import { allAgents, useStore } from './store';
import { Avatar, eur, go } from './ui';
import { Glyph } from './glyphs';

export interface SearchPage { label: string; path: string; icon: ReactNode }
interface Row { id: string; title: string; sub?: string; icon: ReactNode; open: () => void }

const isMac = /mac/i.test(navigator.userAgent);
const RING = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

/** The field in the menu. It only opens the search; typing happens there. */
export function SearchButton({ slim, onOpen }: { slim?: boolean; onOpen: () => void }) {
  if (slim) return <Tooltip content="Search" placement="right" strategy="fixed"><button type="button" aria-label="Search" aria-haspopup="dialog" onClick={onOpen} className={`flex h-10 w-10 items-center justify-center rounded-cl text-neutral-700 hover:bg-neutral-100 ${RING}`}><SearchSymbolIcon className="h-4 w-4" /></button></Tooltip>;
  return (
    <button type="button" aria-haspopup="dialog" onClick={onOpen} className={`flex h-9 w-full items-center gap-2 rounded-sm border border-input bg-white px-3 text-left text-sm text-neutral-600 hover:border-primary ${RING}`}>
      <SearchSymbolIcon className="h-4 w-4 shrink-0" /><span className="flex-1">Search…</span>
      <span aria-hidden="true" className="rounded-sm border border-neutral-200 px-1.5 py-0.5 text-sm">{isMac ? '⌘ K' : 'Ctrl K'}</span>
    </button>
  );
}

/** Finds pages, products, orders and agents of the open store, and hands any other question to Lifty. */
export function Search({ open, onOpen, onClose, pages }: { open: boolean; onOpen: () => void; onClose: () => void; pages: SearchPage[] }) {
  const { s, send } = useStore();
  const [query, setQuery] = useState('');
  const [at, setAt] = useState(0);
  const id = useId();
  useEffect(() => {
    const key = (ev: globalThis.KeyboardEvent) => { if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') { ev.preventDefault(); onOpen(); } };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [onOpen]);
  useEffect(() => { if (!open) setQuery(''); }, [open]);
  useEffect(() => setAt(0), [query, open]);

  const q = query.trim().toLowerCase();
  const has = (...texts: string[]) => texts.some((t) => t.toLowerCase().includes(q));
  const link = (path: string) => () => go(path);
  const groups: [string, Row[]][] = !q
    ? [['Quick navigation', pages.map((p) => ({ id: p.path, title: p.label, icon: p.icon, open: link(p.path) }))]]
    : [
        ['Pages', pages.filter((p) => has(p.label)).map((p) => ({ id: p.path, title: p.label, icon: p.icon, open: link(p.path) }))],
        ['Agents', allAgents().filter((e) => s.team.includes(e.id) && has(e.name, e.outcome)).map((e) => ({ id: e.id, title: e.name, sub: e.outcome, icon: <Avatar id={e.id} size={28} />, open: link(`chat/${e.id}`) }))],
        ['Products', PRODUCTS.filter((p) => has(p.title, p.sku)).slice(0, 5).map((p) => ({ id: p.sku, title: p.title, sub: `${p.sku} · ${eur(s.prices[p.title] ?? p.price)} · ${p.stock} in stock`, icon: <Glyph name="box" />, open: link(`products/${p.sku}`) }))],
        ['Orders', ORDERS.filter((o) => has(o.id, o.customer, o.channel)).slice(0, 5).map((o) => ({ id: o.id, title: `Order ${o.id}`, sub: `${o.customer} · ${eur(o.total)} · ${o.when}`, icon: <Glyph name="bag" />, open: link(`orders/${o.id.slice(1)}`) }))],
      ];
  const found = groups.filter(([, rows]) => rows.length);
  const hits = found.reduce((n, [, rows]) => n + rows.length, 0);
  if (q) found.push(['Lifty', [{ id: 'ask', title: `Ask Lifty: “${query.trim()}”`, icon: <Avatar id="lifty" size={28} />, open: () => { send('lifty', query.trim()); go('chat/lifty'); } }]]);
  const rows = found.flatMap(([, x]) => x);
  const pick = (row: Row) => { onClose(); row.open(); };
  const onKeyDown = (ev: KeyboardEvent) => {
    const to = { ArrowDown: (at + 1) % rows.length, ArrowUp: (at - 1 + rows.length) % rows.length, Home: 0, End: rows.length - 1 }[ev.key];
    if (to !== undefined) { ev.preventDefault(); setAt(to); document.getElementById(`${id}-${to}`)?.scrollIntoView({ block: 'nearest' }); }
    if (ev.key === 'Enter' && rows[at]) { ev.preventDefault(); pick(rows[at]); }
  };
  let n = -1;
  return (
    <Modal open={open} onClose={onClose} aria-label="Search" placement="top" closePlacement="inside" overlayClassName="bg-neutral-900/20" className="bg-white shadow-overlay sm:max-w-palette sm:rounded-cl">
      <div className="flex h-dvh flex-col sm:h-auto sm:max-h-palette">
        <div className="shrink-0 border-b border-divider pb-2 pl-1 pr-12 pt-2.5">
          <SearchField size="xl" autoFocus inputClassName="!border-0 !bg-transparent focus:!ring-0 [&::-webkit-search-cancel-button]:hidden" value={query} onChange={(ev) => setQuery(ev.target.value)} onKeyDown={onKeyDown} placeholder="Search or ask Lifty" aria-label="Search products, orders, agents and pages, or ask Lifty" role="combobox" aria-expanded aria-controls={`${id}-list`} aria-autocomplete="list" aria-activedescendant={`${id}-${at}`} />
        </div>
        <div className="flex shrink-0 justify-between gap-3 px-4 pt-2 text-sm text-neutral-600"><p className="min-w-0 truncate">In {STORE.name}</p><p role="status">{q && (hits ? `${hits} ${hits === 1 ? 'result' : 'results'}` : 'No matching results')}</p></div>
        <div role="listbox" id={`${id}-list`} aria-label="Results" className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
          {found.map(([title, list]) => (
            <div key={title} role="group" aria-label={title}>
              <p aria-hidden="true" className="px-3 pb-1 pt-3 text-sm text-neutral-600">{title}</p>
              {list.map((row) => {
                const i = ++n;
                return (
                  <button key={row.id} id={`${id}-${i}`} type="button" role="option" aria-selected={i === at} tabIndex={-1} onMouseMove={() => at !== i && setAt(i)} onClick={() => pick(row)} className={`flex min-h-11 w-full items-center gap-3 rounded-cl px-3 py-1.5 text-left text-sm ${i === at ? 'bg-primary-50 text-primary' : 'text-neutral-600'}`}>
                    <span className="flex w-7 shrink-0 justify-center">{row.icon}</span>
                    <span className="min-w-0 flex-1"><span className="block truncate font-medium text-neutral-900">{row.title}</span>{row.sub && <span className="block truncate text-neutral-600">{row.sub}</span>}</span>
                    {i === at && <span aria-hidden="true">↵</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <p aria-hidden="true" className="hidden shrink-0 gap-4 border-t border-divider px-4 py-2 text-sm text-neutral-600 sm:flex"><span>↑ ↓ Move</span><span>↵ Open</span><span>Esc Close</span></p>
      </div>
    </Modal>
  );
}
