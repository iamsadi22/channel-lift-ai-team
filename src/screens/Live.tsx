import { useState } from 'react';
import { ArrowRight2, Banner, Button, Card, Drawer, EmptyState, Icon, ProgressBar, Skeleton, SkeletonGroup, SuccessIcon, ViewToggle } from '@channel-lift/ui';
import { AUTOMATIONS } from '../agents';
import { Task } from '../data';
import { Glyph } from '../glyphs';
import { StatusAvatar } from '../Avatar';
import { employee, jobOf, useStore } from '../store';
import { ApprovalDrawer, Avatar, Page, PageHeader, SectionTitle, TextLink, demoState, go } from '../ui';
import { Job, nameOf, progressFor, useJobs } from '../work';
import { Board } from './LiveBoard';

/** Finished jobs shown before "Show all". */
const FEW = 8;
/** Jobs that start working at once, so there is something to watch. */
const QUICK = ['bundle', 'profit', 'week'];

/** The team's work as a board, or as a list: what happens now, what waits for the owner, and what is done. */
export function Live() {
  const { s, jobs: startable, startJob, connected, importing, setLiveView } = useStore();
  const state = demoState();
  const all = useJobs();
  const jobs = state === 'empty' ? [] : all;
  const [who, setWho] = useState('all');
  const [opened, setOpened] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const [review, setReview] = useState<string | null>(null);
  const board = s.liveView !== 'list';
  const mine = jobs.filter((j) => who === 'all' || j.who === who || j.helpers.includes(who));
  const now = mine.filter((j) => j.state === 'running');
  const later = mine.filter((j) => j.state === 'later' || j.state === 'snoozed');
  const needs = jobs.filter((j) => j.state === 'review');
  const done = mine.filter((j) => j.state === 'completed' || j.state === 'dismissed');
  const shown = more ? done : done.slice(0, FEW);
  const parts = [...new Set(shown.map((j) => partOf(j.at)))];
  const offers = connected && !importing ? [...startable].sort((a, b) => Number(QUICK.includes(b.id)) - Number(QUICK.includes(a.id))) : [];
  const next = AUTOMATIONS.filter((a) => (s.autos[a.id] ?? a.on) && (who === 'all' || a.who === who));
  const job = jobs.find((j) => j.key === opened);
  const start = (id: string) => { startJob(id); setWho('all'); };

  return (
    <Page>
      <PageHeader title="Live operations" sub="Watch your team work, and see what it finished." actions={<Button variant="secondary" onClick={() => go('chat/team')}>Open Team chat</Button>} />
      {state === 'error' && (
        <Banner tone="error" variant="subtle" action={<Button size="sm" variant="secondary" onClick={() => location.reload()}>Try again</Button>}>
          We couldn’t load the latest updates. Your team is still working; they will be back shortly.
        </Banner>
      )}
      {state === 'loading' ? (
        <SkeletonGroup label="Loading live operations" className="flex flex-col gap-4"><Skeleton className="h-11 w-80 max-w-full" /><Skeleton className="h-40 w-full" /><Skeleton className="h-96 w-full" /></SkeletonGroup>
      ) : !jobs.length ? (
        <Card surface="plain" className="border-transparent"><EmptyState title="Your team hasn’t started any work yet." body="Jobs show up here as soon as someone on your team starts one." /></Card>
      ) : (
        <>
          <div className="-mt-2 flex flex-wrap items-center justify-between gap-3">
            <ViewToggle tone="light" items={[{ key: 'board', label: 'Board' }, { key: 'list', label: 'List' }]} activeKey={board ? 'board' : 'list'} onChange={(v) => setLiveView(v as 'board' | 'list')} />
            <div role="group" aria-label="Show the work of" className="flex flex-wrap items-center gap-2">
            <button type="button" aria-pressed={who === 'all'} onClick={() => setWho('all')} className={`h-11 rounded-full px-4 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${who === 'all' ? 'bg-primary text-primary-contrast' : 'text-neutral-700 hover:bg-neutral-100'}`}>Everyone</button>
            {s.team.map((id) => (
              <button key={id} type="button" aria-label={nameOf(id)} title={nameOf(id)} aria-pressed={who === id} onClick={() => setWho(who === id ? 'all' : id)} className={`flex min-h-11 items-center gap-2 rounded-full p-1 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${who === id ? 'bg-primary-50 pr-4 text-primary ring-1 ring-primary' : 'hover:bg-primary-50'}`}><StatusAvatar id={id} size={36} />{who === id && nameOf(id)}</button>
            ))}
            </div>
          </div>

          {board ? <Board now={now} later={later} needs={mine.filter((j) => j.state === 'review')} done={done} next={next} offers={offers} onStart={start} onOpen={setOpened} onReview={setReview} /> : <>
          <section aria-label="Happening now" className="flex flex-col gap-3">
            <h2 className="flex items-center gap-2.5 text-base font-semibold text-neutral-900"><span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${now.length ? 'bg-success motion-safe:animate-pulse' : 'bg-neutral-300'}`} />Happening now{now.length > 0 && <span className="font-normal text-neutral-600">{now.length} {now.length === 1 ? 'job' : 'jobs'}</span>}</h2>
            {now.length ? <div className={`grid gap-4 ${now.length > 1 ? 'md:grid-cols-2' : ''}`}>{now.map((j) => <NowCard key={j.key} job={j} task={s.tasks.find((t) => t.status === 'working' && jobOf(t) === j.key)} onOpen={() => setOpened(j.key)} />)}</div> : (
              <div className="grid gap-6 rounded-panel border border-neutral-200 bg-white p-5 sm:p-6 md:grid-cols-2">
                <div className="flex flex-col gap-3">
                  <div><h3 className="text-base font-semibold text-neutral-900">{who === 'all' ? 'Your team is ready' : `${nameOf(who)} has no job right now`}</h3><p className="text-sm text-neutral-600">{offers.length ? 'Start a job and watch it here.' : 'New work shows up here the moment it starts.'}</p></div>
                  <div className="flex flex-col items-start gap-2">{offers.slice(0, 3).map((j) => <button key={j.id} type="button" onClick={() => start(j.id)} className="flex max-w-full items-center gap-2.5 rounded-full border border-neutral-200 bg-white py-1 pl-1 pr-4 text-left text-sm font-medium text-neutral-900 hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><Avatar id={j.lead} size={32} />{j.title}</button>)}</div>
                </div>
                {next.length > 0 && <div className="flex flex-col gap-3"><h3 className="text-base font-semibold text-neutral-900">Coming up</h3><ul className="flex flex-col gap-3">{next.map((a) => <li key={a.id} className="flex items-center gap-3 text-sm"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-cl bg-primary-50 text-primary"><Glyph name={a.glyph} /></span><span className="min-w-0"><span className="block font-medium text-neutral-900">{a.title}</span><span className="block text-neutral-600">{a.when} · {nameOf(a.who)}</span></span></li>)}</ul></div>}
              </div>
            )}
            {later.map((j) => (
              <div key={j.key} className="flex flex-wrap items-center gap-3 rounded-panel border border-neutral-200 bg-white px-4 py-3 text-sm">
                <Avatar id={j.who} size={32} />
                <div className="min-w-0 flex-1 basis-52"><h3 className="font-semibold text-neutral-900">{j.title}</h3><p className="text-neutral-600">{j.run ? 'Waiting for more days of results' : 'Snoozed until tomorrow'}</p></div>
                <TextLink onClick={() => (j.run ? go('chat/team') : setOpened(j.key))}>{j.run ? 'Continue in Team chat' : 'Details'}<span className="sr-only">: {j.title}</span></TextLink>
              </div>
            ))}
          </section>

          {needs.length > 0 && (
            <section aria-label="Needs you" className="flex flex-wrap items-center gap-4 rounded-panel border border-primary-200 bg-primary-50 p-4 sm:px-5">
              <span aria-hidden="true" className="flex -space-x-2">{[...new Set(needs.map((j) => j.who))].slice(0, 3).map((id) => <Avatar key={id} id={id} size={36} />)}</span>
              <div className="min-w-0 flex-1 basis-52"><h2 className="text-base font-semibold text-neutral-900">{needs.length} {needs.length === 1 ? 'decision waits' : 'decisions wait'} for you</h2><p className="text-sm text-neutral-700">{needs[0].title}{needs.length > 1 && `, and ${needs.length - 1} more`}</p></div>
              <Button onClick={() => go(needs.every((j) => j.run) ? 'chat/team' : 'approvals')}>Review</Button>
            </section>
          )}

          <section aria-label="Done" className="flex flex-col gap-3">
            <SectionTitle title={`Done · ${done.length}`} action={done.length > FEW && <TextLink onClick={() => setMore(!more)}>{more ? 'Show fewer' : `Show all ${done.length}`}</TextLink>} />
            {done.length ? (
              <div className="rounded-panel border border-neutral-200 bg-white p-2">
                {parts.map((part) => (
                  <div key={part}>
                    <h3 className="px-3 pb-1 pt-3 text-sm text-neutral-600">{part}</h3>
                    {shown.filter((j) => partOf(j.at) === part).map((j) => (
                      <button key={j.key} type="button" onClick={() => setOpened(j.key)} className="flex w-full items-center gap-3 rounded-cl px-3 py-2.5 text-left hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary">
                        <span className="w-10 shrink-0 text-sm tabular-nums text-neutral-600">{j.at}</span>
                        <Avatar id={j.who} size={32} />
                        <span className="flex min-w-0 flex-1 flex-col md:flex-row md:items-baseline md:gap-4"><span className={`min-w-0 text-sm font-medium md:flex-1 md:truncate ${j.state === 'completed' ? 'text-neutral-900' : 'text-neutral-600'}`}>{j.title}</span><span className="shrink-0 text-sm text-neutral-600">{j.state === 'dismissed' ? 'Not now · ' : ''}{nameOf(j.who)}{j.helpers.length > 0 && ` +${j.helpers.length}`}</span></span>
                        <Icon as={ArrowRight2} size={14} className="shrink-0 text-primary" />
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            ) : <p className="text-sm text-neutral-600">Nothing finished yet.</p>}
          </section>
          </>}
        </>
      )}
      <ApprovalDrawer id={review} onClose={() => setReview(null)} />
      {job && <Drawer open onClose={() => setOpened(null)} title={job.title} footer={<div className="flex justify-end gap-2">{!job.run && job.link && <Button variant="secondary" onClick={() => go(job.link!.path)}>{job.link.label}</Button>}<Button onClick={() => go(job.run ? 'chat/team' : `chat/${job.who}`)}>{job.run ? 'Open in Team chat' : `Ask ${nameOf(job.who)}`}</Button></div>}><JobDetails job={job} /></Drawer>}
    </Page>
  );
}

const partOf = (at: string) => (at >= '17' ? 'This evening' : at >= '12' ? 'This afternoon' : 'This morning');

/** A running job: who works, on what, and how far. A job from Team chat moves step by step. */
function NowCard({ job: j, task, onOpen }: { job: Job; task?: Task; onOpen: () => void }) {
  const { title, who, line, value, count, works } = progressFor(j, task);
  return (
    <article aria-label={title} className="flex min-w-0 flex-col gap-4 rounded-panel border border-primary-200 bg-white p-5 shadow-card">
      <div className="flex items-start gap-3.5">
        <span aria-hidden="true" className="flex shrink-0 -space-x-3">{who.slice(0, 3).map((id, i) => <span key={id} className={i ? 'hidden sm:flex' : 'flex'}><Avatar id={id} size={44} /></span>)}</span>
        <div className="min-w-0 flex-1"><h3 className="text-base font-semibold text-neutral-900">{title}</h3><p className="text-sm text-neutral-600">{who.length === 1 ? nameOf(who[0]) : `${who.length} agents`}</p></div>
        <span className="shrink-0 text-sm tabular-nums text-neutral-600">{count}</span>
      </div>
      <ProgressBar value={value} aria-label={`Progress of ${title}`} />
      <p className="text-sm text-neutral-700">{line}</p>
      {works.length > 0 && <ul className="flex flex-col gap-2.5 border-t border-neutral-100 pt-4">{works.map((w, i) => <li key={i} className={`flex items-center gap-3 text-sm ${w.on ? 'font-medium text-neutral-900' : 'text-neutral-600'}`}><span className={w.on ? 'motion-safe:animate-pulse' : w.over ? '' : 'opacity-40'}><Avatar id={w.who} size={28} /></span><span className="min-w-0 flex-1">{w.title}</span>{w.over ? <SuccessIcon className="h-[18px] w-[18px] shrink-0 text-success-800" /> : <span className="shrink-0">{w.on ? 'Working' : 'Next'}</span>}</li>)}</ul>}
      <div className="mt-auto flex gap-4"><TextLink onClick={() => go(j.run ? 'chat/team' : `chat/${j.who}`)}>{j.run ? 'Watch in Team chat' : `Ask ${nameOf(j.who)}`}</TextLink><TextLink onClick={onOpen}>Details<span className="sr-only"> of {title}</span></TextLink></div>
    </article>
  );
}

/** Everything about one job: the result, every step, who helped and which products it touched. */
function JobDetails({ job: j }: { job: Job }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3"><Avatar id={j.who} size={44} /><div className="min-w-0"><p className="text-base font-semibold text-neutral-900">{nameOf(j.who)}</p><p className="text-sm text-neutral-600">{j.helpers.length ? `With ${j.helpers.map(nameOf).join(', ')}` : employee(j.who).role}</p></div></div>
      {j.result && <p className="rounded-cl bg-surface-page px-4 py-3 text-base text-neutral-800">{j.result}</p>}
      {j.steps.length > 0 && (
        <section className="flex flex-col gap-4">
          <h3 className="text-sm font-semibold text-neutral-900">What happened</h3>
          <ol className="flex flex-col">
            {j.steps.map((st, i) => (
              <li key={st.id} className="relative flex gap-3 pb-5 last:pb-0">
                {i < j.steps.length - 1 && <span aria-hidden="true" className="absolute bottom-0 left-[13.5px] top-7 w-px bg-primary-100" />}
                <Avatar id={st.who} size={28} />
                <div className="min-w-0 flex-1 text-sm"><p className="font-medium text-neutral-900">{st.title}</p>{st.text && <p className="text-neutral-700">{st.text}</p>}<p className="mt-0.5 text-neutral-600">{nameOf(st.who)}{st.to && ` to ${nameOf(st.to)}`} · {st.at}</p></div>
              </li>
            ))}
          </ol>
        </section>
      )}
      {!!j.approval?.products.length && <section className="flex flex-col gap-2"><h3 className="text-sm font-semibold text-neutral-900">Products</h3><ul className="flex flex-wrap gap-2">{j.approval.products.map((p) => <li key={p} className="rounded-full bg-neutral-100 px-3 py-1 text-sm text-neutral-800">{p}</li>)}</ul></section>}
    </div>
  );
}
