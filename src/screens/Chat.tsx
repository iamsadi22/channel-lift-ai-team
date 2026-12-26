import { ReactNode, useEffect, useRef, useState } from 'react';
import { ArrowDown2, ArrowLeft2, Badge, Button, CloseIcon, HambergerMenu, Icon, PlusIcon, TypingDots } from '@channel-lift/ui';
import { asksOf } from '../agents';
import { AddMember, Details, Process, ProcessPanel, roomName } from '../AgentDetails';
import { Ask } from '../Ask';
import { Avatar, RoomAvatar, STATUS } from '../Avatar';
import { useCreate } from '../Create';
import { Message, STORE } from '../data';
import { Glyph } from '../glyphs';
import { JobRun, OpenRun } from '../JobRun';
import { Menu } from '../Menu';
import { employee, membersOf, smallPerms, useStore, withoutMention } from '../store';
import { AnswerTable, Mentions, Note, Said } from '../TeamRun';
import { ApprovalDrawer, JobCards } from '../ui';

const nameOf = (id: string) => (id === 'you' ? STORE.owner : employee(id).name);
/** Work the team did on its own: finished tasks and handoffs between agents. */
const isActivity = (m: Message) => m.kind === 'activity' || (!!m.to && m.to !== 'you');
const ICON_BUTTON = 'flex h-9 w-9 shrink-0 items-center justify-center rounded-cl text-neutral-900 hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';
/** The details sit beside the chat from this width; below it they open over it. */
const WIDE = 1280;

/** A quiet row that opens to show more: muted label, chevron on the right. */
function Expandable({ label, children }: { label: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="w-full min-w-0">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-9 w-full items-center gap-2 rounded-cl text-left text-sm text-neutral-600 hover:text-neutral-900">
        <span className="min-w-0 flex-1 truncate">{label}</span>
        <Icon as={ArrowDown2} size={16} className={`shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="flex flex-col gap-1 pb-2 pt-1 text-sm text-neutral-700">{children}</div>}
    </div>
  );
}
const Evidence = ({ items }: { items: string[] }) => (
  <ul className="flex list-disc flex-col gap-1 pl-5 text-neutral-600">{items.map((e) => <li key={e}>{e}</li>)}</ul>
);

type Filter = 'all' | 'unread' | 'groups' | 'agents';
/** Middle column on desktop (after the icon sidebar), the whole screen on a phone: pinned chats, groups, then agents. */
export function TeamList({ room, onMenu }: { room?: string; onMenu: () => void }) {
  const { s } = useStore();
  const create = useCreate();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [folded, setFolded] = useState<string[]>([]);
  // Plain #/chat shows Lifty on desktop; on a phone it is the list alone, so nothing is selected.
  const current = room ?? 'lifty';
  const unread = (r: string) => (r === current || s.muted.includes(r) ? 0 : (s.chat[r] ?? []).slice(s.seen[r] ?? 0).filter((m) => m.from !== 'you').length);
  const isGroup = (r: string) => !!membersOf(s, r);
  const rooms = ['team', ...s.groups.map((g) => g.id), 'lifty', ...s.team.filter((id) => id !== 'lifty')].filter((r) => `${roomName(s.groups, r)} ${isGroup(r) ? '' : employee(r).role}`.toLowerCase().includes(q.trim().toLowerCase()) && (filter === 'all' || (filter === 'unread' ? unread(r) > 0 : isGroup(r) === (filter === 'groups'))));
  const sections: [string, string[]][] = [
    ['Pinned', rooms.filter((r) => s.pinned.includes(r))],
    ['Groups', rooms.filter((r) => !s.pinned.includes(r) && isGroup(r))],
    ['Agents', rooms.filter((r) => !s.pinned.includes(r) && !isGroup(r))],
  ];

  const row = (r: string) => {
    const msgs = s.chat[r] ?? [];
    const last = msgs[msgs.length - 1];
    const n = unread(r);
    const on = r === current;
    const from = last && (last.from === 'you' ? 'You: ' : isGroup(r) && last.kind !== 'note' ? `${nameOf(last.from)}: ` : '');
    return (
      <a key={r} href={`#/chat/${r}`} aria-current={on ? 'page' : undefined} className={`flex items-center gap-3 rounded-panel p-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary ${on ? (room ? 'bg-primary-50' : 'hover:bg-white md:bg-primary-50') : 'hover:bg-white'}`}>
        <RoomAvatar room={r} size={42} />
        <span className="min-w-0 flex-1 text-sm">
          <span className="flex items-baseline gap-2"><span className="min-w-0 flex-1 truncate font-semibold text-neutral-900">{roomName(s.groups, r)}</span>{last && <span className="shrink-0 text-neutral-600">{last.at}</span>}</span>
          <span className="flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate text-neutral-600">{last && (isGroup(r) || msgs.length > 1) ? `${from}${last.text.split('\n')[0]}` : isGroup(r) ? 'You can start chatting' : employee(r).role}</span>
            {n > 0 && <span className="min-w-5 shrink-0 rounded-full bg-primary px-1.5 text-center text-xs font-semibold leading-5 text-primary-contrast">{n}<span className="sr-only"> unread</span></span>}
          </span>
        </span>
      </a>
    );
  };
  return (
    <div className="flex h-full min-h-0 flex-col bg-surface-page">
      <h1 className="sr-only">Team chat</h1>
      <div className="flex items-center gap-1.5 px-3 pb-2.5 pt-3.5">
        <button type="button" aria-label="Open menu" onClick={onMenu} className={`${ICON_BUTTON} md:hidden`}><Icon as={HambergerMenu} size={20} /></button>
        <Menu label="Filter chats" trigger={<Glyph name="filter" size={20} />} triggerClass={`${ICON_BUTTON} ${filter === 'all' ? '' : 'bg-primary-50 text-primary'}`} items={([['all', 'All chats', 'msgs'], ['unread', 'Unread', 'bell'], ['groups', 'Groups', 'pair'], ['agents', 'Agents', 'people']] as const).map(([k, label, g]) => ({ id: k, label, icon: <Glyph name={g} />, on: filter === k, onSelect: () => setFilter(k) }))} />
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Search chats</span>
          <Glyph name="search" size={16} className="pointer-events-none absolute left-3 top-2.5 text-neutral-600" />
          <input type="text" placeholder="Search" value={q} onChange={(ev) => setQ(ev.target.value)} className="h-9 w-full rounded-full border border-neutral-200 bg-white pl-9 pr-3 text-sm text-neutral-900 placeholder:text-neutral-600 hover:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary" />
        </label>
        <Menu label="Create" align="end" trigger={<PlusIcon />} triggerClass="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-contrast hover:bg-primary-600" items={[{ id: 'agent', label: 'Create agent', icon: <Glyph name="wand" />, onSelect: () => create('agents') }, { id: 'group', label: 'New group', icon: <Glyph name="pair" />, onSelect: () => create('groups') }, { id: 'auto', label: 'Add automation', icon: <Glyph name="task" />, onSelect: () => create('autos') }]} />
      </div>
      <nav aria-label="Conversations" className="flex-1 overflow-y-auto px-2.5 pb-5">
        {sections.map(([name, list]) => list.length > 0 && (
          <div key={name}>
            <h2><button type="button" aria-expanded={!folded.includes(name)} onClick={() => setFolded(folded.includes(name) ? folded.filter((x) => x !== name) : [...folded, name])} className="flex w-full items-center gap-1.5 rounded-cl px-2 pb-1.5 pt-4 text-left text-sm font-medium text-neutral-600 hover:text-neutral-900">{name} · {list.length}<Icon as={ArrowDown2} size={14} className={`transition-transform ${folded.includes(name) ? '-rotate-90' : ''}`} /></button></h2>
            {!folded.includes(name) && <div className="flex flex-col gap-0.5">{list.map(row)}</div>}
          </div>
        ))}
        {!rooms.length && <p className="px-2 py-5 text-sm text-neutral-600">No chats found.</p>}
      </nav>
    </div>
  );
}

/** One conversation, with the details of who you talk to beside it. */
export function Chat({ room: wanted }: { room: string }) {
  const { s, send, markSeen, answerOffer, jobs, startJob, statusOf, setAlone, addMember } = useStore();
  // A chat that no longer exists opens Lifty.
  const room = wanted === 'team' || s.team.includes(wanted) || s.groups.some((g) => g.id === wanted) ? wanted : 'lifty';
  const [review, setReview] = useState<string | null>(null);
  const [panel, setPanel] = useState(false);
  const [process, setProcess] = useState<Process | null>(null);
  const [find, setFind] = useState<string | null>(null);
  const [typing, setTyping] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const isTeam = room === 'team';
  const members = membersOf(s, room);
  const name = roomName(s.groups, room);
  // A job that still runs or waits stays at the bottom, below what the team did in the meantime.
  const active = isTeam ? s.runs.filter((r) => !r.over) : [];
  const isActive = (m: Message) => active.some((r) => r.id === m.run);
  const all = s.chat[room] ?? [];
  const needle = find?.trim().toLowerCase();
  const messages = [...all.filter((m) => !isActive(m)), ...all.filter(isActive)].filter((m) => !needle || m.text.toLowerCase().includes(needle));
  const clock = active.map((r) => `${r.steps.length}.${r.steps[r.steps.length - 1].t}`).join();
  // Follow new messages only while the reader is at the bottom.
  const follow = useRef(true);
  const [away, setAway] = useState(false);
  const say = (text: string) => {
    follow.current = true;
    setTyping(true);
    const next = send(room, members ? text : withoutMention(text));
    if (next !== room) location.hash = `#/chat/${next}`;
  };
  const alone = members?.flatMap((id) => smallPerms(id).map((p) => s.perms[`${id}.${p.id}`] !== 'ask'));
  const lastFrom = messages[messages.length - 1]?.from;

  useEffect(() => {
    follow.current = true;
    setProcess(null);
    setFind(null);
    if (innerWidth < WIDE) setPanel(false);
  }, [room]);
  useEffect(() => {
    if (follow.current) end.current?.scrollIntoView({ block: 'end' });
  }, [messages.length, room, clock, typing]);
  useEffect(() => {
    markSeen(room, all.length);
  }, [room, all.length]);
  // The answer arrives within a second; a job shows its own progress instead.
  useEffect(() => {
    if (lastFrom !== 'you') setTyping(false);
  }, [lastFrom, all.length]);
  const shown = process ? 'process' : panel ? 'details' : null;
  const closePanel = () => (process ? setProcess(null) : setPanel(false));
  useEffect(() => {
    if (!shown) return;
    const key = (ev: KeyboardEvent) => ev.key === 'Escape' && !ev.defaultPrevented && innerWidth < WIDE && !document.querySelector('[role=dialog][aria-modal=true]') && closePanel();
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  });

  return (
    <OpenRun.Provider value={setProcess}>
      <div className="relative flex min-h-0 flex-1 bg-surface-page">
        <section className="relative flex min-h-0 min-w-0 flex-1 flex-col">
          <header className="relative z-10 mx-3 mt-3.5 flex min-h-[60px] shrink-0 items-center gap-1.5 rounded-panel border border-neutral-200 bg-white px-2.5 py-2 shadow-card md:mx-5">
            <a href="#/chat" aria-label="Back to all chats" className={`${ICON_BUTTON} md:hidden`}><Icon as={ArrowLeft2} size={20} /></a>
            <button type="button" aria-label={`Details of ${name}`} onClick={() => { setProcess(null); setPanel(true); }} className="group flex min-w-0 flex-1 items-center gap-3 rounded-cl px-1 py-0.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              {members ? <span className="flex shrink-0 -space-x-2.5">{members.slice(0, 4).map((id, i) => <span key={id} className={i > 1 ? 'hidden sm:flex' : 'flex'}><Avatar id={id} size={34} /></span>)}</span> : <RoomAvatar room={room} size={36} />}
              <span className="min-w-0 flex-1"><span role="heading" aria-level={2} className="block truncate text-base font-semibold text-neutral-900 group-hover:text-primary">{name}</span><span className="block truncate text-sm text-neutral-600">{members ? `You and ${members.length} ${members.length === 1 ? 'agent' : 'agents'}` : `${STATUS[statusOf(room)]} · ${employee(room).role}`}</span></span>
            </button>
            {find !== null && <input type="text" autoFocus aria-label="Search this chat" placeholder="Search this chat" value={find} onChange={(ev) => setFind(ev.target.value)} onKeyDown={(ev) => ev.key === 'Escape' && setFind(null)} className="h-9 w-32 rounded-cl border border-neutral-200 px-3 text-sm text-neutral-900 placeholder:text-neutral-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:w-48" />}
            {/* A phone has no room for it here; the details have it too. */}
            {members && !isTeam && s.team.some((x) => !members.includes(x)) && <span className="hidden sm:block"><AddMember icon={<PlusIcon />} others={s.team.filter((x) => !members.includes(x))} onAdd={(x) => addMember(room, x)} /></span>}
            <button type="button" aria-label="Search this chat" aria-pressed={find !== null} onClick={() => setFind(find === null ? '' : null)} className={`${ICON_BUTTON} aria-pressed:bg-primary-50 aria-pressed:text-primary`}>{find === null ? <Glyph name="search" size={20} /> : <CloseIcon />}</button>
            <button type="button" aria-label="Details" aria-pressed={shown === 'details'} onClick={() => { setProcess(null); setPanel(shown !== 'details'); }} className={`${ICON_BUTTON} aria-pressed:bg-primary-50 aria-pressed:text-primary`}><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg></button>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 pb-3 pt-4 md:px-5" onScroll={(ev) => { const el = ev.currentTarget; follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80; setAway(!follow.current); }} role="log" aria-label={`Conversation with ${name}`}>
            <div className="flex flex-col gap-5">
              <p className="self-center rounded-full border border-neutral-200 bg-white px-3 py-1 text-sm text-neutral-600">Today</p>
              {messages.map((m, i) => {
                const run = m.run && s.runs.find((r) => r.id === m.run);
                if (run) return <JobRun key={m.id} small run={run} />;
                if (m.kind === 'note') return <Note key={m.id}>{m.text}</Note>;
                const a = m.approvalId ? s.approvals.find((x) => x.id === m.approvalId) : undefined;
                if (isActivity(m)) {
                  return (
                    <div key={m.id} className="flex max-w-[728px] items-start gap-3">
                      <span className="flex w-9 shrink-0 justify-center pt-1.5"><Avatar id={m.from} size={24} /></span>
                      <Expandable label={<><span className="font-medium text-neutral-800">{nameOf(m.from)}</span>{m.to ? ` to ${nameOf(m.to)}` : ''} · {m.text}</>}>
                        <p className="whitespace-pre-line">{m.text}</p>
                        {m.evidence && <Evidence items={m.evidence} />}
                      </Expandable>
                    </div>
                  );
                }
                const before = messages[i - 1];
                const more = !!before && before.from === m.from && !before.run && before.kind !== 'note' && !isActivity(before);
                return (
                  <Said key={m.id} small who={m.from} at={m.at} more={more} wide={!!m.table || !!m.roster}>
                    {m.kind === 'mistake' && <Badge variant="warning" className="w-fit">Owned a mistake</Badge>}
                    <p className="whitespace-pre-line"><Mentions text={m.text} /></p>
                    {m.table && <AnswerTable table={m.table} />}
                    {m.roster && <ul className="grid gap-3 border-t border-neutral-100 pt-3 sm:grid-cols-2">{m.roster.map((id) => <li key={id} className="flex items-center gap-2.5 text-sm"><Avatar id={id} size={36} /><span className="min-w-0"><span className="block font-semibold text-neutral-900">{employee(id).name}</span><span className="block text-neutral-600">{employee(id).does[0]}</span></span></li>)}</ul>}
                    {m.offer && (
                      <div className="flex flex-wrap gap-2" role="group" aria-label="Answer">
                        <Button size="sm" onClick={() => answerOffer(room, m.id, 'yes')}>Yes, do it and tell me</Button>
                        <Button size="sm" variant="secondary" onClick={() => answerOffer(room, m.id, 'later')}>Not yet</Button>
                        <Button size="sm" variant="ghost" onClick={() => answerOffer(room, m.id, 'never')}>Always ask me</Button>
                      </div>
                    )}
                    {a && (
                      <div className="flex items-center gap-3 border-t border-neutral-100 pt-3">
                        <div className="min-w-0 flex-1 text-sm">
                          <p className="text-neutral-600">{a.decided ? (a.decided === 'approved' ? 'You approved' : 'You declined') : 'Waiting for your yes'}</p>
                          <p className="font-semibold text-neutral-900">{a.title}</p>
                        </div>
                        <Button size="sm" variant={a.decided ? 'ghost' : 'primary'} onClick={() => setReview(a.id)}>{a.decided ? 'View' : 'Review'}</Button>
                      </div>
                    )}
                    {m.evidence && <Expandable label="View evidence"><Evidence items={m.evidence} /></Expandable>}
                  </Said>
                );
              })}
              {typing && lastFrom === 'you' && <p className="flex pl-12"><TypingDots label={`${name} is typing`} /></p>}
              {needle && !messages.length && <p className="text-center text-sm text-neutral-600">Nothing in this chat matches “{find}”.</p>}
              {!active.length && !needle && lastFrom !== 'you' && (
                <div role="group" aria-label="Suggested questions" className="-mt-2 flex flex-col items-start pl-9">
                  {asksOf(members ? undefined : employee(room)).map((x) => <button key={x} type="button" onClick={() => say(x)} className="flex min-h-9 items-center gap-2 rounded-cl px-3 text-left text-sm font-medium text-primary hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><Glyph name="ask" size={14} />{x}</button>)}
                </div>
              )}
              {isTeam && !active.length && !needle && jobs.length > 0 && <div className="max-w-[728px] pl-12"><JobCards jobs={jobs} title="Give the team a job" /></div>}
              <div ref={end} />
            </div>
          </div>
          {away && <button type="button" aria-label="Go to the newest message" onClick={() => end.current?.scrollIntoView({ block: 'end', behavior: 'smooth' })} className="absolute bottom-24 right-6 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-neutral-200 bg-white text-primary shadow-overlay hover:bg-primary-50"><Icon as={ArrowDown2} size={18} /></button>}

          <div className="shrink-0 px-3 pb-4 pt-1.5 md:px-5">
            <Ask
              key={room}
              label={`Message ${name}`}
              placeholder={members ? 'Type a message or @name' : undefined}
              onSend={say}
              className="rounded-panel border border-neutral-200 shadow-card focus-within:border-primary"
              before={(insert) => (
                <Menu up label="Add to your message" trigger={<PlusIcon />} triggerClass={ICON_BUTTON} items={[
                  ...(members ?? []).map((id) => ({ id, label: `Ask ${employee(id).name}`, icon: <Avatar id={id} size={28} />, onSelect: () => insert(`@${employee(id).name} `) })),
                  ...jobs.filter((j) => members || room === 'lifty' || j.lead === room).map((j) => ({ id: `job-${j.id}`, label: j.title, sub: 'Start this job', icon: <Glyph name="task" size={20} />, onSelect: () => { startJob(j.id); location.hash = '#/chat/team'; } })),
                  ...(members ? [] : asksOf(employee(room)).map((x) => ({ id: x, label: x, icon: <Glyph name="msgs" />, onSelect: () => say(x) }))),
                ]} />
              )}
              after={alone && alone.length > 0 && (
                <Menu up align="end" label="What the group may do alone" triggerClass="hidden h-9 items-center gap-1.5 rounded-cl px-2.5 text-sm font-medium text-neutral-600 hover:bg-neutral-100 sm:flex" trigger={<>{alone.every(Boolean) ? 'Small fixes alone' : alone.some(Boolean) ? 'Some fixes alone' : 'Ask me first'}<Icon as={ArrowDown2} size={14} /></>} items={[
                  { id: 'alone', label: 'Small fixes alone', sub: 'They do them and tell you. You can undo each one.', on: alone.every(Boolean), onSelect: () => setAlone(members!, true) },
                  { id: 'ask', label: 'Ask me first', sub: 'Nothing changes without your yes.', on: !alone.some(Boolean), onSelect: () => setAlone(members!, false) },
                ]} />
              )}
            />
          </div>
        </section>

        {shown && (
          <>
            <button type="button" tabIndex={-1} aria-label="Close" onClick={closePanel} className="fixed inset-0 z-20 bg-neutral-900/40 lg:hidden" />
            <aside aria-label={shown === 'process' ? 'Process' : `Details of ${name}`} className="fixed inset-y-0 right-0 z-30 w-[min(384px,92vw)] overflow-y-auto border-l border-neutral-200 bg-white shadow-overlay lg:static lg:z-0 lg:w-96 lg:shrink-0 lg:shadow-none">
              {process ? <ProcessPanel process={process} onClose={() => setProcess(null)} /> : <Details room={room} onClose={() => setPanel(false)} onOpen={setProcess} />}
            </aside>
          </>
        )}
      </div>
      <ApprovalDrawer id={review} onClose={() => setReview(null)} />
    </OpenRun.Provider>
  );
}
