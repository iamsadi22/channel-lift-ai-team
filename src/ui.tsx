import { ReactNode, useState } from 'react';
import { Badge, Button, Checkbox, Drawer, EmptyState, Icon, ShieldTick, StatCard, SuccessIcon, useToast, SourceIcon } from '@channel-lift/ui';
import { Approval, STORE } from './data';
import { SOURCES, employee, useStore } from './store';

export const eur = (n: number) => `€${n.toLocaleString('en-IE')}`;
export const go = (path: string) => (location.hash = `#/${path}`);

// Each employee is a small character: a body shape in a Channel Lift colour token, a face, and one prop for the job.
type Shape = 'hill' | 'square' | 'clover' | 'bucket' | 'sun' | 'cloud';
type Prop = 'antenna' | 'glasses' | 'cap' | 'shades' | 'headset' | 'lens';
const LOOK: Record<string, { body: string; shape: Shape; prop: Prop }> = {
  lifty: { body: 'fill-primary-400', shape: 'square', prop: 'antenna' },
  gia: { body: 'fill-success-400', shape: 'clover', prop: 'glasses' },
  theo: { body: 'fill-chart-3', shape: 'bucket', prop: 'cap' },
  penny: { body: 'fill-warning-600', shape: 'cloud', prop: 'lens' },
  mika: { body: 'fill-danger', shape: 'hill', prop: 'headset' },
  sage: { body: 'fill-warning', shape: 'sun', prop: 'shades' },
  iris: { body: 'fill-info', shape: 'clover', prop: 'lens' },
  eddie: { body: 'fill-neutral-450', shape: 'hill', prop: 'cap' },
  otto: { body: 'fill-warning-800', shape: 'square', prop: 'headset' },
};

// 12-point sun around (24, 22).
const SUN = Array.from({ length: 24 }, (_, i) => {
  const r = i % 2 ? 11 : 15;
  const a = (i * Math.PI) / 12;
  return `${(24 + r * Math.sin(a)).toFixed(1)},${(22 - r * Math.cos(a)).toFixed(1)}`;
}).join(' ');

function Body({ shape }: { shape: Shape }) {
  switch (shape) {
    case 'square': return <rect x="12" y="10" width="24" height="24" rx="6" />;
    case 'clover': return <><circle cx="18" cy="16" r="7" /><circle cx="30" cy="16" r="7" /><circle cx="18" cy="28" r="7" /><circle cx="30" cy="28" r="7" /><rect x="16" y="14" width="16" height="16" /></>;
    case 'bucket': return <path d="M16 10h16q2 0 3 3l3 19q0 3-3 3H13q-3 0-3-3l3-19q1-3 3-3z" />;
    case 'sun': return <polygon points={SUN} />;
    case 'cloud': return <><circle cx="17" cy="19" r="7" /><circle cx="26" cy="15" r="8" /><circle cx="32" cy="23" r="6" /><circle cx="27" cy="29" r="7" /><circle cx="18" cy="28" r="7" /></>;
    default: return <path d="M12 35C11 22 14 9 24 9s13 13 12 26z" />;
  }
}

function Prop({ prop }: { prop: Prop }) {
  switch (prop) {
    case 'antenna': return <><path d="M24 10V5" /><circle cx="24" cy="4" r="2" className="fill-neutral-900" /><path d="M17 17.5l4-1" /></>;
    case 'glasses': return <><circle cx="19.5" cy="21" r="3.5" /><circle cx="28.5" cy="21" r="3.5" /><path d="M23 21h2" /></>;
    case 'cap': return <><path d="M12 15h24" strokeWidth="2" /><path d="M20 15v-2h8v2" /></>;
    case 'shades': return <><rect x="15" y="18" width="8" height="5" rx="2" className="fill-neutral-900" /><rect x="25" y="18" width="8" height="5" rx="2" className="fill-neutral-900" /><path d="M23 19.5h2" /></>;
    case 'headset': return <><path d="M10 24a14 14 0 0 1 28 0" /><rect x="8" y="22" width="4" height="7" rx="2" className="fill-neutral-900" /><rect x="36" y="22" width="4" height="7" rx="2" className="fill-neutral-900" /><path d="M39 29l2-4" /></>;
    default: return <><circle cx="20" cy="22" r="5" /><path d="M16.5 25.5L11 31" strokeWidth="2" /></>;
  }
}

export function Avatar({ id, size = 32 }: { id: string; size?: number }) {
  const look = LOOK[id];
  if (!look) {
    return (
      <span aria-hidden="true" style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }} className="inline-flex shrink-0 items-center justify-center rounded-full bg-neutral-900 font-semibold text-white">
        {STORE.owner.charAt(0).toUpperCase()}
      </span>
    );
  }
  const covered = look.prop === 'shades';
  return (
    <svg aria-hidden="true" viewBox="5 1 38 45" width={size} height={size} className="shrink-0 overflow-visible">
      <ellipse cx="24" cy="44" rx="11" ry="1.5" className="fill-neutral-100" />
      <g className="fill-none stroke-neutral-900" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 34v8h-2.5M29 34v8h2.5M12.5 27l-4 3M35.5 27l4-3.5" />
      </g>
      <g className={look.body}><Body shape={look.shape} /></g>
      {!covered && <><circle cx="20" cy="21" r="1.4" className="fill-neutral-900" /><circle cx="28" cy="21" r="1.4" className="fill-neutral-900" /></>}
      <g className="fill-none stroke-neutral-900" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 26.5q3 2.5 6 0" />
        <Prop prop={look.prop} />
      </g>
    </svg>
  );
}

export function PageHeader({ title, sub, actions }: { title: string; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-1">
        <h1 className="text-h4 font-bold text-neutral-900">{title}</h1>
        {sub && <p className="text-sm text-neutral-600">{sub}</p>}
      </div>
      {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
    </header>
  );
}

export function Page({ children }: { children: ReactNode }) {
  return <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 pb-10 pt-6 sm:px-6 lg:px-10 lg:pt-8">{children}</div>;
}

export function SectionTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-base font-semibold text-neutral-900">{title}</h2>
      {action}
    </div>
  );
}

export function TextLink({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="text-sm font-medium text-primary underline-offset-2 hover:underline">
      {children}
    </button>
  );
}

/** Demo states for checking the design: add ?state=loading, ?state=empty or ?state=error to the URL. */
export const demoState = () => new URLSearchParams(location.search).get('state') as 'loading' | 'empty' | 'error' | null;

/** Quiet label for screens that show sample numbers. */
export function SampleNote() {
  return <span className="text-xs text-neutral-500">Sample data</span>;
}

/** Revenue and profit, with period, comparison, freshness and the missing-cost warning. Never more than two columns. */
export function Metrics({ state }: { state?: ReturnType<typeof demoState> }) {
  const flags = { isLoading: state === 'loading', isError: state === 'error' };
  const empty = state === 'empty';
  const comparison = 'vs previous 7 days';
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <StatCard
        label="Revenue · last 7 days"
        value={empty ? '€0' : '€8,940'}
        trend={empty ? undefined : { changePct: 12, goodWhen: 'up', comparison }}
        caption={empty ? 'No orders yet' : '18–24 Dec, all channels'}
        freshness="Updated today at 08:10"
        {...flags}
      />
      <StatCard
        label="Profit · last 7 days"
        value={empty ? '€0' : '€3,110'}
        trust={empty ? undefined : 'incomplete'}
        trustDetail="4 products have no cost price, so their profit is estimated"
        trend={empty ? undefined : { changePct: 7, goodWhen: 'up', comparison }}
        caption={empty ? 'Add cost prices to see profit' : 'Incomplete costs: 4 products have no cost price, so profit is estimated'}
        freshness="Updated today at 08:10"
        {...flags}
      />
    </div>
  );
}

/** One decision as a quiet list row: who, what, and what it means. Review opens the drawer. */
export function ApprovalRow({ a, onOpen }: { a: Approval; onOpen: () => void }) {
  const { fill } = useStore();
  const e = employee(a.from);
  return (
    <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <Avatar id={a.from} />
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="text-xs text-neutral-600">{e.name} · {e.role}</p>
          <p className="text-base font-medium text-neutral-900">{fill(a.title)}</p>
          <p className="text-sm text-neutral-700">{fill(a.impact)}</p>
        </div>
      </div>
      <Button variant="secondary" size="sm" className="self-start sm:self-center" onClick={onOpen}>
        Review
      </Button>
    </div>
  );
}

/** The full decision: evidence, before and after, affected products, and one approval action. */
export function ApprovalDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { s, decide, snooze, fill } = useStore();
  const toast = useToast();
  const [always, setAlways] = useState(false);
  const [approved, setApproved] = useState(false);
  const a = s.approvals.find((x) => x.id === id);
  if (!a) return null;
  const e = employee(a.from);
  const close = () => {
    setAlways(false);
    setApproved(false);
    onClose();
  };
  const approve = () => {
    decide(a.id, 'approved', always);
    setApproved(true);
  };
  const dismissIt = () => {
    decide(a.id, 'declined');
    toast.show({ tone: 'success', message: `Dismissed. ${e.name} won’t do it` });
    close();
  };
  const snoozeIt = () => {
    snooze(a.id);
    toast.show({ tone: 'success', message: 'Snoozed until tomorrow' });
    close();
  };

  // Set by decide() when the employee offers to do this kind without asking.
  const offer = s.chat[a.from]?.some((m) => m.offer && m.offer === a.alwaysPerm);
  if (approved) {
    return (
      <Drawer open onClose={close} title="Approved" footer={<div className="flex justify-end gap-2">{offer && <Button variant="secondary" onClick={() => go(`chat/${a.from}`)}>{e.name} has a question</Button>}<Button variant="secondary" onClick={() => go('live')}>See activity</Button><Button onClick={close}>Done</Button></div>}>
        <EmptyState
          icon={<SuccessIcon className="h-12 w-12 text-success-600" />}
          title={a.kind === 'Review' ? 'Feed reviewed' : `${e.name} is on it`}
          body={a.kind === 'Review' ? 'Connect Google from Sales channels whenever you’re ready. Nothing is sent without your yes.' : `${fill(a.title)}. You can follow the work in Activity${a.alwaysPerm && always ? `, and ${e.name} won’t ask for this again` : ''}.`}
        />
      </Drawer>
    );
  }

  return (
    <Drawer
      open
      onClose={close}
      title={fill(a.title)}
      footer={
        a.decided ? undefined : (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button variant="ghost" onClick={snoozeIt}>Snooze until tomorrow</Button>
            <Button variant="secondary" onClick={dismissIt}>Dismiss</Button>
            <Button onClick={approve}>{a.cta ?? 'Approve'}</Button>
          </div>
        )
      }
    >
      <div className="flex flex-col gap-6">
        <div className="flex items-center gap-3">
          <Avatar id={a.from} size={40} />
          <div className="min-w-0 flex-1">
            <p className="text-base font-medium text-neutral-900">{e.name}</p>
            <p className="text-sm text-neutral-600">{e.role}</p>
          </div>
          <TextLink onClick={() => go(`chat/${a.from}`)}>Ask {e.name}</TextLink>
        </div>
        <section className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-neutral-900">Why</h3>
          <p className="text-sm text-neutral-700">{fill(a.why)}</p>
        </section>
        <section className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-neutral-900">Evidence</h3>
          <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-neutral-700">
            {a.evidence.map((x) => <li key={x}>{fill(x)}</li>)}
          </ul>
        </section>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-cl bg-neutral-50 p-4">
            <p className="text-xs text-neutral-600">Now</p>
            <p className="mt-1 text-sm font-medium text-neutral-900">{fill(a.before)}</p>
          </div>
          <div className="rounded-cl bg-primary-50 p-4">
            <p className="text-xs text-neutral-600">{a.kind === 'Review' ? 'After you review' : 'After you approve'}</p>
            <p className="mt-1 text-sm font-medium text-neutral-900">{fill(a.after)}</p>
          </div>
        </div>
        <section className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-neutral-900">Affected products</h3>
          <p className="text-sm text-neutral-700">{a.products.join(', ')}</p>
        </section>
        <section className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-neutral-900">What it means for you</h3>
          <p className="text-sm text-neutral-700">{fill(a.impact)}</p>
        </section>
        {(a.kind === 'Price' || a.kind === 'Discount') && s.rules.length > 0 && (
          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-neutral-900">Your house rules</h3>
            <ul className="flex flex-col gap-1 text-sm text-neutral-700">
              {s.rules.map((r) => <li key={r} className="flex items-center gap-2"><SuccessIcon className="h-4 w-4 shrink-0 text-success-600" /> {r}</li>)}
            </ul>
            <p className="text-xs text-neutral-600">{e.name} checked this suggestion against each rule. <TextLink onClick={() => go('team')}>Edit rules</TextLink></p>
          </section>
        )}
        {a.assumptions && (
          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-neutral-900">Assumptions behind the estimate</h3>
            <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-neutral-700">
              {a.assumptions.map((x) => <li key={x}>{x}</li>)}
            </ul>
          </section>
        )}
        {a.decided ? (
          <Badge variant={a.decided === 'approved' ? 'success' : 'neutral'}>{a.decided === 'approved' ? 'You approved this' : 'You dismissed this'}</Badge>
        ) : a.kind === 'Review' ? null : a.alwaysPerm ? (
          <Checkbox label={`Let ${e.name} do this without asking next time (you’ll still be told)`} checked={always} onChange={(ev) => setAlways(ev.target.checked)} />
        ) : (
          <p className="flex items-center gap-2 text-sm text-neutral-600">
            <Icon as={ShieldTick} size={16} /> This kind of change always waits for you. You can undo it any time.
          </p>
        )}
      </div>
    </Drawer>
  );
}

/** The mark of the store's product source, sized for a 36–40px tile. */
export function SourceMark() {
  const { s } = useStore();
  const src = SOURCES[s.source];
  return <SourceIcon kind={src.kind} compact={src.kind === 'shopify'} small={src.kind === 'woocommerce'} label={src.name} />;
}
