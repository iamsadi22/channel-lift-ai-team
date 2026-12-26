import { Fragment, ReactNode, createContext, useContext, useEffect, useState } from 'react';
import { ArrowRight2, Badge, Button, Icon, ProgressBar, Spinner, SuccessIcon, TypingDots } from '@channel-lift/ui';
import { Message, STORE } from './data';
import { Beat, Playback, TICK, playback } from './beats';
import { allAgents, employee } from './store';
import { Avatar } from './ui';

/** Plays the beats on a timer once `on`. Returns the clock position, whether all is done, and a way to jump to the end. */
/** `seen`: the owner watched this before leaving, so it shows finished. */
export function useRun(beats: Beat[], on: boolean, seen = false) {
  const [t, setT] = useState(() => (seen ? playback(beats, 0).total : 0));
  const now = playback(beats, t);
  const held = beats.findIndex((b) => b.kind === 'work' && b.hold !== undefined);
  const limit = held < 0 ? now.total : now.times[held].start + (beats[held] as { hold: number }).hold;
  const running = on && t < limit;
  useEffect(() => {
    if (!running) return;
    const id = setTimeout(() => setT((x) => x + 1), TICK);
    return () => clearTimeout(id);
  }, [running, t]);
  return { ...now, done: on && now.done, shown: on ? now.shown : 0, skip: () => setT(limit), canSkip: running };
}

/** Shows @Name of an agent as a chip. */
export function Mentions({ text }: { text: string }) {
  const names = allAgents().map((e) => e.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return text.split(new RegExp(`(@(?:${names.join('|')}))`)).map((part, i) =>
    i % 2 ? <span key={i} className="rounded bg-primary-50 px-1 font-medium text-primary">{part}</span> : <Fragment key={i}>{part}</Fragment>,
  );
}

/** Opens the details panel on one piece of work; set by the chat, which has room for it. */
export const OpenWork = createContext<((beat: number) => void) | undefined>(undefined);

/** `small` is the chat inside the app: bubbles, the owner on the right. `more` continues the same speaker, `wide` fills the row. */
export function Said({ who, at, small, more, wide, children }: { who: string; at: string; small?: boolean; more?: boolean; wide?: boolean; children: ReactNode }) {
  if (small && who === 'you') {
    return (
      <div className="flex justify-end pl-12" title={at}>
        <p className="sr-only">{STORE.owner}, {at}</p>
        <div className="max-w-xl whitespace-pre-line break-words rounded-panel rounded-br-xs bg-primary px-4 py-2.5 text-base text-primary-contrast">{children}</div>
      </div>
    );
  }
  if (small) {
    return (
      <div className={`flex items-start gap-3 ${more ? '-mt-3' : ''}`}>
        {more ? <span className="w-9 shrink-0" /> : <Avatar id={who} size={36} />}
        <div className="flex min-w-0 max-w-[680px] flex-1 flex-col items-start gap-1">
          {!more && <p className="text-sm" title={at}><span className="font-semibold text-neutral-900">{employee(who).name}</span> <span className="ml-1 text-neutral-600">{employee(who).role}</span><span className="sr-only"> {at}</span></p>}
          <div className={`flex max-w-full flex-col gap-3 break-words rounded-panel border border-neutral-200 bg-white px-4 py-3 text-base text-neutral-700 ${more ? '' : 'rounded-tl-xs'} ${wide ? 'w-full' : ''}`}>{children}</div>
        </div>
      </div>
    );
  }
  return (
    <div className="flex items-start gap-3">
      <Avatar id={who} size={36} />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p className="text-sm">
          <span className="font-semibold text-neutral-900">{who === 'you' ? STORE.owner : employee(who).name}</span>
          {who !== 'you' && who !== 'lifty' && <span className="text-neutral-600"> {employee(who).role}</span>} <span className="text-xs text-neutral-500">{at}</span>
        </p>
        <div className="flex flex-col gap-3 text-base text-neutral-800">{children}</div>
      </div>
    </div>
  );
}

const names = (ids: string[]) => {
  const all = ids.map((id) => employee(id).name);
  return all.length > 2 ? `${all.slice(0, -1).join(', ')} and ${all[all.length - 1]}` : all.join(' and ');
};

export function Note({ children }: { children: ReactNode }) {
  return <p className="text-center text-sm text-neutral-600">{children}</p>;
}

/** An agent's own task: each step ticks off while they work. Finished, it folds to one line. */
function WorkCard({ beat, step, index, small }: { beat: Extract<Beat, { kind: 'work' }>; step: number; index: number; small?: boolean }) {
  const openWork = useContext(OpenWork);
  const [open, setOpen] = useState(false);
  const last = beat.steps.length - 1;
  const finished = step > last;
  return (
    <div className={small ? 'flex flex-col gap-3' : 'flex flex-col gap-3 rounded-cl border border-neutral-200 p-4'}>
      <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 ${small && (!finished || open || beat.extra) ? 'border-b border-neutral-100 pb-3' : ''}`}>
        <p className="min-w-0 flex-1 text-sm font-semibold text-neutral-900">{finished ? beat.done : beat.title}</p>
        {finished ? (
          <>
            {openWork ? (
              <button type="button" onClick={() => openWork(index)} className="flex items-center gap-1 text-sm font-medium text-primary hover:underline">Process<span className="sr-only">: {beat.done}</span><Icon as={ArrowRight2} size={14} /></button>
            ) : (
              <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="text-sm font-medium text-primary hover:underline">{open ? 'Hide steps' : 'View steps'}<span className="sr-only">: {beat.done}</span></button>
            )}
            {beat.stuck ? <Badge variant="warning" shape="pill">Stopped</Badge> : <Badge variant="success" shape="pill">Done</Badge>}
          </>
        ) : (
          <span className="shrink-0 text-sm tabular-nums text-neutral-600">Step {step + 1} of {beat.steps.length}</span>
        )}
      </div>
      {beat.progress !== undefined && <ProgressBar value={beat.progress} aria-label={beat.title} />}
      {(!finished || open) && (
        <ul className="flex flex-col gap-2">
          {beat.steps.map((label, i) => (
            <li key={label} className={`flex items-center gap-2 text-sm ${i === step ? 'font-medium text-neutral-900' : 'text-neutral-700'}`}>
              {i === step ? <Spinner size={16} className="shrink-0" /> : i < step && !(beat.stuck && i > 0) ? <SuccessIcon className="h-4 w-4 shrink-0 text-success-600" /> : <span className={`h-4 w-4 shrink-0 rounded-full border ${i < step ? 'border-warning-600' : 'border-neutral-300'}`} />}
              {label}
            </li>
          ))}
        </ul>
      )}
      {beat.extra}
    </div>
  );
}

function Facts({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="flex flex-col divide-y divide-neutral-100 rounded-cl border border-neutral-200 px-4 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 py-2.5"><dt className="text-neutral-600">{k}</dt><dd className="font-medium tabular-nums text-neutral-900">{v}</dd></div>
      ))}
    </dl>
  );
}

/** What changed, old next to new, with one Undo for all of it. */
function Changes({ items, undone, onUndo, small }: { small?: boolean; items: Extract<Beat, { kind: 'changes' }>['items']; undone?: boolean; onUndo?: () => void }) {
  return (
    <div className={`flex flex-col gap-2 rounded-cl p-4 text-sm ${small ? 'border border-neutral-200 bg-white' : 'bg-neutral-50'}`}>
      <div className="flex items-center gap-3">
        <p className="flex-1 font-semibold text-neutral-900">{undone ? 'Undone. Everything is as it was.' : `${items.length} ${items.length === 1 ? 'change' : 'changes'}`}</p>
        {!undone && onUndo && <Button variant="secondary" size="sm" onClick={onUndo}>Undo</Button>}
      </div>
      <ul className="flex flex-col gap-2">
        {items.map((x) => (
          <li key={x.product} className="text-neutral-700"><span className="font-medium text-neutral-900">{x.product}</span> · {x.field}: {undone ? x.from : <><s className="text-neutral-500">{x.from}</s> <span aria-hidden="true">→</span><span className="sr-only">is now</span> {x.to}</>}</li>
        ))}
      </ul>
    </div>
  );
}

/** The team at work in a chat. `after(n)` adds what the owner wrote once n beats were visible. */
export function TeamRun({ beats, run, at, small, after, undone, onUndo }: { beats: Beat[]; run: Playback; at: string; small?: boolean; after?: (shown: number) => ReactNode; undone?: boolean; onUndo?: () => void }) {
  return beats.slice(0, run.shown).map((b, i) => {
    const step = run.t - run.times[i].start;
    return (
      <Fragment key={i}>
        {b.kind === 'note' && <Note>{b.text}</Note>}
        {b.kind === 'joined' && <Note>Lifty invited <span className="font-semibold text-neutral-900">{names(b.ids)}</span> to the chat</Note>}
        {b.kind === 'say' && <Said who={b.who} at={at} small={small}>{step < 1 ? <TypingDots label={`${employee(b.who).name} is typing`} /> : <><p><Mentions text={b.text} /></p>{b.rows && <Facts rows={b.rows} />}</>}</Said>}
        {b.kind === 'work' && <Said who={b.who} at={at} small={small} wide><WorkCard beat={b} step={step} index={i} small={small} /></Said>}
        {b.kind === 'changes' && <div className="max-w-[728px] pl-12"><Changes small={small} items={b.items} undone={undone} onUndo={onUndo} /></div>}
        {after?.(i + 1)}
      </Fragment>
    );
  });
}

/** A small table under an answer. */
export function AnswerTable({ table }: { table: NonNullable<Message['table']> }) {
  return (
    <div className="max-w-full overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <thead><tr>{table.head.map((h) => <th key={h} className="py-2 pr-4 font-normal text-neutral-600">{h}</th>)}</tr></thead>
        <tbody>{table.rows.map((r) => <tr key={r[0]} className="border-t border-neutral-100">{r.map((c, i) => <td key={i} className={`py-2 pr-4 align-top tabular-nums ${i ? 'text-neutral-900' : 'font-medium text-neutral-900'}`}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

/** Who is busy right now, with a way to jump ahead when presenting. */
export function RunStatus({ beats, run, onSkip }: { beats: Beat[]; run: Playback; onSkip: () => void }) {
  const busy = [...new Set(beats.flatMap((b, i) => ((b.kind === 'work' || b.kind === 'say') && run.times[i].start <= run.t && run.t < run.times[i].end ? [b.who] : [])))];
  return (
    <div className="flex min-h-9 items-center gap-3 text-sm text-neutral-600">
      <span className="flex-1">{busy.length > 0 && `${names(busy)} ${busy.length > 1 ? 'are' : 'is'} working`}</span>
      <Button variant="ghost" size="sm" onClick={onSkip}>Skip ahead</Button>
    </div>
  );
}
