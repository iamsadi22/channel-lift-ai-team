import { ComponentType, ReactNode, useEffect, useState } from 'react';
import { Badge, ChannelsIcon, Chart, HomeIcon, Icon, InboxIcon, Logo, OrdersIcon, ProductsIcon, SuccessIcon, TrendUp, WarningIcon } from '@channel-lift/ui';

const MENU: { label: string; glyph?: Parameters<typeof Icon>[0]['as']; NavIcon?: ComponentType<{ className?: string }> }[] = [
  { label: 'Today', NavIcon: HomeIcon },
  { label: 'Performance', glyph: Chart },
  { label: 'Approvals', NavIcon: InboxIcon },
  { label: 'Growth ideas', glyph: TrendUp },
  { label: 'Products', NavIcon: ProductsIcon },
  { label: 'Orders', NavIcon: OrdersIcon },
  { label: 'Sales channels', NavIcon: ChannelsIcon },
];

/** The tour, one step per scene, in the order the website tells it. Numbers match the sample store. */
const SCENES: { on: string; title: string; text: string; rows?: string[]; body?: 'metrics' | 'decision' }[] = [
  { on: 'Performance', title: 'See what makes you money', text: 'Revenue and profit across your products and channels, last 7 days.', body: 'metrics' },
  { on: 'Today', title: 'Know what to fix first', text: 'The issues that cost you sales, most important first.', rows: ['3 best sellers are out of stock', '12 products are blocked on Google', 'Backpack sales are down 38%'] },
  { on: 'Products', title: 'AI handles the fixes', text: 'Routine listing and channel work gets done for you.', rows: ['8 missing barcodes added', '31 products put in the right category', '6 prices matched to your store'] },
  { on: 'Approvals', title: 'You decide', text: 'Lower the Alpine 30L backpack from €129 to €119? Estimated extra profit: €180 a month.', body: 'decision' },
];
const TICK = 100;
const LENGTH = 4000;

/** Product preview under the promise. It stays still until the visitor presses play, then runs through SCENES once. */
export function ProductTour() {
  const [state, setState] = useState<'poster' | 'playing' | 'paused' | 'ended'>('poster');
  const [ms, setMs] = useState(0);
  const total = SCENES.length * LENGTH;
  const open = state !== 'poster';

  useEffect(() => {
    if (state !== 'playing') return;
    const t = setInterval(() => setMs((v) => Math.min(total, v + TICK)), TICK);
    return () => clearInterval(t);
  }, [state, total]);
  useEffect(() => {
    if (ms >= total) setState('ended');
  }, [ms, total]);

  const i = Math.min(SCENES.length - 1, Math.floor(ms / LENGTH));
  const inScene = ms - i * LENGTH;
  const press = () => {
    if (state === 'ended') setMs(0);
    setState(state === 'playing' ? 'paused' : 'playing');
  };
  const label = state === 'playing' ? 'Pause the tour' : state === 'ended' ? 'Play the tour again' : 'Play the tour';

  return (
    <section aria-label="Product tour" className="relative min-h-72 flex-1 overflow-hidden rounded-tl-panel bg-gradient-to-br from-primary-400 via-primary to-success-400">
      <div aria-hidden="true" className="absolute -left-20 top-1/3 h-72 w-72 rounded-full bg-success-400/60 blur-3xl" />
      <div className={`absolute flex overflow-hidden bg-white text-neutral-900 shadow-overlay transition-all duration-500 motion-reduce:transition-none ${open ? 'bottom-16 left-6 right-6 top-6 rounded-panel' : '-bottom-6 -right-24 left-[16%] top-[14%] rounded-tl-panel'}`} aria-hidden={!open}>
        <div className={`${open ? 'hidden lg:flex' : 'flex'} w-44 shrink-0 flex-col gap-1 border-r border-neutral-200 bg-neutral-50 p-3`}>
          <Logo className="mb-3 h-6 self-start" />
          {MENU.map((m) => {
            const on = open ? SCENES[i].on === m.label : m.label === 'Today';
            return (
              <span key={m.label} className={`flex h-9 shrink-0 items-center gap-2.5 rounded-cl px-2 text-sm ${on ? 'bg-primary-50 font-semibold text-primary' : 'text-neutral-700'}`}>
                {m.NavIcon ? <m.NavIcon className="h-[18px] w-[18px]" /> : <Icon as={m.glyph!} size={18} />}
                {m.label}
              </span>
            );
          })}
        </div>
        <div className="min-w-0 flex-1 overflow-hidden p-5">
          {open ? <Scene index={i} ms={inScene} /> : <Poster />}
        </div>
      </div>

      {!open && <div aria-hidden="true" className="absolute inset-0 bg-neutral-900/25" />}
      {open ? (
        <div className="absolute inset-x-6 bottom-4 flex items-center gap-3">
          <button type="button" aria-label={label} onClick={press} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-neutral-900 hover:bg-primary-50">
            <PlayGlyph kind={state === 'playing' ? 'pause' : state === 'ended' ? 'again' : 'play'} className="h-4 w-4" />
          </button>
          <div className="flex flex-1 gap-1.5" aria-hidden="true">
            {SCENES.map((sc, n) => (
              <span key={sc.title} className="h-1 flex-1 overflow-hidden rounded-full bg-white/40">
                <span className="block h-full bg-white" style={{ width: `${n < i ? 100 : n > i ? 0 : (inScene / LENGTH) * 100}%` }} />
              </span>
            ))}
          </div>
          <span className="text-sm text-white">Sample data</span>
        </div>
      ) : (
        <button type="button" aria-label={label} onClick={press} className="group absolute inset-0 flex items-center justify-center">
          <span className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-neutral-900/40 text-white transition-transform group-hover:scale-105 motion-reduce:transition-none">
            <PlayGlyph kind="play" className="h-9 w-9" />
          </span>
        </button>
      )}
    </section>
  );
}

function PlayGlyph({ kind, className }: { kind: 'play' | 'pause' | 'again'; className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="currentColor">
      {kind === 'play' && <path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z" />}
      {kind === 'pause' && <><rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" /></>}
      {kind === 'again' && <path d="M5 12a7 7 0 1 0 2.5-5.36M7 2.5V7h4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}

function Tile({ label, value, change }: { label: string; value: string; change: string }) {
  return (
    <div className="flex-1 rounded-panel border border-neutral-200 p-4">
      <p className="text-sm text-neutral-600">{label}</p>
      <p className="text-h4 font-semibold tabular-nums">{value}</p>
      <p className="text-sm font-medium text-success-800">{change}</p>
    </div>
  );
}

const METRICS = (
  <div className="flex gap-3">
    <Tile label="Revenue" value="€8,940" change="Up 12%" />
    <Tile label="Profit" value="€3,110" change="Up 7%" />
  </div>
);

/** What shows before play: the store at a glance. */
function Poster() {
  return (
    <div className="flex w-[30rem] flex-col gap-4">
      <p className="text-h5 font-semibold">Good morning</p>
      {METRICS}
      <p className="text-sm font-semibold">Needs your attention</p>
      <ul className="divide-y divide-neutral-200 rounded-panel border border-neutral-200">
        {[['3 best sellers are out of stock', 'About €1,260 in sales at risk this week'], ['12 products are blocked on Google', 'Missing barcodes and colours'], ['Backpack sales are down 38%', 'Two shops sell it for less']].map(([t, d]) => (
          <li key={t} className="flex items-start gap-3 p-4">
            <WarningIcon className="mt-0.5 h-4 w-4 shrink-0 text-warning-600" />
            <p className="text-sm font-semibold">{t}<span className="block font-normal text-neutral-600">{d}</span></p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Scene({ index, ms }: { index: number; ms: number }) {
  const sc = SCENES[index];
  const RowIcon = sc.on === 'Today' ? WarningIcon : SuccessIcon;
  const body: ReactNode =
    sc.body === 'metrics' ? METRICS
    : sc.body === 'decision' ? (ms > 2200
      ? <div className="flex flex-col items-start gap-2"><Badge variant="success">Approved by you</Badge><p className="text-sm text-neutral-700">The new price goes to your store and your channels.</p></div>
      : <div className="flex gap-2 text-sm font-medium"><span className="rounded-cl bg-primary px-4 py-2 text-white">Approve</span><span className="rounded-cl border border-neutral-200 px-4 py-2">Not now</span></div>)
    : (
      <ul className="flex flex-col gap-3">
        {sc.rows?.map((t, n) => (
          <li key={t} className={`flex items-center gap-2 text-sm transition-opacity motion-reduce:transition-none ${ms > 600 * (n + 1) ? '' : 'opacity-0'}`}><RowIcon className={`h-4 w-4 shrink-0 ${sc.on === 'Today' ? 'text-warning-600' : 'text-success-600'}`} />{t}</li>
        ))}
      </ul>
    );
  return (
    <div key={index} className="flex animate-pop-in flex-col gap-5" aria-live="polite">
      <div className="flex flex-col gap-1">
        <p className="text-h5 font-semibold">{sc.title}</p>
        <p className="text-sm text-neutral-700">{sc.text}</p>
      </div>
      {body}
    </div>
  );
}
