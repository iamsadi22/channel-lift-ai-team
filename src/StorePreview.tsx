import { ReactNode, useEffect, useId, useRef, useState } from 'react';
import { STORE } from './data';
import type { Beat, Playback } from './beats';
import { Board, CHANNELS, ChannelState, Link, STEPS, Step, Tone } from './boards';
import { count } from './store';
import { Avatar } from './ui';

/** What the preview shows, worked out from the same script the chat plays, so both always tell the same story. */
export interface PreviewState {
  /** 0 to 1 for each piece of work; it reaches 1 while the last step runs. */
  opened: boolean;
  read: number;
  scan: number;
  build: number;
  fix: number;
  /** Employees at work now, and how far each one is. */
  crew: { who: string; at: number }[];
  done: boolean;
}
export function previewState(check: Beat[], checking: Playback, build: Beat[], building: Playback, opened: boolean): PreviewState {
  const part = (beats: Beat[], run: Playback, who: string) => {
    const i = beats.findIndex((b) => b.kind === 'work' && b.who === who);
    if (i < 0 || run.shown <= i) return 0;
    const { start, end } = run.times[i];
    return Math.min(1, (run.t - start + 1) / (end - start));
  };
  const crew = ([[check, checking], [build, building]] as const).flatMap(([beats, run]) =>
    beats.slice(0, run.shown).flatMap((b, i) => (b.kind === 'work' && run.t < run.times[i].end ? [{ who: b.who, at: (run.t - run.times[i].start + 1) / b.steps.length }] : [])),
  );
  return { opened, read: part(check, checking, 'catalog'), scan: part(check, checking, 'feed'), build: part(build, building, 'feed'), fix: part(build, building, 'catalog'), crew, done: building.done };
}

const TEXT: Record<Tone, string> = { ok: 'text-success-800', warn: 'text-warning-800', info: 'text-primary', quiet: 'text-neutral-600' };
const DOT: Record<Tone, string> = { ok: 'bg-success-600', warn: 'bg-warning-800', info: 'bg-primary', quiet: 'bg-neutral-400' };
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const Tick = () => <svg viewBox="0 0 12 12" className="h-3 w-3 fill-none stroke-success-800" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 6.3l2.4 2.4 4.6-5.2" /></svg>;
/** The Channel Lift mark, white on the brand colour. */
const Mark = ({ className }: { className: string }) => (
  <svg viewBox="29 9 147 154" className={className}>
    <path className="fill-white" d="M105.035 9.664c-12.874.098-25.516 3.438-36.758 9.712-11.242 6.274-20.721 15.28-27.563 26.186-6.841 10.906-10.824 23.36-11.58 36.212-.757 12.852 1.738 25.688 7.253 37.321 5.515 11.633 13.873 21.689 24.301 29.238 10.428 7.55 22.591 12.35 35.365 13.957 12.773 1.606 25.746-.032 37.719-4.763 11.973-4.732 22.561-12.405 30.785-22.31l-27-22.419c-4.457 5.368-10.195 9.526-16.683 12.09-6.489 2.565-13.519 3.452-20.441 2.582-6.923-.871-13.514-3.472-19.166-7.564-5.651-4.091-10.18-9.54-13.169-15.845-2.989-6.304-4.341-13.26-3.931-20.225.41-6.965 2.568-13.714 6.276-19.624 3.708-5.911 8.845-10.791 14.937-14.191 6.093-3.401 12.944-5.211 19.92-5.263z" />
    <path className="fill-success-400" d="M98.975 84.024v27.301l38.306-36.198V35.33l-28.735 26.724c-6.102 5.676-9.571 13.636-9.571 21.97zM175.589 84.024v27.301l-19.515-18.442c-11.995-11.334-18.791-27.107-18.791-43.609V35.33l28.737 26.726c6.103 5.676 9.569 13.634 9.569 21.968z" />
  </svg>
);
const Logo = ({ c, className }: { c: (typeof CHANNELS)[number]; className: string }) =>
  c.logo ? <img src={c.logo} alt="" className={`${className} object-contain`} /> : <span className="text-xs font-bold tracking-tight text-neutral-900">{c.name}</span>;

/** Glides to a new number instead of jumping. */
function useGlide(target: number, ms: number) {
  const [n, setN] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const a = from.current;
    if (a === target) return;
    if (still()) {
      from.current = target;
      setN(target);
      return;
    }
    const t0 = performance.now();
    let id = requestAnimationFrame(function step(t) {
      const k = Math.min(1, Math.max(0, (t - t0) / ms));
      from.current = a + (target - a) * (k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2);
      setN(from.current);
      if (k < 1) id = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(id);
  }, [target]);
  return n;
}
function useSize() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    o.observe(ref.current!);
    return () => o.disconnect();
  }, []);
  return [ref, size] as const;
}

/** A line between two places. Dots on it are products going out, or numbers coming in. */
function Wire({ d, link }: { d: string; link: Link }) {
  const flows = link === 'out' || link === 'in';
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} className="stroke-neutral-300" strokeWidth="2" strokeDasharray="2 7" />
      {link !== 'none' && <path d={d} pathLength="1" strokeWidth="2.5" className={`transition-[stroke-dashoffset] duration-700 motion-reduce:transition-none ${link === 'stuck' ? 'stroke-warning' : 'stroke-primary-400'}`} strokeDasharray="1 1"><animate attributeName="stroke-dashoffset" from="1" to="0" dur={still() ? '1ms' : '0.8s'} fill="freeze" /></path>}
      {flows && !still() && <path d={d} className="stroke-primary" strokeWidth="7" strokeDasharray="0 34"><animate attributeName="stroke-dashoffset" from={link === 'out' ? 34 : 0} to={link === 'out' ? 0 : 34} dur="1.1s" repeatCount="indefinite" /></path>}
    </g>
  );
}

interface MapProps { icon: ReactNode; name?: string; opened: boolean; storeLink: Link; storeLine: [string, Tone]; reading?: number; channels: Partial<Record<string, ChannelState>>; focus?: string; crew: PreviewState['crew'] }
/** The store on the left, Channel Lift in the middle, the channels on the right. */
export function ChannelMap({ icon, name = STORE.name, opened, storeLink, storeLine: [line, tone], reading, channels, focus, crew }: MapProps) {
  const [ref, { w, h }] = useSize();
  const n = CHANNELS.length;
  const gap = h > 330 ? 14 : 8;
  const row = Math.min(64, (h - gap * (n - 1)) / n);
  const top = (h - row * n - gap * (n - 1)) / 2;
  const storeW = w * 0.25;
  // Narrow panels give the channel names more of the width.
  const listW = w * (w < 560 ? 0.47 : 0.4);
  const hub = Math.max(60, Math.min(104, w * 0.155));
  const hubX = (storeW + (w - listW)) / 2;
  const mid = h / 2;
  const yOf = (i: number) => top + i * (row + gap) + row / 2;
  // Whoever works stands where the work is: at the store, at Channel Lift or at a channel.
  const spot = (who: string): [number, number] => {
    const i = CHANNELS.findIndex((c) => c.id === focus && c.who === who && channels[c.id]?.link !== 'none' && channels[c.id]);
    if (i >= 0) return [w - listW, yOf(i) - row * 0.2];
    return ['catalog', 'stock', 'profit'].includes(who) ? [storeW * 0.5, mid - 78] : [hubX, mid - hub / 2 - 22];
  };
  return (
    <div ref={ref} aria-hidden="true" className="relative min-h-[15rem] flex-[1.15]">
      {w > 0 && (
        <>
          <svg width={w} height={h} className="absolute inset-0">
            <Wire d={`M${storeW} ${mid}H${hubX - hub / 2}`} link={storeLink} />
            {CHANNELS.map((c, i) => {
              const a = hubX + hub / 2;
              const z = w - listW;
              return <Wire key={c.id} d={`M${a} ${mid}C${a + (z - a) * 0.6} ${mid} ${z - (z - a) * 0.6} ${yOf(i)} ${z} ${yOf(i)}`} link={channels[c.id]?.link ?? 'none'} />;
            })}
          </svg>
          <div className={`absolute flex -translate-y-1/2 flex-col items-center gap-2 rounded-panel border-2 bg-white px-2 py-4 text-center transition-colors duration-500 ${opened ? 'border-primary shadow-canvas-store' : 'border-dashed border-neutral-300'}`} style={{ left: 0, top: mid, width: storeW }}>
            <span className="flex">{icon}</span>
            <span className="line-clamp-2 max-w-full break-words text-sm font-semibold leading-tight text-neutral-900">{name}</span>
            <span key={line} className={`animate-pop-in text-xs font-medium tabular-nums ${TEXT[tone]}`}>{line}</span>
            {reading !== undefined && <span className="h-1 w-3/4 overflow-hidden rounded-full bg-neutral-100"><span className="block h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${reading * 100}%` }} /></span>}
          </div>
          <div className={`absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-panel bg-primary shadow-canvas-store transition-[box-shadow] duration-500 ${opened ? 'ring-8 ring-primary-100' : ''}`} style={{ left: hubX, top: mid, width: hub, height: hub }}>
            <Mark className="h-[58%] w-[58%]" />
          </div>
          {CHANNELS.map((c, i) => {
            const s = channels[c.id];
            const on = !!s && s.link !== 'none';
            return (
              <div key={c.id} className={`absolute flex items-center gap-2 rounded-cl border bg-white px-2.5 transition-[border-color,box-shadow] duration-500 xl:gap-3 xl:px-3 ${on ? `shadow-canvas-channel ${focus === c.id ? 'border-primary' : 'border-neutral-200'}` : 'border-dashed border-neutral-300'}`} style={{ right: 0, top: top + i * (row + gap), width: listW, height: row }}>
                <span className={`flex w-7 shrink-0 justify-center transition-opacity duration-500 ${on ? '' : 'opacity-60'}`}><Logo c={c} className="h-6 w-6" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold text-neutral-900 xl:text-sm">{c.name}</span>
                  <span key={s?.text} className={`block animate-pop-in truncate text-xs tabular-nums ${s ? TEXT[s.tone] : 'text-neutral-600'}`}>{s?.text ?? 'Not connected'}</span>
                </span>
              </div>
            );
          })}
          {crew.map(({ who }) => {
            const [x, y] = spot(who);
            const near = crew.filter((o) => spot(o.who).join() === spot(who).join());
            const shift = (near.findIndex((o) => o.who === who) - (near.length - 1) / 2) * 38;
            return <span key={who} className="absolute z-20 animate-pop-in transition-[left,top] duration-700 ease-standard motion-reduce:!transition-none" style={{ left: x + shift, top: y }}><span className="absolute -translate-x-1/2 -translate-y-1/2"><Avatar id={who} size={44} /></span></span>;
          })}
        </>
      )}
    </div>
  );
}

/** All steps there are: three in setup, then five channels and accounts, then profit. */
const TOP = Object.keys(STEPS).length;
/** The store climbs one step for every result; the way ahead stays dotted. */
export function Climb({ icon, steps, label, value }: { icon: ReactNode; steps: Step[]; label: string; value?: number }) {
  const [ref, { w, h }] = useSize();
  const id = useId();
  const at = useGlide(steps.length, 1100);
  const n = useGlide(value ?? 0, 1000);
  const last = steps[steps.length - 1];
  const x = (k: number) => 30 + (k / TOP) * (w - 60);
  const y = (k: number) => h - 20 - (k / TOP) ** 1.8 * (h - 100);
  const curve = Array.from({ length: 61 }, (_, i) => `${i ? 'L' : 'M'}${x((i / 60) * TOP).toFixed(1)} ${y((i / 60) * TOP).toFixed(1)}`).join('');
  return (
    <div className="relative min-h-[14rem] flex-1 overflow-hidden rounded-panel border border-neutral-200 bg-white p-4 xl:p-5">
      <div className="relative z-20 flex flex-col items-start">
          <p className="text-xs font-medium text-neutral-600 xl:text-sm">{label}</p>
          {value !== undefined && <p className="text-h3 font-bold tabular-nums leading-tight text-neutral-900">{count(Math.round(n))}</p>}
        {last && <span key={last} className="mt-2 flex animate-pop-in items-center gap-1 rounded-full bg-success-100 px-2.5 py-1 text-xs font-medium text-success-800"><Tick />{STEPS[last]}</span>}
      </div>
      <div ref={ref} aria-hidden="true" className="absolute inset-0">
        {w > 0 && h > 0 && (
          <>
            <svg width={w} height={h} className="absolute inset-0 text-primary">
              <defs>
                <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="currentColor" stopOpacity=".22" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></linearGradient>
                <clipPath id={`${id}c`}><rect x="0" y="-10" width={x(at)} height={h + 20} /></clipPath>
              </defs>
              <path d={curve} className="fill-none stroke-neutral-300" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="1 8" />
              <g clipPath={`url(#${id}c)`}>
                <path d={`${curve}V${h}H${x(0)}Z`} fill={`url(#${id}f)`} />
                <path d={curve} className="fill-none stroke-primary" strokeWidth="3.5" strokeLinecap="round" />
              </g>
            </svg>
            {steps.map((s, i) => {
              const c = CHANNELS.find((o) => o.id === s);
              return at > i + 0.8 && <span key={s} className="absolute" style={{ left: x(i + 1), top: y(i + 1) }}><span className="absolute -left-3.5 -top-3.5 flex h-7 w-7 animate-pop-in items-center justify-center overflow-hidden rounded-full border border-neutral-200 bg-white shadow-card">{c ? c.logo ? <img src={c.logo} alt="" className="h-4 w-4 object-contain" /> : <span className="text-[9px] font-bold text-neutral-900">{c.name}</span> : <Tick />}</span></span>;
            })}
            <span className="absolute z-10" style={{ left: x(at), top: y(at) }}>
              <span className="absolute bottom-3.5 left-1/2 h-3 w-0.5 -translate-x-1/2 bg-primary" />
              <span className="absolute bottom-6 left-0 flex h-11 w-11 -translate-x-1/2 items-center justify-center rounded-cl border-2 border-primary bg-white shadow-canvas-store [&_img]:!h-7 [&_img]:!w-7 [&_img]:!object-contain">{icon}</span>
            </span>
          </>
        )}
      </div>
    </div>
  );
}

/** The same map in one row, for a phone. */
export function ChannelRow({ icon, opened, channels, className }: { icon: ReactNode; opened: boolean; channels: Board['channels']; className: string }) {
  return (
    <div aria-hidden="true" className={`${className} flex w-full items-center`}>
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-cl border-2 bg-white [&_img]:!h-7 [&_img]:!w-7 [&_img]:!object-contain ${opened ? 'border-primary' : 'border-dashed border-neutral-300'}`}>{icon}</span>
      <span className={`h-0.5 min-w-2 flex-1 ${opened ? 'bg-primary-400' : 'bg-neutral-200'}`} />
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-cl bg-primary"><Mark className="h-6 w-6" /></span>
      <span className={`h-0.5 min-w-2 flex-1 ${Object.values(channels).some((c) => c.link !== 'none') ? 'bg-primary-400' : 'bg-neutral-200'}`} />
      <span className="flex shrink-0 gap-1.5">
        {CHANNELS.map((c) => {
          const s = channels[c.id];
          const on = s && s.link !== 'none';
          return (
            <span key={c.id} className={`relative flex h-9 w-9 items-center justify-center rounded-cl border bg-white ${on ? 'border-neutral-200 shadow-card' : 'border-dashed border-neutral-300'}`}>
              <span className={on ? '' : 'opacity-60'}><Logo c={c} className="h-5 w-5" /></span>
              {on && <span key={s.tone} className={`absolute -right-1 -top-1 h-3 w-3 animate-pop-in rounded-full ring-2 ring-white ${DOT[s.tone]}`} />}
            </span>
          );
        })}
      </span>
    </div>
  );
}

/** The owner's store, its channels and its climb, live, next to the setup chat. */
export function StorePreview({ p, icon, total, read, eligible, blocked, live, board, crew = p.crew }: { p: PreviewState; /** The jobs that run after setup; they take over from the setup steps. */ board?: Board; crew?: PreviewState['crew']; icon: ReactNode; total: number; read: number; eligible: number; blocked: number; /** A large import: count what the store timer read. */ live: boolean }) {
  const n = Math.round(useGlide(live ? read : total * p.read, 700));
  const known = read > 0;
  const [title, sub] =
    board ? [board.title, board.sub]
    : p.done ? [known ? `${count(eligible)} products ready for Google` : 'Your feed is ready for the first products', 'Nothing is sent to Google without your yes.']
    : p.fix > 0 ? ['Finding the missing details', 'The other listings are built and wait for your yes.']
    : p.build > 0 ? ['Building your Google listings', 'Made from the products in your store.']
    : p.scan >= 1 ? [known ? `${count(eligible)} ready, ${count(blocked)} need a detail` : 'Ready to check the first products', 'Google only shows products with every detail filled in.']
    : p.scan > 0 ? ['Checking Google’s rules', 'Barcodes, colours, images and prices.']
    : p.read > 0 ? [`${count(n)} of ${count(total)} products read`, 'Read-only. Nothing in your store changes.']
    : p.opened ? [`Opening ${STORE.name}`, 'Read-only. Nothing in your store changes.']
    : ['One store, every channel', 'Connect your store and watch it grow from here.'];
  const channels: Board['channels'] = board?.channels ?? (p.build > 0 ? { google: { text: p.build >= 1 && known ? `${count(eligible)} ready` : 'Building…', tone: 'info', link: 'none' } } : {});
  const steps: Step[] = [...(p.opened ? ['store' as const] : []), ...(p.scan >= 1 ? ['check' as const] : []), ...(p.done ? ['feed' as const] : []), ...(board?.steps ?? [])];
  const listings = Object.values(channels).reduce((sum, c) => sum + (c.listings ?? 0), 0);
  const busy = (p.read > 0 && p.read < 1) || Object.values(channels).some((c) => c.link === 'out' || c.link === 'in');
  const storeLink: Link = busy ? 'out' : p.opened ? 'linked' : 'none';
  const storeLine: [string, Tone] = board?.store ?? (!p.opened ? ['Not connected', 'quiet'] : p.read > 0 ? [`${count(n)} products`, 'ok'] : ['Connecting…', 'info']);
  const [label, value] = listings ? ['Listings on your channels', listings] as const : p.scan >= 1 && known ? ['Products ready to sell', board?.ready ?? eligible] as const : ['Your store’s way up', undefined] as const;
  return (
    <aside aria-label="Preview of your store and channels" className="flex h-full w-full flex-col items-center gap-3 overflow-y-auto overflow-x-hidden px-4 py-3 md:gap-5 md:p-6 xl:gap-6 xl:p-8">
      <div className="w-full shrink-0 md:text-center">
        <p className="truncate text-sm font-semibold tabular-nums text-neutral-900 md:whitespace-normal md:text-h4 md:font-bold">{title}</p>
        <p className="truncate text-xs text-neutral-600 md:mt-1 md:whitespace-normal md:text-sm">{sub}</p>
      </div>
      <ChannelRow icon={icon} opened={p.opened} channels={channels} className="md:hidden" />
      <div className="hidden min-h-0 w-full max-w-[760px] flex-1 flex-col gap-5 md:flex xl:gap-6">
        <ChannelMap icon={icon} opened={p.opened} storeLink={storeLink} storeLine={storeLine} reading={p.read > 0 && p.read < 1 ? p.read : undefined} channels={channels} focus={board ? board.focus : p.build > 0 ? 'google' : undefined} crew={crew} />
        <Climb icon={icon} steps={steps} label={label} value={value} />
      </div>
    </aside>
  );
}
