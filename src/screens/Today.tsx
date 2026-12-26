import { ReactNode, useEffect, useRef, useState } from 'react';
import { ArrowRight2, ArrowUp, Banner, Button, Card, CloseIcon, DropdownMenu, EmptyState, Icon, Magicpen, PlusIcon, ProgressBar, SelectChevronIcon, Skeleton, SkeletonGroup, SourceIcon, SuccessIcon } from '@channel-lift/ui';
import { Approval, STORE, Task } from '../data';
import { SAMPLE_RUN, View, count, day, employee, useStore } from '../store';
import { Run, askOf, jobById } from '../jobs';
import { CHANNELS, ChannelId, progressOfJobs } from '../boards';
import { ApprovalDrawer, ApprovalRow, Avatar, Page, SampleNote, SectionTitle, SourceMark, TextLink, WaitingJobRow, demoState, go } from '../ui';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};

/** Today looks different for a new owner who skipped setup, one who just finished it, and one who uses Channel Lift every day. */
export function Today() {
  const { view } = useStore();
  const [example, setExample] = useState(false);
  if (demoState() === 'loading') return <TodayLoading />;
  if (view === 'new' && !example) return <StartScreen onExample={() => setExample(true)} />;
  if (view === 'first') return <FirstDay />;
  return <EveryDay onLeaveExample={view === 'new' ? () => setExample(false) : undefined} />;
}

const VIEWS: Record<View, string> = { new: 'New, skipped setup', first: 'New, finished setup', active: 'Active user' };
/** For presenting the prototype: a switch between the three kinds of owner. */
function DemoMenu() {
  const { view, viewAs } = useStore();
  return (
    <DropdownMenu
      label="Show Today for"
      triggerLabel={`Demo: show Today for another kind of user. Now: ${VIEWS[view]}`}
      triggerClassName="flex h-9 items-center gap-2 rounded-cl border border-dashed border-neutral-300 bg-white px-3 text-xs font-medium text-neutral-700 hover:border-primary hover:text-primary"
      triggerIcon={<><span className="whitespace-nowrap">Demo: {VIEWS[view]}</span><SelectChevronIcon /></>}
      items={(Object.keys(VIEWS) as View[]).map((v) => ({ id: v, label: VIEWS[v], onSelect: () => viewAs(v) }))}
    />
  );
}
/** Where the store is connected and what each channel reports, from the jobs and from the decisions on Approvals. */
function useChannels(runs: Run[], settled: boolean) {
  const { s, feed } = useStore();
  const { channels, steps } = progressOfJobs(runs);
  if (!channels.google?.listings) {
    const sent = s.approvals.some((a) => a.id === 'a1' && a.decided === 'approved');
    if (sent) {
      channels.google = { text: `${count(feed.eligible)} in review`, tone: 'info', link: 'out', listings: feed.eligible };
      if (!steps.includes('google')) steps.push('google');
    } else channels.google ??= { text: `${count(feed.eligible)} ready`, tone: 'info', link: s.google ? 'linked' : 'none' };
  }
  // After the first weeks the channels have finished their review.
  if (settled) for (const c of Object.values(channels)) if (c.listings && c.text.includes('in review')) Object.assign(c, { text: `${count(c.listings)} live`, tone: 'ok' });
  return { channels, steps, listings: Object.values(channels).reduce((n, c) => n + (c.listings ?? 0), 0), places: Object.values(channels).filter((c) => c.listings).length };
}

/** Starts a job, or goes back to it when it is already under way. */
function useJob() {
  const { s, startJob } = useStore();
  return (id: string) => {
    if (!s.runs.some((r) => r.job === id && !r.over)) startJob(id);
    go('chat/team');
  };
}

/* ---------- New, skipped setup ---------- */

/** What the owner can aim for. Picking one opens setup, and Lifty keeps the goal in mind. */
const GOALS = [
  { job: 'google', who: 'feed', title: 'Sell on Google', text: 'Get your products in free Google listings.' },
  { job: 'meta', who: 'instagram', title: 'Grow with Instagram', text: 'Show the same products on Instagram and Facebook.' },
  { job: 'ads', who: 'ads', title: 'Stop wasted ads', text: 'See which ads cost money and sell nothing.' },
  { job: 'profit', who: 'profit', title: 'See your real profit', text: 'What is left after VAT, costs, shipping and fees.' },
];
const QUESTIONS = ['Why is Google hiding my products?', 'Which products really make money?', 'Where should I sell first?'];
const TRY = ['What do you need from my store?', 'What does it cost?', 'Can I undo a change?'];
const START_SOURCES = [
  { value: 'Shopify', icon: <SourceIcon kind="shopify" compact small /> },
  { value: 'WooCommerce', icon: <SourceIcon kind="woocommerce" small /> },
  { value: 'File or sheet', icon: <SourceIcon kind="sheet" small /> },
];
const dots = (mask: string) => ({ backgroundImage: 'radial-gradient(currentColor 1px, transparent 1.3px)', backgroundSize: '20px 20px', maskImage: mask, WebkitMaskImage: mask });

/* ---------- The screen all three share: one question, one line of news, four cards ---------- */

interface CardItem { key: string; who: string; logo?: string; tag?: [text: string, tone: 'ask' | 'busy' | 'next']; title: string; text: string; run: () => void }
const TAGS = { ask: 'bg-warning-100 text-warning-800', busy: 'bg-info-50 text-info-700', next: 'bg-primary-50 text-primary' };

function Screen({ banner, pill, title, sub, field, strip, onHideStrip, cards, label, more, children }: { banner?: ReactNode; pill: ReactNode; title: string; sub?: ReactNode; field: ReactNode; strip?: ReactNode; onHideStrip?: () => void; cards: CardItem[]; /** What the cards are, for screen readers. */ label: string; more?: ReactNode; /** The details, below the first screen. */ children?: ReactNode }) {
  return (
    <div className="relative isolate flex min-h-full shrink-0 flex-col overflow-hidden">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-[56rem] max-h-full text-neutral-300" style={dots('radial-gradient(ellipse 50% 55% at 50% 45%, transparent 75%, black 130%)')} />
      <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-[56rem] max-h-full text-primary-400 motion-safe:animate-pulse" style={{ ...dots('radial-gradient(ellipse 28% 45% at 92% 48%, black, transparent), radial-gradient(ellipse 22% 38% at 8% 40%, black, transparent)'), animationDuration: '7s' }} />
      <div className="flex justify-end px-4 pt-4 sm:px-6"><DemoMenu /></div>
      <div className={`mx-auto flex w-full max-w-5xl flex-col items-center px-4 pt-6 sm:px-6 ${children ? 'pb-10' : 'flex-1 pb-12 md:justify-center md:pb-20'}`}>
        {banner && <div className="mb-8 flex w-full flex-col gap-3">{banner}</div>}
        {pill}
        <h1 className={`mt-6 text-center text-h3 font-bold text-neutral-900 ${children ? '' : 'lg:text-h2'}`}>{title}</h1>
        {sub && <p className="mt-2 text-center text-base text-neutral-600">{sub}</p>}
        <div className="relative mt-7 w-full">
          <div aria-hidden="true" className="absolute -inset-x-6 -inset-y-8 -z-10 rounded-full bg-primary-100 opacity-70 blur-3xl" />
          {field}
          {strip && (
            <div className="-mt-7 flex items-start gap-2 rounded-b-[28px] border border-t-0 border-neutral-200 bg-white/60 pb-3 pl-5 pr-3 pt-10 sm:items-center">
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-sm text-neutral-800">{strip}</div>
              {onHideStrip && <button type="button" aria-label="Hide this" onClick={onHideStrip} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"><CloseIcon /></button>}
            </div>
          )}
        </div>
        {cards.length > 0 && (
          <ul aria-label={label} className="mt-8 grid w-full grid-cols-1 gap-3 xs:grid-cols-2 lg:grid-cols-4 lg:gap-4">
            {cards.map((c) => (
              <li key={c.key}>
                <button type="button" onClick={c.run} className="flex h-full w-full items-center gap-5 rounded-panel border border-neutral-200 bg-white p-4 text-left transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-primary hover:shadow-canvas-channel focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary motion-reduce:transform-none xs:flex-col xs:items-start xs:gap-4 xs:p-5">
                  <span className="flex shrink-0 items-start justify-between gap-2 xs:w-full">
                    <span aria-hidden="true" className="relative">
                      <Avatar id={c.who} size={52} />
                      {c.logo && <span className="absolute -bottom-1 -right-3 flex h-6 w-6 items-center justify-center rounded-full border border-neutral-200 bg-white shadow-card"><img src={c.logo} alt="" className="h-3.5 w-3.5 object-contain" /></span>}
                    </span>
                    {c.tag && <span className={`hidden rounded-full px-2 py-0.5 text-xs font-medium xs:block ${TAGS[c.tag[1]]}`}>{c.tag[0]}</span>}
                  </span>
                  <span className="min-w-0">
                    {c.tag && <span className={`mb-1.5 block w-fit rounded-full px-2 py-0.5 text-xs font-medium xs:hidden ${TAGS[c.tag[1]]}`}>{c.tag[0]}</span>}
                    <span className="block text-base font-semibold text-neutral-900">{c.title}</span>
                    <span className="mt-1 block text-sm text-neutral-600">{c.text}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {more && <div role="group" aria-label="Try" className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-sm"><span className="text-neutral-600">Try:</span>{more}</div>}
      </div>
      {children && <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 pb-12 sm:px-6">{children}</div>}
    </div>
  );
}

/** The small line above the title: a few round marks and where it leads. */
function TopPill({ marks, onClick, children }: { marks: { key: string; mark: ReactNode }[]; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-3 rounded-full px-3 py-1.5 text-left text-sm font-medium text-neutral-700 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
      <span aria-hidden="true" className="flex -space-x-1.5">
        {marks.map((m) => <span key={m.key} className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-neutral-200 bg-white shadow-card">{m.mark}</span>)}
      </span>
      {children}
      <Icon as={ArrowRight2} size={14} />
    </button>
  );
}

/** Cards for what is under way or waits for the owner, before anything new. */
function useOpenCards(onReview: (id: string) => void, decisions: Approval[]): CardItem[] {
  const { waiting, playing, fill } = useStore();
  return [
    ...waiting.map((r): CardItem => ({ key: r.id, who: jobById(r.job).lead, logo: LOGOS[r.job], tag: ['Needs you', 'ask'], title: askOf(r)!.title, text: jobById(r.job).title, run: () => go('chat/team') })),
    ...decisions.map((a): CardItem => ({ key: a.id, who: a.from, tag: ['Needs you', 'ask'], title: fill(a.title), text: fill(a.impact), run: () => onReview(a.id) })),
    ...playing.map((r): CardItem => ({ key: r.id, who: jobById(r.job).lead, logo: LOGOS[r.job], tag: ['Working now', 'busy'], title: jobById(r.job).title, text: 'Watch it in Team chat.', run: () => go('chat/team') })),
  ];
}
const LOGOS: Record<string, string | undefined> = Object.fromEntries(CHANNELS.map((c) => [c.id, c.logo]));

/** Nothing is connected or built yet, so this page has no numbers: one question, a few goals, and the way back into setup. */
function StartScreen({ onExample }: { onExample: () => void }) {
  const { s, connected, continueSetup, setupWith, dismiss, send } = useStore();
  const n = s.setup?.answers.length ?? 0;
  const ask = (text: string) => {
    // A wish the team can work on becomes the goal of setup; anything else Lifty answers in chat.
    const goal = GOALS.find((g) => jobById(g.job).words.test(text));
    if (goal && !text.trim().endsWith('?')) setupWith({ goal: goal.job });
    else go(`chat/${send('lifty', text)}`);
  };
  return (
    <Screen
      pill={<TopPill marks={START_SOURCES.map((x) => ({ key: x.value, mark: <span className={`flex ${x.value === 'WooCommerce' ? 'scale-[0.7]' : ''}`}>{x.icon}</span> }))} onClick={continueSetup}>{connected ? 'Build your first feed' : n ? 'Continue setup' : 'Connect your store'}</TopPill>}
      title="How can I help you grow today?"
      field={<AskPill onAsk={ask} questions={QUESTIONS} menu="Add your products" items={START_SOURCES.map((x) => ({ id: x.value, label: x.value === 'File or sheet' ? 'Add a file or sheet' : `Connect ${x.value}`, onSelect: () => setupWith({ source: x.value }) }))} />}
      strip={s.dismissed.includes('start-strip') ? undefined : connected ? (
        <><span className="mr-1">{STORE.name} is connected. Say yes to your first feed.</span><Chip onClick={continueSetup}>Build my first feed</Chip></>
      ) : (
        <>
          <span className="mr-1">Where are your products today?</span>
          {START_SOURCES.map((x) => <Chip key={x.value} onClick={() => setupWith({ source: x.value })}><span aria-hidden="true" className="flex [&_img]:!h-4 [&_img]:!w-5 [&_img]:!object-contain">{x.icon}</span>{x.value}</Chip>)}
        </>
      )}
      onHideStrip={() => dismiss('start-strip')}
      label="Goals"
      cards={GOALS.map((g) => ({ key: g.job, who: g.who, logo: LOGOS[g.job], title: g.title, text: g.text, run: () => setupWith({ goal: g.job }) }))}
      more={<><TryLink onClick={onExample}>See an example day</TryLink>{TRY.map((x) => <TryLink key={x} onClick={() => ask(x)}>{x}</TryLink>)}</>}
    />
  );
}

const Chip = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => <button type="button" onClick={onClick} className="flex h-8 items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3 text-sm font-medium text-neutral-900 hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">{children}</button>;
const TryLink = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => <button type="button" onClick={onClick} className="flex items-center gap-1.5 rounded-cl font-medium text-neutral-900 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><Icon as={Magicpen} size={16} className="text-primary-400" />{children}</button>;

/** The one big field. It suggests a question; Tab takes it over, and Tab again moves on. */
function AskPill({ onAsk, questions, menu, items }: { onAsk: (text: string) => void; questions: string[]; /** Name of the + menu. */ menu: string; items: { id: string; label: string; onSelect: () => void }[] }) {
  const [text, setText] = useState('');
  const [i, setI] = useState(0);
  useEffect(() => {
    if (text || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => setI((x) => (x + 1) % questions.length), 4500);
    return () => clearInterval(id);
  }, [text]);
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) onAsk(text.trim()); }} className="relative z-10 flex h-14 items-center gap-1 rounded-full border border-primary-200 bg-white pl-2 pr-2 shadow-canvas-store focus-within:border-primary sm:h-16">
      {items.length > 0 ? (
        <DropdownMenu
          label={menu}
          triggerLabel={menu}
          align="start"
          triggerClassName="flex h-10 w-10 items-center justify-center rounded-full text-neutral-900 hover:bg-neutral-100"
          triggerIcon={<PlusIcon />}
          items={items}
        />
      ) : <span className="w-3" />}
      <div className="relative flex h-full min-w-0 flex-1 items-center">
        <input
          aria-label="Ask Lifty"
          aria-describedby="ask-tip"
          value={text}
          maxLength={500}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Tab' && !e.shiftKey && !text) { e.preventDefault(); setText(questions[i]); } }}
          className="h-full w-full bg-transparent text-base text-neutral-900 outline-none"
        />
        <span id="ask-tip" className="sr-only">Press Tab to use the suggestion: {questions[i]}</span>
        {!text && <span key={i} aria-hidden="true" className="pointer-events-none absolute inset-0 flex animate-pop-in items-center gap-2 text-sm text-neutral-600 sm:text-base"><span className="truncate">{questions[i]}</span><kbd className="hidden rounded-cl bg-neutral-100 px-2 py-0.5 font-sans text-xs text-neutral-700 sm:block">Tab</kbd></span>}
      </div>
      <button type="submit" aria-label="Send" disabled={!text.trim()} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-white transition-colors hover:bg-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:bg-neutral-100 disabled:text-neutral-500"><Icon as={ArrowUp} size={20} /></button>
    </form>
  );
}

/* ---------- New, finished setup ---------- */

/** First steps after setup, each one a job the team can start now. */
const FIRST_STEPS: { id: ChannelId | 'profit'; title: string; sub: string }[] = [
  { id: 'google', title: 'Put your products on Google', sub: 'Free listings, sent only after your yes' },
  { id: 'meta', title: 'Sell on Instagram and Facebook', sub: 'Uses the product data that is already checked' },
  { id: 'ads', title: 'Stop ads that sell nothing', sub: 'Read-only check of your Google Ads' },
  { id: 'profit', title: 'See what a product really earns', sub: 'You give one cost price, the team does the rest' },
  { id: 'visits', title: 'Fix a product people view but don’t buy', sub: 'Read-only check of your Google Analytics' },
  { id: 'ebay', title: 'Sell your best sellers on eBay', sub: 'Stock stays the same everywhere' },
];

const FIRST_QUESTIONS = ['How long does Google’s review take?', 'Which products really make money?', 'Can I undo a change?'];

function FirstDay() {
  const { s, open, feed, importing, viewAs, send, jobs } = useStore();
  const { channels, steps, places } = useChannels(s.runs, false);
  const start = useJob();
  const [review, setReview] = useState<string | null>(null);
  const list = FIRST_STEPS.map((x) => ({ ...x, done: steps.includes(x.id), run: s.runs.find((r) => r.job === x.id && !r.over) }));
  const done = 2 + list.filter((x) => x.done).length;
  const total = 2 + list.length;
  const google = channels.google!;
  const products = `${count(s.catalog.read)} products`;
  const fresh = importing ? [] : list.filter((x) => !x.done && !x.run);
  const openCards = useOpenCards(setReview, open);
  const cards = [
    ...openCards,
    ...fresh.map((x, i): CardItem => ({ key: x.id, who: jobById(x.id).lead, logo: LOGOS[x.id], tag: i === 0 && !openCards.length ? ['Best next step', 'next'] : undefined, title: x.title, text: x.sub, run: () => start(x.id) })),
  ].slice(0, 4);
  return (
    <Screen
      banner={s.away ? <AwayNote /> : undefined}
      pill={<TopPill marks={[{ key: 'store', mark: <span className="flex scale-75"><SourceMark /></span> }, ...CHANNELS.filter((c) => c.logo && channels[c.id] && channels[c.id]!.link !== 'none').map((c) => ({ key: c.id, mark: <img src={c.logo} alt="" className="h-4 w-4 object-contain" /> }))]} onClick={() => go('channels')}>{places ? `Selling on ${plural(places, 'channel', 'channels')}` : 'Your store is connected'}</TopPill>}
      title={done === total ? `Everything is running, ${STORE.owner}` : `What should we do next, ${STORE.owner}?`}
      sub={`It’s your first day. ${done} of ${total} first steps are done.`}
      field={<AskPill onAsk={(text) => go(`chat/${send('lifty', text)}`)} questions={FIRST_QUESTIONS} menu="Give your team a job" items={jobs.filter((j) => j.id !== 'week').map((j) => ({ id: j.id, label: j.title, onSelect: () => start(j.id) }))} />}
      strip={importing ? <div className="w-full pr-2"><ImportRow /></div> : (
        <>
          <span className="mr-1"><span aria-hidden="true" className={`mr-2 inline-block h-2 w-2 align-middle rounded-full ${google.listings ? 'bg-success-600' : 'bg-primary'}`} />{google.listings ? <><strong className="font-semibold">Google Shopping:</strong> {google.text}</> : `${count(feed.eligible)} products are ready for Google. Nothing is sent without your yes.`}</span>
          <Chip onClick={() => go('channels')}>See channels</Chip>
        </>
      )}
      label="Next steps"
      cards={cards}
      more={<>
        {fresh.filter((x) => !cards.some((c) => c.key === x.id)).map((x) => <TryLink key={x.id} onClick={() => start(x.id)}>{x.title}</TryLink>)}
        <TryLink onClick={() => viewAs('active')}>Show a month later</TryLink>
      </>}
    >
      <div className="flex flex-col gap-4">
        <Card surface="plain" className="border-neutral-200 bg-white">
          <details className="group">
            <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-3 p-4 marker:hidden sm:p-5">
              <span className="flex-1 text-base font-semibold text-neutral-900">Your first steps</span>
              <span className="text-sm tabular-nums text-neutral-600">{done} of {total} done</span>
              <SelectChevronIcon className="transition-transform group-open:rotate-180" />
              <ProgressBar value={(done / total) * 100} aria-label="First steps" className="w-full" />
            </summary>
            <ul className="divide-y divide-neutral-100 border-t border-neutral-100">
              <StepRow done title="Connect your store" sub={products} />
              <StepRow done title="Build your first feed" sub={`${count(feed.eligible)} products passed Google’s rules`} />
              {[...list].sort((a, b) => Number(b.done) - Number(a.done)).map((x) => (
                <StepRow
                  key={x.id}
                  done={x.done}
                  title={x.title}
                  sub={x.done ? (x.id === 'profit' ? 'Worked out for the camping stove' : channels[x.id]!.text) : x.sub}
                  action={!x.done && <Button size="sm" variant="secondary" disabled={importing} onClick={() => start(x.id)}>{x.run ? 'Continue' : 'Start'}<span className="sr-only">: {x.title}</span></Button>}
                />
              ))}
            </ul>
          </details>
        </Card>
        <Card surface="plain" className="grid gap-4 bg-white p-4 sm:grid-cols-3 sm:gap-6 sm:p-5">
          <h2 className="text-base font-semibold text-neutral-900 sm:col-span-3">What happens next</h2>
          {[
            ['Tonight', 'Your team compares prices and stock with your store.'],
            ['Tomorrow morning', 'Your first daily summary is here, on Today.'],
            ['In 7 days', 'Your first week of revenue and profit to compare.'],
          ].map(([when, what]) => <div key={when} className="flex flex-col gap-0.5"><p className="text-xs font-semibold text-neutral-600">{when}</p><p className="text-sm text-neutral-900">{what}</p></div>)}
        </Card>
      </div>
      <ApprovalDrawer id={review} onClose={() => setReview(null)} />
    </Screen>
  );
}

function StepRow({ done, title, sub, action }: { done: boolean; title: string; sub: string; action?: ReactNode }) {
  return (
    <li className="flex items-center gap-3 px-4 py-3 sm:px-5">
      {done ? <SuccessIcon className="h-6 w-6 shrink-0 text-success-600" /> : <span aria-hidden="true" className="h-6 w-6 shrink-0 rounded-full border border-dashed border-neutral-400" />}
      <div className="min-w-0 flex-1">
        <p className={`text-sm font-medium ${done ? 'text-neutral-700' : 'text-neutral-900'}`}>{title}{done && <span className="sr-only">, done</span>}</p>
        <p className="text-xs text-neutral-600">{sub}</p>
      </div>
      {action}
    </li>
  );
}

/* ---------- Active ---------- */

/** Tasks that built and published the first feed. */
const SETUP_WORK = ['t2', 't4', 't6', 't13', 't14'];

const DAILY_QUESTIONS = ['How was our week?', 'Do my ads waste money?', 'What should I do today?'];

/** The daily briefing: what to decide first, then how it goes, where the store sells and what the team does. Also the example day, with sample data. */
function EveryDay({ onLeaveExample }: { onLeaveExample?: () => void }) {
  const { s, open, importing, jobs, waiting, playing, continueSetup, setupWith, send, dismiss, nextGoal } = useStore();
  const attention = useRef<HTMLElement>(null);
  const example = !!onLeaveExample;
  const start = useJob();
  const [review, setReview] = useState<string | null>(null);
  const { channels, listings, places } = useChannels(example ? [SAMPLE_RUN] : s.runs, true);
  const state = demoState();
  const empty = state === 'empty';
  const noData = empty || state === 'error';
  // The example has no feed of its own to review, complete or publish.
  const decisions = empty ? [] : example ? open.filter((a) => !a.when && a.id !== 'a3') : open;
  const total = decisions.length + (empty ? 0 : waiting.length);
  // Once the products are on Google, the work of setup is no longer news.
  const tasks = empty ? [] : s.tasks.filter((t) => !(channels.google?.listings && SETUP_WORK.includes(t.id)));
  const working = tasks.filter((t) => t.status === 'working');
  const finished = tasks.filter((t) => t.status === 'done');
  const crew = [...new Set(finished.map((t) => t.who))].slice(0, 3);
  const goal = empty ? undefined : nextGoal;
  const offers = example || noData ? [] : jobs;
  // Decisions have their own section below, so the cards are for work the owner can hand out.
  const cards = [
    ...(example ? GOALS.map((g): CardItem => ({ key: g.job, who: g.who, logo: LOGOS[g.job], title: g.title, text: g.text, run: () => setupWith({ goal: g.job }) })) : []),
    ...offers.map((j): CardItem => ({ key: j.id, who: j.lead, logo: LOGOS[j.id], title: j.title, text: j.sub, run: () => start(j.id) })),
  ].slice(0, 4);
  const rest = offers.filter((j) => !cards.some((c) => c.key === j.id));
  const ask = (text: string) => go(`chat/${send('lifty', text)}`);

  return (
    <Screen
      banner={(example || s.away || state === 'error') && (
        <>
          {example && (
            <Banner tone="info" variant="subtle" action={<span className="flex flex-wrap gap-2"><Button size="sm" variant="secondary" onClick={onLeaveExample}>Close example</Button><Button size="sm" onClick={continueSetup}>Continue setup</Button></span>}>
              This is an example day with sample data. Yours looks like this after setup.
            </Banner>
          )}
          <AwayNote />
          {state === 'error' && (
            <Banner tone="error" variant="subtle" action={<Button size="sm" variant="secondary" onClick={() => location.reload()}>Try again</Button>}>
              We couldn’t load your store data. Your team is still working; numbers will be back shortly.
            </Banner>
          )}
        </>
      )}
      pill={<TopPill marks={(crew.length ? crew : ['lifty']).map((id) => ({ key: id, mark: <Avatar id={id} size={26} /> }))} onClick={() => go('live')}>{finished.length ? `Your team finished ${plural(finished.length, 'task', 'tasks')}` : 'Your team is at work'}</TopPill>}
      title={`${greeting()}, ${STORE.owner}`}
      sub={total ? <button type="button" onClick={() => attention.current?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' })} className="underline-offset-4 hover:text-primary hover:underline">{plural(total, 'decision needs', 'decisions need')} you today</button> : 'You’re all caught up. Your team brings you the next decision.'}
      field={<AskPill onAsk={ask} questions={example ? QUESTIONS : DAILY_QUESTIONS} menu="Give your team a job" items={offers.map((j) => ({ id: j.id, label: j.title, onSelect: () => start(j.id) }))} />}
      strip={importing && !empty ? <div className="w-full pr-2"><ImportRow /></div> : noData || s.dismissed.includes('stock-strip') ? undefined : (
        <>
          <span className="mr-1"><span aria-hidden="true" className="mr-2 inline-block h-2 w-2 align-middle rounded-full bg-warning-800" /><strong className="font-semibold">3 best sellers are sold out.</strong> About €1,260 in sales is at risk this week (estimate).</span>
          <Chip onClick={() => { send('stock', 'Which best sellers are low on stock?'); go('chat/stock'); }}>Ask about stock</Chip>
        </>
      )}
      onHideStrip={importing ? undefined : () => dismiss('stock-strip')}
      label="Give your team a job"
      cards={cards}
      more={example ? TRY.map((x) => <TryLink key={x} onClick={() => ask(x)}>{x}</TryLink>) : rest.length ? rest.map((j) => <TryLink key={j.id} onClick={() => start(j.id)}>{j.title}</TryLink>) : undefined}
    >
      <section className="flex flex-col gap-3">
        <SectionTitle title="How it’s going" action={<TextLink onClick={() => go('performance')}>Open performance</TextLink>} />
        <Card surface="plain" className="grid grid-cols-2 gap-px overflow-hidden bg-neutral-200 lg:grid-cols-4">
          <Figure label="Revenue" value={noData ? undefined : '€8,940'} note={<Up>12%</Up>} path="performance" />
          <Figure label="Profit" value={noData ? undefined : '€3,110'} note={<><Up>7%</Up> · estimate</>} path="performance" />
          <Figure label="Listings live" value={noData ? undefined : count(listings)} note={places ? `on ${plural(places, 'channel', 'channels')}` : 'Google isn’t live yet'} path="channels" />
          <Figure label="Sales at risk" value={noData ? undefined : '€1,260'} note={<span className="text-warning-800">3 best sellers sold out</span>} path="products" />
        </Card>
        {!noData && <p className="text-xs text-neutral-600">18–24 Dec, compared with the 7 days before. Profit is an estimate: 4 products have no cost price. <SampleNote /></p>}
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-6">
          <section ref={attention} className="flex flex-col gap-3">
            <SectionTitle title="Needs your attention" action={total > 4 && <TextLink onClick={() => go('approvals')}>View all {total}</TextLink>} />
            <Card surface="plain" className="divide-y divide-neutral-100 border-transparent">
              {total ? (
                <>
                  {waiting.slice(0, 4).map((r) => <WaitingJobRow key={r.id} run={r} />)}
                  {decisions.slice(0, Math.max(0, 4 - waiting.length)).map((a) => <ApprovalRow key={a.id} a={a} onOpen={() => setReview(a.id)} />)}
                </>
              ) : <EmptyState icon={<SuccessIcon className="h-10 w-10 text-success-600" />} title="You’re all caught up" body="Your team brings you the next decision when there is one." />}
            </Card>
          </section>
          {goal && (
            <a href="#/growth" className="flex items-start gap-3 rounded-cl border border-primary-200 bg-primary-50 p-4 hover:border-primary">
              <Avatar id="lifty" size={32} />
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-semibold text-primary">{s.priority === goal.id ? 'Your priority' : 'Goal from Lifty'}{goal.done > 0 && ` · ${goal.done} of ${goal.steps.length} done`}</span>
                <span className="block text-sm font-semibold text-neutral-900">{goal.title}</span>
                <span className="mt-0.5 block text-sm text-neutral-700">{goal.why}</span>
              </span>
              <Icon as={ArrowRight2} size={16} className="mt-1 shrink-0 text-primary" />
            </a>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          {(playing.length > 0 || working.length > 0) && (
            <section className="flex flex-col gap-3">
              <SectionTitle title="Working now" />
              <Card surface="plain" className="divide-y divide-neutral-100 border-transparent">
                {!empty && playing.map((r) => (
                  <button key={r.id} type="button" onClick={() => go('chat/team')} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-neutral-50 sm:px-5">
                    <Avatar id={jobById(r.job).lead} size={28} />
                    <span className="min-w-0 flex-1 text-sm text-neutral-900">{jobById(r.job).title}</span>
                    <Icon as={ArrowRight2} size={14} />
                  </button>
                ))}
                {working.slice(0, 3).map((t) => (
                  <div key={t.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                    <Avatar id={t.who} size={28} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-neutral-900">{t.title}</p>
                      <ProgressBar value={t.progress ?? 0} aria-label={t.title} className="mt-2" />
                    </div>
                  </div>
                ))}
              </Card>
            </section>
          )}
          <section className="flex flex-col gap-3">
            <SectionTitle title="Done by your team" action={<TextLink onClick={() => go('live')}>See live operations</TextLink>} />
            <DoneByTeam tasks={finished} />
          </section>
        </div>
      </div>
      <ApprovalDrawer id={review} onClose={() => setReview(null)} />
    </Screen>
  );
}

const Up = ({ children }: { children: ReactNode }) => <span className="font-medium text-success-800"><span aria-hidden="true">↗ </span><span className="sr-only">up </span>{children}</span>;

/** One number that opens the page behind it. */
function Figure({ label, value, note, path }: { label: string; value?: string; note: ReactNode; path: string }) {
  return (
    <a href={`#/${path}`} className="flex flex-col gap-0.5 bg-white p-4 hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary sm:p-5">
      <span className="text-sm text-neutral-600">{label}</span>
      <span className="text-h4 font-bold tabular-nums text-neutral-900">{value ?? '–'}</span>
      <span className="text-xs text-neutral-600">{value ? note : 'No data yet'}</span>
    </a>
  );
}

function AwayNote() {
  const { s, setAway } = useStore();
  if (!s.away) return null;
  return (
    <Banner tone="info" variant="subtle" action={<Button size="sm" variant="secondary" onClick={() => { setAway(null); go('chat/lifty'); }}>I’m back</Button>}>
      You’re away until {day(s.away)}. Your team works within your permissions, and decisions wait for you.
    </Banner>
  );
}

/** Quiet progress of a running catalog import; it leaves Today when the import finishes. */
function ImportRow() {
  const { s } = useStore();
  const c = s.catalog;
  return (
    <div className="flex flex-col gap-2" aria-live="polite">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Avatar id="feed" size={24} />
        <p className="min-w-0 flex-1 text-sm tabular-nums text-neutral-700">Importing your catalog · {count(c.read)} of {count(c.total)}</p>
        <ProgressBar value={(c.read / c.total) * 100} aria-label="Catalog import" className="w-full sm:w-48" />
      </div>
      {c.failed > 0 && <p className="pl-9 text-sm text-neutral-600">Some products couldn’t be read. The Feed Specialist will retry.</p>}
    </div>
  );
}

/** Finished work, newest first. Each entry opens to its result. */
function DoneByTeam({ tasks }: { tasks: Task[] }) {
  const items = tasks.slice(0, 5);
  if (!items.length) {
    return (
      <Card surface="plain" className="border-transparent">
        <EmptyState title="No activity yet" body="Finished work shows up here." />
      </Card>
    );
  }
  return (
    <Card surface="plain" className="divide-y divide-neutral-100 border-transparent">
      {items.map((t) => (
        <details key={t.id} className="group px-4 py-3 sm:px-5">
          <summary className="flex cursor-pointer list-none items-center gap-3 marker:hidden">
            <Avatar id={t.who} size={28} />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-sm font-medium text-neutral-900">{t.title}</span>
              <span className="text-xs text-neutral-600">{employee(t.who).name}{t.time && ` · ${t.time}`}</span>
            </span>
            <SelectChevronIcon className="shrink-0 transition-transform group-open:rotate-180" />
          </summary>
          <div className="mt-2 flex flex-col items-start gap-1 pl-10">
            <p className="text-sm text-neutral-700">{t.result ?? 'Finished without needing you.'}</p>
            {t.link && <TextLink onClick={() => go(t.link!.path)}>{t.link.label}</TextLink>}
          </div>
        </details>
      ))}
    </Card>
  );
}

function TodayLoading() {
  return (
    <Page>
      <SkeletonGroup label="Loading Today" className="flex flex-col gap-8">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-5 w-80 max-w-full" />
        </div>
        <Skeleton className="h-28 w-full" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[3fr_2fr]">
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      </SkeletonGroup>
    </Page>
  );
}
