import { FormEvent, useEffect, useState } from 'react';
import { ArrowLeft2, ArrowRight2, Badge, Button, Card, Drawer, Icon, Input, PlusIcon, ShieldTick } from '@channel-lift/ui';
import { GROUP_IDEAS, WATCH, asksOf } from '../agents';
import { About, Heading, LIST, Process, ProcessPanel, Row, Work, introOf, roomName } from '../AgentDetails';
import { Ask } from '../Ask';
import { GroupAvatar, STATUS, StatusAvatar } from '../Avatar';
import { CARD_BUTTON, GALLERY, Pills, SEARCH, useCreate } from '../Create';
import { RECOMMENDED, STORE } from '../data';
import { Glyph } from '../glyphs';
import { employee, membersOf, useStore } from '../store';
import { AddButton } from './Marketplace';
import { ApprovalDrawer, Page, PageHeader, go } from '../ui';

/** Everyone who works on the store, in one place. */
export function Team() {
  const { s } = useStore();
  const create = useCreate();
  const [tab, setTab] = useState<'agents' | 'groups'>('agents');
  const [q, setQ] = useState('');
  const hit = (...text: string[]) => text.join(' ').toLowerCase().includes(q.trim().toLowerCase());
  const mine = s.team.map(employee).filter((e) => hit(e.name, e.role, e.outcome));
  return (
    <Page>
      <PageHeader title="Agents" sub="Who works on your store. Open an agent to see its skills and what it may do alone." actions={<Button leadingIcon={<PlusIcon />} onClick={() => create(tab)}>{tab === 'groups' ? 'New group' : 'Create agent'}</Button>} />
      <div className="-mt-2 flex flex-wrap items-center justify-between gap-3">
        <Pills label="Show" items={[['agents', 'Agents'], ['groups', 'Groups']]} value={tab} onChange={setTab} />
        {tab === 'agents' && <input type="search" aria-label="Search agents" placeholder="Search agents" value={q} onChange={(ev) => setQ(ev.target.value)} className={SEARCH} />}
      </div>
      {tab === 'groups' ? (
        <>
          <div className={GALLERY}>
            {['team', ...s.groups.map((g) => g.id)].map((r) => (
              <article key={r} className="flex items-start gap-3.5 rounded-panel border border-neutral-200 bg-white p-4">
                <GroupAvatar members={membersOf(s, r)!} size={44} />
                <div className="min-w-0 flex-1 text-sm"><h2 className="break-words font-semibold text-neutral-900">{roomName(s.groups, r)}</h2><p className="text-neutral-600">{membersOf(s, r)!.map((id) => employee(id).name).join(', ')}</p></div>
                <Button size="sm" variant="secondary" onClick={() => go(`chat/${r}`)}>Open</Button>
              </article>
            ))}
          </div>
          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold text-neutral-900">Ideas for a group</h2>
            <div className={GALLERY}>{GROUP_IDEAS.map((g) => <GroupIdea key={g.name} idea={g} />)}</div>
          </section>
        </>
      ) : (
        <>
          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold text-neutral-900">Your agents</h2>
            {mine.length ? (
              <div className={GALLERY}>
                {mine.map((e) => (
                  <article key={e.id} className="relative flex items-start gap-3.5 rounded-panel border border-neutral-200 bg-white p-4 hover:border-primary-200">
                    <StatusAvatar id={e.id} size={44} />
                    <div className="min-w-0 flex-1 text-sm"><h3 className="break-words font-semibold text-neutral-900"><a href={`#/team/${e.id}`} className="after:absolute after:inset-0 after:rounded-panel hover:text-primary focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-primary">{e.name}</a></h3><p className="line-clamp-2 text-neutral-600">{e.does[0]}</p></div>
                    <Button size="sm" variant="secondary" className="relative" onClick={() => go(`chat/${e.id}`)}>Chat<span className="sr-only"> with {e.name}</span></Button>
                  </article>
                ))}
              </div>
            ) : <p className="text-sm text-neutral-600">None of your agents match.</p>}
          </section>
          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold text-neutral-900">Need more help?</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {([['wand', 'Create your own agent', 'Describe the job, or start from an example.', () => create('agents')], ['bag', 'Visit AI Marketplace', 'Add a ready-made specialist, such as the Instagram Specialist.', () => go('marketplace')]] as const).map(([glyph, title, text, open]) => (
                <button key={title} type="button" onClick={open} className={CARD_BUTTON}><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary"><Glyph name={glyph} size={22} /></span><span className="min-w-0 flex-1 text-sm"><span className="block font-semibold text-neutral-900">{title}</span><span className="block text-neutral-600">{text}</span></span></button>
              ))}
            </div>
          </section>
          <HouseRules />
          <div className="flex items-start gap-3 rounded-panel bg-primary-50 p-5">
            <Icon as={ShieldTick} size={24} className="shrink-0 text-primary" />
            <div className="text-sm"><h2 className="text-base font-semibold text-neutral-900">Always your decision</h2><p className="mt-1 text-neutral-700">Changing a price, spending money, sending a feed for the first time, adding a channel or country, and removing a product from a channel. No setting turns this off.</p></div>
          </div>
        </>
      )}
    </Page>
  );
}
function GroupIdea({ idea }: { idea: (typeof GROUP_IDEAS)[number] }) {
  const { createGroup } = useStore();
  return <button type="button" onClick={() => go(`chat/${createGroup(idea.name, idea.goal, idea.members)}`)} className={CARD_BUTTON}><GroupAvatar members={idea.members} size={44} /><span className="min-w-0 flex-1 text-sm"><span className="block font-semibold text-neutral-900">{idea.name}</span><span className="block text-neutral-600">{idea.goal}</span></span></button>;
}

/** One sentence each; every agent checks them before suggesting anything. */
function HouseRules() {
  const { s, addRule, removeRule } = useStore();
  const [text, setText] = useState('');
  const add = (ev: FormEvent) => {
    ev.preventDefault();
    const rule = text.trim();
    if (rule && !s.rules.includes(rule)) addRule(rule);
    setText('');
  };
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold text-neutral-900">House rules</h2>
        <p className="text-sm text-neutral-600">Write a rule in one sentence. Every agent checks it before suggesting anything.</p>
      </div>
      <Card surface="plain" className="divide-y divide-neutral-100 bg-white">
        {s.rules.map((r) => (
          <div key={r} className="flex items-center gap-3 px-5 py-3">
            <Icon as={ShieldTick} size={16} />
            <p className="flex-1 text-sm text-neutral-900">{r}</p>
            <Button size="sm" variant="ghost" onClick={() => removeRule(r)}>Remove</Button>
          </div>
        ))}
        <form onSubmit={add} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-end">
          <div className="flex-1"><Input label="New rule" placeholder="For example: never discount Merino" value={text} onChange={(ev) => setText(ev.target.value)} /></div>
          <Button type="submit" variant="secondary" disabled={!text.trim()}>Add rule</Button>
        </form>
      </Card>
    </section>
  );
}


/** One agent: what it does and watches, with a place to talk to it. For an agent that isn't on the team, how to add it. */
export function Profile({ id }: { id: string }) {
  const { s, send, statusOf, open, connected } = useStore();
  const [review, setReview] = useState<string | null>(null);
  const [process, setProcess] = useState<Process | null>(null);
  useEffect(() => setProcess(null), [id]);
  const e = employee(id);
  if (!e) return <Page><PageHeader title="This agent doesn’t exist" actions={<Button onClick={() => go('team')}>All agents</Button>} /></Page>;
  const onTeam = s.team.includes(id);
  const status = statusOf(id);
  const waits = onTeam ? open.filter((a) => a.from === id) : [];
  const decided = s.approvals.filter((a) => a.from === id && a.decided);
  const ask = (text: string) => go(`chat/${send(id, text)}`);
  return (
    <Page>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <div className="flex min-w-0 flex-col gap-7">
          <button type="button" onClick={() => go(onTeam ? 'team' : 'marketplace')} className="flex items-center gap-1.5 self-start rounded-cl py-1 text-sm font-medium text-neutral-600 hover:text-primary"><Icon as={ArrowLeft2} size={16} />{onTeam ? 'All agents' : 'AI Marketplace'}</button>
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-5">
              <StatusAvatar id={id} size={88} />
              <div className="min-w-0"><h1 className="break-words text-h3 font-bold text-neutral-900">{e.name}</h1><p className="text-sm text-neutral-600">{onTeam ? STATUS[status] : 'Not on your team yet'} · {e.made ? 'Made by you' : 'By Channel Lift'}</p></div>
            </div>
            <p className="break-words text-lg text-neutral-700">{introOf(id)}</p>
            {/* On a small screen the box to talk to it is far below. */}
            {onTeam && <Button className="self-start lg:hidden" onClick={() => go(`chat/${id}`)}>Chat<span className="sr-only"> with {e.name}</span></Button>}
          </div>
          {!onTeam && id in RECOMMENDED && <div className="flex flex-col items-start gap-2 rounded-panel bg-primary-50 p-4 text-sm text-neutral-800"><Badge variant="brand">Lifty recommends</Badge>{RECOMMENDED[id]}</div>}
          {WATCH[id] && (
            <section className="flex flex-col gap-2">
              <Heading action={<Badge variant={onTeam && connected && status !== 'idle' ? 'success' : 'neutral'}>{onTeam && connected && status !== 'idle' ? 'Checked daily' : 'Not started yet'}</Badge>}>What I watch</Heading>
              <ul className="divide-y divide-neutral-200">{WATCH[id].map((w) => <li key={w} className="flex items-center gap-2.5 py-2.5 text-sm text-neutral-800"><Glyph name="eye" className="text-success-800" />{w}</li>)}</ul>
            </section>
          )}
          {onTeam && waits.length + decided.length > 0 && (
            <section className="flex flex-col gap-2">
              <Heading>Problems I found</Heading>
              <div className={LIST}>
                {waits.map((a) => <Item key={a.id} id={a.id} badge="Waiting for you" tone="warning" onClick={() => setReview(a.id)} />)}
                {decided.map((a) => <Item key={a.id} id={a.id} badge={a.decided === 'approved' ? 'Fixed' : 'You decided'} tone={a.decided === 'approved' ? 'success' : 'neutral'} onClick={() => setReview(a.id)} />)}
              </div>
            </section>
          )}
          <About id={id} />
          {onTeam && <section className="flex flex-col gap-2"><Heading>Work so far</Heading><Work id={id} onOpen={setProcess} /></section>}
        </div>

        {onTeam ? (
          <section aria-label={`Talk to ${e.name}`} className="overflow-hidden rounded-toast border border-neutral-200 bg-white lg:sticky lg:top-6">
            <header className="flex items-center gap-3 border-b border-neutral-200 px-4 py-3.5"><StatusAvatar id={id} /><div className="min-w-0"><h2 className="truncate text-sm font-semibold text-neutral-900">Talk to {e.name}</h2><p className="text-sm text-neutral-600">Continues in your chat</p></div></header>
            <div className="flex min-h-60 flex-col gap-4 bg-surface-page p-4">
              <p className="break-words rounded-panel rounded-tl-xs border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-700">{e.made ? `Hi ${STORE.owner}. What can I do for you?` : introOf(id)}</p>
              <div className="grid gap-2 sm:grid-cols-2">{asksOf(e).map((x) => <button key={x} type="button" onClick={() => ask(x)} className="flex items-center justify-between gap-2 rounded-cl border border-neutral-200 bg-white px-3 py-2.5 text-left text-sm font-medium text-neutral-800 hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">{x}<Icon as={ArrowRight2} size={14} className="shrink-0 text-primary" /></button>)}</div>
            </div>
            <Ask tall label={`Message ${e.name}`} onSend={ask} className="border-t border-neutral-200" />
          </section>
        ) : (
          <Card surface="plain" className="flex flex-col gap-4 bg-white p-5 lg:sticky lg:top-6">
            <h2 className="text-base font-semibold text-neutral-900">Add {e.name}</h2>
            <p className="text-sm text-neutral-700">First job: {e.firstTask!.charAt(0).toLowerCase() + e.firstTask!.slice(1)}.</p>
            <div className="flex flex-col gap-1.5"><Heading>What it needs</Heading><ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-neutral-700">{e.needs!.map((x) => <li key={x}>{x}</li>)}</ul></div>
            <p className="text-sm text-neutral-600">€{e.price}/month after 14 days free (sample price).</p>
            <AddButton id={id} />
          </Card>
        )}
      </div>
      <ApprovalDrawer id={review} onClose={() => setReview(null)} />
      {process && <Drawer open onClose={() => setProcess(null)} title={e.name}><div className="-mx-6 -mt-6"><ProcessPanel process={process} onClose={() => setProcess(null)} /></div></Drawer>}
    </Page>
  );
}
function Item({ id, badge, tone, onClick }: { id: string; badge: string; tone: 'warning' | 'success' | 'neutral'; onClick: () => void }) {
  const { s, fill } = useStore();
  const a = s.approvals.find((x) => x.id === id)!;
  return <Row title={fill(a.title)} sub={fill(a.impact)} end={<Badge variant={tone}>{badge}</Badge>} onClick={onClick} />;
}
