import { Badge, Button, Card, EmptyState, ProgressBar, Spinner, SuccessIcon, useToast } from '@channel-lift/ui';
import { GoalStep } from '../goals';
import { Glyph } from '../glyphs';
import { Menu } from '../Menu';
import { employee, useStore } from '../store';
import { Avatar, Page, PageHeader, SampleNote, TextLink, demoState, go } from '../ui';
import { AddButton } from './Marketplace';

type View = ReturnType<typeof useStore>['goals'][number];

/** Business goals: what the store could reach, which agents do it, and how far they are. */
export function Growth() {
  const { goals, showGoals } = useStore();
  const shown = demoState() === 'empty' ? [] : goals.filter((g) => !g.hidden);
  const hidden = goals.filter((g) => g.hidden).length;
  return (
    <Page>
      <PageHeader title="Growth ideas" sub="Choose a goal and give each step to the right agent. Nothing goes live without your yes." actions={<Button variant="secondary" onClick={() => go('channels')}>Sales channels</Button>} />
      {shown.length ? (
        <div className="grid items-stretch gap-4 md:grid-cols-2">{shown.map((g) => <GoalCard key={g.id} goal={g} />)}</div>
      ) : (
        <Card surface="plain" className="border-transparent"><EmptyState title="No goals right now" body="Lifty adds them as your store grows." /></Card>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3"><SampleNote />{hidden > 0 && <TextLink onClick={showGoals}>Show {hidden} hidden {hidden === 1 ? 'goal' : 'goals'}</TextLink>}</div>
    </Page>
  );
}

function GoalCard({ goal: g }: { goal: View }) {
  const { s, setPriority, explore, hideGoal } = useStore();
  const toast = useToast();
  const total = g.steps.length;
  const reached = g.done === total;
  const first = s.priority === g.id && !reached;
  return (
    <article aria-label={g.title} className={`flex min-w-0 flex-col gap-4 rounded-panel border bg-white p-5 sm:p-6 ${first ? 'border-primary' : 'border-neutral-200'}`}>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-start gap-2">
          <h2 className="min-w-0 flex-1 text-lg font-semibold text-neutral-900">{g.title}</h2>
          <span className={`rounded-full px-2.5 py-1 text-sm font-semibold tabular-nums ${reached ? 'bg-success-25 text-success-800' : 'bg-primary-50 text-primary'}`}><span aria-hidden="true">{g.done}/{total}</span><span className="sr-only">{g.done} of {total} steps done</span></span>
          <Menu align="end" label={`More for ${g.title}`} triggerClass="flex h-8 w-8 items-center justify-center rounded-cl text-neutral-600 hover:bg-neutral-100" trigger={<span aria-hidden="true" className="text-lg leading-none">⋯</span>} items={[
            { id: 'ask', label: 'Talk it through with Lifty', icon: <Glyph name="msgs" />, onSelect: () => { explore(g); go('chat/lifty'); } },
            { id: 'later', label: 'Not now', sub: 'Hide it for 30 days', onSelect: () => { hideGoal(g.id, 30); toast.show({ tone: 'success', message: 'Hidden for 30 days' }); } },
            { id: 'never', label: 'Dismiss', onSelect: () => { hideGoal(g.id); toast.show({ tone: 'success', message: 'Goal dismissed' }); } },
          ]} />
        </div>
        <p className="text-base text-neutral-700">{g.text}</p>
        <p className="text-sm text-neutral-600">{g.why}</p>
      </div>
      <ProgressBar value={(g.done / total) * 100} aria-label={`Progress of ${g.title}`} />
      <ul className="divide-y divide-neutral-100">{g.steps.map((x, i) => <Step key={x.title} step={x} state={g.states[i]} blocked={i > 0 && x.job === g.steps[i - 1].job && g.states[i - 1] !== 'done'} />)}</ul>
      <div className="mt-auto flex min-h-9 items-center">
        {reached ? <Badge variant="success">Goal reached</Badge> : first ? <Badge variant="brand">Current priority</Badge> : <TextLink onClick={() => { setPriority(g.id); toast.show({ tone: 'success', message: 'This goal now comes first on Today' }); }}>Set as priority<span className="sr-only">: {g.title}</span></TextLink>}
      </div>
    </article>
  );
}

/** `blocked`: the same job does an earlier step first. */
function Step({ step: { title, who, job }, state, blocked }: { step: GoalStep; state: View['states'][number]; blocked: boolean }) {
  const { startJob, connected, continueSetup, importing } = useStore();
  const e = employee(who);
  const start = () => {
    if (!connected) return continueSetup();
    startJob(job!);
    go('chat/team');
  };
  const name = <span className="sr-only">: {title}</span>;
  return (
    <li className="flex items-center gap-3 py-3.5">
      <Avatar id={who} size={44} />
      <div className="min-w-0 flex-1"><p className="text-sm font-semibold text-neutral-900">{title}</p><p className="text-sm text-neutral-600">{e.name}</p></div>
      {state === 'done' ? <span className="flex shrink-0 items-center gap-1.5 text-sm font-medium text-success-800"><SuccessIcon className="h-[18px] w-[18px]" />Done</span>
        : blocked ? <span className="shrink-0 text-sm text-neutral-600">After that</span>
        : state === 'waiting' ? <Button size="sm" onClick={() => go('chat/team')}>Needs you{name}</Button>
        : state === 'busy' ? (job ? <Button size="sm" variant="secondary" leadingIcon={<Spinner size={14} />} onClick={() => go('chat/team')}>Working{name}</Button> : <span className="flex shrink-0 items-center gap-1.5 text-sm text-neutral-600"><Spinner size={14} />Working</span>)
        : state === 'add' ? <AddButton id={who} size="sm" secondary label={`Add · €${e.price}/mo`} onAdded={() => {}} />
        : <Button size="sm" variant="secondary" disabled={importing} onClick={start}>Start{name}</Button>}
    </li>
  );
}
