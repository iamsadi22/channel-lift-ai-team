import { ReactNode, useEffect, useRef, useState } from 'react';
import { ArrowRight2, Badge, Button, ChatComposer, Icon, Logo, ProgressBar, Shop, SourceIcon, SuccessIcon, TypingDots, User } from '@channel-lift/ui';
import { STORE } from '../data';
import { SourceId, count, now, useStore } from '../store';
import { Avatar } from '../ui';
import { RestartDemo } from '../RestartDemo';

interface Choice { title: string; sub: string; icon?: ReactNode; /** A source logo: neutral tile so brand colours read true. */ logo?: boolean }

const BUSINESS: Choice[] = [
  { title: 'I run a store', sub: 'I sell my own products', icon: <Icon as={Shop} size={20} /> },
  { title: 'I run an agency', sub: 'I manage stores for clients', icon: <Icon as={User} size={20} /> },
];
const SELLS: Choice[] = [
  { title: 'Clothing & outdoor', sub: 'Apparel, shoes, gear' },
  { title: 'Home & living', sub: 'Furniture, decor, kitchen' },
  { title: 'Beauty & health', sub: 'Skincare, care, wellness' },
  { title: 'Something else', sub: 'Tell Lifty in the chat' },
];
const FILE_MARKS = <span className="flex items-center gap-1"><SourceIcon kind="csv" small /><SourceIcon kind="xml" small /><SourceIcon kind="sheet" small /></span>;
const SOURCES: Choice[] = [
  { title: 'Shopify', sub: 'Shopify store', logo: true, icon: <SourceIcon kind="shopify" compact /> },
  { title: 'WooCommerce', sub: 'WordPress store', logo: true, icon: <SourceIcon kind="woocommerce" small /> },
  // One tile with three marks reads cleaner at 375px than three near-identical file tiles.
  { title: 'File or sheet', sub: 'CSV, XML or Google Sheet', logo: true, icon: FILE_MARKS },
];
const READING = ['Products', '1,312 orders from the last 12 months', 'Stock levels and costs', 'What Google needs from each product'];
/** A file has no order history, so the reading list says what a file does hold. */
const READING_FILE = ['Products', 'Prices and stock', 'Titles, images and details', 'What Google needs from each product'];
/** The connect step for each source picked above. */
const CONNECT: Record<string, { id: SourceId; ask: string; icon: ReactNode; title: string; sub: string; cta: string; said: string }> = {
  Shopify: { id: 'shopify', ask: 'Connect your store and I’ll read your catalog. We only read: nothing in your store changes.', icon: <SourceIcon kind="shopify" compact />, title: STORE.domain, sub: 'You sign in to Shopify yourself. Lifty never sees your password.', cta: 'Connect store', said: `Connected ${STORE.name}` },
  WooCommerce: { id: 'woocommerce', ask: 'Connect your store and I’ll read your catalog. We only read: nothing in your store changes.', icon: <SourceIcon kind="woocommerce" />, title: 'northwind-outdoor.com', sub: 'You approve access in your WordPress admin yourself. Lifty never sees your password.', cta: 'Connect store', said: `Connected ${STORE.name}` },
  'File or sheet': { id: 'file', ask: 'Add your product file or sheet and I’ll read your catalog. We only read: nothing in your file changes.', icon: FILE_MARKS, title: 'CSV or XML file, or a Google Sheet link', sub: 'Lifty reads it once now. You can set a refresh schedule later.', cta: 'Add file or sheet', said: `Added the product file for ${STORE.name}` },
};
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
          className="group flex items-center gap-3 rounded-cl border border-neutral-200 bg-white p-4 text-left transition-colors hover:border-primary hover:bg-primary-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {o.icon && <span aria-hidden="true" className={`flex h-10 min-w-[2.5rem] shrink-0 items-center justify-center rounded-cl px-1.5 ${o.logo ? 'bg-neutral-50' : 'bg-primary-50 text-primary'}`}>{o.icon}</span>}
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-sm font-semibold text-neutral-900">{o.title}</span>
            <span className="text-xs text-neutral-600">{o.sub}</span>
          </span>
          <span className="text-neutral-400 group-hover:text-primary"><Icon as={ArrowRight2} size={16} /></span>
        </button>
      ))}
    </div>
  );
}

function Said({ who, at, children }: { who: 'lifty' | 'you'; at: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <Avatar id={who} size={36} />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p className="text-sm">
          <span className="font-semibold text-neutral-900">{who === 'you' ? STORE.owner : 'Lifty'}</span> <span className="text-xs text-neutral-500">{at}</span>
        </p>
        <div className="flex flex-col gap-3 text-base text-neutral-800">{children}</div>
      </div>
    </div>
  );
}

const TITLES = ['Meet your team', 'Meet your team', 'Connect your store', 'Connect your store', 'Choose your first feed', 'Your feed is ready'];

export function Onboarding() {
  const { s, feed, importing, finish, startImport, setSource } = useStore();
  const [large] = useState(isLarge);
  const c = s.catalog;
  const [moveOn, setMoveOn] = useState(false);
  const [answers, setAnswers] = useState<{ text: string; at: string }[]>([]);
  const [read, setRead] = useState(0);
  const [nudge, setNudge] = useState<string[]>([]);
  const [startedAt] = useState(now);
  const end = useRef<HTMLDivElement>(null);
  const step = answers.length;
  const connect = CONNECT[answers[2]?.text] ?? CONNECT.Shopify;
  const rows = answers[2]?.text === 'File or sheet' ? READING_FILE : READING;
  const pick = (text: string) => setAnswers((a) => [...a, { text, at: now() }]);
  const rowsRead = read >= READING.length;
  // A large import never holds the owner: the chat goes on after the first batch, or at once with "Continue".
  const doneReading = large ? moveOn || (rowsRead && c.read > 0) : rowsRead;
  const soFar = importing ? ' so far' : '';

  useEffect(() => {
    if (step < 4 || rowsRead) return;
    const t = setTimeout(() => setRead((r) => r + 1), 650);
    return () => clearTimeout(t);
  }, [step, read, rowsRead]);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [step, read, nudge.length, doneReading]);

  const summary = [
    ['Business', answers[0]?.text === 'I run an agency' ? 'Agency' : answers[0] && 'Store owner'],
    ['Store', step > 3 ? STORE.name : undefined],
    ['Products', answers[1]?.text],
    ['Source', answers[2]?.text],
    ['First feed', answers[4] ? 'Google Shopping' : undefined],
  ].filter(([, v]) => v) as [string, string][];

  return (
    // Full viewport: logo bar, then the two panes fill the rest; each pane scrolls on its own, so nothing is cut off.
    <div className="fixed inset-0 flex flex-col bg-white">
      <header className="flex h-16 shrink-0 items-center border-b border-neutral-200 px-6 lg:px-10">
        <Logo className="h-8" />
        <RestartDemo className="ml-auto" />
      </header>
      <div className="flex min-h-0 flex-1">
          <aside className="hidden w-[36%] max-w-xl flex-col justify-between gap-8 overflow-y-auto bg-neutral-900 p-10 text-white lg:flex">
            <div className="flex flex-col gap-6">
              <p className="text-xs font-semibold uppercase tracking-widest text-success-400">Getting started</p>
              <h1 className="text-h2 font-bold leading-tight">{TITLES[Math.min(step, 5)]}</h1>
              {summary.length > 0 ? (
                <dl className="flex flex-col divide-y divide-white/15 border-y border-white/15">
                  {summary.map(([k, v]) => (
                    <div key={k} className="py-3">
                      <dt className="text-xs text-white/60">{k}</dt>
                      <dd className="text-base font-semibold">{v}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="text-base text-white/70">Answer a few questions. Lifty connects your store, checks your catalog and builds your first feed.</p>
              )}
            </div>
            <div className="flex flex-col gap-3 border-t border-white/15 pt-6">
              <div className="flex gap-2">
                {['lifty', 'gia', 'theo', 'penny'].map((id) => <Avatar key={id} id={id} size={40} />)}
              </div>
              <p className="text-sm text-white/70">Four employees are included. More join from the marketplace when you need them.</p>
            </div>
          </aside>

          <section className="flex min-h-0 min-w-0 flex-1 flex-col">
            <div className="flex items-center gap-3 border-b border-neutral-200 px-6 py-4">
              <Avatar id="lifty" size={40} />
              <div className="flex-1">
                <p className="text-base font-semibold text-neutral-900">Lifty</p>
                <p className="text-sm text-neutral-600">Head of Commerce</p>
              </div>
              <Badge variant="status-success" shape="pill">Online</Badge>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6" role="log" aria-label="Setup with Lifty">
              <div className="flex flex-col gap-7">
                <Said who="lifty" at={startedAt}>
                  <p>Hi {STORE.owner}, I’m Lifty. My team builds clean product feeds for Google Shopping, Instagram and marketplaces, and keeps them healthy.</p>
                  <p>Do you run your own store or manage stores for clients?</p>
                  {step === 0 && <ChoiceCards options={BUSINESS} onPick={pick} />}
                </Said>
                {step > 0 && <Said who="you" at={answers[0].at}>{answers[0].text}</Said>}

                {step > 0 && (
                  <Said who="lifty" at={answers[0].at}>
                    <p>What do you sell? It tells my team which channels and rules fit.</p>
                    {step === 1 && <ChoiceCards options={SELLS} onPick={pick} />}
                  </Said>
                )}
                {step > 1 && <Said who="you" at={answers[1].at}>{answers[1].text}</Said>}

                {step > 1 && (
                  <Said who="lifty" at={answers[1].at}>
                    <p>Where are your products today? You can add more sources later.</p>
                    {step === 2 && <ChoiceCards options={SOURCES} onPick={pick} />}
                  </Said>
                )}
                {step > 2 && <Said who="you" at={answers[2].at}>{answers[2].text}</Said>}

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
                        <Button className="self-start sm:self-center" onClick={() => { setSource(connect.id); if (large) startImport(LARGE); pick(connect.said); }}>{connect.cta}</Button>
                      </div>
                    )}
                  </Said>
                )}
                {step > 3 && <Said who="you" at={answers[3].at}>{answers[3].text}</Said>}

                {step > 3 && (
                  <Said who="lifty" at={answers[3].at}>
                    <div className="flex flex-col gap-3 rounded-cl border border-neutral-200 p-4">
                      <p className="text-sm font-semibold text-neutral-900">{(large ? !importing : rowsRead) ? `Read ${STORE.name}` : `Reading ${STORE.name}…`}</p>
                      <ProgressBar value={large ? (c.read / c.total) * 100 : (read / READING.length) * 100} aria-label="Reading your store" />
                      {large && (
                        <div className="flex flex-col gap-1" aria-live="polite">
                          <p className="text-sm tabular-nums text-neutral-800">{c.read ? `${count(c.read)} of ${count(c.total)} products read` : `Starting to read ${count(c.total)} products`}</p>
                          {c.failed > 0 && <p className="text-sm text-neutral-600">Some products couldn’t be read. Gia will retry.</p>}
                        </div>
                      )}
                      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {rows.map((r, i) => {
                          const ok = large && i === 0 ? !importing : i < read;
                          return (
                            <li key={r} className="flex items-center gap-2 text-sm text-neutral-700">
                              {ok ? <SuccessIcon className="h-4 w-4 text-success-600" /> : <span className="h-4 w-4 rounded-full border border-neutral-300" />}
                              {i === 0 ? `${count(c.total)} products` : r}
                            </li>
                          );
                        })}
                      </ul>
                      {large && importing && !doneReading && (
                        <Button variant="secondary" size="sm" className="self-start" onClick={() => setMoveOn(true)}>Continue, your team keeps going</Button>
                      )}
                    </div>
                    {!doneReading && <TypingDots />}
                  </Said>
                )}

                {step > 3 && doneReading && (
                  <Said who="lifty" at={answers[3].at}>
                    {importing ? (
                      <p>
                        For {STORE.name} I’d start with a <strong>Google Shopping</strong> feed.{' '}
                        {c.read ? <>Gia is already checking the first products read: <strong>{count(feed.eligible)} of {count(c.read)}</strong> look ready so far.</> : 'Gia starts checking as soon as the first products arrive.'}{' '}
                        The rest are checked as they come in. She’s included in your plan, and you can connect Google afterwards.
                      </p>
                    ) : (
                      <p>
                        For {STORE.name} I’d start with a <strong>Google Shopping</strong> feed: <strong>{count(feed.eligible)} of {count(c.total)}</strong> products look ready. Gia builds and checks it, and she’s included in your plan. You can connect Google afterwards.
                      </p>
                    )}
                    {step === 4 && (
                      <div className="flex flex-col gap-4 rounded-cl border border-primary-200 bg-primary-50/50 p-4">
                        <div className="flex items-center gap-3">
                          <Avatar id="gia" size={44} />
                          <div className="flex-1">
                            <p className="text-sm font-semibold text-neutral-900">Google Shopping</p>
                            <p className="text-xs text-neutral-600">Gia · free listings and feed quality</p>
                          </div>
                          <Badge variant="success" shape="pill">Included</Badge>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button onClick={() => pick('Build my Google Shopping feed')}>Build my Google Shopping feed</Button>
                          <Button variant="secondary" onClick={() => pick('Build my Google Shopping feed')}>Compare channels later</Button>
                        </div>
                      </div>
                    )}
                  </Said>
                )}
                {step > 4 && <Said who="you" at={answers[4].at}>{answers[4].text}</Said>}

                {step > 4 && (
                  <Said who="lifty" at={answers[4].at}>
                    <p>{importing ? 'Your Google Shopping feed is generated from the products read so far, and validated.' : 'Your Google Shopping feed is generated and validated.'}</p>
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
                    <p>
                      {feed.blocked > 0 ? `Theo is already fixing the ${feed.blocked} blocked products. ` : ''}
                      {importing ? 'Gia keeps reading the rest in the background; Home shows the progress. ' : ''}
                      Connecting Google is optional: do it when you’re ready from Sales channels. Nothing is sent to Google without your yes.
                    </p>
                    <Button
                      size="lg"
                      className="self-start"
                      onClick={() => {
                        location.hash = '#/home';
                        finish();
                      }}
                    >
                      {importing ? 'Continue, your team keeps going' : 'Go to Home'}
                    </Button>
                  </Said>
                )}

                {nudge.map((n, i) => (
                  <div key={i} className="flex flex-col gap-7">
                    <Said who="you" at={now()}>{n}</Said>
                    <Said who="lifty" at={now()}>
                      <p>Thanks, noted. Pick one of the options above and I’ll keep going.</p>
                    </Said>
                  </div>
                ))}
                <div ref={end} />
              </div>
            </div>

            <div className="border-t border-neutral-200 px-6 py-4">
              <ChatComposer rows={1} label="Message Lifty" placeholder="Tell Lifty about your business…" onSend={(t) => setNudge((n) => [...n, t])} />
            </div>
          </section>
      </div>
    </div>
  );
}
