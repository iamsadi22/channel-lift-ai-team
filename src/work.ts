// The team's work as jobs, for both views of Live operations.
import { Approval, OPS, STORE, TASKS, Task } from './data';
import { Run, jobById, sceneOf } from './jobs';
import { Activity, approvalJob, employee, jobOf, progressOf, useStore } from './store';

/** `later`: a job from Team chat that needs more days of results before anyone can go on. */
export type JobState = 'review' | 'running' | 'later' | 'completed' | 'snoozed' | 'dismissed';
export const nameOf = (id: string) => (id === 'you' ? STORE.owner : employee(id).name);

export interface Step { id: string; who: string; to?: string; title: string; text?: string; at: string }
export interface Job { key: string; who: string; helpers: string[]; state: JobState; title: string; result: string; at: string; approval?: Approval; link?: Task['link']; steps: Step[]; /** Set for a job from Team chat. */ run?: Run }

/** Requests typed in a chat and the owner's own actions aren't work of the team; they stay in the chat. */
const fromChat = (e: Activity) => e.text === 'You asked in chat.' || (e.who === 'you' && !e.job);

/** One job per job key: its tasks, the events logged against it and the decision it waits on. */
export function useJobs(): Job[] {
  const { s, open, fill, waiting, playing } = useStore();
  const eventJob = (e: Activity) => e.job ?? e.id;
  const keys = [...new Set([...s.tasks.map(jobOf), ...s.activity.map(eventJob)])];
  const published = s.runs.some((r) => r.job === 'google' && r.over);
  const jobs = keys.map((key): Job | null => {
    // The job in Team chat already tells how the feed was published.
    if (key === 't4' && published) return null;
    const run = s.runs.find((r) => r.id === key);
    const tasks = s.tasks.filter((t) => jobOf(t) === key);
    const events = s.activity.filter((e) => eventJob(e) === key);
    const approvals = s.approvals.filter((a) => approvalJob(a, s.tasks) === key);
    const openA = approvals.find((a) => open.includes(a));
    const snoozedA = approvals.find((a) => !a.decided && s.snoozed.includes(a.id));
    const declinedA = approvals.find((a) => a.decided === 'declined');
    const working = tasks.filter((t) => t.status === 'working');
    const state: JobState | null = run ? (playing.includes(run) ? 'running' : waiting.includes(run) ? 'review' : run.over ? (events.some((e) => e.title === jobById(run.job).outcome) ? 'completed' : 'dismissed') : 'later')
      : openA ? 'review'
      : working.length ? 'running'
      : snoozedA ? 'snoozed'
      : declinedA ? 'dismissed'
      : tasks.some((t) => t.status === 'waiting') ? null // its decision isn't shown yet (publishing waits for Google)
      : 'completed';
    if (!state || (state === 'completed' && events.some(fromChat))) return null;
    if (run) {
      const job = jobById(run.job);
      const people = [...new Set(run.steps.flatMap((_, i) => sceneOf(run, i).beats(run.vals).flatMap((x) => (x.kind === 'work' ? [x.who] : []))))];
      const steps = run.steps.flatMap((st, i) => { const { t, times } = progressOf(run, i); return sceneOf(run, i).beats(run.vals).flatMap((x, n): Step[] => (x.kind === 'work' && times[n].start <= t ? [{ id: `${i}.${n}`, who: x.who, title: times[n].end <= t ? x.done : x.title, text: x.steps.join(' · '), at: times[n].end <= t ? st.at : 'Now' }] : [])); });
      return { key, run, who: job.lead, helpers: people.filter((p) => p !== job.lead), state, title: state === 'completed' ? job.outcome : job.title, result: state === 'dismissed' ? 'You chose “Not now”. Nothing changed.' : 'You asked for this in Team chat.', at: run.steps[run.steps.length - 1].at, steps };
    }

    const lead = tasks.find((t) => t.id === key) ?? TASKS.find((t) => t.id === key) ?? tasks[0];
    const who = lead?.who ?? events[events.length - 1].who;
    const approval = openA ?? snoozedA ?? declinedA ?? approvals[approvals.length - 1];
    const latest = events.find((e) => e.text)?.text;
    const title = { review: fill(approval?.title ?? ''), snoozed: fill(approval?.title ?? ''), dismissed: fill(approval?.title ?? ''), running: (lead?.status === 'working' ? lead : working[0])?.title, completed: lead?.title ?? events[0].title }[state as Exclude<JobState, 'later'>]!;
    const result = {
      review: approval?.kind === 'Price' ? `Suggested price ${approval.after}. The price has not been changed.` : fill(approval?.impact ?? ''),
      snoozed: 'Snoozed until tomorrow · nothing changed',
      dismissed: 'Dismissed · nothing changed',
      running: latest ?? 'Started. The result shows here when it’s done.',
      completed: lead?.result ?? latest ?? '',
    }[state as Exclude<JobState, 'later'>];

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
  // Newest first. Equal times keep the order of the store.
  return jobs.filter((j): j is Job => j !== null).sort((a, b) => b.at.localeCompare(a.at));
}

/** How far a running job is. A job from Team chat moves step by step; a background task only has a percentage. */
export function progressFor(j: Job, task?: Task) {
  if (!j.run) {
    const value = task?.progress ?? 0;
    return { title: j.title, who: [j.who], busy: [] as { who: string; step: string }[], works: [], line: task?.handoff ?? 'The result shows here when it’s done.', value, count: `${Math.round(value)}%` };
  }
  const { t, times } = progressOf(j.run);
  const works = sceneOf(j.run).beats(j.run.vals).flatMap((b, i) => (b.kind === 'work' ? [{ who: b.who, steps: b.steps, title: t >= times[i].end ? b.done : b.title, at: t - times[i].start, over: t >= times[i].end, on: t >= times[i].start && t < times[i].end }] : []));
  const total = works.reduce((n, w) => n + w.steps.length, 0);
  const finished = works.reduce((n, w) => n + Math.max(0, Math.min(w.steps.length, w.at)), 0);
  const busy = works.filter((w) => w.on).map((w) => ({ who: w.who, step: w.steps[Math.min(w.at, w.steps.length - 1)] }));
  return {
    title: jobById(j.run.job).title, who: [...new Set(works.map((w) => w.who))], busy, works,
    line: busy.length > 1 ? `${busy.map((w) => nameOf(w.who)).join(', ').replace(/, ([^,]*)$/, ' and $1')} work side by side` : busy.length ? `${nameOf(busy[0].who)} · ${busy[0].step}` : 'Handing the work over',
    value: total ? (finished / total) * 100 : 0, count: `${finished} of ${total} steps`,
  };
}
