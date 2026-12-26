import { Fragment, ReactNode, createContext, useContext, useState } from 'react';
import { Button, Input } from '@channel-lift/ui';
import { Run, amountIn, askOf, jobById } from './jobs';
import { progressOf, useStore } from './store';
import { OpenWork, RunStatus, Said, TeamRun } from './TeamRun';

/** One piece of work in a job: the run, its scene, and the beat in it. */
export interface WorkRef { run: string; scene: number; beat: number }
export const OpenRun = createContext<((ref: WorkRef) => void) | undefined>(undefined);

/** One job in a chat: every scene so far, and the decision it waits for. `after(i)` adds what the owner wrote during scene i. */
export function JobRun({ run, small, after }: { run: Run; small?: boolean; after?: (scene: number) => ReactNode }) {
  const { answerJob, skipJob, undoJob } = useStore();
  const [amount, setAmount] = useState('');
  const n = amountIn(amount);
  const openWork = useContext(OpenRun);
  const indent = 'pl-12';
  return run.steps.map((step, i) => {
    const scene = jobById(run.job).scenes[step.scene];
    const beats = scene.beats(run.vals);
    const at = progressOf(run, i);
    const last = i === run.steps.length - 1;
    const ask = last && at.done ? askOf(run) : undefined;
    return (
      <Fragment key={i}>
        <OpenWork.Provider value={openWork && ((beat) => openWork({ run: run.id, scene: i, beat }))}>
          <TeamRun small={small} beats={beats} run={at} at={step.at} undone={run.undone?.includes(i)} onUndo={() => undoJob(run.id, i)} />
        </OpenWork.Provider>
        {after?.(i)}
        {step.said && <Said small={small} who="you" at={run.steps[i + 1].at}><p>{step.said}</p></Said>}
        {last && !at.done && <RunStatus beats={beats} run={at} onSkip={() => skipJob(run.id)} />}
        {ask?.amount && (
          <form className={`flex flex-col gap-3 sm:flex-row sm:items-end ${indent}`} onSubmit={(ev) => { ev.preventDefault(); if (n) answerJob(run.id, { to: ask.amount!.to }, ask.amount!.say(n), n); }}>
            <div className="w-full sm:max-w-xs"><Input label={`${ask.amount.label} (€)`} inputMode="decimal" placeholder={`For example, ${ask.amount.example}`} value={amount} onChange={(ev) => setAmount(ev.target.value)} /></div>
            <Button type="submit" className="self-start sm:self-auto" disabled={!n}>Use this cost</Button>
          </form>
        )}
        {ask && ask.options.length > 0 && (
          <div className={`flex flex-wrap gap-2 ${indent}`} role="group" aria-label={ask.title || 'Demo'}>
            {ask.options.map((o, k) => <Button key={o.label} variant={o.skip && ask.options.length > 1 ? 'ghost' : k || o.skip ? 'secondary' : 'primary'} onClick={() => answerJob(run.id, o)}>{o.label}</Button>)}
          </div>
        )}
      </Fragment>
    );
  });
}
