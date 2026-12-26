import { ReactNode, useEffect, useRef, useState } from 'react';
import { CloseIcon, SourceIcon } from '@channel-lift/ui';
import { CHANNELS, ChannelId } from './boards';
import { count, SourceId } from './store';

/** How sure we are about a node: only `ok` means the other side confirmed it. */
export type Tone = 'pending' | 'ok' | 'warn' | 'failed' | 'quiet';
export interface EcoLine { text: string; tone: Tone }
export interface EcoNode { id: string; name: string; logo: ReactNode; lines: EcoLine[]; removable?: boolean }
export interface Ecosystem { source?: EcoNode; channels: EcoNode[]; services: EcoNode[] }

export type ServiceId = 'ads' | 'visits';
export type AuthState = 'pending' | 'failed';
export type FeedState = 'preparing' | 'ready';

/** Everything the graph shows, read from saved state only: nothing appears because a platform is merely supported. */
export interface EcoInput {
  /** The source the owner picked; undefined until they pick one. */
  source?: SourceId;
  auth?: AuthState;
  connected: boolean;
  storeName: string;
  products: number;
  channels: ChannelId[];
  /** Feed state per added channel; a channel without one has no feed yet. */
  feeds: Partial<Record<ChannelId, FeedState>>;
  included: number;
  /** Channel accounts the owner signed in to. Only Google Merchant Center exists in this demo. */
  accounts: Partial<Record<ChannelId, boolean>>;
  services: ServiceId[];
}

const channel = (id: ChannelId) => CHANNELS.find((c) => c.id === id)!;
const Logo = ({ id }: { id: ChannelId }) => {
  const c = channel(id);
  return c.logo ? <img src={c.logo} alt="" className="h-6 w-6 object-contain" /> : <span className="text-xs font-bold tracking-tight text-neutral-900">{c.name}</span>;
};

/** Account wording per channel; Google Ads and Analytics are services, not feed destinations. */
const ACCOUNT: Partial<Record<ChannelId, string>> = { google: 'Merchant Center', meta: 'Meta account', ebay: 'eBay account' };

export function ecosystemOf(i: EcoInput): Ecosystem {
  const kind = i.source === 'file' ? 'csv' : i.source;
  const source: EcoNode | undefined = i.source && kind && {
    id: 'source',
    name: i.connected || i.source === 'file' ? i.storeName : i.source === 'woocommerce' ? 'WooCommerce' : 'Shopify',
    logo: <SourceIcon kind={kind} small />,
    lines: [
      i.connected ? { text: 'Connected', tone: 'ok' }
      : i.auth === 'failed' ? { text: 'Connection failed', tone: 'failed' }
      : i.auth === 'pending' ? { text: 'Pending your approval', tone: 'pending' }
      : { text: 'Not connected yet', tone: 'quiet' },
      ...(i.connected ? [{ text: `${count(i.products)} products`, tone: 'quiet' as const }] : []),
    ],
  };
  const channels = i.channels.map((id): EcoNode => {
    const feed = i.feeds[id];
    const account = ACCOUNT[id];
    return {
      id,
      name: channel(id).name,
      logo: <Logo id={id} />,
      removable: true,
      lines: [
        feed === 'ready' ? (i.included ? { text: `Feed ready: ${count(i.included)} products`, tone: 'ok' } : { text: 'Needs attention', tone: 'warn' })
        : feed === 'preparing' ? { text: 'Feed being prepared', tone: 'pending' }
        : { text: 'Added · no feed yet', tone: 'quiet' },
        ...(account ? [i.accounts[id] ? { text: `${account} connected`, tone: 'ok' as const } : { text: `${account} not connected`, tone: 'quiet' as const }] : []),
      ],
    };
  });
  const services = i.services.map((id): EcoNode => ({ id, name: channel(id).name, logo: <Logo id={id} />, removable: true, lines: [{ text: 'Connected service', tone: 'ok' }] }));
  return { source, channels, services };
}

const base: EcoInput = { connected: false, storeName: 'Northwind Outdoor', products: 248, channels: [], feeds: {}, included: 0, accounts: {}, services: [] };
console.assert(!ecosystemOf(base).source && ecosystemOf(base).channels.length === 0, 'ecosystem: nothing before a source is picked');
console.assert(ecosystemOf({ ...base, source: 'woocommerce', auth: 'pending' }).source?.lines[0].tone === 'pending', 'ecosystem: pending is never connected');
console.assert(ecosystemOf({ ...base, source: 'woocommerce', connected: true, channels: ['google'], feeds: { google: 'ready' }, included: 236 }).channels[0].lines.map((l) => l.text).join() === 'Feed ready: 236 products,Merchant Center not connected', 'ecosystem: feed ready is not an account');

/** Where every node sits, from the node list, the width and each node's measured height: no coordinates per platform. */
export interface Placed { node: EcoNode; x: number; y: number; w: number; h: number }
export interface Layout { height: number; hub: { x: number; y: number; size: number }; nodes: Placed[]; groupLabel?: { x: number; y: number }; paths: { id: string; d: string; tone: Tone; service?: boolean }[] }

const HUB = 56;
const GAP = 12;
const LABEL = 28;

/** `heights` are the nodes as drawn, since a status line may wrap; a node not measured yet counts one line per status. */
export function layoutOf(eco: Ecosystem, width: number, minHeight: number, heights: Record<string, number> = {}): Layout {
  const heightOf = (n: EcoNode) => heights[n.id] ?? 28 + n.lines.length * 18;
  const nodeW = Math.max(120, Math.min(240, (width - HUB - 40) / 2));
  const right = [...eco.channels, ...eco.services];
  const rightH = right.reduce((sum, n) => sum + heightOf(n), 0) + GAP * Math.max(0, right.length - 1) + (eco.services.length ? LABEL : 0);
  const height = Math.max(minHeight, rightH + 48);
  const mid = height / 2;
  const hub = { x: width / 2, y: mid, size: HUB };
  const nodes: Placed[] = [];
  const paths: Layout['paths'] = [];
  const toneOf = (n: EcoNode): Tone => (n.lines.some((l) => l.tone === 'failed') ? 'failed' : n.lines[0].tone);
  if (eco.source) {
    const h = heightOf(eco.source);
    nodes.push({ node: eco.source, x: 0, y: mid - h / 2, w: nodeW, h });
    const a = nodeW;
    const z = hub.x - HUB / 2;
    paths.push({ id: 'source', d: `M${a} ${mid}H${z}`, tone: toneOf(eco.source) });
  }
  let y = mid - rightH / 2;
  let groupLabel: Layout['groupLabel'];
  right.forEach((n, k) => {
    const service = k >= eco.channels.length;
    if (service && k === eco.channels.length) {
      groupLabel = { x: width - nodeW, y };
      y += LABEL;
    }
    const h = heightOf(n);
    const x = width - nodeW;
    const cy = y + h / 2;
    nodes.push({ node: n, x, y, w: nodeW, h });
    const a = hub.x + HUB / 2;
    paths.push({ id: n.id, d: `M${a} ${mid}C${a + (x - a) * 0.55} ${mid} ${x - (x - a) * 0.55} ${cy} ${x} ${cy}`, tone: toneOf(n), service });
    y += h + GAP;
  });
  return { height, hub, nodes, groupLabel, paths };
}

{
  const eco = ecosystemOf({ ...base, source: 'shopify', connected: true, channels: ['google', 'meta', 'ebay'], feeds: { google: 'ready' }, included: 236, services: ['ads'] });
  const l = layoutOf(eco, 600, 320);
  const right = l.nodes.filter((p) => p.node.id !== 'source');
  console.assert(right.every((p, k) => k === 0 || p.y >= right[k - 1].y + right[k - 1].h), 'layout: nodes never overlap');
  const top = right[0].y;
  const bottom = right[right.length - 1].y + right[right.length - 1].h;
  console.assert(Math.abs((top + bottom) / 2 - l.hub.y) < 1, 'layout: destinations centred on Channel Lift');
  console.assert(layoutOf(ecosystemOf({ ...base, source: 'shopify', channels: Array(12).fill('google') }), 600, 320).height > 320, 'layout: many nodes grow the canvas');
}

/** The Channel Lift mark, white on the brand colour. */
export const Mark = ({ className }: { className: string }) => (
  <svg viewBox="29 9 147 154" className={className} aria-hidden="true">
    <path className="fill-white" d="M105.035 9.664c-12.874.098-25.516 3.438-36.758 9.712-11.242 6.274-20.721 15.28-27.563 26.186-6.841 10.906-10.824 23.36-11.58 36.212-.757 12.852 1.738 25.688 7.253 37.321 5.515 11.633 13.873 21.689 24.301 29.238 10.428 7.55 22.591 12.35 35.365 13.957 12.773 1.606 25.746-.032 37.719-4.763 11.973-4.732 22.561-12.405 30.785-22.31l-27-22.419c-4.457 5.368-10.195 9.526-16.683 12.09-6.489 2.565-13.519 3.452-20.441 2.582-6.923-.871-13.514-3.472-19.166-7.564-5.651-4.091-10.18-9.54-13.169-15.845-2.989-6.304-4.341-13.26-3.931-20.225.41-6.965 2.568-13.714 6.276-19.624 3.708-5.911 8.845-10.791 14.937-14.191 6.093-3.401 12.944-5.211 19.92-5.263z" />
    <path className="fill-success-400" d="M98.975 84.024v27.301l38.306-36.198V35.33l-28.735 26.724c-6.102 5.676-9.571 13.636-9.571 21.97zM175.589 84.024v27.301l-19.515-18.442c-11.995-11.334-18.791-27.107-18.791-43.609V35.33l28.737 26.726c6.103 5.676 9.569 13.634 9.569 21.968z" />
  </svg>
);

const DOT: Record<Tone, string> = { ok: 'bg-success-600', pending: 'bg-primary-200', warn: 'bg-warning-800', failed: 'bg-danger-600', quiet: 'bg-neutral-300' };
const TEXT: Record<Tone, string> = { ok: 'text-neutral-700', pending: 'text-neutral-600', warn: 'text-warning-800', failed: 'text-danger-600', quiet: 'text-neutral-600' };
const STROKE: Record<Tone, string> = { ok: 'stroke-primary-400', pending: 'stroke-neutral-300', warn: 'stroke-warning', failed: 'stroke-danger/40', quiet: 'stroke-neutral-300' };

function Node({ p, onRemove, onSize }: { p: Placed; onRemove?: (id: string) => void; onSize: (id: string, h: number) => void }) {
  const { node } = p;
  const ref = useRef<HTMLLIElement>(null);
  useEffect(() => {
    const o = new ResizeObserver(([e]) => onSize(node.id, (e.target as HTMLElement).offsetHeight));
    o.observe(ref.current!);
    return () => o.disconnect();
  }, [node.id]);
  return (
    <li ref={ref} className="group absolute flex items-start gap-2.5 rounded-cl border border-neutral-200 bg-white px-3 py-2.5 transition-[top,left,width] duration-500 ease-standard motion-reduce:transition-none" style={{ left: p.x, top: p.y, width: p.w }}>
      <span className="flex h-6 w-6 shrink-0 items-center justify-center">{node.logo}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-neutral-900">{node.name}</span>
        {node.lines.map((l) => (
          <span key={l.text} className={`flex items-baseline gap-1.5 text-xs leading-5 ${TEXT[l.tone]}`}>
            <span aria-hidden="true" className={`h-1.5 w-1.5 shrink-0 -translate-y-px rounded-full ${DOT[l.tone]}`} />
            <span>{l.text}</span>
          </span>
        ))}
      </span>
      {node.removable && onRemove && (
        <button type="button" onClick={() => onRemove(node.id)} aria-label={`Remove ${node.name}`} className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-600 opacity-0 hover:text-neutral-900 focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary group-hover:opacity-100 [@media(hover:none)]:opacity-100">
          <CloseIcon className="h-3 w-3" />
        </button>
      )}
    </li>
  );
}

/** The owner's store, Channel Lift and whatever they added, laid out from the data and redrawn when either changes. */
export function EcosystemGraph({ eco, onRemove }: { eco: Ecosystem; onRemove?: (id: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [{ w, h }, setSize] = useState({ w: 0, h: 0 });
  const [heights, setHeights] = useState<Record<string, number>>({});
  const onSize = (id: string, px: number) => setHeights((all) => (all[id] === px ? all : { ...all, [id]: px }));
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    o.observe(ref.current!);
    return () => o.disconnect();
  }, []);
  const l = w > 0 ? layoutOf(eco, w, Math.max(320, h), heights) : undefined;
  const describe = [eco.source && `${eco.source.name}: ${eco.source.lines[0].text}`, ...[...eco.channels, ...eco.services].map((n) => `${n.name}: ${n.lines.map((x) => x.text).join(', ')}`)].filter(Boolean);
  return (
    <div ref={ref} className="relative min-h-0 w-full flex-1">
      {l && (
        <div className="relative w-full" style={{ height: l.height }}>
          <svg width={w} height={l.height} className="absolute inset-0" aria-hidden="true">
            {l.paths.map((p) => (
              <path key={p.id} d={p.d} fill="none" strokeWidth="1.5" strokeLinecap="round" className={`${STROKE[p.tone]} transition-[d] duration-500 motion-reduce:transition-none`} strokeDasharray={p.tone === 'ok' ? undefined : '3 5'} />
            ))}
          </svg>
          <div className="absolute flex items-center justify-center rounded-panel bg-primary" style={{ left: l.hub.x - l.hub.size / 2, top: l.hub.y - l.hub.size / 2, width: l.hub.size, height: l.hub.size }}>
            <Mark className="h-7 w-7" />
            <span className="sr-only">Channel Lift</span>
          </div>
          {l.groupLabel && <p className="absolute text-xs font-medium text-neutral-600" style={{ left: l.groupLabel.x, top: l.groupLabel.y + 4 }}>Connected services</p>}
          {!eco.channels.length && !eco.services.length && (
            <p className="absolute w-40 text-xs text-neutral-600" style={{ left: l.hub.x + l.hub.size / 2 + 24, top: l.hub.y - 8 }}>Channels you add appear here.</p>
          )}
          <ul aria-label="Your store, channels and services">
            {l.nodes.map((p) => <Node key={p.node.id} p={p} onRemove={onRemove} onSize={onSize} />)}
          </ul>
          <p className="sr-only" aria-live="polite">{describe.join('. ')}</p>
        </div>
      )}
    </div>
  );
}

/** The right panel: a title, then the graph. Each part scrolls inside the panel, never past it. */
export function EcosystemPanel({ eco, onRemove }: { eco: Ecosystem; onRemove?: (id: string) => void }) {
  return (
    <div className="flex h-full min-h-0 w-full flex-col gap-6 overflow-y-auto overflow-x-hidden p-6 xl:p-8">
      <div className="shrink-0">
        <h2 className="text-base font-semibold text-neutral-900">Your store ecosystem</h2>
        <p className="mt-1 text-sm text-neutral-600">See your store, channels and connected services in one place.</p>
      </div>
      <EcosystemGraph eco={eco} onRemove={onRemove} />
    </div>
  );
}
