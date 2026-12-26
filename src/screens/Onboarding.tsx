import { Fragment, ReactNode, useEffect, useRef, useState } from 'react';
import { ArrowRight2, Badge, Button, ChatComposer, DropdownMenu, Icon, Input, Logo, SelectChevronIcon, Shop, SourceIcon } from '@channel-lift/ui';
import { STORE } from '../data';
import { SOURCES as SOURCES_BY_ID, SetupAnswer, SourceId, count, employee, feedCounts, mentioned, now, useStore } from '../store';
import { Avatar, JobCards, TextLink } from '../ui';
import { JobRun } from '../JobRun';
import { boardOf } from '../boards';
import type { Beat } from '../beats';
import { jobById, workNow } from '../jobs';
import { StorePreview, previewState } from '../StorePreview';
import { Mentions, RunStatus, Said, TeamRun, useRun } from '../TeamRun';

interface Choice {
  title: string;
  sub: string;
  icon?: ReactNode;
  /** A source logo: neutral tile so brand colours read true. */
  logo?: boolean;
  /** What happens after picking this; gives the card a taller layout. */
  next?: string;
  /** Words that mean this answer when the owner types it. */
  words: RegExp;
}

const CLIENTS = 'My clients’ stores';
const BUSINESS: Choice[] = [
  { title: 'My own store', sub: 'I sell my own products', next: 'Set up your store', icon: <Icon as={Shop} size={24} />, words: /\b(own|my (store|shop|brand)|(run|have) a (store|shop|brand)|myself|mine)\b/i },
  { title: CLIENTS, sub: 'I manage stores for other businesses', next: 'Start with one client', icon: <span className="flex gap-1"><Icon as={Shop} size={24} /><Icon as={Shop} size={24} /></span>, words: /\b(clients?|agency|agencies|customers?|other businesses)\b/i },
];
const SELLS: Choice[] = [
  { title: 'Clothing & outdoor', sub: 'Apparel, shoes, gear', words: /cloth|apparel|shoe|fashion|outdoor|wear/i },
  { title: 'Home & living', sub: 'Furniture, decor, kitchen', words: /home|furnitur|decor|kitchen|living/i },
  { title: 'Beauty & health', sub: 'Skincare, care, wellness', words: /beauty|health|skin|cosmetic|wellness/i },
  { title: 'Something else', sub: 'Pets, food, toys, anything', words: /something else|other/i },
];
const FILE_MARKS = <span className="flex items-center gap-1"><SourceIcon kind="csv" small /><SourceIcon kind="xml" small /><SourceIcon kind="sheet" small /></span>;
const SOURCES: Choice[] = [
  { title: 'Shopify', sub: 'Shopify store', logo: true, icon: <SourceIcon kind="shopify" compact />, words: /shopify/i },
  { title: 'WooCommerce', sub: 'WordPress store', logo: true, icon: <SourceIcon kind="woocommerce" small />, words: /woo|wordpress/i },
  // One tile with three marks reads cleaner at 375px than three near-identical file tiles.
  { title: 'File or sheet', sub: 'CSV, XML or Google Sheet', logo: true, icon: FILE_MARKS, words: /csv|xml|sheet|file|excel/i },
];
/** The connect step for the picked source. `whose` is "your" or the client's name. */
function connectFor(source: string | undefined, whose: string): { id: SourceId; ask: string; icon: ReactNode; title: string; sub: string; cta: string; said: string } {
  const ask = `Connect ${whose} store and my team reads the catalog. We only read: nothing in the store changes.`;
  if (source === 'WooCommerce') return { id: 'woocommerce', ask, icon: <SourceIcon kind="woocommerce" />, title: SOURCES_BY_ID.woocommerce.detail, sub: 'You approve access in the WordPress admin yourself. Lifty never sees your password.', cta: 'Connect store', said: `Connected ${STORE.name}` };
  if (source === 'File or sheet') return { id: 'file', ask: `Add ${whose} product file or sheet and my team reads the catalog. We only read: nothing in the file changes.`, icon: FILE_MARKS, title: 'CSV or XML file, or a Google Sheet link', sub: 'We read it once now. You can set a refresh schedule later.', cta: 'Add file or sheet', said: `Added the product file for ${STORE.name}` };
  return { id: 'shopify', ask, icon: <SourceIcon kind="shopify" compact />, title: STORE.domain, sub: 'You sign in to Shopify yourself. Lifty never sees your password.', cta: 'Connect store', said: `Connected ${STORE.name}` };
}
/** Demo switch: ?catalog=large imports 8,500 products on the store timer instead of 248 at once. */
const LARGE = 8500;
const isLarge = () => new URLSearchParams(location.search).get('catalog') === 'large';

function ChoiceCards({ options, onPick }: { options: Choice[]; onPick: (title: string) => void }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {options.map((o) => (
        <button
          key={o.title}
          type="button"
          onClick={() => onPick(o.title)}
          className={`group flex gap-3 rounded-cl border border-neutral-200 bg-white p-4 text-left transition-colors hover:border-primary hover:bg-primary-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${o.next ? 'items-start sm:flex-col sm:p-5' : 'items-center'}`}
        >
          {o.icon && <span aria-hidden="true" className={`flex h-10 min-w-[2.5rem] shrink-0 items-center justify-center rounded-cl px-1.5 ${o.logo ? 'bg-neutral-50' : 'bg-primary-50 text-primary'}`}>{o.icon}</span>}
          <span className="flex min-w-0 flex-1 flex-col">
            <span className={`font-semibold text-neutral-900 ${o.next ? 'text-base' : 'text-sm'}`}>{o.title}</span>
            <span className={`text-neutral-600 ${o.next ? 'text-sm' : 'text-xs'}`}>{o.sub}</span>
            {o.next && <span className="mt-3 flex items-center gap-1 text-sm font-medium text-primary">{o.next} <Icon as={ArrowRight2} size={16} /></span>}
          </span>
          {!o.next && <span className="text-neutral-400 group-hover:text-primary"><Icon as={ArrowRight2} size={16} /></span>}
        </button>
      ))}
    </div>
  );
}

/** One setup question. While it waits for an answer it is the biggest thing on the page; answered, it goes quiet. */
function Question({ n, of, ask, hint, open, children }: { n: number; of: number; ask: string; hint?: string; open: boolean; children: ReactNode }) {
  if (!open) return <p>{ask}</p>;
  return (
    <>
      <div className="flex flex-col gap-1">
        <p className="text-sm text-neutral-600">Question {n} of {of}</p>
        <h2 className="text-h4 font-bold text-neutral-900">{ask}</h2>
        {hint && <p className="text-sm text-neutral-600">{hint}</p>}
      </div>
      {children}
    </>
  );
}

/** The goal picked on the start screen, in Lifty’s words. */
const GOALS: Record<string, string> = { google: 'get your products on Google', meta: 'get you selling on Instagram', ads: 'find the ads that waste money', profit: 'find out what you really earn' };

/** How an employee introduces their job when the owner calls them by name. */
const JOBS: Record<string, string> = {
  catalog: 'I look after your product data.',
  feed: 'I look after your Google Shopping feed.',
  profit: 'I look after your sales and profit numbers.',
  ads: 'I check what your ads cost and what they sell.',
  stock: 'I look after your orders and stock.',
};

export function Onboarding() {
  const { s, importing, jobs: allJobs, act, continueToGoogle, finish, startImport, setSource, setClient, setSetup, logout } = useStore();
  const [large] = useState(isLarge);
  const c = s.catalog;
  // The chat keeps the counts from before the missing details were filled.
  const feed = feedCounts([], c.read);
  const [moveOn, setMoveOn] = useState(false);
  // Kept in the store, so skipping, logging out or a reload never loses an answer.
  const { answers, clientAt } = s.setup ?? { answers: [] as SetupAnswer[], clientAt: '' };
  const [answeredBefore] = useState(answers.length);
  const [clientDraft, setClientDraft] = useState('');
  /** What the owner typed, who answers, and where in the chat it was said. */
  const [notes, setNotes] = useState<{ text: string; to: string; reply: string; at: string; step: number; shown: number }[]>([]);
  const [startedAt] = useState(now);
  const end = useRef<HTMLDivElement>(null);
  const step = answers.length;
  const forClients = answers[0]?.value === CLIENTS;
  const askClient = forClients && !clientAt;
  /** "your" for the owner's own store, else the client's name: "Trailhead’s". */
  const whose = forClients ? `${STORE.name}’s` : 'your';
  const Whose = forClients ? whose : 'Your';
  const questions = forClients ? 4 : 3;
  const source = answers[2]?.value;
  const connect = connectFor(source, whose);
  const early = s.setup?.source;
  // A source picked on the start screen answers its question by itself.
  const pick = (value: string, text = value) => setSetup({ answers: [...answers, { text, value, at: now() }, ...(answers.length === 1 && early ? [{ text: early, value: early, at: now() }] : [])] });
  const goal = s.setup?.goal;
  const nameClient = (name: string) => {
    setClient(name.trim());
    setSetup({ clientAt: now() });
  };
  const connectStore = (text?: string) => {
    setSource(connect.id);
    if (large) startImport(LARGE);
    pick(connect.said, text);
  };
  /** Back to an earlier question; what came after it is asked again. */
  const change = (n: number) => {
    setSetup({ answers: answers.slice(0, n) });
    setNotes((all) => all.filter((x) => x.step < n));
    if (n === 0 && forClients) {
      setClient('');
      setSetup({ clientAt: '' });
      setClientDraft('');
    }
  };
  const file = connect.id === 'file';
  const soFar = importing ? ' so far' : '';
  const total = count(c.total);
  // A large import never holds the owner: the team goes on after the first batch, or at once with "Continue".
  const waiting = large && !moveOn && c.read === 0;

  // Lifty calls each employee in when there is work for them; the Profit Analyst only when the source has orders.
  const check: Beat[] = [
    { kind: 'note', text: file ? 'Product file added, read-only' : `${source} connected, read-only` },
    { kind: 'joined', ids: ['catalog'] },
    { kind: 'say', who: 'lifty', text: `@Catalog Specialist please read the products and tell us what you find. Don’t change anything in the ${file ? 'file' : 'store'}.` },
    {
      kind: 'work', who: 'catalog', title: `Reading ${STORE.name}`, done: importing ? `Still reading ${STORE.name}` : `Read ${STORE.name}`,
      steps: [file ? 'Open the product file' : `Open ${source}`, large ? `Read the first of ${total} products` : `Read ${total} products and their photos`, 'Compare titles, colours, sizes and prices', 'Check stock levels'],
      hold: waiting ? 1 : undefined,
      progress: large ? (c.read / c.total) * 100 : undefined,
      extra: large && (
        <div className="flex flex-col items-start gap-2">
          <p className="text-sm tabular-nums text-neutral-800" aria-live="polite">{c.read ? `${count(c.read)} of ${total} products read` : `Starting to read ${total} products`}</p>
          {c.failed > 0 && <p className="text-sm text-neutral-600">Some products couldn’t be read. They’re tried again at the end.</p>}
          {waiting && <Button variant="secondary" size="sm" onClick={() => setMoveOn(true)}>Continue, your team keeps going</Button>}
        </div>
      ),
    },
    {
      kind: 'say', who: 'catalog',
      text: c.read === 0
        ? 'The first products are on their way. I’ll keep reading while the others start.'
        : `I read ${count(c.read)} products${soFar}. ${count(feed.eligible)} are complete. ${feed.blocked} are missing something: ${feed.barcodes} a barcode and ${feed.colours} a colour. I didn’t change anything.`,
    },
    { kind: 'joined', ids: file ? ['feed'] : ['profit', 'feed'] },
    { kind: 'say', who: 'lifty', text: `Thanks @Catalog Specialist. ${file ? '' : '@Profit Analyst please look at the sales. '}@Feed Specialist please check the products against Google’s rules.` },
    ...(file ? [] : [{ kind: 'work', who: 'profit', title: 'Checking your sales', done: 'Checked your sales', steps: [`Read ${count(STORE.orders)} orders from the last 12 months`, 'Match the orders to products', 'Look for missing cost prices'] } satisfies Beat]),
    { kind: 'work', who: 'feed', along: !file, title: 'Checking Google’s rules', done: 'Checked Google’s rules', steps: ['Match products to Google categories', 'Check the details Google asks for', 'Check images and prices'] },
    ...(file ? [] : [{ kind: 'say', who: 'profit', text: `${Whose} sales are in. 4 products have no cost price, so I’ll show their profit as an estimate until you add it.` } satisfies Beat]),
    { kind: 'say', who: 'feed', text: c.read === 0 ? 'I’ll check each product against Google’s rules as soon as it arrives.' : `${count(feed.eligible)} of ${count(c.read)} products${soFar} can go in a Google Shopping feed. The other ${feed.blocked} from @Catalog Specialist’s list have to wait.` },
  ];
  // Employees also call each other: the Feed Specialist asks the Catalog Specialist for the missing barcodes.
  const build: Beat[] = [
    { kind: 'say', who: 'lifty', text: '@Feed Specialist please build the feed. Nothing goes to Google yet.' },
    { kind: 'work', who: 'feed', title: `Building ${whose} Google Shopping feed`, done: `Built ${whose} Google Shopping feed`, steps: ['Add the products that are ready', 'Keep the blocked products out', 'Validate every product'] },
    { kind: 'say', who: 'feed', text: '@Catalog Specialist 8 products have no barcode, so Google won’t show them. Can you find them?' },
    { kind: 'work', who: 'catalog', title: 'Looking for the missing details', done: 'Found the missing details', steps: ['Search the supplier sheet for 8 barcodes', 'Test every barcode', 'Read the colour of 4 products from their photos'] },
    { kind: 'say', who: 'catalog', text: `@Feed Specialist I found all 8 on the supplier sheet. They’re yours. ${STORE.owner}, I also prepared a colour for the other 4. I’ll wait for your yes before I change them.` },
    { kind: 'say', who: 'feed', text: 'Thanks @Catalog Specialist. I’ll add the 8 barcodes to the feed now.' },
  ];
  const checking = useRun(check, step > 3, answeredBefore > 3);
  const building = useRun(build, step > 4, answeredBefore > 4);
  const runs = [[check, checking], [build, building]] as const;
  const busy = checking.canSkip || building.canSkip;
  // After the feed is built the journey goes on here: Google first, then whatever the owner picks.
  const journey = building.done ? s.runs : [];
  const current = journey[journey.length - 1];
  const moving = current && !current.over;
  const clock = journey.map((r) => `${r.steps.length}.${r.steps[r.steps.length - 1].t}`).join();
  const goOn = building.done && !importing && !s.runs.length;
  useEffect(() => {
    if (goOn) continueToGoogle();
  }, [goOn]);
  const crew = ['lifty', ...new Set(runs.flatMap(([beats, run]) => beats.slice(0, run.shown).flatMap((b) => (b.kind === 'joined' ? b.ids : []))))];

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [step, clientAt, checking.t, building.t, notes.length, clock, moving]);

  // The owner's own goal comes first in the next steps, then Instagram.
  const jobs = allJobs.filter((j) => !j.growth);
  const rank = (id: string) => (id === goal ? 2 : id === 'meta' ? 1 : 0);

  const goHome = () => {
    location.hash = '#/today';
    finish();
  };
  // The preview opens with the connect question and stays until setup ends.
  const preview = step >= 3;
  const BUILD = `Build ${forClients ? 'the' : 'my'} Google Shopping feed`;
  /** A typed answer counts the same as picking a card. Returns false when the text doesn't answer the open question. */
  const answer = (text: string) => {
    if (/\?\s*$/.test(text) || /@\w/.test(text)) return false;
    if (askClient) {
      nameClient(text.slice(0, 60));
      return true;
    }
    const yes = /^(yes|yeah|yep|ok|okay|sure|go|do it|please do|build|connect)\b/i.test(text.trim());
    if (step === 3 && yes) connectStore(text);
    else if (step === 4 && checking.done && yes) pick(BUILD, text);
    else {
      const options = [BUSINESS, SELLS, SOURCES][step] ?? [];
      const fits = options.filter((o) => o.words.test(text));
      // Any product type is a fine answer to "What do you sell?"; the other questions need one clear match.
      const match = fits.length === 1 ? fits[0] : step === 1 ? SELLS[3] : undefined;
      if (!match) return false;
      pick(match.title, text);
    }
    return true;
  };
  const send = (text: string) => {
    if (answer(text) || (building.done && act(text))) return;
    const id = mentioned(text, Object.keys(JOBS)) ?? 'lifty';
    const next = askClient ? 'Type the name of your first client and we’ll keep going.' : busy ? 'The team is still working. We’ll be back with the result in a moment.' : moving ? 'Choose one of the options above and we’ll keep going.' : step > 4 ? 'Pick a next step above, or go to Today and ask me there.' : 'Pick one of the options above and we’ll keep going.';
    const reply = id === 'lifty' ? `Thanks, noted. ${next}` : `Hi ${STORE.owner}, I’m the ${employee(id).name}. ${JOBS[id]} ${next}`;
    setNotes((n) => [...n, { text, to: id, reply, at: now(), ...(current ? { step: 5 + journey.length, shown: current.steps.length - 1 } : { step, shown: step > 4 ? building.shown : checking.shown }) }]);
  };
  /** The owner's answer to a question, with a way to change it until the store is connected. */
  const mine = (n: number) => (
    <Said who="you" at={answers[n].at}>
      <div className="flex flex-wrap items-baseline gap-x-3"><p>{answers[n].text}</p>{step <= 3 && n < 3 && <TextLink onClick={() => change(n)}>Change<span className="sr-only"> your answer: {answers[n].text}</span></TextLink>}</div>
    </Said>
  );
  /** What the owner wrote at this point of the chat, with the answer from the employee they named. */
  const typed = (at: number, shown = 0) =>
    notes.filter((n) => n.step === at && n.shown === shown).map((n, i) => (
      <Fragment key={i}>
        <Said who="you" at={n.at}><p><Mentions text={n.text} /></p></Said>
        <Said who={n.to} at={n.at}><p>{n.reply}</p></Said>
      </Fragment>
    ));

  return (
    // Full viewport: logo bar, then the chat fills the rest and scrolls on its own, so nothing is cut off.
    <div className="fixed inset-0 flex flex-col bg-white">
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-neutral-200 px-4 sm:px-6">
        <Logo className="h-8" />
        <DropdownMenu
          label="Account"
          triggerLabel={`Account menu, ${STORE.owner}`}
          triggerClassName="flex h-10 items-center gap-2 rounded-cl px-2 text-sm font-medium text-neutral-900 hover:bg-neutral-100"
          triggerIcon={<><Avatar id="you" size={32} /><span className="max-w-[8rem] truncate">{STORE.owner}</span><SelectChevronIcon /></>}
          items={[
            { id: 'home', label: step > 4 ? 'Go to Today' : 'Skip setup', onSelect: goHome },
            { id: 'logout', label: 'Log out', onSelect: logout },
          ]}
        />
      </header>
      <div className="flex min-h-0 flex-1 flex-col md:flex-row-reverse">
        <div className={`shrink-0 overflow-hidden bg-surface-page transition-[width] duration-700 ease-standard motion-reduce:transition-none ${preview ? 'border-b border-neutral-200 md:w-[46%] md:border-b-0 md:border-l' : 'h-0 md:h-auto md:w-0'}`} onTransitionEnd={(ev) => ev.target === ev.currentTarget && end.current?.scrollIntoView({ block: 'end' })}>
          {preview && <div className="h-full md:w-[46vw]"><StorePreview p={previewState(check, checking, build, building, step > 3)} board={current && boardOf(journey)} crew={current && workNow(current)} icon={connect.icon} total={c.total} read={c.read} eligible={feed.eligible} blocked={feed.blocked} live={large} /></div>}
        </div>
      <section className="flex min-h-0 min-w-0 flex-1 flex-col">
        <h1 className="sr-only">Set up your store</h1>
        <div className="flex-1 overflow-y-auto px-6 py-6" role="log" aria-label="Setup with Lifty">
          <div className="mx-auto flex max-w-3xl flex-col gap-7">
            <Said who="lifty" at={startedAt}>
              <p>Hi {STORE.owner}, I’m Lifty. {goal && GOALS[goal] ? `Let’s ${GOALS[goal]}. First a few quick questions, then my team gets to work.` : 'A few quick questions, then my team gets to work.'}</p>
              <Question n={1} of={questions} ask="Whose products do you want to sell?" open={step === 0}>
                <ChoiceCards options={BUSINESS} onPick={pick} />
              </Question>
            </Said>
            {typed(0)}
            {step > 0 && mine(0)}

            {forClients && (
              <Said who="lifty" at={answers[0].at}>
                <Question n={2} of={questions} ask="Which client do you want to start with?" hint="One client is enough for now." open={askClient}>
                  <form className="flex flex-col gap-3 sm:flex-row sm:items-end" onSubmit={(ev) => { ev.preventDefault(); if (clientDraft.trim()) nameClient(clientDraft); }}>
                    <div className="flex-1"><Input label="Client’s store name" placeholder="For example, Northwind Outdoor" maxLength={60} value={clientDraft} onChange={(ev) => setClientDraft(ev.target.value)} /></div>
                    <Button type="submit" className="self-start sm:self-auto" disabled={!clientDraft.trim()}>Continue</Button>
                  </form>
                </Question>
              </Said>
            )}
            {forClients && clientAt && <Said who="you" at={clientAt}><p>{STORE.name}</p></Said>}

            {step > 0 && !askClient && (
              <Said who="lifty" at={clientAt || answers[0].at}>
                <Question n={questions - 1} of={questions} ask={forClients ? `What does ${STORE.name} sell?` : 'What do you sell?'} hint="It tells my team which channels and rules fit." open={step === 1}>
                  <ChoiceCards options={SELLS} onPick={pick} />
                </Question>
              </Said>
            )}
            {typed(1)}
            {step > 1 && mine(1)}

            {step > 1 && (
              <Said who="lifty" at={answers[1].at}>
                <Question n={questions} of={questions} ask={`Where are ${whose} products today?`} hint="You can add more sources later." open={step === 2}>
                  <ChoiceCards options={SOURCES} onPick={pick} />
                </Question>
              </Said>
            )}
            {typed(2)}
            {step > 2 && mine(2)}

            {step > 2 && (
              <Said who="lifty" at={answers[2].at}>
                <p>{connect.ask}</p>
                {step === 3 && (
                  <div className="flex flex-col gap-3 rounded-cl border border-neutral-200 p-4 sm:flex-row sm:items-center">
                    <span aria-hidden="true" className="flex shrink-0">{connect.icon}</span>
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm font-semibold text-neutral-900">{connect.title}</p>
                      <p className="text-xs text-neutral-600">{connect.sub}</p>
                    </div>
                    <Button className="self-start sm:self-center" onClick={() => connectStore()}>{connect.cta}</Button>
                  </div>
                )}
              </Said>
            )}
            {typed(3)}
            {step > 3 && mine(3)}

            {step > 3 && <TeamRun beats={check} run={checking} at={answers[3].at} after={(n) => (n < check.length || !checking.done) && typed(4, n)} />}

            {step > 3 && checking.done && (
              <Said who="lifty" at={answers[3].at}>
                <p>
                  Thanks team. {STORE.owner}, {forClients ? `for ${STORE.name} ` : ''}I’d start with a <strong>Google Shopping</strong> feed{c.read > 0 && <>: <strong>{count(feed.eligible)} of {count(c.read)}</strong> products look ready{soFar}</>}. The Feed Specialist builds and checks it, and is included in your plan. You can connect Google afterwards.
                </p>
                {step === 4 && (
                  <div className="flex flex-col gap-4 rounded-cl border border-primary-200 bg-primary-50/50 p-4">
                    <div className="flex items-center gap-3">
                      <Avatar id="feed" size={44} />
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-neutral-900">Google Shopping</p>
                        <p className="text-xs text-neutral-600">Feed Specialist · free listings and feed quality</p>
                      </div>
                      <Badge variant="success" shape="pill">Included</Badge>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button onClick={() => pick(BUILD)}>{BUILD}</Button>
                      <Button variant="secondary" onClick={() => pick(BUILD)}>Compare channels later</Button>
                    </div>
                  </div>
                )}
              </Said>
            )}
            {checking.done && typed(4, check.length)}
            {step > 4 && mine(4)}
            {step > 4 && <TeamRun beats={build} run={building} at={answers[4].at} after={(n) => (n < build.length || !building.done) && typed(5, n)} />}

            {building.done && (
              <Said who="lifty" at={answers[4].at}>
                <p>{Whose} Google Shopping feed is generated {importing ? 'from the products read so far, ' : ''}and validated.</p>
                <div className="flex flex-col gap-3 rounded-cl bg-neutral-50 p-4" aria-live="polite">
                  <p className="text-sm font-semibold text-neutral-900">{count(c.read)} {importing ? `of ${count(c.total)} products checked so far` : 'products checked'}</p>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-h4 font-bold tabular-nums text-success-800">{count(feed.eligible)}</p>
                      <p className="text-sm text-neutral-600">Eligible{soFar}</p>
                    </div>
                    <div>
                      <p className="text-h4 font-bold tabular-nums text-warning-800">{feed.blocked}</p>
                      <p className="text-sm text-neutral-600">Blocked{soFar}{feed.blocked === 12 ? ': 8 need a barcode, 4 a colour' : ''}</p>
                    </div>
                  </div>
                </div>
                {importing ? (
                  <>
                    <p>The Catalog Specialist keeps reading the rest in the background; Today shows the progress. Nothing is sent to Google without your yes.</p>
                    <Button size="lg" className="self-start" onClick={goHome}>Continue, your team keeps going</Button>
                  </>
                ) : <p>Let’s fill in the last details, then put your products on Google. Nothing is sent without your yes.</p>}
              </Said>
            )}

            {building.done && typed(5, build.length)}
            {journey.map((r, i) => (
              <Fragment key={r.id}>
                {i > 0 && <Said who="you" at={r.steps[0].at}><p>{jobById(r.job).start}</p></Said>}
                <JobRun run={r} after={(scene) => typed(6 + i, scene)} />
              </Fragment>
            ))}
            {current?.over && (
              <Said who="lifty" at={current.steps[current.steps.length - 1].at}>
                <p>{jobs.length ? 'When you’re ready, these are good next steps.' : 'That’s everything for now. I’ll tell you when something needs you.'}</p>
                {jobs.length > 0 && <JobCards jobs={[...jobs].sort((a, b) => rank(b.id) - rank(a.id))} title="Next steps" stay />}
                <Button variant={jobs.length ? 'secondary' : 'primary'} className="self-start" onClick={goHome}>Go to Today</Button>
              </Said>
            )}
            {runs.map(([beats, run], i) => run.canSkip && <RunStatus key={i} beats={beats} run={run} onSkip={run.skip} />)}
            <div ref={end} />
          </div>
        </div>

        <div className="border-t border-neutral-200 px-6 py-4">
          <div className="mx-auto max-w-3xl">
            <ChatComposer rows={1} label="Message Lifty" placeholder={crew.length > 1 ? 'Message the team, or @mention someone…' : 'Or type your answer…'} onSend={send} />
          </div>
        </div>
      </section>
      </div>
    </div>
  );
}
