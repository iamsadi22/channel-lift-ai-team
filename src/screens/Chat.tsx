import { ReactNode, useEffect, useRef, useState } from 'react';
import { ArrowDown2, ArrowLeft2, Badge, Button, ChatComposer, HambergerMenu, Icon, Message as MessageGlyph, SearchField } from '@channel-lift/ui';
import { Message, STORE } from '../data';
import { employee, useStore } from '../store';
import { ApprovalDrawer, Avatar } from '../ui';

const QUICK = [
  { label: 'Status', text: '@Lifty what is the plan today?' },
  { label: 'Feed health', text: '@Gia how is the Google feed?' },
  { label: 'Sales', text: '@Penny how are sales this week?' },
  { label: 'Stock', text: '@Theo what is low on stock?' },
  { label: 'Who should I hire?', text: '@Lifty which employee should I hire?' },
];

const nameOf = (id: string) => (id === 'you' ? STORE.owner : employee(id).name);
const title = (room: string) => (room === 'team' ? 'Team chat' : employee(room).name);
/** Work the team did on its own: finished tasks and handoffs between employees. */
const isActivity = (m: Message) => m.kind === 'activity' || (!!m.to && m.to !== 'you');

function RoomIcon({ room, size }: { room: string; size: number }) {
  if (room !== 'team') return <Avatar id={room} size={size} />;
  return (
    <span aria-hidden="true" style={{ width: size, height: size }} className="inline-flex shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-700">
      <Icon as={MessageGlyph} size={Math.round(size * 0.5)} />
    </span>
  );
}

/** A quiet row that opens to show more: muted label, chevron on the right. */
function Expandable({ label, children }: { label: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="max-w-xl">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-9 w-full items-center gap-2 rounded-cl px-2 text-left text-sm text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900">
        <span className="min-w-0 flex-1 truncate">{label}</span>
        <Icon as={ArrowDown2} size={16} className={`shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="flex flex-col gap-1 px-2 pb-2 pt-1 text-sm text-neutral-700">{children}</div>}
    </div>
  );
}

const Evidence = ({ items }: { items: string[] }) => (
  <ul className="flex list-disc flex-col gap-1 pl-5 text-neutral-600">{items.map((e) => <li key={e}>{e}</li>)}</ul>
);

/** Middle column on desktop (after the icon sidebar), the whole screen on a phone: the hired team, Lifty pinned first. */
export function TeamList({ room, onMenu }: { room?: string; onMenu: () => void }) {
  const { s } = useStore();
  const [q, setQ] = useState('');
  const rooms = ['lifty', ...s.team.filter((id) => id !== 'lifty'), 'team'].filter((r) => {
    const needle = q.trim().toLowerCase();
    return !needle || `${title(r)} ${r === 'team' ? '' : employee(r).role}`.toLowerCase().includes(needle);
  });

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-2 px-3 pb-3 pt-4">
        <button type="button" aria-label="Open menu" onClick={onMenu} className="rounded-cl p-2 text-neutral-700 hover:bg-neutral-100 md:hidden"><Icon as={HambergerMenu} size={20} /></button>
        <h1 className="px-1 text-lg font-semibold text-neutral-900">Team chat</h1>
      </div>
      <div className="px-3 pb-3">
        <SearchField aria-label="Search team chat" placeholder="Search" size="sm" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <nav aria-label="Conversations" className="flex-1 overflow-y-auto px-2 pb-3">
        {rooms.map((r) => {
          const msgs = s.chat[r] ?? [];
          const last = msgs[msgs.length - 1];
          const unread = msgs.slice(s.seen[r] ?? 0).filter((m) => m.from !== 'you').length;
          // Plain #/chat shows Lifty on desktop; on a phone it is the list alone, so nothing is selected.
          const on = r === (room ?? 'lifty');
          return (
            <a
              key={r}
              href={`#/chat/${r}`}
              aria-current={on ? 'page' : undefined}
              className={`flex items-center gap-3 rounded-cl px-2 py-2 ${on ? (room ? 'bg-primary-50' : 'hover:bg-neutral-100 md:bg-primary-50') : 'hover:bg-neutral-100'}`}
            >
              <RoomIcon room={r} size={36} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <p className={`min-w-0 flex-1 truncate text-sm ${on ? 'font-semibold text-primary' : unread ? 'font-semibold text-neutral-900' : 'font-medium text-neutral-900'}`}>{title(r)}</p>
                  {last && <span className="shrink-0 text-xs text-neutral-500">{last.at}</span>}
                </div>
                <div className="flex items-center gap-2">
                  <p className={`min-w-0 flex-1 truncate text-xs ${unread ? 'text-neutral-800' : 'text-neutral-600'}`}>
                    {last ? `${last.from === 'you' ? 'You' : r === 'team' ? nameOf(last.from) : ''}${last.from === 'you' || r === 'team' ? ': ' : ''}${last.text}` : 'No messages yet'}
                  </p>
                  {unread > 0 && !on && (
                    <span className="shrink-0 rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-contrast">
                      {unread}<span className="sr-only"> unread</span>
                    </span>
                  )}
                </div>
              </div>
            </a>
          );
        })}
        {!rooms.length && <p className="px-2 py-3 text-sm text-neutral-600">No one matches “{q}”.</p>}
      </nav>
    </div>
  );
}

/** Right column: one conversation. */
export function Chat({ room }: { room: string }) {
  const { s, send, markSeen, answerOffer } = useStore();
  const [review, setReview] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const messages = s.chat[room] ?? [];
  const isTeam = room === 'team';
  const say = (text: string) => send(room, isTeam ? text : text.replace(/^@\w+\s*/, ''));
  const quick = isTeam ? QUICK : QUICK.filter((q) => q.text.startsWith(`@${employee(room).name} `));
  // Suggestions sit under the latest reply, until the owner writes again.
  const anchor = [...messages].reverse().find((m) => m.from === 'you' || !isActivity(m));

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [messages.length, room]);
  useEffect(() => {
    markSeen(room, messages.length);
  }, [room, messages.length]);

  return (
    <section className="flex min-h-0 flex-1 flex-col bg-white">
      <header className="flex shrink-0 items-center gap-3 border-b border-neutral-200 px-3 py-2.5 md:px-6">
        <a href="#/chat" aria-label="Back to team chat" className="rounded-cl p-2 text-neutral-700 hover:bg-neutral-100 md:hidden"><Icon as={ArrowLeft2} size={20} /></a>
        <RoomIcon room={room} size={32} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base font-semibold text-neutral-900">{title(room)}</h2>
          <p className="truncate text-xs text-neutral-600">{isTeam ? `${STORE.name} · ${s.team.length} employees` : employee(room).role}</p>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-4 py-5 md:px-6" role="log" aria-label={`Conversation with ${title(room)}`}>
        <div className="flex max-w-3xl flex-col gap-5">
          {messages.map((m) => {
            const a = m.approvalId ? s.approvals.find((x) => x.id === m.approvalId) : undefined;
            if (isActivity(m)) {
              return (
                <div key={m.id} className="flex items-start gap-3">
                  <div className="flex w-8 shrink-0 justify-center pt-2"><Avatar id={m.from} size={20} /></div>
                  <div className="min-w-0 flex-1">
                    <Expandable label={<><span className="font-medium text-neutral-700">{nameOf(m.from)}</span>{m.to ? ` to ${nameOf(m.to)}` : ''} · {m.text} <span className="text-xs text-neutral-500">{m.at}</span></>}>
                      <p className="whitespace-pre-line">{m.text}</p>
                      {m.evidence && <Evidence items={m.evidence} />}
                    </Expandable>
                  </div>
                </div>
              );
            }
            return (
              <div key={m.id} className="flex items-start gap-3">
                <Avatar id={m.from} size={32} />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="text-sm">
                    <span className="font-semibold text-neutral-900">{nameOf(m.from)}</span>
                    {m.to && <span className="text-neutral-600"> to {nameOf(m.to)}</span>}
                    <span className="ml-2 text-xs text-neutral-500">{m.at}</span>
                  </p>
                  {m.kind === 'mistake' && <Badge variant="warning" className="w-fit">Owned a mistake</Badge>}
                  <p className="whitespace-pre-line break-words text-sm text-neutral-800">{m.text}</p>
                  {m.offer && (
                    <div className="mt-1 flex flex-wrap gap-2" role="group" aria-label="Answer">
                      <Button size="sm" onClick={() => answerOffer(room, m.id, 'yes')}>Yes, do it and tell me</Button>
                      <Button size="sm" variant="secondary" onClick={() => answerOffer(room, m.id, 'later')}>Not yet</Button>
                      <Button size="sm" variant="ghost" onClick={() => answerOffer(room, m.id, 'never')}>Always ask me</Button>
                    </div>
                  )}
                  {a && (
                    <div className="mt-1 flex max-w-lg items-center gap-3 rounded-cl border border-neutral-200 p-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-neutral-600">{a.decided ? (a.decided === 'approved' ? 'You approved' : 'You declined') : 'Waiting for your yes'}</p>
                        <p className="truncate text-sm font-semibold text-neutral-900">{a.title}</p>
                      </div>
                      <Button size="sm" variant={a.decided ? 'ghost' : 'primary'} onClick={() => setReview(a.id)}>{a.decided ? 'View' : 'Review'}</Button>
                    </div>
                  )}
                  {m.evidence && <Expandable label="View evidence"><Evidence items={m.evidence} /></Expandable>}
                  {m === anchor && m.from !== 'you' && quick.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-2" role="group" aria-label="Suggested questions">
                      {quick.map((q) => <Button key={q.label} size="sm" variant="secondary" onClick={() => say(q.text)}>{q.label}</Button>)}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          {!messages.length && <p className="text-sm text-neutral-600">No messages yet. Say hi to {title(room)}.</p>}
          <div ref={end} />
        </div>
      </div>

      <div className="shrink-0 border-t border-neutral-200 px-4 py-3 md:px-6">
        <ChatComposer
          rows={1}
          className="max-w-3xl"
          label={`Message ${title(room)}`}
          placeholder={isTeam ? 'Message the team, or @mention someone…' : `Message ${title(room)}…`}
          onSend={say}
        />
      </div>
      <ApprovalDrawer id={review} onClose={() => setReview(null)} />
    </section>
  );
}
