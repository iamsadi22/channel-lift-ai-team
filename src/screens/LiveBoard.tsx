import { ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { Button, ProgressBar, Tabs } from '@channel-lift/ui';
import { AUTOMATIONS } from '../agents';
import { Glyph } from '../glyphs';
import { Job as Offer, askOf, jobById } from '../jobs';
import { Menu } from '../Menu';
import { jobOf, useStore } from '../store';
import { Avatar, TextLink, go } from '../ui';
import { Job, nameOf, progressFor } from '../work';

/** Finished jobs shown before "Show all", so Done stays about as long as the other columns. */
const FEW = 4;
type ColumnId = 'next' | 'now' | 'needs' | 'done';
const NAMES: Record<ColumnId, string> = { next: 'Up next', now: 'Working now', needs: 'Needs you', done: 'Done' };

interface BoardProps { now: Job[]; later: Job[]; needs: Job[]; done: Job[]; next: (typeof AUTOMATIONS)[number][]; offers: Offer[]; onStart: (id: string) => void; onOpen: (key: string) => void; onReview: (id: string) => void }

/** Cards can't be dragged: a card moves only when the work itself does, so the board is always true. */
export function Board({ now, later, needs, done, next, offers, onStart, onOpen, onReview }: BoardProps) {
  const { s } = useStore();
  const [tab, setTab] = useState<ColumnId>(now.length ? 'now' : needs.length ? 'needs' : 'next');
  const [more, setMore] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useGlide(box);
  const counts: Record<ColumnId, number> = { next: later.length + next.length, now: now.length, needs: needs.length, done: done.length };
  const column = (id: ColumnId, children: ReactNode, empty: [string, string], foot?: ReactNode) => (
    <section aria-label={NAMES[id]} className={`${tab === id ? 'flex' : 'hidden md:flex'} min-w-0 flex-col gap-2.5 rounded-panel p-2.5 ${id === 'needs' && counts.needs ? 'bg-primary-100/60' : 'bg-neutral-100'}`}>
      <h2 className="flex items-center gap-2 px-2 py-1.5 text-base font-semibold text-neutral-900"><Mark id={id} live={now.length > 0} />{NAMES[id]}<span className="text-sm font-normal tabular-nums text-neutral-700">{counts[id]}</span></h2>
      {counts[id] ? children : <div className="rounded-cl border border-dashed border-neutral-400 px-4 py-8 text-center text-sm"><p className="font-medium text-neutral-900">{empty[0]}</p><p className="mt-0.5 text-neutral-700">{empty[1]}</p></div>}
      {foot}
    </section>
  );

  return (
    <div className="flex flex-col gap-4">
      <Tabs className="md:hidden" aria-label="Columns" activeKey={tab} onChange={(k) => setTab(k as ColumnId)} items={(Object.keys(NAMES) as ColumnId[]).map((id) => ({ key: id, label: id === 'now' ? 'Working' : NAMES[id], badge: id === 'needs' && counts.needs ? String(counts.needs) : undefined }))} />
      <div ref={box} className="relative grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {column('next', <>
          {later.map((j) => <BoardCard key={j.key} id={j.key} title={j.title} onOpen={() => onOpen(j.key)} who={[j.who]} note={j.run ? 'Waiting for more days of results' : 'Snoozed until tomorrow'} />)}
          {next.map((a) => <BoardCard key={a.id} id={`auto-${a.id}`} title={a.title} onOpen={() => go(`team/${a.who}`)} who={[a.who]} note={a.when} />)}
        </>, ['Nothing planned', 'Start a job, or switch on an automation.'],
        offers.length > 0 && <Menu label="Start a job" triggerClass="flex min-h-10 items-center gap-1.5 rounded-cl px-2 text-sm font-medium text-primary hover:underline" trigger={<><span aria-hidden="true" className="text-lg leading-none">+</span>Start a job</>} items={offers.map((j) => ({ id: j.id, label: j.title, sub: nameOf(j.lead), icon: <Avatar id={j.lead} size={28} />, onSelect: () => { onStart(j.id); setTab('now'); } }))} />)}

        {column('now', now.map((j) => {
          const p = progressFor(j, s.tasks.find((t) => t.status === 'working' && jobOf(t) === j.key));
          return (
            <BoardCard key={j.key} id={j.key} title={p.title} onOpen={() => onOpen(j.key)} who={p.busy.length > 1 ? [] : p.busy.length ? [p.busy[0].who] : p.who} aside={p.count}>
              <ProgressBar value={p.value} aria-label={`Progress of ${p.title}`} />
              {p.busy.length > 1
                ? <ul aria-label="Working side by side" className="flex flex-col gap-2">{p.busy.map((w) => <li key={w.who} className="flex items-center gap-2 text-sm text-neutral-700"><span className="motion-safe:animate-pulse"><Avatar id={w.who} size={24} /></span><span className="min-w-0"><span className="sr-only">{nameOf(w.who)}: </span>{w.step}</span></li>)}</ul>
                : <p className="text-sm text-neutral-700">{p.busy[0]?.step ?? p.line}</p>}
            </BoardCard>
          );
        }), ['Nobody is working right now', 'A job shows up here the moment it starts.'])}

        {column('needs', needs.map((j) => (
          <BoardCard key={j.key} id={j.key} title={(j.run && askOf(j.run)?.title) || j.title} onOpen={() => onOpen(j.key)} who={[j.who]} action={<Button size="sm" onClick={() => (j.run ? go('chat/team') : onReview(j.approval!.id))}>{j.run ? 'Answer' : 'Review'}</Button>}>
            <p className="line-clamp-2 text-sm text-neutral-700">{j.run ? jobById(j.run.job).title : j.result}</p>
          </BoardCard>
        )), ['Nothing waits for you', 'Your team asks here before anything important.'])}

        {column('done', (more ? done : done.slice(0, FEW)).map((j) => (
          <BoardCard key={j.key} id={j.key} title={j.title} onOpen={() => onOpen(j.key)} who={[j.who, ...j.helpers]} aside={j.at} note={j.state === 'dismissed' ? 'Not now' : undefined} />
        )), ['Nothing done yet', 'Finished work lands here.'],
        done.length > FEW && <div className="px-2 py-1.5"><TextLink onClick={() => setMore(!more)}>{more ? 'Show fewer' : `Show all ${done.length}`}</TextLink></div>)}
      </div>
    </div>
  );
}

/** The whole card opens the details; a button inside it stays on top. */
function BoardCard({ id, title, who, aside, note, action, onOpen, children }: { id: string; title: string; who: string[]; aside?: string; note?: string; action?: ReactNode; onOpen: () => void; children?: ReactNode }) {
  return (
    <article data-card={id} aria-label={title} className="relative flex flex-col gap-3 rounded-cl border border-transparent bg-white p-3.5 shadow-card hover:border-primary-200">
      <h3 className="text-sm font-semibold text-neutral-900"><button type="button" onClick={onOpen} className="text-left after:absolute after:inset-0 after:rounded-cl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-primary">{title}</button></h3>
      {children}
      <div className="flex min-h-7 flex-wrap items-center gap-2 text-sm text-neutral-600">
        {who.length > 0 && <span className="flex -space-x-2">{who.slice(0, 3).map((w) => <span key={w} title={nameOf(w)} className="flex"><Avatar id={w} size={28} /><span className="sr-only">{nameOf(w)}</span></span>)}</span>}
        {note && <span className="min-w-0 flex-1">{note}</span>}
        {aside && <span className="ml-auto shrink-0 tabular-nums">{aside}</span>}
        {action && <span className="relative ml-auto">{action}</span>}
      </div>
    </article>
  );
}

/** Cards glide to their new place instead of jumping there. */
function useGlide(box: React.RefObject<HTMLDivElement | null>) {
  const last = useRef(new Map<string, [number, number]>());
  useLayoutEffect(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const seen = new Map<string, [number, number]>();
    box.current?.querySelectorAll<HTMLElement>('[data-card]').forEach((el) => {
      if (!el.offsetParent) return; // in a column that a phone hides
      const at: [number, number] = [el.offsetLeft, el.offsetTop];
      const from = last.current.get(el.dataset.card!);
      seen.set(el.dataset.card!, at);
      if (still || !from || (from[0] === at[0] && from[1] === at[1])) return;
      const far = from[0] !== at[0];
      el.animate([{ transform: `translate(${from[0] - at[0]}px, ${from[1] - at[1]}px)`, zIndex: far ? 10 : 0 }, { transform: 'none', zIndex: far ? 10 : 0 }], { duration: far ? 600 : 250, easing: 'cubic-bezier(.2,.8,.2,1)' });
    });
    last.current = seen;
  });
}

function Mark({ id, live }: { id: ColumnId; live: boolean }) {
  if (id === 'needs') return <Glyph name="bell" className="text-primary" />;
  const tone = { next: 'text-neutral-600', now: 'text-primary', done: 'text-success-600' }[id];
  return (
    <svg aria-hidden="true" viewBox="0 0 18 18" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={1.8} className={`shrink-0 ${tone} ${id === 'now' && live ? 'motion-safe:animate-pulse' : ''}`}>
      {id === 'done' ? <><circle cx="9" cy="9" r="8" fill="currentColor" stroke="none" /><path d="m5.8 9.2 2.2 2.2 4.2-4.6" stroke="white" strokeLinecap="round" strokeLinejoin="round" /></> : <circle cx="9" cy="9" r="7" strokeDasharray={id === 'next' ? '3 2.5' : undefined} />}
      {id === 'now' && <path d="M9 5a4 4 0 0 1 0 8Z" fill="currentColor" stroke="none" />}
    </svg>
  );
}
