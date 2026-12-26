import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { Facts, Group, MadeBy, NEVER, answer } from './agents';
import { TICK, playback } from './beats';
import { ChannelId, progressOfJobs } from './boards';
import type { AuthState, ServiceId } from './Ecosystem';
import { Choice, JOBS, Job, Run, Vals, amountIn, askOf, jobById, sceneOf } from './jobs';
import { GOALS, Goal, GoalStep } from './goals';
import { APPROVALS, Approval, CHAT, EMPLOYEES, Employee, Level, Message, OPS, Op, REPLIES, STORE, TASKS, Task } from './data';

const KEY = 'cl-ai-team-v9';
const SAMPLE_STORE = STORE.name;

export type Activity = Op;

/** One answer in the setup chat: as the owner said it, and the option it stands for. */
export interface SetupAnswer { text: string; value: string; at: string }
/** Answers in setup: three questions, connecting the store, then yes to the first feed. */
const CONNECTED = 4;
const SETUP_DONE = 5;
/** Answers for a sample account. */
const SETUP_SAMPLE = ['My own store', 'Clothing & outdoor', 'Shopify', 'Connect my store', 'Build my Google Shopping feed'];

/** The job a task belongs to: its job key, or its own id. */
export const jobOf = (t: Task) => t.job ?? t.id;
/** The job a decision belongs to. Seed tasks count too, because declining removes the task. */
export const approvalJob = (a: Approval, tasks: Task[]) => {
  const t = [...tasks, ...TASKS].find((x) => x.approvalId === a.id);
  return a.job ?? (t ? jobOf(t) : a.id);
};

export interface Company { id: string; name: string; address1?: string; address2?: string; postal?: string; city?: string; country?: string }
/** What belongs to the owner's account. Everything else in State belongs to the open store. */
interface Account {
  owner: string;
  /** From sign-up; a sign-in with Google and the like gives none in this prototype. */
  email?: string;
  companies: Company[];
  /** The open store, and all of the owner's stores in the order they were added. The demo store is not in the list. */
  storeId: string;
  storeIds: string[];
  /** The stores that aren't open, each with its own team, chats, decisions and progress. */
  shelf: Record<string, StoreState>;
  /** The menu shows icons only. */
  slim: boolean;
}
type StoreState = Omit<State, keyof Account>;
export const DEMO = 'demo';

interface State extends Account {
  stage: 'signup' | 'login' | 'onboarding' | 'app';
  /** The company this store belongs to. */
  company: string;
  /** Notifications the owner has read. */
  read: string[];
  /** The store's name, once the owner gave one; empty shows the sample name. */
  client: string;
  team: string[];
  approvals: typeof APPROVALS;
  tasks: Task[];
  chat: Record<string, Message[]>;
  perms: Record<string, Level>;
  dismissed: string[];
  /** Decisions put off until tomorrow; they leave Today and Approvals. */
  snoozed: string[];
  /** False for a newly onboarded store: the feed is created, Google is not connected yet. */
  google: boolean;
  activity: Activity[];
  prices: Record<string, number>;
  /** Messages read per room, counted when the room was last open. Newer ones show as unread. */
  seen: Record<string, number>;
  /** The catalog import: products read so far, and products that failed and wait for a retry. */
  catalog: { total: number; read: number; failed: number };
  /** Where the products come from, picked in onboarding. */
  source: SourceId;
  /** Live operations opens as a board until the owner picks the list. */
  liveView?: 'board' | 'list';
  /** The goal the owner put first; its jobs come first on Today. */
  priority?: string;
  /** Goals hidden until this time (ms); Dismiss hides for good. */
  ideas: Record<string, number>;
  /** House rules: one sentence each, checked by every employee before suggesting. */
  rules: string[];
  /** Away mode: the day the owner is back (yyyy-mm-dd), or null. */
  away: string | null;
  /** Permission keys an employee already offered to take over; each is offered once. */
  offered: string[];
  /** Jobs handed to the team in Team chat, oldest first. */
  runs: Run[];
  /** Agents the owner created. They stay here after leaving the team, so old messages keep their name. */
  made: Employee[];
  /** Chats with several agents, next to the Store team. */
  groups: Group[];
  /** Chats at the top of the list, and chats without unread marks. */
  pinned: string[];
  muted: string[];
  /** The owner's own instructions per agent. */
  notes: Record<string, string>;
  /** Automations switched on or off by the owner (AUTOMATIONS in agents.ts). */
  autos: Record<string, boolean>;
  /** The owner has used Channel Lift for a while, so Today is the daily briefing. */
  active: boolean;
  /** Demo: what to return to after looking at Today as a new owner. */
  before?: StoreState;
  /** What the owner answered in setup, so they can skip or log out and carry on later. Null for an account that never started it. */
  setup: { answers: SetupAnswer[]; clientAt: string; /** The job they picked on the start screen (Job.id in jobs.ts). */ goal?: string; /** The product source they picked there, before setup asked. */ source?: string; /** The store connection while the owner approves it in their store's admin; cleared once connected. */ auth?: AuthState } | null;
  /** Channels the owner added, oldest first. A channel shows in the store ecosystem only once it is here. */
  channels: ChannelId[];
  /** Services the owner connected (Google Ads, Google Analytics): they report back, they get no feed. */
  services: ServiceId[];
}

const fresh = (): State => ({
  stage: 'signup',
  owner: STORE.owner,
  companies: [{ id: 'c1', name: 'My company' }],
  storeId: 'main',
  storeIds: ['main'],
  shelf: {},
  slim: false,
  company: 'c1',
  read: [],
  client: '',
  team: EMPLOYEES.filter((e) => e.inHouse).map((e) => e.id),
  approvals: APPROVALS.map((a) => ({ ...a })),
  tasks: TASKS.map((t) => ({ ...t })),
  chat: structuredClone(CHAT),
  perms: Object.fromEntries(EMPLOYEES.flatMap((e) => e.perms.map((p) => [`${e.id}.${p.id}`, p.level]))),
  dismissed: [],
  snoozed: [],
  google: false,
  activity: OPS.map((o) => ({ ...o })),
  prices: {},
  seen: {},
  catalog: { total: STORE.products, read: STORE.products, failed: 0 },
  source: 'shopify',
  ideas: {},
  rules: ['Never go below 30% margin'],
  away: null,
  offered: [],
  runs: [],
  made: [],
  groups: [],
  pinned: ['team'],
  muted: [],
  notes: {},
  autos: {},
  active: false,
  setup: null,
  channels: [],
  services: [],
});

function load(): State {
  try {
    const saved = localStorage.getItem(KEY);
    if (!saved) return fresh();
    const st: State = { ...fresh(), ...JSON.parse(saved) };
    // Greetings come from the data, so a saved account shows the current ones.
    for (const [room, [first]] of Object.entries(CHAT)) if (room !== 'team') st.chat[room] = st.chat[room]?.map((m) => (m.id === first.id ? { ...m, text: first.text } : m));
    return st;
  } catch {
    return fresh();
  }
}

/** A finished Google job, for the example day and for accounts that did setup earlier. */
export const SAMPLE_RUN: Run = {
  id: 'sample-google', job: 'google', over: true,
  vals: { owner: STORE.owner, source: 'Shopify', eligible: STORE.products - 4, blocked: 4, hired: [], google: false, setup: true, coloured: true },
  steps: ['details', 'checked', 'ready', 'sent', 'answers', 'fixed'].map((scene) => ({ scene, at: '08:00', t: 10000, picked: true as const })),
};
/** The same account with setup done and the products on Google. */
const setUp = (st: State): State => ({
  ...st,
  stage: 'app',
  google: true,
  runs: [SAMPLE_RUN],
  approvals: st.approvals.map((a) => (a.id === 'a1' || a.id === 'a3' ? { ...a, decided: 'approved' as const } : a)),
  tasks: st.tasks.map((t) => (['t2', 't4', 't6'].includes(t.id) ? { ...t, title: t.outcome ?? t.title, status: 'done' as const, progress: 100, time: '08:00' } : t)),
});

const accountOf = ({ owner, email, companies, storeId, storeIds, shelf, slim }: State): Account => ({ owner, email, companies, storeId, storeIds, shelf, slim });
const storeOf = ({ owner: _o, email: _e, companies: _c, storeId: _i, storeIds: _s, shelf: _h, slim: _l, ...store }: State): StoreState => store;
/** Puts the open store away and opens another one where it was left. The demo store starts as a store that has been running for a while. */
const openStore = (st: State, id: string, start?: StoreState): State => {
  if (id === st.storeId) return st;
  const { [id]: saved, ...shelf } = st.shelf;
  const next = start ?? saved ?? { ...storeOf(setUp(fresh())), active: true, client: 'Demo store' };
  return { ...fresh(), ...next, stage: next.stage === 'onboarding' ? 'onboarding' : 'app', ...accountOf(st), storeId: id, shelf: { ...shelf, [st.storeId]: { ...storeOf(st), stage: 'app' } } };
};

/** The three kinds of owner Today is made for. */
export type View = 'new' | 'first' | 'active';

export const now = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
let seq = 0;
const uid = (p: string) => `${p}${Date.now().toString(36)}${seq++}`;

/** What to call the owner: the first word that isn't an initial, so "A S M Nasim" and "J. Smith" become Nasim and Smith. */
export function shortName(full: string): string {
  const words = full.trim().split(/\s+/);
  return words.find((w) => !w.includes('.') && w.length > 1) ?? full.trim();
}
console.assert(shortName('A S M Nasim') === 'Nasim' && shortName('A.S.M. Nasim') === 'Nasim' && shortName('Sadia Rahman') === 'Sadia' && shortName('J. Smith') === 'Smith' && shortName('A') === 'A', 'shortName');

/** Agents the owner created; the store keeps it in step with the saved state. */
let madeAgents: Employee[] = [];
export const employee = (id: string) => (EMPLOYEES.find((e) => e.id === id) ?? madeAgents.find((e) => e.id === id))!;
export const allAgents = () => [...EMPLOYEES, ...madeAgents];

/** Which employee a message calls with @: the full name, or just its first word ("@feed"). */
export function mentioned(text: string, among: string[]): string | undefined {
  const at = text.match(/@(.+)/)?.[1].toLowerCase();
  if (!at) return undefined;
  return among.find((id) => at.startsWith(employee(id).name.toLowerCase()) || at.split(/\W/)[0] === id || at.split(/\W/)[0] === employee(id).name.split(' ')[0].toLowerCase());
}
/** The message without the @name in front. */
export const withoutMention = (text: string) => allAgents().reduce((t, e) => t.replace(`@${e.name}`, ''), text).replace(/@\w+\s*/, '').trim();

/** Feed of the products read so far (248 by default): 8 blocked by a missing barcode until t2 finishes, 4 by a missing colour until t6 finishes. */
export function feedCounts(tasks: Task[], products = STORE.products) {
  const done = (id: string) => tasks.find((t) => t.id === id)?.status === 'done';
  const blocked = Math.min(products, (done('t2') ? 0 : 8) + (done('t6') ? 0 : 4));
  return { eligible: products - blocked, blocked, barcodes: done('t2') ? 0 : 8, colours: done('t6') ? 0 : 4 };
}
console.assert(feedCounts([]).eligible === 236 && feedCounts([]).blocked === 12 && feedCounts([], 5).eligible === 0, 'feedCounts');

export type SourceId = 'shopify' | 'woocommerce' | 'file';
/** How each product source shows in the app: its SourceIcon kind and the line under the store name. */
export const SOURCES: Record<SourceId, { kind: 'shopify' | 'woocommerce' | 'file'; name: string; detail: string }> = {
  shopify: { kind: 'shopify', name: 'Shopify', detail: STORE.domain },
  woocommerce: { kind: 'woocommerce', name: 'WooCommerce', detail: 'northwind-outdoor.com' },
  file: { kind: 'file', name: 'File or sheet', detail: 'CSV, XML or Sheet' },
};

export const count = (n: number) => n.toLocaleString('en-IE');
/** A yyyy-mm-dd date as "14 August". */
export const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
/** Products read per timer tick in the ?catalog=large demo. */
const BATCH = 1240;
const DAY = 24 * 60 * 60 * 1000;


/** Where the current scene of a job stands. */
export const progressOf = (r: Run, i = r.steps.length - 1) => playback(sceneOf(r, i).beats(r.vals), r.steps[i].t);
const playing = (r: Run) => !r.over && !progressOf(r).done;
/** The question is on screen, even if its last words are still being typed. */
const asked = (r: Run) => !r.over && progressOf(r).shown === sceneOf(r).beats(r.vals).length;
const waits = (r: Run) => !r.over && !playing(r);
/** Scenes that end a job without doing it, so the owner can start it again. */
const PUT_OFF = ['later', 'wait'];
const finishedJob = (r: Run) => r.over && !PUT_OFF.includes(r.steps[r.steps.length - 1].scene);

/** Who works right now in a job that is playing. */
const busyIn = (r: Run) => {
  const beats = sceneOf(r).beats(r.vals);
  const { t, times } = progressOf(r);
  return beats.flatMap((b, i) => ((b.kind === 'work' || b.kind === 'say') && times[i].start <= t && t < times[i].end ? [b.who] : []));
};
/** Agents in a chat with several of them; undefined for a private chat. */
export const membersOf = (st: { team: string[]; groups: Group[] }, room: string) => (room === 'team' ? st.team : st.groups.find((g) => g.id === room)?.members);
/** What an agent may be allowed to do alone. */
export const smallPerms = (id: string) => (NEVER[id] ? [] : employee(id).perms.filter((p) => !p.locked));

function useStoreValue() {
  const [s, set] = useState<State>(load);
  madeAgents = s.made;
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(s));
  }, [s]);

  const post = (st: State, room: string, from: string, text: string, extra?: Partial<Message>): State => ({
    ...st,
    chat: { ...st.chat, [room]: [...(st.chat[room] ?? []), { id: uid('m'), from, text, at: now(), ...extra }] },
  });
  const log = (st: State, job: string | undefined, who: string, title: string, to?: string, text?: string): State => ({ ...st, activity: [{ id: uid('a'), job, who, to, title, text, at: now() }, ...st.activity].slice(0, 40) });

  const importTitle = (read: number, total: number) => (read >= total ? `All ${count(total)} products read and checked` : `Reading your catalog · ${count(read)} of ${count(total)} products`);
  /** Upserts the import job's task, at the top of the list. */
  const withImportTask = (st: State, read: number, total: number): State => {
    const task: Task = { id: 'import', who: 'feed', title: importTitle(read, total), status: read >= total ? 'done' : 'working', progress: Math.round((read / total) * 100), time: read >= total ? now() : undefined, result: read >= total ? 'Every product is read and checked against Google’s rules. Feed counts are final.' : undefined, link: { label: 'Open products', path: 'products' } };
    return { ...st, tasks: [task, ...st.tasks.filter((t) => t.id !== 'import')] };
  };
  /** One batch of the catalog import; failed products are retried once the rest are read. */
  const tickImport = (st: State): State => {
    const c = st.catalog;
    if (c.read >= c.total) return st;
    let next = st;
    const cap = c.total - c.failed;
    let read = Math.min(cap, c.read + BATCH);
    let failed = c.failed;
    if (c.read >= cap) {
      read = c.total;
      failed = 0;
      next = log(next, 'import', 'feed', 'Retried the products that couldn’t be read', undefined, `${count(c.failed)} products read on the second try.`);
    }
    if (c.read === 0) next = log(next, 'import', 'feed', `Checked the first ${count(read)} products`, undefined, 'The Feed Specialist checks each batch as it arrives. Feed counts are so far.');
    next = withImportTask({ ...next, catalog: { ...c, read, failed } }, read, c.total);
    if (read >= c.total) next = log(post(next, 'team', 'feed', `All ${count(c.total)} products read and checked.`, { kind: 'activity' }), 'import', 'feed', importTitle(read, c.total), undefined, 'Feed counts are final.');
    return next;
  };

  // The team keeps working: running tasks move forward and finish on their own. A catalog import also runs during onboarding.
  const importing = s.catalog.read < s.catalog.total;
  useEffect(() => {
    if (s.stage !== 'app' && !importing) return;
    const timer = setInterval(() => {
      set((prev) => {
        const st = tickImport(prev);
        if (st.stage !== 'app') return st;
        let next = st;
        const tasks = st.tasks.map((t) => {
          if (t.status !== 'working' || t.id === 'import') return t;
          const progress = Math.min(100, (t.progress ?? 0) + 7);
          if (progress < 100) return { ...t, progress };
          const outcome = t.outcome ?? t.title;
          next = log(post(next, 'team', t.who, `Done: ${outcome.charAt(0).toLowerCase()}${outcome.slice(1)}.`, { kind: 'activity', evidence: t.result ? [t.result] : undefined }), jobOf(t), t.who, outcome, undefined, t.result);
          return { ...t, title: outcome, status: 'done' as const, progress: 100, time: now() };
        });
        // Newest first: a task that just finished moves above the older finished ones.
        const finished = tasks.filter((t, i) => t.status === 'done' && st.tasks[i].status !== 'done');
        return { ...next, tasks: [...finished, ...tasks.filter((t) => !finished.includes(t))] };
      });
    }, 5000);
    return () => clearInterval(timer);
  }, [s.stage, importing]);

  /** `quiet` leaves the chat alone when the decision was made in a job there. */
  const decided = (st: State, id: string, decision: 'approved' | 'declined', always = false, quiet = false): State => {
      const a = st.approvals.find((x) => x.id === id)!;
      const job = approvalJob(a, st.tasks);
      let next: State = { ...st, approvals: st.approvals.map((x) => (x.id === id ? { ...x, decided: decision } : x)) };
      if (decision === 'approved') {
        next = {
          ...next,
          tasks: next.tasks.map((t) => (t.approvalId === id ? { ...t, status: 'working' as const, progress: 10 } : t)),
        };
        if (a.kind === 'Price') next.prices = { ...next.prices, 'Alpine 30L backpack': 119 };
        if (always && a.alwaysPerm) next.perms = { ...next.perms, [a.alwaysPerm]: 'tell' };
        // Earned trust: after a run of approvals with no changes, the employee offers once to do this kind alone.
        if (a.alwaysPerm && next.perms[a.alwaysPerm] === 'ask' && !next.offered.includes(a.alwaysPerm)) {
          next = post({ ...next, offered: [...next.offered, a.alwaysPerm] }, a.from, a.from, `Thanks. That’s 12 suggestions like this in a row that you approved without changing anything. Shall I do this kind myself from now on and tell you after? You can undo each one. Prices, money and publishing still wait for you.`, { offer: a.alwaysPerm });
        }
        const review = a.kind === 'Review';
        if (!quiet) next = post(next, 'team', a.from, review ? `Thanks @${STORE.owner}. Connect Google from Sales channels whenever you’re ready.` : `Thanks @${STORE.owner}. On it: ${a.title.charAt(0).toLowerCase()}${a.title.slice(1)}.`);
        next = log(next, job, a.from, review ? 'You reviewed the created feed' : a.title, undefined, review ? 'Google is not connected yet.' : `You approved it. ${employee(a.from).name} started.`);
      } else {
        next = { ...next, tasks: next.tasks.filter((t) => t.approvalId !== id) };
        next = post(next, a.from, a.from, `Understood, I won’t do that. Tell me if you want something different.`);
        next = log(next, job, a.from, a.title, undefined, 'You dismissed it. Nothing changed.');
      }
      return next;
    };
  const decide = (id: string, decision: 'approved' | 'declined', always = false) => set((st) => decided(st, id, decision, always));

  /** Ends a run that has nothing left to do or ask, and leaves its chat entry where it finished. */
  const settle = (st: State, id: string): State => {
    const r = st.runs.find((x) => x.id === id)!;
    if (playing(r) || askOf(r)) return st;
    const over = { ...r, over: true as const };
    const mine = st.chat.team.find((m) => m.run === id)!;
    const next = { ...st, runs: st.runs.map((x) => (x.id === id ? over : x)), chat: { ...st.chat, team: [...st.chat.team.filter((m) => m !== mine), mine] } };
    return finishedJob(over) ? log(next, id, jobById(r.job).lead, jobById(r.job).outcome, undefined, 'Every step is in the Store team chat.') : next;
  };
  const editRun = (st: State, id: string, edit: (r: Run) => Run): State => ({ ...st, runs: st.runs.map((r) => (r.id === id ? edit(r) : r)) });
  const atStep = (r: Run, edit: Partial<Run['steps'][number]>): Run => ({ ...r, steps: [...r.steps.slice(0, -1), { ...r.steps[r.steps.length - 1], ...edit }] });

  // Jobs run on one clock here, so they go on while the owner is on another page.
  const anyPlaying = s.runs.some(playing);
  useEffect(() => {
    if (!anyPlaying || (s.stage !== 'app' && s.stage !== 'onboarding')) return;
    const id = setTimeout(() => set((st) => st.runs.filter(playing).reduce((acc, r) => settle(editRun(acc, r.id, (x) => atStep(x, { t: x.steps[x.steps.length - 1].t + 1 })), r.id), st)), TICK);
    return () => clearTimeout(id);
  }, [s.runs, s.stage]);

  const isPublished = (st: State) => st.approvals.some((a) => a.id === 'a1' && a.decided === 'approved');
  /** Jobs the owner can start now: not running, not finished, and not already done another way. */
  const first = GOALS.find((g) => g.id === s.priority)?.steps.map((x) => x.job) ?? [];
  const jobs = JOBS.filter((j) => !s.runs.some((r) => r.job === j.id && (!r.over || finishedJob(r))) && !(j.id === 'google' && isPublished(s))).sort((a, b) => Number(first.includes(b.id)) - Number(first.includes(a.id)));
  /** How far a step of a goal is. `add`: its agent isn't on the team yet. */
  const stepState = ({ who, job, scene }: GoalStep): 'todo' | 'add' | 'busy' | 'waiting' | 'done' => {
    const missing = !s.team.includes(who);
    if (!job) return missing ? 'add' : s.tasks.some((t) => t.who === who && t.status === 'working') ? 'busy' : 'done';
    const run = [...s.runs].reverse().find((r) => r.job === job);
    if ((job === 'google' && isPublished(s)) || (run && finishedJob(run))) return 'done';
    if (!run || run.over) return missing ? 'add' : 'todo';
    const at = run.steps.findIndex((x) => x.scene === scene);
    if (at >= 0) {
      const { t, times } = progressOf(run, at);
      if (sceneOf(run, at).beats(run.vals).every((b, i) => b.kind !== 'work' || b.who !== who || times[i].end <= t)) return 'done';
    }
    return waits(run) && askOf(run)?.title ? 'waiting' : 'busy';
  };
  const goals = GOALS.map((g) => {
    const states = g.steps.map(stepState);
    return { ...g, states, done: states.filter((x) => x === 'done').length, hidden: (s.ideas[g.id] ?? 0) > Date.now() };
  });
  const startJob = (j: Job, text = j.start) =>
    set((st) => {
      const feed = feedCounts(st.tasks, st.catalog.read);
      const vals: Vals = { owner: STORE.owner, source: st.source === 'file' ? 'your product file' : SOURCES[st.source].name, eligible: feed.eligible, blocked: feed.blocked, hired: st.team, google: st.google };
      const run: Run = { id: uid('r'), job: j.id, vals, steps: [{ scene: j.first(vals), at: now(), t: 0 }] };
      const next = { ...st, runs: [...st.runs, run] };
      return log(post(post(next, 'team', 'you', text), 'team', 'lifty', j.title, { run: run.id }), run.id, 'lifty', `Started: ${j.title.charAt(0).toLowerCase()}${j.title.slice(1)}`, undefined, 'You asked for it in Team chat.');
    });
  /** The owner's answer to a job: a choice, or an amount. `said` replaces the prepared words when they typed it. */
  const answerJob = (id: string, choice: Pick<Choice, 'say' | 'to' | 'effect'>, said = choice.say, cost?: number) =>
    set((st) => {
      const e = choice.effect;
      let next = editRun(st, id, (r) => {
        const answered = atStep(r, { said, picked: true, t: progressOf(r).total });
        return { ...answered, vals: { ...r.vals, ...(cost !== undefined && { cost }), ...(e?.colours && { coloured: true as const }) }, steps: [...answered.steps, { scene: choice.to, at: now(), t: 0 }] };
      });
      if (e?.colours) {
        next = {
          ...next,
          approvals: next.approvals.map((a) => (a.id === 'a3' ? { ...a, decided: 'approved' as const } : a)),
          tasks: next.tasks.map((t) => (t.id === 't6' ? { ...t, title: t.outcome!, status: 'done' as const, progress: 100, time: now() } : t)),
        };
        next = log(next, id, 'catalog', 'Applied colour to 4 blocked products', undefined, 'You approved the colours during setup.');
      }
      if (e?.google) next = log({ ...next, google: true }, 't4', 'feed', 'Google Merchant Center connected', undefined, 'Nothing is sent until you approve publishing.');
      if (e?.publish) next = decided(next, 'a1', 'approved', false, true);
      if (e?.hire && !next.team.includes(e.hire)) {
        const h = employee(e.hire);
        next = log({ ...next, team: [...next.team, h.id], dismissed: [...next.dismissed, h.id], chat: { ...next.chat, [h.id]: [{ id: uid('m'), from: h.id, at: now(), text: `Hi ${STORE.owner}, thanks for adding me. We’re working in Team chat right now; ask me anything here too.` }] } }, id, 'lifty', `${h.name} joined the team`, h.id, 'You approved it in Team chat.');
      }
      if (e?.price) next = { ...next, prices: { ...next.prices, [e.price[0]]: e.price[1] } };
      return next;
    });

  const hire = (id: string) =>
    set((st) => {
      const e = employee(id);
      let next: State = { ...st, team: [...st.team, id], dismissed: [...st.dismissed, id] };
      const task: Task = { id: uid('t'), who: id, title: e.firstTask!, status: 'working', progress: 5 };
      next.tasks = [task, ...next.tasks];
      next = post(next, 'team', 'lifty', `Welcome @${e.name}, our new ${e.role}. First job: ${e.firstTask!.toLowerCase()}.`);
      next = post(next, 'team', id, `Hi everyone. Starting now. @${STORE.owner}, I’ll ask before anything big.`);
      next = { ...next, chat: { ...next.chat, [id]: [{ id: uid('m'), from: id, at: now(), text: `Hi ${STORE.owner}, thanks for hiring me. I’m starting with: ${e.firstTask!.toLowerCase()}.` }] } };
      return log(next, task.id, 'lifty', `${e.name} joined the team`, id, `First job: ${e.firstTask!.toLowerCase()}.`);
    });

  const letGo = (id: string) =>
    set((st) => log({ ...st, team: st.team.filter((t) => t !== id), groups: st.groups.map((g) => ({ ...g, members: g.members.filter((m) => m !== id) })).filter((g) => g.members.length), tasks: st.tasks.filter((t) => t.who !== id) }, undefined, 'lifty', `${employee(id).name} left the team`));

  /** A message that answers the open decision, or asks for a job. Says what it did; undefined when it is just talk. */
  const act = (text: string, inTeam = true): 'answered' | 'started' | undefined => {
    const mention = mentioned(text, s.team);
    const forLifty = !mention || mention === 'lifty';
    const open = inTeam && forLifty ? [...s.runs].reverse().find(asked) : undefined;
    const ask = open && askOf(open);
    const n = ask?.amount && amountIn(text);
    if (ask?.amount && n) {
      answerJob(open!.id, { to: ask.amount.to }, text, n);
      return 'answered';
    }
    const real = ask?.options.filter((o) => !o.skip) ?? [];
    const choice = real.find((o) => o.label.toLowerCase() === text.trim().toLowerCase()) ?? (/^(yes|yeah|yep|ok|okay|sure|go|do it|approved?)\b/i.test(text.trim()) ? real[0] : /^(no|not now|not yet|later)\b/i.test(text.trim()) && real.length > 1 ? real[real.length - 1] : undefined);
    if (choice) {
      answerJob(open!.id, choice, text);
      return 'answered';
    }
    const job = jobs.find((j) => (forLifty || j.lead === mention) && j.words.test(withoutMention(text)));
    if (!job || importing) return undefined;
    startJob(job, text);
    return 'started';
  };

  const setupUnread = !!s.setup && s.setup.answers.length < CONNECTED;
  const live = feedCounts(s.tasks, s.catalog.read);
  /** What an agent may use to answer from the live state. */
  const facts: Facts = {
    tasks: s.tasks, runs: s.runs, names: s.team.map((id) => employee(id).name), total: s.catalog.read, eligible: live.eligible, barcodes: live.barcodes, colours: live.colours, connected: !setupUnread, firstDay: !!s.setup && !s.active,
    decisions: s.approvals.filter((a) => !a.decided && !s.snoozed.includes(a.id) && (!a.when || (a.when === 'connected') === s.google)).length,
  };

  /** Sends a message and returns the room where the conversation goes on: a job always runs in Team chat. */
  const send = (room: string, text: string): string => {
    const mention = mentioned(text, s.team);
    const plain = withoutMention(text);
    const members = membersOf(s, room);
    if (room === 'lifty' || members?.includes('lifty')) {
      const did = act(text, room === 'team');
      if (did) return did === 'started' ? 'team' : room;
    }
    // An agent asked in private for the job it leads starts it with the team.
    const own = !members && s.team.includes(room) && !setupUnread ? jobs.find((j) => j.lead === room && j.words.test(text)) : undefined;
    if (own && !importing) {
      startJob(own, text);
      return 'team';
    }
    set((st) => post(st, room, 'you', text));
    const to = !members ? room : mention && members.includes(mention) ? mention : members.includes('lifty') ? 'lifty' : members[0];
    const live = answer(employee(to), plain, facts);
    const fixed = REPLIES[to]?.find(([re]) => re.test(text))?.[1];
    const reply = live ?? (fixed ? { text: fixed } : undefined);
    setTimeout(() => {
      set((st) => {
        if (reply) return post(st, room, to, reply.text, { table: reply.table });
        if (st.setup && st.setup.answers.length < CONNECTED) return post(st, room, to, 'I can answer that once your store is connected. Choose Continue setup and my team gets to work.');
        const task: Task = { id: uid('t'), who: to, title: plain.slice(0, 70), status: 'working', progress: 5 };
        return post(log({ ...st, tasks: [task, ...st.tasks] }, task.id, 'you', task.title, to, 'You asked in chat.'), room, to, `On it. I added it to my work and will tell you when it’s done.`);
      });
    }, 900);
    return room;
  };

  // Screens read the first name from STORE.owner; keep it in step with sign-up.
  STORE.owner = shortName(s.owner);
  // The same goes for the store: a client's name replaces the sample store's name and addresses.
  STORE.name = s.client || SAMPLE_STORE;
  const slug = STORE.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'store';
  STORE.domain = SOURCES.shopify.detail = `${slug}.myshopify.com`;
  SOURCES.woocommerce.detail = `${slug}.com`;

  const setupOpen = s.setup !== null && s.setup.answers.length < SETUP_DONE;
  const view: View = setupOpen ? 'new' : s.setup && !s.active ? 'first' : 'active';
  const feed = feedCounts(s.tasks, s.catalog.read);
  const SO_FAR = 'The Feed Specialist checks each new batch as it arrives; counts are so far until the import finishes.';
  return {
    s,
    feed,
    importing,
    /** Fill {eligible}, {blocked}, {total} and {sofar} in approval copy with the live feed counts. */
    fill: (text: string) => text.replace('{eligible}', count(feed.eligible)).replace('{blocked}', count(feed.blocked)).replaceAll('{total}', count(s.catalog.total)).replace('{sofar}', importing ? ' so far' : ''),
    /** The ?catalog=large demo: read the catalog in batches on the timer. The morning's feed history says "so far". */
    startImport: (total: number) =>
      set((st) => {
        const next = withImportTask({
          ...st,
          catalog: { total, read: 0, failed: 0 },
          tasks: st.tasks.map((t) => (t.id === 't14' ? { ...t, title: 'Created your Google Shopping feed from the products read so far', result: SO_FAR } : t)),
          activity: st.activity.map((a) => (a.id === 'o4' ? { ...a, text: SO_FAR } : a)),
          chat: { ...st.chat, feed: st.chat.feed.map((m) => (m.id === 'g1' ? { ...m, text: 'I created your Google Shopping feed from the products read so far, and I keep checking new ones as they arrive. Have a look when you have a minute.' } : m)) },
        }, 0, total);
        return log(next, 'import', 'feed', 'Started reading your catalog', undefined, `${count(total)} products in ${STORE.name}. The Feed Specialist checks them in batches as they arrive.`);
      }),
    /** Prototype: half the catalog read and some products failed; the Feed Specialist retries on the timer. */
    failImport: () =>
      set((st) => {
        const total = st.catalog.total;
        const failed = Math.max(1, Math.round(total * 0.04));
        const read = Math.round(total / 2);
        return log(withImportTask({ ...st, catalog: { total, read, failed } }, read, total), 'import', 'feed', `${count(failed)} products couldn’t be read`, undefined, 'The Feed Specialist will retry once the rest are read.');
      }),
    goals,
    /** The goal to show on Today: the owner's priority, or else the first one that isn't reached. */
    nextGoal: goals.filter((g) => !g.hidden && g.done < g.steps.length).sort((a, b) => Number(b.id === s.priority) - Number(a.id === s.priority))[0],
    setPriority: (id: string) => set((st) => ({ ...st, priority: id })),
    /** Lifty opens the conversation with the goal as context. */
    explore: (g: Goal) =>
      set((st) => post(st, 'lifty', 'lifty', `Let’s look at this goal: ${g.title.charAt(0).toLowerCase()}${g.title.slice(1)}. ${g.text}\nWhy (sample data): ${g.why}\nWhat it takes:\n${g.steps.map((x) => `• ${x.title} (${employee(x.who).name})`).join('\n')}\nAsk me anything about it. Nothing changes until you say yes.`)),
    hideGoal: (id: string, days?: number) => set((st) => ({ ...st, priority: st.priority === id ? undefined : st.priority, ideas: { ...st.ideas, [id]: days ? Date.now() + days * DAY : Number.MAX_SAFE_INTEGER } })),
    showGoals: () => set((st) => ({ ...st, ideas: {} })),
    jobs: importing ? [] : jobs,
    startJob: (id: string) => startJob(jobById(id)),
    act,
    answerJob,
    skipJob: (id: string) => set((st) => settle(editRun(st, id, (r) => atStep(r, { t: progressOf(r).total })), id)),
    undoJob: (id: string, step: number) =>
      set((st) => {
        const r = st.runs.find((x) => x.id === id)!;
        const prices = { ...st.prices };
        for (const p of Object.keys(prices)) if (jobById(r.job).scenes[r.steps[step].scene].beats(r.vals).some((b) => b.kind === 'changes' && b.items.some((x) => x.product === p && x.field === 'Price'))) delete prices[p];
        return log({ ...editRun(st, id, (x) => ({ ...x, undone: [...(x.undone ?? []), step] })), prices }, id, 'you', `Undid a change: ${jobById(r.job).title.charAt(0).toLowerCase()}${jobById(r.job).title.slice(1)}`, undefined, 'Everything is as it was before.');
      }),
    /** Jobs where the team works right now, and jobs that wait for the owner's decision. */
    playing: s.runs.filter(playing),
    waiting: s.runs.filter((r) => waits(r) && askOf(r)?.title),
    // On the first day the team has no history yet to base price or stock advice on.
    open: s.approvals.filter((a) => (view !== 'first' || a.when || a.id === 'a3') && !(a.id === 'a1' && s.runs.some((r) => r.job === 'google' && !r.over)) && !a.decided && !s.snoozed.includes(a.id) && (!a.when || (a.when === 'connected') === s.google)),
    connectGoogle: () => set((st) => log({ ...st, google: true }, 't4', 'feed', 'Google Merchant Center connected', undefined, 'Nothing is sent until you approve publishing.')),
    setLiveView: (liveView: 'board' | 'list') => set((st) => ({ ...st, liveView })),
    setClient: (client: string) => set((st) => ({ ...st, client })),
    setSource: (source: SourceId) => set((st) => ({ ...st, source })),
    addChannel: (id: ChannelId) => set((st) => (st.channels.includes(id) ? st : { ...st, channels: [...st.channels, id] })),
    connectService: (id: ServiceId) => set((st) => (st.services.includes(id) ? st : { ...st, services: [...st.services, id] })),
    /** Takes a channel or service out of the ecosystem; Google Shopping also forgets its Merchant Center sign-in. */
    removeFromEcosystem: (id: string) => set((st) => ({ ...st, channels: st.channels.filter((c) => c !== id), services: st.services.filter((c) => c !== id), google: id === 'google' ? false : st.google })),
    // A new account starts clean, without jobs from an earlier one.
    start: (owner: string, email?: string) => set(() => ({ ...fresh(), owner, email, setup: { answers: [], clientAt: '' }, stage: 'onboarding' })),
    setSetup: (change: Partial<NonNullable<State['setup']>>) => set((st) => ({ ...st, setup: { answers: [], clientAt: '', ...st.setup, ...change } })),
    continueSetup: () => set((st) => ({ ...st, stage: 'onboarding' })),
    /** Into setup from the start screen with a goal or a product source. A source answers its question, now or when setup gets there. */
    setupWith: ({ goal, source }: { goal?: string; source?: string }) =>
      set((st) => {
        const { answers = [], clientAt = '', ...rest } = st.setup ?? {};
        const kept = source && answers.length >= 2 && answers.length < CONNECTED ? [...answers.slice(0, 2), { text: source, value: source, at: now() }] : answers;
        return { ...st, stage: 'onboarding', setup: { ...rest, answers: kept, clientAt, ...(goal && { goal }), ...(source && { source }) } };
      }),
    /** Setup was skipped or left halfway: the app shows sample data and offers to continue. */
    setupOpen,
    view,
    /** Demo: look at Today as another kind of owner. Progress comes back when you return. */
    viewAs: (to: View) =>
      set((st) => {
        if (to === view) return st;
        if (to === 'new') return { ...fresh(), ...accountOf(st), client: st.client, company: st.company, setup: { answers: [], clientAt: '' }, stage: 'app', before: storeOf({ ...st, before: undefined }) };
        const base: State = setupOpen ? (st.before ? { ...fresh(), ...st.before, ...accountOf(st) } : setUp(st)) : st;
        const answers = base.setup?.answers ?? [];
        const filled = Array.from({ length: SETUP_DONE }, (_, i) => answers[i] ?? { text: SETUP_SAMPLE[i], value: SETUP_SAMPLE[i], at: now() });
        return { ...base, stage: 'app', active: to === 'active', setup: { clientAt: '', ...base.setup, answers: filled } };
      }),
    connected: s.setup === null || s.setup.answers.length >= CONNECTED,
    // Logging in without a setup in this browser is an account that has been running for a while.
    finish: (email?: string) => set((st) => ({ ...(st.setup || st.active ? { ...st, stage: 'app' as const } : { ...setUp(st), active: true }), email: email ?? st.email })),
    /** Every store of the owner, with its own state; the demo store is left out. */
    stores: s.storeIds.map((id) => ({ id, state: id === s.storeId ? (s as StoreState) : s.shelf[id] })).filter((x) => x.state).map(({ id, state }) => {
      const connected = state.setup === null || state.setup.answers.length >= CONNECTED;
      return { id, name: state.client || SAMPLE_STORE, company: state.company, connected, products: connected ? state.catalog.read : 0, source: SOURCES[state.source].kind, google: state.google, runs: state.runs };
    }),
    openStore: (id: string) => set((st) => openStore(st, id)),
    /** A new store starts in the setup chat with Lifty, who already knows it is the owner's. */
    addStore: (name: string, company: string) => {
      const id = uid('s');
      set((st) => {
        const next = openStore(st, id, { ...storeOf(fresh()), client: name, company, stage: 'onboarding', setup: { answers: [{ text: 'My own store', value: 'My own store', at: now() }], clientAt: '' } });
        return { ...next, storeIds: [...next.storeIds, id] };
      });
    },
    deleteStore: (id: string) =>
      set((st) => {
        const storeIds = st.storeIds.filter((x) => x !== id);
        const next = id === st.storeId ? openStore(st, storeIds[0]) : st;
        const { [id]: _gone, ...shelf } = next.shelf;
        return { ...next, storeIds, shelf };
      }),
    addCompany: (name: string) => {
      const id = uid('c');
      set((st) => ({ ...st, companies: [...st.companies, { id, name }] }));
      return id;
    },
    saveCompany: (company: Company) => set((st) => ({ ...st, companies: st.companies.map((c) => (c.id === company.id ? company : c)) })),
    setOwner: (owner: string) => set((st) => ({ ...st, owner })),
    setSlim: (slim: boolean) => set((st) => ({ ...st, slim })),
    markRead: (ids: string[]) => set((st) => ({ ...st, read: [...new Set([...st.read, ...ids])] })),
    logout: () => set((st) => ({ ...st, stage: 'login' })),
    toLogin: () => set((st) => ({ ...st, stage: 'login' })),
    toSignup: () => set((st) => ({ ...st, stage: 'signup' })),
    decide,
    hire,
    letGo,
    send,
    markSeen: (room: string, count: number) => set((st) => (st.seen[room] === count ? st : { ...st, seen: { ...st.seen, [room]: count } })),
    setPerm: (key: string, level: Level) => set((st) => ({ ...st, perms: { ...st.perms, [key]: level } })),
    snooze: (id: string) =>
      set((st) => {
        const a = st.approvals.find((x) => x.id === id)!;
        return log({ ...st, snoozed: [...st.snoozed, id] }, approvalJob(a, st.tasks), a.from, a.title, undefined, 'You snoozed it until tomorrow.');
      }),
    /** The owner answers an employee's offer to act without asking. */
    answerOffer: (room: string, msgId: string, answer: 'yes' | 'later' | 'never') =>
      set((st) => {
        const m = st.chat[room].find((x) => x.id === msgId)!;
        const label = answer === 'yes' ? 'Yes, do it and tell me' : answer === 'later' ? 'Not yet' : 'Always ask me';
        let next: State = { ...st, chat: { ...st.chat, [room]: st.chat[room].map((x) => (x.id === msgId ? { ...x, offer: undefined } : x)) } };
        next = post(next, room, 'you', label);
        if (answer === 'yes') {
          next = { ...next, perms: { ...next.perms, [m.offer!]: 'tell' } };
          next = log(next, undefined, room, `You let ${employee(room).name} do this without asking`, undefined, 'You’re told after each one and can undo it. Change it any time in the agent’s details.');
        }
        return post(next, room, room, answer === 'yes' ? 'Thanks. I’ll do these myself and tell you after each one. You can change this in my details.' : answer === 'later' ? 'Fine, I’ll keep asking first. I may offer again after more fixes.' : 'Understood. I’ll always ask first and won’t bring this up again.');
      }),
    /** Is the agent busy, free, or not needed yet? */
    statusOf: (id: string): 'busy' | 'idle' | 'free' => {
      if (setupUnread) return id === 'lifty' ? 'free' : 'idle';
      const at = progressOfJobs(s.runs).channels;
      if (!s.team.includes(id) || (id === 'ads' && !at.ads && !at.visits)) return 'idle';
      return s.tasks.some((t) => t.who === id && t.status === 'working') || s.runs.some((r) => playing(r) && busyIn(r).includes(id)) ? 'busy' : 'free';
    },
    /** Creates an agent and puts it on the team. Returns its chat. */
    createAgent: (name: string, job: string, alone: boolean, made: MadeBy, role: string) => {
      const id = uid('x');
      const agent: Employee = { id, name, role, outcome: job, does: [job], inHouse: true, made, perms: [{ id: 'small', label: 'Small changes to your products', level: 'ask' }] };
      madeAgents = [...madeAgents, agent];
      set((st) => {
        let next: State = { ...st, made: [...st.made, agent], team: [...st.team, id], perms: { ...st.perms, [`${id}.small`]: alone ? 'tell' : 'ask' }, chat: { ...st.chat, [id]: [] } };
        next = post(next, id, id, `You created ${name}`, { kind: 'note' });
        next = post(next, id, id, `Hi ${STORE.owner}. I’m ready. ${setupUnread ? 'Your store isn’t connected yet, so I start as soon as your products are here.' : 'I can already read your store, so you don’t have to explain your products.'}`);
        return log(next, undefined, 'you', `Created ${name}`, undefined, job);
      });
      return id;
    },
    createGroup: (name: string, goal: string, members: string[]) => {
      const id = uid('g');
      set((st) => {
        const lead = members.includes('lifty') ? 'lifty' : members[0];
        const next = post({ ...st, groups: [...st.groups, { id, name, goal, members }], chat: { ...st.chat, [id]: [] } }, id, lead, `You created the group ${name}`, { kind: 'note' });
        return post(next, id, lead, `Hi ${STORE.owner}. ${goal ? `The goal is clear: ${goal.charAt(0).toLowerCase()}${goal.slice(1)}${/[.!?]$/.test(goal) ? '' : '.'}` : 'This group is ready.'}\nWe all work from the same store. This is who does what:`, { roster: members });
      });
      return id;
    },
    addMember: (group: string, id: string) =>
      set((st) => post({ ...st, groups: st.groups.map((g) => (g.id === group ? { ...g, members: [...g.members, id] } : g)) }, group, id, `You added ${employee(id).name}`, { kind: 'note' })),
    deleteGroup: (id: string) => set((st) => ({ ...st, groups: st.groups.filter((g) => g.id !== id) })),
    flip: (list: 'pinned' | 'muted', room: string) => set((st) => ({ ...st, [list]: st[list].includes(room) ? st[list].filter((r) => r !== room) : [...st[list], room] })),
    setNote: (id: string, text: string) => set((st) => ({ ...st, notes: { ...st.notes, [id]: text } })),
    setAuto: (id: string, on: boolean) => set((st) => ({ ...st, autos: { ...st.autos, [id]: on } })),
    /** Sets every small permission of these agents at once. Locked ones always ask. */
    setAlone: (ids: string[], alone: boolean) => set((st) => ({ ...st, perms: { ...st.perms, ...Object.fromEntries(ids.flatMap((id) => smallPerms(id).map((p) => [`${id}.${p.id}`, alone ? 'tell' : 'ask'] as const))) } })),
    addRule: (rule: string) => set((st) => post({ ...st, rules: [...st.rules, rule] }, 'team', 'lifty', `New house rule from @${STORE.owner}: “${rule}” Everyone checks it before suggesting anything.`)),
    removeRule: (rule: string) => set((st) => log({ ...st, rules: st.rules.filter((r) => r !== rule) }, undefined, 'lifty', `House rule removed: “${rule}”`)),
    /** Away mode on (until a date) or off (null). Locked actions keep waiting either way. */
    setAway: (until: string | null) =>
      set((st) =>
        until
          ? log(post({ ...st, away: until }, 'lifty', 'lifty', `Have a good break. Until ${day(until)} I’ll send you one line a day, and only when something waits for you. The team keeps working within your permissions.`), undefined, 'lifty', 'Away mode on', `Until ${day(until)}.`)
          : log(post({ ...st, away: null }, 'lifty', 'lifty', `Welcome back, ${STORE.owner}. While you were away (sample numbers): the Feed Specialist fixed 23 feed errors, the Catalog Specialist completed 41 products, and the Profit Analyst sent the weekly results. Everything that waited for you is on Today.`), undefined, 'lifty', 'Away mode off', 'Welcome back summary sent.')
      ),
    dismiss: (id: string) => set((st) => ({ ...st, dismissed: [...st.dismissed, id] })),
    reset: () => {
      localStorage.removeItem(KEY);
      set(fresh());
      location.hash = '';
    },
  };
}

type Store = ReturnType<typeof useStoreValue>;
const Ctx = createContext<Store | null>(null);
export function StoreProvider({ children }: { children: ReactNode }) {
  return <Ctx.Provider value={useStoreValue()}>{children}</Ctx.Provider>;
}
export const useStore = () => useContext(Ctx)!;

export function useRoute() {
  const read = () => location.hash.replace(/^#\/?(home$)?/, '') || 'today';
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const on = () => {
      setRoute(read());
      document.getElementById('main-content')?.scrollTo(0, 0);
    };
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  return route;
}
