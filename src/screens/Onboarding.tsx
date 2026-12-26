import { ReactNode, useEffect, useRef, useState } from 'react';
import { ActivityDisclosure, ArrowRight2, Button, ChatComposer, Drawer, DropdownMenu, Icon, Input, Logo, PencilIcon, SelectChevronIcon, Shop, SourceIcon } from '@channel-lift/ui';
import { STORE } from '../data';
import { SetupAnswer, SourceId, count, feedCounts, now, useStore } from '../store';
import { Avatar } from '../ui';
import type { Beat } from '../beats';
import { CHANNELS, ChannelId } from '../boards';
import { EcosystemPanel, ServiceId, ecosystemOf } from '../Ecosystem';
import { useRun } from '../TeamRun';

interface Choice {
  title: string;
  sub: string;
  icon?: ReactNode;
  /** Words that mean this answer when the owner types it. */
  words: RegExp;
}

const CLIENTS = 'My clients’ stores';
const BUSINESS: Choice[] = [
  { title: 'My own store', sub: 'I sell my own products', icon: <Icon as={Shop} size={20} className="text-primary" />, words: /\b(own|my (store|shop|brand)|(run|have) a (store|shop|brand)|myself|mine)\b/i },
  { title: CLIENTS, sub: 'I manage stores for other businesses', icon: <Icon as={Shop} size={20} className="text-primary" />, words: /\b(clients?|agency|agencies|customers?|other businesses)\b/i },
];
const SELLS: Choice[] = [
  { title: 'Clothing & outdoor', sub: 'Apparel, shoes, gear', words: /cloth|apparel|shoe|fashion|outdoor|wear/i },
  { title: 'Home & living', sub: 'Furniture, decor, kitchen', words: /home|furnitur|decor|kitchen|living/i },
  { title: 'Beauty & health', sub: 'Skincare, care, wellness', words: /beauty|health|skin|cosmetic|wellness/i },
  { title: 'Something else', sub: 'Pets, food, toys, anything', words: /something else|other/i },
];
const FILE_MARKS = <span className="flex items-center gap-0.5"><SourceIcon kind="csv" small /><SourceIcon kind="xml" small /><SourceIcon kind="sheet" small /></span>;
const SOURCES: Choice[] = [
  { title: 'Shopify', sub: 'Shopify store', icon: <SourceIcon kind="shopify" small />, words: /shopify/i },
  { title: 'WooCommerce', sub: 'WordPress store', icon: <SourceIcon kind="woocommerce" small />, words: /woo|wordpress/i },
  { title: 'File or sheet', sub: 'CSV, XML or Google Sheet', icon: FILE_MARKS, words: /csv|xml|sheet|file|excel/i },
];
const logoOf = (id: ChannelId) => {
  const c = CHANNELS.find((x) => x.id === id)!;
  return c.logo ? <img src={c.logo} alt="" className="h-5 w-5 object-contain" /> : <span className="text-[11px] font-bold text-neutral-900">{c.name}</span>;
};
const FIRST_FEED: Choice[] = [{ title: 'Google Shopping', sub: 'Free listings and Shopping ads', icon: logoOf('google'), words: /google|shopping|yes|build|ok|sure/i }];
/** What can be added after the first feed. Google Ads and Analytics report back to Channel Lift; they get no feed. */
const MORE: (Choice & { id: ChannelId; service?: boolean })[] = [
  { id: 'meta', title: 'Instagram & Facebook', sub: 'Meta product catalog', icon: logoOf('meta'), words: /meta|instagram|facebook/i },
  { id: 'ebay', title: 'eBay', sub: 'Marketplace listings', icon: logoOf('ebay'), words: /ebay/i },
  { id: 'ads', service: true, title: 'Google Ads', sub: 'Connected service: what your ads cost and sell', icon: logoOf('ads'), words: /ads/i },
  { id: 'visits', service: true, title: 'Google Analytics', sub: 'Connected service: visits to your store', icon: logoOf('visits'), words: /analytics|visits/i },
];

/** The connect step for the picked source. `whose` is "your" or the client's name. */
function connectFor(source: string | undefined, whose: string): { id: SourceId; admin?: string; icon: ReactNode; title: string; sub: string; cta: string; said: string } {
  if (source === 'WooCommerce') return { id: 'woocommerce', admin: 'your WordPress admin', icon: <SourceIcon kind="woocommerce" />, title: 'northwind-outdoor.com', sub: 'You approve read-only access in your WordPress admin. Lifty never sees your password.', cta: 'Connect store', said: `Connected ${STORE.name}` };
  if (source === 'File or sheet') return { id: 'file', icon: FILE_MARKS, title: 'CSV or XML file, or a Google Sheet link', sub: 'We read it once now. You can set a refresh schedule later.', cta: 'Add file or sheet', said: `Added the product file for ${STORE.name}` };
  return { id: 'shopify', admin: 'Shopify', icon: <SourceIcon kind="shopify" compact />, title: STORE.domain, sub: `You sign in to Shopify and approve read-only access for ${whose} store. Lifty never sees your password.`, cta: 'Connect store', said: `Connected ${STORE.name}` };
}
/** Demo switch: ?catalog=large imports 8,500 products on the store timer instead of 248 at once. */
const LARGE = 8500;
const isLarge = () => new URLSearchParams(location.search).get('catalog') === 'large';

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

/** Options inside Lifty's message: logo, title, a muted line and a chevron; two per row at most. */
function ChoiceCards({ options, onPick }: { options: Choice[]; onPick: (title: string) => void }) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {options.map((o) => (
        <button key={o.title} type="button" onClick={() => onPick(o.title)} className={`group flex items-center gap-3 rounded-cl border border-neutral-200 bg-white px-4 py-3 text-left hover:border-neutral-300 hover:bg-neutral-50 ${FOCUS}`}>
          {o.icon && <span aria-hidden="true" className="flex h-8 min-w-[2rem] shrink-0 items-center justify-center">{o.icon}</span>}
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-sm font-medium text-neutral-900">{o.title}</span>
            <span className="text-xs text-neutral-600">{o.sub}</span>
          </span>
          <Icon as={ArrowRight2} size={16} className="shrink-0 text-neutral-400 group-hover:text-neutral-700" />
        </button>
      ))}
    </div>
  );
}

/** Lifty's turn: plain text on the page, its mark once per turn, no name or time. */
function Lifty({ children }: { children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="pt-0.5"><Avatar id="lifty" size={28} /></span>
      <div className="flex min-w-0 flex-1 flex-col gap-3 break-words text-base leading-7 text-neutral-800">
        <p className="sr-only">Lifty:</p>
        {children}
      </div>
    </div>
  );
}

/** The owner's message: a neutral bubble on the right; an edit button shows on hover or focus where editing is possible. */
function Mine({ text, onEdit }: { text: string; onEdit?: () => void }) {
  return (
    <div className="group flex items-center justify-end gap-1 pl-10">
      {onEdit && (
        <button type="button" onClick={onEdit} aria-label={`Edit your answer: ${text}`} className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-cl text-neutral-500 opacity-0 hover:bg-neutral-100 hover:text-neutral-900 focus-visible:opacity-100 group-hover:opacity-100 ${FOCUS}`}>
          <PencilIcon className="h-4 w-4" />
        </button>
      )}
      <p className="max-w-[80%] whitespace-pre-line break-words rounded-panel bg-neutral-100 px-4 py-2.5 text-base text-neutral-900"><span className="sr-only">You: </span>{text}</p>
    </div>
  );
}

/** Follow-up requests under Lifty's answer: outlined, small, a muted arrow; two per row at most. */
function Suggestions({ items, onPick }: { items: string[]; onPick: (text: string) => void }) {
  if (!items.length) return null;
  return (
    <div role="group" aria-label="Suggested requests" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {items.map((t) => (
        <button key={t} type="button" onClick={() => onPick(t)} className={`group flex min-h-10 items-center gap-2 rounded-cl border border-neutral-200 bg-white px-3 py-2 text-left text-sm text-neutral-800 hover:border-neutral-300 hover:bg-neutral-50 ${FOCUS}`}>
          <span className="flex-1">{t}</span>
          <span aria-hidden="true" className="text-neutral-400 group-hover:text-neutral-700">→</span>
        </button>
      ))}
    </div>
  );
}

/** One piece of Lifty's work as a quiet line that opens to the steps really done, playing from the same clock as the store. */
function Task({ beats, run, step, current }: { beats: Beat[]; run: ReturnType<typeof useRun>; /** Replaces the label of a step with live numbers. */ step?: (i: number, label: string) => string; current?: string }) {
  const [open, setOpen] = useState(false);
  const work = beats[0] as Extract<Beat, { kind: 'work' }>;
  const at = Math.min(work.steps.length - 1, run.t);
  const label = (i: number) => (step ? step(i, work.steps[i]) : work.steps[i]);
  const entries = work.steps.slice(0, run.done ? work.steps.length : at + 1).map((s, i) => ({ id: s, label: label(i), current: !run.done && i === at }));
  return <ActivityDisclosure label={run.done ? work.done : current ?? work.title} state={run.done ? 'done' : 'working'} entries={entries} open={open} onOpenChange={setOpen} />;
}

function Handoff({ icon, title, sub, children }: { icon: ReactNode; title: string; sub: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 rounded-cl border border-neutral-200 bg-white p-4">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="flex shrink-0">{icon}</span>
        <div className="min-w-0 flex-1">
          <p className="break-words text-sm font-medium text-neutral-900">{title}</p>
          <p className="text-xs text-neutral-600">{sub}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

/** A reply after the first feed: what the owner asked and what Lifty answered, with any control that is still actionable. */
interface Extra { id: string; ask: string; reply: string; offer?: 'channels' | 'google' | ServiceId }

export function Onboarding() {
  const { s, importing, act, connectGoogle, finish, startImport, setSource, setClient, setSetup, logout, addChannel, connectService, removeFromEcosystem } = useStore();
  const [large] = useState(isLarge);
  const c = s.catalog;
  const feed = feedCounts([], c.read);
  const [moveOn, setMoveOn] = useState(false);
  // Kept in the store, so skipping, logging out or a reload never loses an answer.
  const { answers, clientAt, auth } = s.setup ?? { answers: [] as SetupAnswer[], clientAt: '', auth: undefined };
  const [answeredBefore] = useState(answers.length);
  const [clientDraft, setClientDraft] = useState('');
  const [extras, setExtras] = useState<Extra[]>([]);
  const [notes, setNotes] = useState<{ text: string; reply: string; step: number }[]>([]);
  const [drawer, setDrawer] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const step = answers.length;
  const forClients = answers[0]?.value === CLIENTS;
  const askClient = forClients && !clientAt;
  /** "your" for the owner's own store, else the client's name: "Trailhead’s". */
  const whose = forClients ? `${STORE.name}’s` : 'your';
  const source = answers[2]?.value;
  const connect = connectFor(source, whose);
  const early = s.setup?.source;
  // A source picked on the start screen answers its question by itself.
  const pick = (value: string, text = value) => setSetup({ answers: [...answers, { text, value, at: now() }, ...(answers.length === 1 && early ? [{ text: early, value: early, at: now() }] : [])] });
  const nameClient = (name: string) => {
    setClient(name.trim());
    setSetup({ clientAt: now() });
  };
  /** Only after the store's admin confirmed: until then the connection is pending, never connected. */
  const connected = (text?: string) => {
    setSource(connect.id);
    if (large) startImport(LARGE);
    setSetup({ answers: [...answers, { text: text ?? connect.said, value: connect.said, at: now() }], auth: undefined });
  };
  const startConnect = () => (connect.admin ? setSetup({ auth: 'pending' }) : connected());
  /** Back to an earlier answer; what depended on it is asked again and a pending connection is dropped. */
  const change = (n: number) => {
    setSetup({ answers: answers.slice(0, n), auth: undefined });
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
  // A large import never holds the owner: Lifty goes on after the first batch, or at once with "Continue".
  const waiting = large && !moveOn && c.read === 0;

  const read: Beat[] = [{ kind: 'work', who: 'catalog', title: 'Preparing your product catalog', done: `Read ${count(c.read)} products${soFar} from ${STORE.name}`, steps: [file ? 'Opening your product file' : 'Connecting to your store', 'Importing products', 'Reviewing product information'], hold: waiting ? 1 : undefined }];
  const build: Beat[] = [{ kind: 'work', who: 'feed', title: 'Preparing your Google Shopping feed', done: `Prepared your feed: ${count(feed.eligible)} of ${count(c.read)} products included`, steps: ['Checking Google Shopping’s requirements', 'Preparing the category and attribute mappings', 'Validating every product', 'Generating the feed with eligible products'] }];
  const reading = useRun(read, step > 3, answeredBefore > 3);
  const building = useRun(build, step > 4, answeredBefore > 4);
  const busy = reading.canSkip || building.canSkip;

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [step, clientAt, auth, reading.t, building.t, notes.length, extras.length]);

  const goHome = () => {
    location.hash = '#/today';
    finish();
  };
  // The ecosystem panel opens once there is something real to show: a picked source.
  const panel = step >= 3;
  const eco = ecosystemOf({
    source: step >= 3 ? connect.id : undefined,
    auth,
    connected: step > 3,
    storeName: STORE.name,
    products: c.read,
    channels: s.channels,
    feeds: s.channels.includes('google') && step > 4 ? { google: building.done ? 'ready' : 'preparing' } : {},
    included: feed.eligible,
    accounts: { google: s.google },
    services: s.services,
  });
  const chooseFeed = (title: string, text = title) => {
    addChannel('google');
    pick(title, text);
  };

  const remaining = MORE.filter((m) => !s.channels.includes(m.id) && !s.services.includes(m.id as ServiceId));
  const suggestions = building.done ? [
    ...(feed.blocked ? ['Show me which products were excluded', 'Help me fix the missing information'] : []),
    ...(remaining.length ? ['Add another channel'] : []),
    ...(s.google ? [] : ['Connect Google Merchant Center']),
    'Take me to Today',
  ].filter((t) => !extras.some((e) => e.ask === t && e.offer !== 'channels')) : [];
  const reply = (ask: string): Extra | undefined => {
    const id = `${Date.now()}`;
    if (/exclud|left out|blocked/i.test(ask)) return { id, ask, reply: `${feed.blocked} products are not in the feed: ${feed.barcodes} have no barcode (GTIN) and ${feed.colours} have no colour. Google Shopping needs both for clothing. I didn’t fill them in, because I can’t know the right values.` };
    if (/fix|missing/i.test(ask)) return { id, ask, reply: `Add the barcodes and colours in ${file ? 'your product file' : `your ${connect.id === 'woocommerce' ? 'WooCommerce' : 'Shopify'} admin`}, or send the supplier sheet in Team chat and the Catalog Specialist checks it with you. When the products change, I prepare the feed again.` };
    if (/channel|add/i.test(ask)) return { id, ask, reply: 'Which one should I add? Channels get their own feed later; services only report back.', offer: 'channels' };
    if (/merchant|connect google/i.test(ask)) return { id, ask, reply: 'Sign in with the Google account that owns your Merchant Center. Connecting sends nothing: publishing always waits for your yes.', offer: 'google' };
    return undefined;
  };
  /** A follow-up request after the first feed; false when Lifty has no prepared answer for it. */
  const ask = (text: string) => {
    if (/today|dashboard|home/i.test(text)) {
      goHome();
      return true;
    }
    const r = reply(text);
    if (r) setExtras((all) => [...all, r]);
    return !!r;
  };
  const addMore = (title: string) => {
    const m = MORE.find((x) => x.title === title)!;
    if (m.service) return setExtras((all) => [...all, { id: `${Date.now()}`, ask: m.title, reply: `Sign in to ${m.title} with your Google account. It only reports back to Channel Lift; nothing is sent to it.`, offer: m.id as ServiceId }]);
    addChannel(m.id);
    setExtras((all) => [...all, { id: `${Date.now()}`, ask: m.title, reply: `Added ${m.title}. Its feed isn’t prepared yet: that’s a separate job you can start from Today.` }]);
  };

  /** A typed answer counts the same as picking a card. Returns false when the text doesn't answer the open question. */
  const answer = (text: string) => {
    if (/\?\s*$/.test(text)) return false;
    if (askClient) {
      nameClient(text.slice(0, 60));
      return true;
    }
    const yes = /^(yes|yeah|yep|ok|okay|sure|go|do it|please do|build|connect)\b/i.test(text.trim());
    if (step === 3 && yes && !auth) startConnect();
    else if (step === 4 && reading.done && FIRST_FEED[0].words.test(text)) chooseFeed(FIRST_FEED[0].title, text);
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
    if (answer(text) || (building.done && (ask(text) || act(text)))) return;
    const next = askClient ? 'Type the name of your first client and we’ll keep going.' : busy ? 'I’m still working on it and will be back with the result in a moment.' : building.done ? 'Pick one of the suggestions above, or go to Today and ask me there.' : 'Pick one of the options above and we’ll keep going.';
    setNotes((n) => [...n, { text, reply: `Thanks, noted. ${next}`, step }]);
  };
  const typed = (at: number) =>
    notes.filter((n) => n.step === at).map((n, i) => (
      <div key={i} className="flex flex-col gap-8">
        <Mine text={n.text} />
        <Lifty><p>{n.reply}</p></Lifty>
      </div>
    ));
  /** The owner's answer, editable until the store is connected. */
  const mine = (n: number) => <Mine text={answers[n].text} onEdit={step <= 3 && n < 3 ? () => change(n) : undefined} />;

  const conversation = (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 pb-6 pt-8 sm:px-6">
      <Lifty>
        <p>Hi {STORE.owner}, I’m Lifty. I’ll connect your products, check them and prepare your first product feed. Whose products do you want to sell?</p>
        {step === 0 && <ChoiceCards options={BUSINESS} onPick={pick} />}
      </Lifty>
      {typed(0)}
      {step > 0 && mine(0)}

      {forClients && (
        <Lifty>
          <p>Which client do you want to start with? One is enough for now.</p>
          {askClient && (
            <form className="flex flex-col gap-2 sm:flex-row sm:items-end" onSubmit={(ev) => { ev.preventDefault(); if (clientDraft.trim()) nameClient(clientDraft); }}>
              <div className="flex-1"><Input label="Client’s store name" hideLabel placeholder="Client’s store name" maxLength={60} value={clientDraft} onChange={(ev) => setClientDraft(ev.target.value)} /></div>
              <Button type="submit" variant="secondary" className="self-start sm:self-auto" disabled={!clientDraft.trim()}>Continue</Button>
            </form>
          )}
        </Lifty>
      )}
      {forClients && clientAt && <Mine text={STORE.name} />}

      {step > 0 && !askClient && (
        <Lifty>
          <p>{forClients ? `What does ${STORE.name} sell?` : 'What do you sell?'} It tells me which channel rules apply.</p>
          {step === 1 && <ChoiceCards options={SELLS} onPick={pick} />}
        </Lifty>
      )}
      {typed(1)}
      {step > 1 && mine(1)}

      {step > 1 && (
        <Lifty>
          <p>Where are {whose} products today?</p>
          {step === 2 && <ChoiceCards options={SOURCES} onPick={pick} />}
        </Lifty>
      )}
      {typed(2)}
      {step > 2 && mine(2)}

      {step > 2 && (
        <Lifty>
          <p>{file ? `Add ${whose} product file or sheet and I’ll read the catalog. Nothing in the file changes.` : `Connect ${whose} store and I’ll read the catalog. I only read: nothing in the store changes.`}</p>
          {step === 3 && !auth && (
            <Handoff icon={connect.icon} title={connect.title} sub={connect.sub}>
              <Button onClick={startConnect}>{connect.cta}</Button>
            </Handoff>
          )}
          {step === 3 && auth === 'pending' && (
            <>
              <p>I opened {connect.admin} for you. Approve the read-only access there and I’ll take it from here. Your store shows as pending until it confirms.</p>
              <Handoff icon={connect.icon} title={connect.title} sub="Waiting for your approval">
                <Button variant="secondary" onClick={() => connected()}>Approve in {connect.id === 'woocommerce' ? 'WordPress' : 'Shopify'}</Button>
                <Button variant="ghost" onClick={() => setSetup({ auth: 'failed' })}>Demo: approval fails</Button>
                <Button variant="ghost" onClick={() => setSetup({ auth: undefined })}>Cancel</Button>
              </Handoff>
            </>
          )}
          {step === 3 && auth === 'failed' && (
            <>
              <p>{connect.id === 'woocommerce' ? 'WooCommerce' : 'Shopify'} didn’t confirm the connection, so nothing is connected. This happens when the approval page is closed or access is refused.</p>
              <div><Button variant="secondary" onClick={() => setSetup({ auth: 'pending' })}>Try again</Button></div>
            </>
          )}
        </Lifty>
      )}
      {typed(3)}
      {step > 3 && mine(3)}

      {step > 3 && (
        <Lifty>
          <Task beats={read} run={reading} step={(i, l) => (i === 1 && c.read > 0 ? `${l}: ${count(c.read)} of ${total} read` : l)} />
          {large && !reading.done && (
            <div className="flex flex-col items-start gap-2">
              <p>Larger catalogs take a little longer. I keep reading in the background, so you can continue while I work.</p>
              {waiting && <Button variant="secondary" size="sm" onClick={() => setMoveOn(true)}>Continue</Button>}
            </div>
          )}
          {reading.done && (
            <>
              <p>
                I read {count(c.read)} products{soFar} from {STORE.name}. {count(feed.eligible)} have everything a channel usually needs; {feed.blocked} are missing a barcode or a colour. Where should your first product feed go?
              </p>
              {step === 4 && <ChoiceCards options={FIRST_FEED} onPick={chooseFeed} />}
            </>
          )}
        </Lifty>
      )}
      {typed(4)}
      {step > 4 && mine(4)}

      {step > 4 && (
        <Lifty>
          <Task beats={build} run={building} />
          {building.done && (
            <>
              <p>
                {feed.eligible > 0
                  ? <>Your first product feed is ready. I included the {count(feed.eligible)} products{soFar} that meet Google Shopping’s requirements. {feed.blocked > 0 && `${feed.blocked} need more information before they can be included.`}</>
                  : 'No product meets Google Shopping’s requirements yet, so there is no feed to show. Fill in the missing details and I’ll prepare it again.'}
              </p>
              {feed.eligible > 0 && (
                <div className="rounded-cl border border-neutral-200 bg-white" aria-label="Feed result" role="group">
                  <div className="flex items-center gap-3 border-b border-neutral-200 px-4 py-3">
                    <span aria-hidden="true">{logoOf('google')}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-neutral-900">{STORE.name} · Google Shopping</p>
                      <p className="text-xs text-neutral-600">Generated and validated · not sent to Google</p>
                    </div>
                  </div>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2 px-4 py-3 text-sm">
                    <dt className="text-neutral-600">Included</dt><dd className="text-right font-medium tabular-nums text-neutral-900">{count(feed.eligible)} products</dd>
                    <dt className="text-neutral-600">Excluded</dt><dd className="text-right font-medium tabular-nums text-neutral-900">{feed.blocked} products</dd>
                    <dt className="text-neutral-600">Target channel</dt><dd className="text-right text-neutral-900">Google Shopping</dd>
                    <dt className="text-neutral-600">Feed link</dt><dd className="text-right text-neutral-600">Created when you publish</dd>
                  </dl>
                  <div className="border-t border-neutral-200 px-4 py-3">
                    <Button variant="secondary" size="sm" onClick={() => { location.hash = '#/channels'; finish(); }}>View feed</Button>
                  </div>
                </div>
              )}
              {importing && <p>I’m still reading the rest of your catalog in the background, so these counts are for the products read so far.</p>}
            </>
          )}
        </Lifty>
      )}
      {building.done && typed(5)}
      {extras.map((e, i) => {
        const latest = i === extras.length - 1;
        return (
          <div key={e.id} className="flex flex-col gap-8">
            <Mine text={e.ask} />
            <Lifty>
              <p>{e.reply}</p>
              {latest && e.offer === 'channels' && remaining.length > 0 && <ChoiceCards options={remaining} onPick={addMore} />}
              {latest && e.offer === 'google' && !s.google && <div><Button variant="secondary" onClick={connectGoogle}>Sign in to Google</Button></div>}
              {e.offer === 'google' && s.google && <p>Merchant Center is connected. Your feed is still not sent.</p>}
              {e.offer && e.offer !== 'channels' && e.offer !== 'google' && (
                s.services.includes(e.offer) ? <p>{MORE.find((m) => m.id === e.offer)!.title} is connected.</p>
                : latest && <div><Button variant="secondary" onClick={() => connectService(e.offer as ServiceId)}>Sign in to Google</Button></div>
              )}
            </Lifty>
          </div>
        );
      })}
      {building.done && <div className="pl-10"><Suggestions items={suggestions} onPick={ask} /></div>}
      <div ref={end} />
    </div>
  );

  return (
    // The page never scrolls: the chat list and the panel each scroll inside their own column.
    <div className="flex h-dvh flex-col overflow-hidden bg-white">
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-neutral-200 px-4 sm:px-6">
        <Logo className="h-7" />
        <div className="flex items-center gap-2">
          {panel && <Button variant="secondary" size="sm" className="lg:hidden" onClick={() => setDrawer(true)}>Store ecosystem</Button>}
          <DropdownMenu
            label="Account"
            triggerLabel={`Account menu, ${STORE.owner}`}
            triggerClassName="flex h-10 items-center gap-2 rounded-cl px-2 text-sm font-medium text-neutral-900 hover:bg-neutral-100"
            triggerIcon={<><Avatar id="you" size={28} /><span className="hidden max-w-[8rem] truncate sm:inline">{STORE.owner}</span><SelectChevronIcon /></>}
            items={[
              { id: 'home', label: building.done ? 'Go to Today' : 'Skip setup', onSelect: goHome },
              { id: 'logout', label: 'Log out', onSelect: logout },
            ]}
          />
        </div>
      </header>
      <div className="flex min-h-0 flex-1">
        <section className="flex min-h-0 min-w-0 flex-1 flex-col">
          <h1 className="sr-only">Set up your store with Lifty</h1>
          <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden" role="log" aria-label="Conversation with Lifty">{conversation}</div>
          <div className="mx-auto w-full max-w-3xl shrink-0 px-4 pb-4 sm:px-6">
            <ChatComposer rows={1} label="Message Lifty" placeholder="Message Lifty…" onSend={send} />
          </div>
        </section>
        {panel && (
          <aside aria-label="Your store ecosystem" className="hidden min-h-0 min-w-0 shrink-0 animate-pop-in overflow-hidden border-l border-neutral-200 bg-surface-page lg:block lg:w-5/12">
            <EcosystemPanel eco={eco} onRemove={removeFromEcosystem} />
          </aside>
        )}
      </div>
      <Drawer open={drawer && panel} onClose={() => setDrawer(false)} title="Your store ecosystem">
        <EcosystemPanel eco={eco} onRemove={removeFromEcosystem} />
      </Drawer>
    </div>
  );
}
