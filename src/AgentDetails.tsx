import { FormEvent, ReactNode, useEffect, useState } from 'react';
import { ArrowLeft2, ArrowRight2, Badge, Button, CloseIcon, Icon, Modal, ProgressBar, ShieldTick, Spinner, SuccessIcon, Switch, Tabs, Textarea, useToast } from '@channel-lift/ui';
import { APPS, AppId, NEVER, appsOf, skillsOf } from './agents';
import { GroupAvatar, Avatar, STATUS, StatusAvatar } from './Avatar';
import { progressOfJobs } from './boards';
import { STORE, Task } from './data';
import { Glyph } from './glyphs';
import { WorkRef } from './JobRun';
import { jobById } from './jobs';
import { Menu } from './Menu';
import { employee, membersOf, progressOf, smallPerms, useStore } from './store';
import { TextLink, go } from './ui';

/** What the process view shows: work in a job, or a task the agent did on its own. */
export type Process = WorkRef | { task: string };
export const roomName = (groups: { id: string; name: string }[], room: string) => (room === 'team' ? 'Store team' : groups.find((g) => g.id === room)?.name ?? employee(room)?.name);

export function Heading({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return <div className="flex items-center justify-between gap-2"><h3 className="text-sm font-semibold text-neutral-900">{children}</h3>{action}</div>;
}
export const LIST = 'divide-y divide-neutral-100 overflow-hidden rounded-cl border border-neutral-200 bg-white';
export function Row({ icon, title, sub, end, onClick, top }: { icon?: ReactNode; title: string; sub?: string; end?: ReactNode; onClick?: () => void; top?: boolean }) {
  const body = (
    <>
      {icon && <span className="flex shrink-0 text-primary">{icon}</span>}
      <span className="min-w-0 flex-1 break-words"><span className="block text-sm font-semibold text-neutral-900">{title}</span>{sub && <span className="block text-sm text-neutral-600">{sub}</span>}</span>
      {end}
      {onClick && <Icon as={ArrowRight2} size={14} className="shrink-0 text-primary" />}
    </>
  );
  const look = `flex w-full gap-3 px-3 py-3 text-left ${top ? 'items-start' : 'items-center'}`;
  return onClick ? <button type="button" onClick={onClick} className={`${look} hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary`}>{body}</button> : <div className={look}>{body}</div>;
}

/** Two choices side by side: ask first, or do it alone. */
export function AskOrAlone({ label, alone, onChange }: { label: string; alone: boolean; onChange: (alone: boolean) => void }) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-sm text-neutral-700">{label}</p>
      <div role="group" aria-label={label} className="grid grid-cols-2 gap-1 rounded-cl bg-neutral-100 p-1">
        {[false, true].map((v) => (
          <button key={String(v)} type="button" aria-pressed={alone === v} onClick={() => onChange(v)} className={`rounded-sm px-3 py-1.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${alone === v ? 'bg-white text-primary shadow-card' : 'text-neutral-600 hover:text-neutral-900'}`}>{v ? 'Do it alone' : 'Ask me first'}</button>
        ))}
      </div>
    </div>
  );
}

/** An account an agent works with, and how to connect it. */
function AppRow({ app }: { app: AppId }) {
  const { s, connected, continueSetup, jobs, startJob } = useStore();
  const { name, how, glyph } = APPS[app];
  const at = app === 'store' ? undefined : progressOfJobs(s.runs).channels[app];
  const on = app === 'store' ? connected : (app === 'google' && s.google) || (!!at && at.link !== 'none');
  const running = s.runs.some((r) => r.job === app && !r.over);
  const connect = () => {
    if (!connected) return continueSetup();
    if (!running && jobs.some((j) => j.id === app)) startJob(app);
    go('chat/team');
  };
  const canConnect = app === 'store' || !connected || running || jobs.some((j) => j.id === app);
  return <Row icon={<Glyph name={glyph} />} title={app === 'store' ? STORE.name : name} sub={on ? how : 'Not connected yet'} end={on ? <Badge variant="success">Connected</Badge> : canConnect && <TextLink onClick={connect}>Connect<span className="sr-only"> {name}</span></TextLink>} />;
}
export const Apps = ({ id }: { id: string }) => <div className={LIST}>{appsOf(employee(id)).map((a) => <AppRow key={a} app={a} />)}</div>;

/** Instructions, limits, skills and accounts: the same on the agent's page and beside its chat. */
export function About({ id }: { id: string }) {
  const { s, setNote, setPerm } = useStore();
  const [edit, setEdit] = useState(false);
  const [text, setText] = useState('');
  const e = employee(id);
  const note = s.notes[id];
  const skills = skillsOf(e);
  const locked = e.perms.filter((p) => p.locked);
  useEffect(() => setEdit(false), [id]);
  const save = (ev: FormEvent) => {
    ev.preventDefault();
    setNote(id, text.trim());
    setEdit(false);
  };
  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-2">
        <Heading action={!edit && <TextLink onClick={() => { setText(note ?? ''); setEdit(true); }}>{note ? 'Change' : 'Add'}<span className="sr-only"> your instructions</span></TextLink>}>Your instructions</Heading>
        {edit ? (
          <form onSubmit={save} className="flex flex-col gap-2">
            <Textarea label={`Instructions for ${e.name}`} rows={3} placeholder="For example: always write colours in full" value={text} onChange={(ev) => setText(ev.target.value)} autoFocus />
            <div className="flex gap-2"><Button size="sm" type="submit">Save</Button><Button size="sm" variant="ghost" onClick={() => setEdit(false)}>Cancel</Button></div>
          </form>
        ) : note ? <p className="whitespace-pre-line break-words rounded-cl bg-surface-page px-3 py-2 text-sm text-neutral-800">{note}</p> : <p className="text-sm text-neutral-600">None yet. Tell it how you like things done.</p>}
      </section>
      <section className="flex flex-col gap-3">
        <Heading>What it may do alone</Heading>
        {NEVER[id] ? <p className="text-sm text-neutral-600">{NEVER[id]}</p> : smallPerms(id).map((p) => <AskOrAlone key={p.id} label={p.label} alone={s.perms[`${id}.${p.id}`] !== 'ask'} onChange={(alone) => setPerm(`${id}.${p.id}`, alone ? 'tell' : 'ask')} />)}
        {!NEVER[id] && locked.length > 0 && <p className="flex items-start gap-2 text-sm text-neutral-600"><Icon as={ShieldTick} size={18} className="shrink-0 text-primary" /><span>Always your decision: {locked.map((p) => p.label.charAt(0).toLowerCase() + p.label.slice(1)).join(', ')}.</span></p>}
      </section>
      <section className="flex flex-col gap-2">
        <Heading>Skills · {skills.length}</Heading>
        <div className={LIST}>{skills.map(([t, d]) => <Row key={t} top icon={<Glyph name="wand" />} title={t} sub={d} />)}</div>
      </section>
      <section className="flex flex-col gap-2">
        <Heading>Accounts it uses</Heading>
        <Apps id={id} />
      </section>
    </div>
  );
}

/** Jobs and tasks of one agent, newest first. Each opens its steps. */
export function Work({ id, onOpen }: { id: string; onOpen: (p: Process) => void }) {
  const { s } = useStore();
  const jobs = [...s.runs].reverse().flatMap((r) => r.steps.flatMap((step, scene) => jobById(r.job).scenes[step.scene].beats(r.vals).flatMap((b, beat) => {
    const at = progressOf(r, scene);
    if (b.kind !== 'work' || b.who !== id || beat >= at.shown) return [];
    const done = at.t >= at.times[beat].end;
    return [{ ref: { run: r.id, scene, beat }, title: done ? b.done : b.title, done, sub: `${done ? 'Completed' : 'Working'} · ${b.steps.length} steps` }];
  })).reverse());
  const tasks = s.tasks.filter((t) => t.who === id);
  const icon = (done: boolean) => (done ? <SuccessIcon className="h-[18px] w-[18px] text-success-800" /> : <Spinner size={18} />);
  if (!jobs.length && !tasks.length) return <p className="text-sm text-neutral-600">No work yet. Everything it does shows here.</p>;
  return (
    <div className={LIST}>
      {jobs.map((j) => <Row key={`${j.ref.run}.${j.ref.scene}.${j.ref.beat}`} icon={icon(j.done)} title={j.title} sub={j.sub} onClick={() => onOpen(j.ref)} />)}
      {tasks.map((t) => <Row key={t.id} icon={t.status === 'waiting' ? <Icon as={ShieldTick} size={18} /> : icon(t.status === 'done')} title={t.title} sub={t.status === 'done' ? `Completed · ${t.time}` : t.status === 'working' ? 'Working' : 'Waits for your yes'} onClick={() => (t.status === 'waiting' ? go('approvals') : onOpen({ task: t.id }))} />)}
    </div>
  );
}

/** The steps of one piece of work, live while it runs. */
export function ProcessPanel({ process, onClose }: { process: Process; onClose: () => void }) {
  const { s } = useStore();
  let who: string, title: string, status: string, steps: string[] = [], at = 0, extra: ReactNode, task: Task | undefined;
  if ('task' in process) {
    task = s.tasks.find((t) => t.id === process.task);
    if (!task) return null;
    ({ who, title } = task);
    status = task.status === 'done' ? `Completed · ${task.time}` : 'Working';
  } else {
    const run = s.runs.find((r) => r.id === process.run);
    const beat = run && jobById(run.job).scenes[run.steps[process.scene].scene].beats(run.vals)[process.beat];
    if (beat?.kind !== 'work') return null;
    const now = progressOf(run!, process.scene);
    at = now.t - now.times[process.beat].start;
    ({ who, steps } = beat);
    const done = at >= steps.length;
    title = done ? beat.done : beat.title;
    status = done ? (beat.stuck ? 'Stopped' : `Completed · ${steps.length} steps`) : `Step ${at + 1} of ${steps.length}`;
    extra = beat.extra;
    if (done && beat.stuck) at = 1;
  }
  return (
    <div className="flex min-h-full flex-col">
      <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-neutral-200 bg-white px-4 py-3.5">
        <StatusAvatar id={who} />
        <div className="min-w-0 flex-1"><h2 className="text-base font-semibold text-neutral-900">Process</h2><p className="text-sm text-neutral-600">{employee(who).name}</p></div>
        <CloseButton label="Close process" onClick={onClose} />
      </div>
      <div className="flex flex-col gap-6 p-5">
        <div className="flex flex-col gap-1"><h3 className="text-lg font-semibold text-neutral-900">{title}</h3><p className="text-sm text-neutral-600">{status}</p></div>
        {steps.length > 0 && (
          <ol className="flex flex-col">
            {steps.map((t, i) => (
              <li key={t} className={`relative flex gap-3 pb-5 text-sm last:pb-0 ${i <= at ? 'text-neutral-900' : 'text-neutral-600'}`}>
                {i < steps.length - 1 && <span aria-hidden="true" className="absolute bottom-0 left-[8.5px] top-5 w-px bg-primary-100" />}
                {i < at ? <SuccessIcon className="h-[18px] w-[18px] shrink-0 text-success-800" /> : i === at && !status.startsWith('Stopped') ? <Spinner size={18} className="shrink-0" /> : <span className="h-[18px] w-[18px] shrink-0 rounded-full border-2 border-neutral-300" />}
                {t}
              </li>
            ))}
          </ol>
        )}
        {task?.status === 'working' && <ProgressBar value={task.progress ?? 0} aria-label={task.title} />}
        {extra}
        {task?.handoff && <p className="text-sm text-neutral-700">{task.handoff}.</p>}
        {task?.status === 'done' && task.result && <section className="flex flex-col gap-2"><Heading>Result</Heading><p className="rounded-cl bg-surface-page px-3 py-2.5 text-base text-neutral-800">{task.result}</p>{task.link && <div><TextLink onClick={() => go(task!.link!.path)}>{task.link.label}</TextLink></div>}</section>}
        <section className="flex flex-col gap-2"><Heading>Accounts it can use</Heading><Apps id={who} /></section>
      </div>
    </div>
  );
}

export function CloseButton({ label, onClick, className = '' }: { label: string; onClick: () => void; className?: string }) {
  return <button type="button" aria-label={label} onClick={onClick} className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-cl text-neutral-900 hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${className}`}><CloseIcon /></button>;
}

function ChatSettings({ room }: { room: string }) {
  const { s, flip, setAuto, letGo, deleteGroup } = useStore();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const group = s.groups.find((g) => g.id === room);
  const e = membersOf(s, room) ? undefined : employee(room);
  const own = !!group || !!e?.made;
  const name = roomName(s.groups, room);
  const canRemove = own || (e && !e.inHouse);
  const remove = () => {
    if (group) deleteGroup(room); else letGo(room);
    toast.show({ tone: 'success', message: own ? `${name} is deleted` : `${name} left the team` });
    go('chat/lifty');
  };
  return (
    <div className="flex flex-col gap-4">
      <div className={`${LIST} [&>*]:px-3 [&>*]:py-2.5`}>
        <Switch label="Mute" description="No unread marks for this chat" checked={s.muted.includes(room)} onChange={() => flip('muted', room)} />
        <Switch label="Pin to top" description="Keep it at the top of your chats" checked={s.pinned.includes(room)} onChange={() => flip('pinned', room)} />
        {(room === 'team' || room === 'lifty') && <Switch label="Monday summary" description="Also sent by email" checked={s.autos.mail ?? true} onChange={(on) => setAuto('mail', on)} />}
      </div>
      {canRemove && <Button variant="secondary" className="self-start" onClick={() => setConfirm(true)}>{group ? 'Delete this group' : own ? 'Delete this agent' : 'Remove from your team'}</Button>}
      <Modal open={confirm} onClose={() => setConfirm(false)} title={own ? `Delete ${name}?` : `Remove ${name}?`} description={group ? 'The chat is gone too. The agents stay on your team.' : `${name} stops working today. The work it finished stays${own ? '' : `, and the €${e!.price}/month ends`}.`} footer={<><Button variant="secondary" onClick={() => setConfirm(false)}>Keep it</Button><Button variant="destructive" onClick={remove}>{own ? 'Delete' : 'Remove'}</Button></>}>{null}</Modal>
    </div>
  );
}

/** The coloured top of the panel, with the picture over its edge. */
function Banner({ picture, children, back, onClose }: { picture: ReactNode; children: ReactNode; back?: () => void; onClose: () => void }) {
  return (
    <>
      <div className="relative h-[74px] overflow-hidden bg-primary-50">
        <span aria-hidden="true" className="absolute -left-12 -top-[90px] h-[190px] w-[190px] rounded-full bg-primary-100" />
        <span aria-hidden="true" className="absolute -right-8 -top-5 h-[150px] w-[150px] rounded-full bg-success-400/20" />
        {back && <button type="button" aria-label="Back to the group" onClick={back} className="absolute left-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-cl bg-white text-neutral-900 hover:bg-neutral-50"><Icon as={ArrowLeft2} size={18} /></button>}
        <CloseButton label="Close details" onClick={onClose} className="absolute right-2.5 top-2.5 bg-white" />
      </div>
      <div className="relative -mt-[34px] flex flex-col items-center px-5 pb-4 text-center"><span className="flex rounded-full bg-white p-1">{picture}</span>{children}</div>
    </>
  );
}
// The tabs share the width of the panel.
const TAB = '[&_[role=tab]]:flex-1 [&_[role=tab]]:justify-center [&_[role=tab]]:text-center';

/** Beside a chat: who this is, what it did, and the settings of the chat. */
export function Details({ room, onClose, onOpen }: { room: string; onClose: () => void; onOpen: (p: Process) => void }) {
  const { s, statusOf, addMember } = useStore();
  const [tab, setTab] = useState('about');
  const [peek, setPeek] = useState<string | null>(null);
  const members = membersOf(s, room);
  useEffect(() => { setPeek(null); setTab(members ? 'members' : 'about'); }, [room]);
  const id = members ? peek : room;
  if (id) {
    const e = employee(id);
    return (
      <>
        <Banner picture={<StatusAvatar id={id} size={64} />} back={peek ? () => { setPeek(null); setTab('members'); } : undefined} onClose={onClose}>
          <h2 className="mt-1 text-lg font-semibold text-neutral-900">{e.name}</h2>
          <p className="mt-0.5 break-words text-sm text-neutral-600">{introOf(id)}</p>
          <div className="mt-3 flex gap-2">
            {peek && <Button size="sm" variant="secondary" onClick={() => go(`chat/${id}`)}>Chat</Button>}
            <Button size="sm" variant="secondary" onClick={() => go(`team/${id}`)}>Agent page</Button>
          </div>
        </Banner>
        <div className={TAB}><Tabs aria-label={`About ${e.name}`} activeKey={tab === 'members' ? 'about' : tab} onChange={setTab} items={[{ key: 'about', label: 'About' }, { key: 'work', label: 'Work' }, { key: 'settings', label: 'Settings' }]} /></div>
        <div className="p-4">{tab === 'work' ? <Work id={id} onOpen={onOpen} /> : tab === 'settings' ? <ChatSettings room={id} /> : <About id={id} />}</div>
      </>
    );
  }
  const group = s.groups.find((g) => g.id === room);
  const others = s.team.filter((x) => !members!.includes(x));
  return (
    <>
      <Banner picture={<GroupAvatar members={members!} size={64} />} onClose={onClose}>
        <h2 className="mt-1 break-words text-lg font-semibold text-neutral-900">{roomName(s.groups, room)}</h2>
        <p className="mt-0.5 break-words text-sm text-neutral-600">{group?.goal || `You and ${members!.length} agents`}</p>
        <div className="mt-3 flex gap-2">
          {group && others.length > 0 && <AddMember others={others} onAdd={(x) => addMember(room, x)} />}
          <Button size="sm" variant="secondary" onClick={() => go('team')}>All agents</Button>
        </div>
      </Banner>
      <div className={TAB}><Tabs aria-label="About this group" activeKey={tab} onChange={setTab} items={[{ key: 'members', label: 'Members' }, { key: 'record', label: 'Store record' }, { key: 'settings', label: 'Settings' }]} /></div>
      <div className="p-4">
        {tab === 'settings' ? <ChatSettings room={room} /> : tab === 'record' ? <StoreRecord /> : (
          <div className="flex flex-col gap-5">
            <section className="flex flex-col gap-2"><Heading>Agents · {members!.length}</Heading><div className={LIST}>{members!.map((x) => <Row key={x} icon={<StatusAvatar id={x} />} title={employee(x).name} sub={STATUS[statusOf(x)]} onClick={() => { setPeek(x); setTab('about'); }} />)}</div></section>
            <section className="flex flex-col gap-2"><Heading>People · 1</Heading><div className={LIST}><Row icon={<Avatar id="you" size={36} />} title={STORE.owner} sub="You" end={<span className="text-sm text-neutral-600">Owner</span>} /></div></section>
          </div>
        )}
      </div>
    </>
  );
}
export function AddMember({ others, onAdd, icon }: { others: string[]; onAdd: (id: string) => void; icon?: ReactNode }) {
  return <Menu label="Add an agent to this group" align={icon ? 'end' : 'start'} trigger={icon ?? 'Add agent'} triggerClass={icon ? 'flex h-9 w-9 items-center justify-center rounded-cl text-neutral-900 hover:bg-neutral-100' : 'flex h-8 items-center rounded-sm border border-neutral-200 bg-white px-3 text-sm font-medium text-neutral-900 hover:bg-neutral-50'} items={others.map((x) => ({ id: x, label: employee(x).name, sub: employee(x).role, icon: <Avatar id={x} size={28} />, onSelect: () => onAdd(x) }))} />;
}

/** What every agent works from: the store and its channels. */
function StoreRecord() {
  const { s, feed, connected } = useStore();
  const { channels } = progressOfJobs(s.runs);
  if (!connected) return <p className="text-sm text-neutral-600">Your store isn’t connected yet. Once it is, every agent works from the same products, stock and orders.</p>;
  const rows: [string, string, string][] = [['Products', String(s.catalog.read), 'products'], ['Ready for Google', String(feed.eligible), 'products'], ['Waiting for a detail', String(feed.blocked), 'products'], ['Google Shopping', channels.google?.text ?? 'Not sent yet', 'channels']];
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-neutral-600">Every agent works from the same record of your store.</p>
      <div className={LIST}>{rows.map(([k, v, path]) => <Row key={k} title={k} end={<span className="shrink-0 text-sm tabular-nums text-neutral-700">{v}</span>} onClick={() => go(path)} />)}</div>
    </div>
  );
}

const INTRO: Record<string, string> = {
  lifty: 'I lead your team. Ask me anything about your store, or tell me what you want done.',
  catalog: 'I look after your product data. I fill gaps from what your store already says, and I never guess.',
  feed: 'I prepare your feeds and check them against each channel’s rules before anything is sent.',
  ads: 'I watch what your ads cost and what they bring in. I only judge a product when there is enough data.',
  stock: 'I keep your orders and your stock together, so you never sell something you don’t have.',
  profit: 'I work out what you really earn on each product. If a cost is missing, I ask you. I never guess one.',
};
export const introOf = (id: string) => INTRO[id] ?? employee(id).outcome;
