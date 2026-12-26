import { useState } from 'react';
import { Banner, Button, Card, EmptyState, Select, SelectChevronIcon, Skeleton, SkeletonGroup, StatusChip, StatusChipTone } from '@channel-lift/ui';
import { Approval, OPS, STORE, TASKS, Task } from '../data';
import { Activity, approvalJob, employee, jobOf, useStore } from '../store';
import { ApprovalDrawer, Avatar, Page, PageHeader, TextLink, demoState, go } from '../ui';

type JobState = 'review' | 'running' | 'completed' | 'snoozed' | 'dismissed';
const FILTERS: { key: 'all' | JobState; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'running', label: 'Running' },
  { key: 'review', label: 'Awaiting review' },
  { key: 'completed', label: 'Completed' },
];
const STATE: Record<JobState, { label: string; tone: StatusChipTone }> = {
  review: { label: 'Awaiting your review', tone: 'warning' },
  running: { label: 'Running', tone: 'info' },
  completed: { label: 'Completed', tone: 'success' },
  snoozed: { label: 'Snoozed', tone: 'neutral' },
  dismissed: { label: 'Dismissed', tone: 'neutral' },
};
// Review first, then running, then finished work; dismissed and snoozed sink to the bottom.
const ORDER: JobState[] = ['review', 'running', 'completed', 'snoozed', 'dismissed'];

const nameOf = (id: string) => (id === 'you' ? STORE.owner : employee(id).name);

interface Step { id: string; who: string; to?: string; title: string; text?: string; at: string }
interface Job { key: string; who: string; helpers: string[]; state: JobState; title: string; result: string; at: string; approval?: Approval; link?: Task['link']; steps: Step[] }

/** One job per job key: its tasks, the events logged against it and the decision it waits on. */
function useJobs(): Job[] {
  const { s, open, fill } = useStore();
  const eventJob = (e: Activity) => e.job ?? e.id;
  const keys = [...new Set([...s.tasks.map(jobOf), ...s.activity.map(eventJob)])];
  const jobs = keys.map((key): Job | null => {
    const tasks = s.tasks.filter((t) => jobOf(t) === key);
    const events = s.activity.filter((e) => eventJob(e) === key);
    const approvals = s.approvals.filter((a) => approvalJob(a, s.tasks) === key);
    const openA = approvals.find((a) => open.includes(a));
    const snoozedA = approvals.find((a) => !a.decided && s.snoozed.includes(a.id));
    const declinedA = approvals.find((a) => a.decided === 'declined');
    const working = tasks.filter((t) => t.status === 'working');
    const state: JobState | null = openA ? 'review'
      : working.length ? 'running'
      : snoozedA ? 'snoozed'
      : declinedA ? 'dismissed'
      : tasks.some((t) => t.status === 'waiting') ? null // its decision isn't shown yet (publishing waits for Google)
      : 'completed';
    if (!state) return null;

    const lead = tasks.find((t) => t.id === key) ?? TASKS.find((t) => t.id === key) ?? tasks[0];
    const who = lead?.who ?? events[events.length - 1].who;
    const approval = openA ?? snoozedA ?? declinedA ?? approvals[approvals.length - 1];
    const latest = events.find((e) => e.text)?.text;
    const title = { review: fill(approval?.title ?? ''), snoozed: fill(approval?.title ?? ''), dismissed: fill(approval?.title ?? ''), running: (lead?.status === 'working' ? lead : working[0])?.title, completed: lead?.title ?? events[0].title }[state]!;
    const result = {
      review: approval?.kind === 'Price' ? `Suggested price ${approval.after}. The price has not been changed.` : fill(approval?.impact ?? ''),
      snoozed: 'Snoozed until tomorrow · nothing changed',
      dismissed: 'Dismissed · nothing changed',
      running: latest ?? 'Started. The result shows here when it’s done.',
      completed: lead?.result ?? latest ?? '',
    }[state];

    // History, oldest first: the morning's seed by time (events plus finished work not already logged: same title, or same
    // person and minute), then what was logged since in the order it happened (the real clock can read earlier than the seed).
    const seeded = events.filter((e) => OPS.some((o) => o.id === e.id));
    const steps: Step[] = [
      ...[
        ...seeded,
        ...tasks.filter((t) => t.status === 'done' && !events.some((e) => e.title === t.title || (e.who === t.who && e.at === t.time))).map((t) => ({ id: t.id, who: t.who, title: t.title, at: t.time ?? '' })),
      ].sort((a, b) => a.at.localeCompare(b.at)),
      ...events.filter((e) => !seeded.includes(e)).reverse(),
    ];
    working.forEach((t) => steps.push({ id: t.id, who: t.who, title: `Working on it: ${t.title.charAt(0).toLowerCase()}${t.title.slice(1)}`, at: 'Now' }));

    const people = [...tasks.map((t) => t.who), ...events.flatMap((e) => [e.who, e.to ?? ''])];
    return {
      key, who, state, title, result, approval, steps,
      helpers: [...new Set(people)].filter((p) => p && p !== who && p !== 'you'),
      at: steps.filter((x) => x.at !== 'Now').pop()?.at ?? '',
      link: lead?.link ?? tasks.find((t) => t.link)?.link,
    };
  });
  return jobs
    .filter((j): j is Job => j !== null)
    .sort((a, b) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state)); // stable: within a state, newest first as the store keeps it
}

export function Live() {
  const { s } = useStore();
  const state = demoState();
  const all = useJobs();
  const jobs = state === 'empty' ? [] : all;
  const [filter, setFilter] = useState<'all' | JobState>('all');
  const [who, setWho] = useState('all');
  const [review, setReview] = useState<string | null>(null);
  const count = (st: JobState) => jobs.filter((j) => j.state === st).length;
  const shown = jobs.filter(
    (j) => (filter === 'all' || j.state === filter) && (who === 'all' || j.who === who || j.helpers.includes(who)),
  );
  const people = [...new Set([...s.team, ...jobs.map((j) => j.who)])].filter((id) => id !== 'you');

  return (
    <Page>
      <PageHeader title="Activity" sub="What your team did and where each job stands. Ask your team in Team chat; decide in Approvals." />
      {state === 'error' && (
        <Banner tone="error" variant="subtle" action={<Button size="sm" variant="secondary" onClick={() => location.reload()}>Try again</Button>}>
          We couldn’t load the latest activity. Your team is still working; updates will be back shortly.
        </Banner>
      )}
      {state === 'loading' ? (
        <SkeletonGroup label="Loading activity" className="flex flex-col gap-4">
          <Skeleton className="h-5 w-56" />
          <Skeleton className="h-9 w-80 max-w-full" />
          <Skeleton className="h-96 w-full" />
        </SkeletonGroup>
      ) : !jobs.length ? (
        <Card surface="plain" className="border-transparent">
          <EmptyState title="Your team hasn’t started any work yet." body="Jobs show up here as soon as someone on your team starts one." />
        </Card>
      ) : (
        <section className="flex flex-col gap-4" aria-label="Jobs">
          <p className="text-sm text-neutral-700">
            <TextLink onClick={() => go('approvals')}>{count('review')} awaiting review</TextLink>
            <span className="text-neutral-500"> · </span>
            {count('running')} running
          </p>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
              {FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  aria-pressed={filter === f.key}
                  onClick={() => setFilter(f.key)}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium ${filter === f.key ? 'bg-primary text-white' : 'text-neutral-700 hover:bg-neutral-100'}`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <Select
              aria-label="Filter by teammate"
              className="w-44"
              value={who}
              onChange={(e) => setWho(e.target.value)}
              options={[{ value: 'all', label: 'All teammates' }, ...people.map((id) => ({ value: id, label: employee(id).name }))]}
            />
          </div>
          {shown.length ? (
            <Card surface="plain" className="divide-y divide-neutral-100 border-transparent">
              {shown.map((j) => <JobRow key={j.key} job={j} onReview={setReview} />)}
            </Card>
          ) : (
            <Card surface="plain" className="border-transparent">
              <EmptyState title="Nothing here right now" body="No jobs match this filter. Try All." />
            </Card>
          )}
        </section>
      )}
      <ApprovalDrawer id={review} onClose={() => setReview(null)} />
    </Page>
  );
}

function JobRow({ job: j, onReview }: { job: Job; onReview: (id: string) => void }) {
  const e = employee(j.who);
  const quiet = j.state === 'snoozed' || j.state === 'dismissed';
  return (
    <article className="flex flex-col gap-3 px-4 py-4 sm:px-5">
      <div className="flex items-start gap-3">
        <Avatar id={j.who} size={36} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="text-xs text-neutral-600">
            {e.name}
            {j.helpers.length > 0 && <> · With {j.helpers.map(nameOf).join(', ')}</>}
          </p>
          <h3 className={`text-base font-medium ${quiet ? 'text-neutral-600' : 'text-neutral-900'}`}>{j.title}</h3>
          {j.result && <p className="text-sm text-neutral-700">{j.result}</p>}
        </div>
        <StatusChip tone={STATE[j.state].tone} size="sm" className="hidden shrink-0 sm:inline-flex">{STATE[j.state].label}</StatusChip>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pl-12">
        <StatusChip tone={STATE[j.state].tone} size="sm" className="sm:hidden">{STATE[j.state].label}</StatusChip>
        {j.state === 'review' && j.approval && <Button size="sm" variant="secondary" onClick={() => onReview(j.approval!.id)}>Review</Button>}
        {j.state === 'completed' && j.link && <TextLink onClick={() => go(j.link!.path)}>{j.link.label}</TextLink>}
        {j.state === 'running' && <TextLink onClick={() => go(`chat/${j.who}`)}>Ask {e.name}</TextLink>}
        {j.at && <span className="text-xs text-neutral-500">{j.state === 'completed' ? 'Finished' : 'Last update'} {j.at}</span>}
      </div>
      <div className="flex flex-col gap-2 pl-12">
        <details className="group">
          <summary className="flex w-fit cursor-pointer list-none items-center gap-1 text-sm text-neutral-700 marker:hidden hover:text-primary">
            View history <SelectChevronIcon className="-rotate-90 transition-transform group-open:rotate-0" />
          </summary>
          <ol className="mt-2 flex flex-col gap-3 border-l border-neutral-200 pl-4">
            {j.steps.map((st) => (
              <li key={st.id} className="flex gap-3">
                <Avatar id={st.who} size={24} />
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-neutral-600">
                    {nameOf(st.who)}
                    {st.to && <> to {nameOf(st.to)}</>}
                    <span className="text-neutral-500"> · {st.at}</span>
                  </p>
                  <p className="text-sm font-medium text-neutral-900">{st.title}</p>
                  {st.text && <p className="text-sm text-neutral-700">{st.text}</p>}
                </div>
              </li>
            ))}
          </ol>
        </details>
        {j.approval && j.approval.products.length > 0 && (
          <details className="group">
            <summary className="flex w-fit cursor-pointer list-none items-center gap-1 text-sm text-neutral-700 marker:hidden hover:text-primary">
              View affected products <SelectChevronIcon className="-rotate-90 transition-transform group-open:rotate-0" />
            </summary>
            <p className="mt-2 text-sm text-neutral-700">{j.approval.products.join(', ')}</p>
          </details>
        )}
      </div>
    </article>
  );
}
