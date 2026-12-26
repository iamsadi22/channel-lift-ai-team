import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { APPROVALS, Approval, CHAT, EMPLOYEES, Idea, IDEAS, Level, Message, OPS, Op, REPLIES, STORE, TASKS, Task } from './data';

const KEY = 'cl-ai-team-v8';

export type Activity = Op;

/** The job a task belongs to: its job key, or its own id. */
export const jobOf = (t: Task) => t.job ?? t.id;
/** The job a decision belongs to. Seed tasks count too, because declining removes the task. */
export const approvalJob = (a: Approval, tasks: Task[]) => {
  const t = [...tasks, ...TASKS].find((x) => x.approvalId === a.id);
  return a.job ?? (t ? jobOf(t) : a.id);
};

interface State {
  stage: 'signup' | 'login' | 'onboarding' | 'app';
  /** The owner's name from sign-up. */
  owner: string;
  team: string[];
  approvals: typeof APPROVALS;
  tasks: Task[];
  chat: Record<string, Message[]>;
  perms: Record<string, Level>;
  dismissed: string[];
  /** Decisions put off until tomorrow; they leave Home and Approvals. */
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
  /** Growth ideas hidden until this time (ms); Dismiss hides for good. */
  ideas: Record<string, number>;
  /** House rules: one sentence each, checked by every employee before suggesting. */
  rules: string[];
  /** Away mode: the day the owner is back (yyyy-mm-dd), or null. */
  away: string | null;
  /** Permission keys an employee already offered to take over; each is offered once. */
  offered: string[];
}

const fresh = (): State => ({
  stage: 'signup',
  owner: STORE.owner,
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
});

function load(): State {
  try {
    const saved = localStorage.getItem(KEY);
    return saved ? { ...fresh(), ...JSON.parse(saved) } : fresh();
  } catch {
    return fresh();
  }
}

export const now = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
let seq = 0;
const uid = (p: string) => `${p}${Date.now().toString(36)}${seq++}`;

/** What to call the owner: the first word that isn't an initial, so "A S M Nasim" and "J. Smith" become Nasim and Smith. */
export function shortName(full: string): string {
  const words = full.trim().split(/\s+/);
  return words.find((w) => !w.includes('.') && w.length > 1) ?? full.trim();
}
console.assert(shortName('A S M Nasim') === 'Nasim' && shortName('A.S.M. Nasim') === 'Nasim' && shortName('Sadia Rahman') === 'Sadia' && shortName('J. Smith') === 'Smith' && shortName('A') === 'A', 'shortName');

export const employee = (id: string) => EMPLOYEES.find((e) => e.id === id)!;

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

/** Ideas the owner can see: not hidden, and not a hire that already happened. */
export const visibleIdeas = (st: { ideas: Record<string, number>; team: string[] }) =>
  IDEAS.filter((i) => !((st.ideas[i.id] ?? 0) > Date.now()) && !(i.hire && st.team.includes(i.hire)));

function useStoreValue() {
  const [s, set] = useState<State>(load);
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
    const task: Task = { id: 'import', who: 'gia', title: importTitle(read, total), status: read >= total ? 'done' : 'working', progress: Math.round((read / total) * 100), time: read >= total ? now() : undefined, result: read >= total ? 'Every product is read and checked against Google’s rules. Feed counts are final.' : undefined, link: { label: 'Open products', path: 'products' } };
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
      next = log(next, 'import', 'gia', 'Retried the products that couldn’t be read', undefined, `${count(c.failed)} products read on the second try.`);
    }
    if (c.read === 0) next = log(next, 'import', 'gia', `Checked the first ${count(read)} products`, undefined, 'Gia checks each batch as it arrives. Feed counts are so far.');
    next = withImportTask({ ...next, catalog: { ...c, read, failed } }, read, c.total);
    if (read >= c.total) next = log(post(next, 'team', 'gia', `All ${count(c.total)} products read and checked.`, { kind: 'activity' }), 'import', 'gia', importTitle(read, c.total), undefined, 'Feed counts are final.');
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

  const decide = (id: string, decision: 'approved' | 'declined', always = false) =>
    set((st) => {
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
        next = post(next, 'team', a.from, review ? `Thanks @${STORE.owner}. Connect Google from Sales channels whenever you’re ready.` : `Thanks @${STORE.owner}. On it: ${a.title.charAt(0).toLowerCase()}${a.title.slice(1)}.`);
        next = log(next, job, a.from, review ? 'You reviewed the created feed' : a.title, undefined, review ? 'Google is not connected yet.' : `You approved it. ${employee(a.from).name} started.`);
      } else {
        next = { ...next, tasks: next.tasks.filter((t) => t.approvalId !== id) };
        next = post(next, a.from, a.from, `Understood, I won’t do that. Tell me if you want something different.`);
        next = log(next, job, a.from, a.title, undefined, 'You dismissed it. Nothing changed.');
      }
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
    set((st) => log({ ...st, team: st.team.filter((t) => t !== id), tasks: st.tasks.filter((t) => t.who !== id) }, undefined, 'lifty', `${employee(id).name} left the team`));

  const send = (room: string, text: string) => {
    set((st) => post(st, room, 'you', text));
    const mention = text.match(/@(\w+)/)?.[1]?.toLowerCase();
    const to = room === 'team' ? (s.team.includes(mention ?? '') ? mention! : 'lifty') : room;
    const reply = REPLIES[to]?.find(([re]) => re.test(text))?.[1];
    setTimeout(() => {
      set((st) => {
        if (reply) return post(st, room, to, reply);
        const task: Task = { id: uid('t'), who: to, title: text.replace(/@\w+\s*/, '').slice(0, 70), status: 'working', progress: 5 };
        return post(log({ ...st, tasks: [task, ...st.tasks] }, task.id, 'you', task.title, to, 'You asked in chat.'), room, to, `On it. I added it to my work and will tell you when it’s done.`);
      });
    }, 900);
  };

  // Screens read the first name from STORE.owner; keep it in step with sign-up.
  STORE.owner = shortName(s.owner);

  const feed = feedCounts(s.tasks, s.catalog.read);
  const SO_FAR = 'Gia checks each new batch as it arrives; counts are so far until the import finishes.';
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
          chat: { ...st.chat, gia: st.chat.gia.map((m) => (m.id === 'g1' ? { ...m, text: 'I created your Google Shopping feed from the products read so far, and I keep checking new ones as they arrive. Have a look when you have a minute.' } : m)) },
        }, 0, total);
        return log(next, 'import', 'gia', 'Started reading your catalog', undefined, `${count(total)} products in ${STORE.name}. Gia checks them in batches as they arrive.`);
      }),
    /** Prototype: half the catalog read and some products failed; Gia retries on the timer. */
    failImport: () =>
      set((st) => {
        const total = st.catalog.total;
        const failed = Math.max(1, Math.round(total * 0.04));
        const read = Math.round(total / 2);
        return log(withImportTask({ ...st, catalog: { total, read, failed } }, read, total), 'import', 'gia', `${count(failed)} products couldn’t be read`, undefined, 'Gia will retry once the rest are read.');
      }),
    /** Explore an idea: Lifty opens the conversation with the idea as context. */
    explore: (i: Idea) =>
      set((st) => post(st, 'lifty', 'lifty', `Let’s look at this idea: ${i.title.charAt(0).toLowerCase()}${i.title.slice(1)}.\nWhy (sample data): ${i.why}\nWhat it takes: ${i.takes}${i.estimate ? `\n${i.estimate}.` : ''}\nAsk me anything about it. Nothing changes until you say yes.`)),
    hideIdea: (id: string, days?: number) => set((st) => ({ ...st, ideas: { ...st.ideas, [id]: days ? Date.now() + days * DAY : Number.MAX_SAFE_INTEGER } })),
    open: s.approvals.filter((a) => !a.decided && !s.snoozed.includes(a.id) && (!a.when || (a.when === 'connected') === s.google)),
    connectGoogle: () => set((st) => log({ ...st, google: true }, 't4', 'gia', 'Google Merchant Center connected', undefined, 'Nothing is sent until you approve publishing.')),
    setSource: (source: SourceId) => set((st) => ({ ...st, source })),
    start: (owner: string) => set((st) => ({ ...st, owner, stage: 'onboarding' })),
    finish: () => set((st) => ({ ...st, stage: 'app' })),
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
          next = log(next, undefined, room, `You let ${employee(room).name} do this without asking`, undefined, 'You’re told after each one and can undo it. Change it any time in Permissions.');
        }
        return post(next, room, room, answer === 'yes' ? 'Thanks. I’ll do these myself and tell you after each one. You can change this on my Permissions tab.' : answer === 'later' ? 'Fine, I’ll keep asking first. I may offer again after more fixes.' : 'Understood. I’ll always ask first and won’t bring this up again.');
      }),
    addRule: (rule: string) => set((st) => post({ ...st, rules: [...st.rules, rule] }, 'team', 'lifty', `New house rule from @${STORE.owner}: “${rule}” Everyone checks it before suggesting anything.`)),
    removeRule: (rule: string) => set((st) => log({ ...st, rules: st.rules.filter((r) => r !== rule) }, undefined, 'lifty', `House rule removed: “${rule}”`)),
    /** Away mode on (until a date) or off (null). Locked actions keep waiting either way. */
    setAway: (until: string | null) =>
      set((st) =>
        until
          ? log(post({ ...st, away: until }, 'lifty', 'lifty', `Have a good break. Until ${day(until)} I’ll send you one line a day, and only when something waits for you. The team keeps working within your permissions.`), undefined, 'lifty', 'Away mode on', `Until ${day(until)}.`)
          : log(post({ ...st, away: null }, 'lifty', 'lifty', `Welcome back, ${STORE.owner}. While you were away (sample numbers): Gia fixed 23 feed errors, Theo completed 41 products, and Penny sent the weekly results. Everything that waited for you is on Home.`), undefined, 'lifty', 'Away mode off', 'Welcome back summary sent.')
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
  const read = () => location.hash.replace(/^#\/?/, '') || 'home';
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
