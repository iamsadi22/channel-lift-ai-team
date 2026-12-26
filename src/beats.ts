import type { ReactNode } from 'react';

/** One thing that happens in a chat while the team works. `along` starts it together with the item before it. */
export type Beat =
  | { kind: 'joined'; ids: string[] }
  | { kind: 'note'; text: string }
  | { kind: 'say'; who: string; text: string; /** Facts under the message, as label and value. */ rows?: [string, string][] }
  | { kind: 'changes'; items: { product: string; field: string; from: string; to: string }[] }
  | { kind: 'work'; who: string; title: string; done: string; steps: string[]; along?: boolean; /** The employee had to give up on the last step. */ stuck?: boolean; /** Waits on this step number until it is unset. */ hold?: number; progress?: number; extra?: ReactNode };

export const TICK = 650;
const ticks = (b: Beat) => (b.kind === 'work' ? b.steps.length : b.kind === 'say' ? 2 : 1);

export interface Playback { t: number; times: { start: number; end: number }[]; total: number; shown: number; done: boolean }

/** Where every beat stands at tick t. Beats run one after another, except the ones that work side by side. */
export function playback(beats: Beat[], t: number): Playback {
  let start = 0;
  let end = 0;
  const times = beats.map((b) => {
    if (!(b.kind === 'work' && b.along)) start = end;
    end = Math.max(end, start + ticks(b));
    return { start, end: start + ticks(b) };
  });
  return { t, times, total: end, shown: times.filter((x) => x.start <= t).length, done: t >= end };
}
