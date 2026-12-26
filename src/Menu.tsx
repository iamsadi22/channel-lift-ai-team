import { ReactNode, useEffect, useRef, useState } from 'react';

export interface MenuItem { id: string; label: string; sub?: string; icon?: ReactNode; /** Set for a choice: is this the current one? */ on?: boolean; onSelect: () => void }

/** A menu with icons. Unlike DropdownMenu in packages/ui it can open upwards, from the message box. */
export function Menu({ label, trigger, triggerClass, items, up, align = 'start' }: { label: string; trigger: ReactNode; triggerClass: string; items: MenuItem[]; up?: boolean; align?: 'start' | 'end' }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = () => [...(box.current?.querySelectorAll<HTMLElement>('[role^=menuitem]') ?? [])];
  useEffect(() => {
    if (!open) return;
    list()[0]?.focus();
    const away = (ev: PointerEvent) => !box.current?.contains(ev.target as Node) && setOpen(false);
    const key = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') { ev.stopPropagation(); setOpen(false); button.current?.focus(); }
      if (ev.key === 'Tab') setOpen(false);
      if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return;
      ev.preventDefault();
      const all = list();
      all[(all.indexOf(document.activeElement as HTMLElement) + (ev.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length]?.focus();
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', key, true);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', key, true); };
  }, [open]);
  return (
    <div ref={box} className="relative shrink-0">
      <button ref={button} type="button" aria-label={label} title={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)} className={`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${triggerClass}`}>{trigger}</button>
      {open && (
        <div role="menu" aria-label={label} className={`absolute z-dropdown flex max-h-80 w-64 flex-col overflow-y-auto rounded-panel border border-neutral-200 bg-white p-1.5 shadow-overlay ${up ? 'bottom-full mb-2' : 'top-full mt-2'} ${align === 'end' ? 'right-0' : 'left-0'}`}>
          {items.map((it) => (
            <button key={it.id} type="button" role={it.on === undefined ? 'menuitem' : 'menuitemradio'} aria-checked={it.on} tabIndex={-1} onClick={() => { setOpen(false); button.current?.focus(); it.onSelect(); }} className={`flex min-h-10 w-full shrink-0 items-center gap-2.5 rounded-cl px-2.5 py-2 text-left text-sm font-medium focus:outline-none focus-visible:bg-primary-50 hover:bg-primary-50 ${it.on ? 'text-primary' : 'text-neutral-900'}`}>
              {it.icon && <span className="flex shrink-0 text-primary">{it.icon}</span>}
              <span className="min-w-0 flex-1">{it.label}{it.sub && <span className="block text-sm font-normal text-neutral-600">{it.sub}</span>}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
