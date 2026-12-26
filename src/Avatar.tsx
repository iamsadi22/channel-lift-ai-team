import { useId } from 'react';
import { Tint } from './agents';
import { STORE } from './data';
import { employee, membersOf, useStore } from './store';

// Lifty is the product's own robot. The other agents share its head and carry the tool of their job.
const EYES = '<circle cx="9" cy="13" r="1.1" fill="currentColor" stroke="none"/><circle cx="15" cy="13" r="1.1" fill="currentColor" stroke="none"/>';
const TOOLS: Record<string, string> = {
  catalog: '<circle cx="8.8" cy="12.7" r="2.3"/><circle cx="15.2" cy="12.7" r="2.3"/><path d="M11.1 12.7h1.8M9 7V3.5h4.2L16 7"/>',
  feed: `${EYES}<path d="M12 7V5M8.8 3.6a4.6 4.6 0 0 1 6.4 0M2 13v3M22 13v3"/>`,
  ads: `${EYES}<path d="M7 5.5 10.5 2.5l3 2L17 1.5M17 1.5h-2.4M17 1.5v2.3"/>`,
  stock: `${EYES}<path d="M8 7V2.8h8V7M8 4.8h8"/>`,
  profit: `${EYES}<circle cx="12" cy="3.6" r="2.2"/><path d="M12 7V5.8"/>`,
  instagram: `${EYES}<rect x="8.5" y="1.6" width="7" height="5.4" rx="1.6"/><circle cx="12" cy="4.3" r="1"/>`,
  ebay: `${EYES}<path d="M7.5 7 8.2 3.6h7.6l.7 3.4M10.2 3.6a1.8 1.8 0 0 1 3.6 0"/>`,
  seo: `${EYES}<path d="m9.5 6 5-4 1.6 1.7L12 7"/>`,
  market: `${EYES}<circle cx="11.4" cy="3.6" r="2.1"/><path d="m13 5.2 1.8 1.8"/>`,
  pricing: `${EYES}<path d="M8.5 5.6 15.5 1.6"/><circle cx="9" cy="2.4" r="1.1"/><circle cx="15" cy="5" r="1.1"/>`,
  title: `${EYES}<path d="m9.5 6 5-4 1.6 1.7L12 7"/>`,
  lang: `${EYES}<circle cx="12" cy="3.6" r="2.4"/><path d="M12 7V6M9.6 3.6h4.8"/>`,
  photo: `${EYES}<path d="M8 7V3.4h2L11 2h2l1 1.4h2V7"/>`,
  rules: `${EYES}<path d="M12 7V5M9 3.5 11 5.4l4-4"/>`,
  promo: `${EYES}<path d="M8.5 5.6 15.5 1.6"/><circle cx="9" cy="2.4" r="1.1"/><circle cx="15" cy="5" r="1.1"/>`,
  bundle: `${EYES}<path d="M6.5 7V4.5h4V7M13.5 7V4.5h4V7M10.5 5.7h3"/>`,
  cap: `${EYES}<path d="M7 1.8h10v4h-4L12 7l-1-1.2H7z"/>`,
  copy: `${EYES}<path d="M7 5.5v-2l6-2v6l-6-2zM15 2.5v2"/>`,
  report: `${EYES}<path d="M8 7V4M12 7V2M16 7V5"/>`,
  plain: `${EYES}<path d="M12 7V4"/><circle cx="12" cy="3" r="1"/>`,
};
export const TINTS: Record<Tint, string> = {
  primary: 'bg-primary-50 text-primary border-primary-100',
  info: 'bg-info-50 text-info-700 border-info/20',
  mint: 'bg-success-25 text-success-800 border-success-400/20',
  warning: 'bg-warning-100 text-warning-800 border-warning/40',
  neutral: 'bg-neutral-100 text-neutral-700 border-neutral-300',
};
const TINT_OF: Record<string, string> = {
  lifty: 'bg-white border-neutral-200', catalog: TINTS.mint, feed: TINTS.primary, ads: TINTS.warning, stock: TINTS.info, profit: 'bg-success-100 text-success-800 border-success/20',
  instagram: 'bg-danger-100 text-danger-600 border-danger/20', ebay: TINTS.neutral, seo: TINTS.mint, market: TINTS.info, pricing: TINTS.warning,
};

function LiftyFace() {
  const id = useId();
  return (
    <svg viewBox="0 0 18 21" className="h-[58%] w-[58%] overflow-visible">
      <defs><linearGradient id={id} x1="-1" y1="3" x2="18" y2="19.5" gradientUnits="userSpaceOnUse"><stop className="[stop-color:rgb(var(--cl-success-500))]" /><stop offset="1" className="[stop-color:rgb(var(--cl-primary-500))]" /></linearGradient></defs>
      <g fill="none" stroke={`url(#${id})`} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="6" width="16" height="14" rx="3.6" /><path d="M6 3V2C7.5.7 10.5.7 12 2v1" /><path d="M6 15c1.9 1.3 4.1 1.3 6 0" /></g>
      <circle cx="5.5" cy="11.5" r="1.5" fill={`url(#${id})`} /><circle cx="12.5" cy="11.5" r="1.5" fill={`url(#${id})`} />
    </svg>
  );
}

/** A robot face in its circle, by face and colours. */
export function Face({ face, tint, size = 32, bare }: { face: string; tint: string; size?: number; bare?: boolean }) {
  return (
    <span aria-hidden="true" style={{ width: size, height: size }} className={`inline-flex shrink-0 items-center justify-center rounded-full ${bare ? '' : 'border'} ${tint}`}>
      {face === 'lifty' ? <LiftyFace /> : (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-[58%] w-[58%] overflow-visible" dangerouslySetInnerHTML={{ __html: `<rect x="4" y="7" width="16" height="14" rx="4.5"/><path d="M9.2 17.2c1.7 1.2 3.9 1.2 5.6 0"/>${TOOLS[face]}` }} />
      )}
    </span>
  );
}

/** An agent, or the owner for any other id. */
export function Avatar({ id, size = 32, bare }: { id: string; size?: number; bare?: boolean }) {
  const e = id === 'you' ? undefined : employee(id);
  if (!e) {
    return (
      <span aria-hidden="true" style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }} className={`inline-flex shrink-0 items-center justify-center rounded-full border font-semibold ${TINTS.primary}`}>
        {STORE.owner.charAt(0).toUpperCase()}
      </span>
    );
  }
  return <Face face={e.made?.face ?? id} tint={e.made ? TINTS[e.made.tint] : TINT_OF[id]} size={size} bare={bare} />;
}

const DOT = { free: 'bg-success', idle: 'bg-neutral-300', busy: 'bg-primary motion-safe:animate-pulse' };
export const STATUS = { free: 'Available', idle: 'Ready to start', busy: 'Working now' };
/** An agent with a dot for what it does right now. */
export function StatusAvatar({ id, size = 36 }: { id: string; size?: number }) {
  const { statusOf } = useStore();
  const dot = Math.max(12, Math.round(size / 6));
  return (
    <span className="relative inline-flex shrink-0">
      <Avatar id={id} size={size} />
      <span aria-hidden="true" style={{ width: dot, height: dot, right: size > 60 ? 3 : -1, bottom: size > 60 ? 3 : -1 }} className={`absolute box-content rounded-full border-2 border-white ${DOT[statusOf(id)]}`} />
    </span>
  );
}

/** Up to four members in one circle. */
export function GroupAvatar({ members, size = 42 }: { members: string[]; size?: number }) {
  const one = Math.round(size * 0.38);
  return (
    <span aria-hidden="true" style={{ width: size, height: size }} className="inline-grid shrink-0 grid-cols-[auto_auto] place-content-center gap-0.5 rounded-full border border-primary-100 bg-primary-50">
      {members.slice(0, 4).map((id) => <Avatar key={id} id={id} size={one} bare />)}
    </span>
  );
}
/** The picture of a chat: one agent, or the group. */
export function RoomAvatar({ room, size }: { room: string; size?: number }) {
  const { s } = useStore();
  const members = membersOf(s, room);
  return members ? <GroupAvatar members={members} size={size} /> : <StatusAvatar id={room} size={size} />;
}
