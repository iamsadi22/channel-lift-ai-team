import { FormEvent, useState } from 'react';
import { BackArrowIcon, Badge, Button, Card, EmptyState, Icon, Input, Modal, PlusIcon, Radio, ShieldTick, StatusChip, Tabs, useToast } from '@channel-lift/ui';
import { Level, WEEK } from '../data';
import { employee, useStore } from '../store';
import { Avatar, Page, PageHeader, go } from '../ui';

export function Team() {
  const { s } = useStore();
  return (
    <Page>
      <PageHeader
        title="Your team"
        sub="Each employee owns one job, works on their own and asks you only for decisions."
        actions={<Button variant="secondary" leadingIcon={<PlusIcon />} onClick={() => go('marketplace')}>Add an employee</Button>}
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {s.team.map((id) => {
          const e = employee(id);
          const working = s.tasks.filter((t) => t.who === id && t.status === 'working').length;
          const waiting = s.tasks.filter((t) => t.who === id && t.status === 'waiting').length;
          return (
            <Card key={id} surface="plain" className="flex flex-col gap-4 bg-white p-5">
              <div className="flex items-center gap-3">
                <Avatar id={e.id} size={48} />
                <div className="min-w-0">
                  <p className="text-base font-semibold text-neutral-900">{e.name}</p>
                  <p className="text-sm text-neutral-600">{e.role}</p>
                </div>
              </div>
              <p className="text-sm text-neutral-700">{e.outcome}</p>
              <div className="flex flex-wrap gap-2">
                {e.inHouse ? <Badge variant="neutral">In your plan</Badge> : <Badge variant="brand">€{e.price}/month</Badge>}
                {working > 0 && <StatusChip tone="info" size="sm" busy>Working</StatusChip>}
                {waiting > 0 && <StatusChip tone="warning" size="sm">{waiting} need you</StatusChip>}
              </div>
              <p className="text-xs text-neutral-600">This week: {WEEK[id] ?? 'just started'}</p>
              <div className="mt-auto flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => go(`chat/${id}`)}>Message</Button>
                <Button size="sm" variant="ghost" onClick={() => go(`team/${id}`)}>Profile and permissions</Button>
              </div>
            </Card>
          );
        })}
        <button
          type="button"
          onClick={() => go('marketplace')}
          className="flex min-h-[220px] flex-col items-center justify-center gap-2 rounded-cl border border-dashed border-primary-200 bg-primary-50/40 p-5 text-center hover:bg-primary-50"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-primary"><PlusIcon /></span>
          <span className="text-sm font-semibold text-primary">Grow your team</span>
          <span className="text-xs text-neutral-600">Meta, SEO, eBay, pricing and more in the marketplace</span>
        </button>
      </div>
      <HouseRules />
    </Page>
  );
}

/** One sentence each; every employee checks them before suggesting anything. */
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
        <p className="text-sm text-neutral-600">Write a rule in one sentence. Every employee checks it before suggesting anything.</p>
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

const LEVELS: { key: Level; label: string; hint: string }[] = [
  { key: 'ask', label: 'Ask me first', hint: 'Waits for your yes' },
  { key: 'tell', label: 'Do it and tell me', hint: 'Acts, then tells you; you can undo' },
  { key: 'quiet', label: 'Do it quietly', hint: 'Shows only in the activity' },
];

export function Profile({ id }: { id: string }) {
  const { s, setPerm, letGo } = useStore();
  const toast = useToast();
  const [tab, setTab] = useState('overview');
  const [confirm, setConfirm] = useState(false);
  const e = employee(id);
  const tasks = s.tasks.filter((t) => t.who === id);

  return (
    <Page>
      <button type="button" onClick={() => go('team')} className="flex items-center gap-2 self-start text-sm font-medium text-neutral-600 hover:text-neutral-900">
        <BackArrowIcon /> Your team
      </button>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <Avatar id={e.id} size={56} />
        <div className="flex-1">
          <h1 className="text-h4 font-bold text-neutral-900">{e.name}</h1>
          <p className="text-sm text-neutral-600">{e.role} · {e.inHouse ? 'In your plan' : `€${e.price}/month`}</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => go(`chat/${id}`)}>Message {e.name}</Button>
          {!e.inHouse && <Button variant="secondary" onClick={() => setConfirm(true)}>Let go</Button>}
        </div>
      </div>

      <Tabs aria-label={`${e.name}’s profile`} activeKey={tab} onChange={setTab} items={[{ key: 'overview', label: 'Overview' }, { key: 'work', label: `Work (${tasks.length})` }, { key: 'perms', label: 'Permissions' }]} />

      {tab === 'overview' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card surface="plain" className="flex flex-col gap-3 bg-white p-5">
            <h2 className="text-base font-semibold text-neutral-900">Their job</h2>
            <p className="text-sm text-neutral-700">{e.outcome}</p>
            <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-neutral-700">
              {e.does.map((d) => <li key={d}>{d}</li>)}
            </ul>
          </Card>
          <Card surface="plain" className="flex flex-col gap-3 bg-white p-5">
            <h2 className="text-base font-semibold text-neutral-900">This week</h2>
            <p className="text-sm text-neutral-700">{WEEK[id] ?? 'Just started. Results show up here after the first week.'}</p>
            <h3 className="pt-2 text-sm font-semibold text-neutral-900">Recent activity</h3>
            <ul className="flex flex-col gap-2 text-sm text-neutral-700">
              {[...new Set([...s.activity.filter((a) => a.who === id).map((a) => `${a.at} · ${a.title}`), ...tasks.filter((t) => t.status === 'done').map((t) => `${t.time} · ${t.title}`)])].slice(0, 5).map((line) => <li key={line}>{line}</li>)}
            </ul>
          </Card>
        </div>
      )}

      {tab === 'work' && (
        <Card surface="plain" className="divide-y divide-neutral-200 bg-white">
          {tasks.length ? tasks.map((t) => (
            <div key={t.id} className="flex items-center gap-3 px-4 py-3">
              <p className="flex-1 text-sm text-neutral-900">{t.title}</p>
              {t.status === 'working' && <StatusChip tone="info" size="sm" busy>Working</StatusChip>}
              {t.status === 'waiting' && <StatusChip tone="warning" size="sm">Needs you</StatusChip>}
              {t.status === 'done' && <StatusChip tone="success" size="sm">Done</StatusChip>}
            </div>
          )) : <EmptyState title="No work yet" body="New tasks show up here." />}
        </Card>
      )}

      {tab === 'perms' && (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-neutral-600">Decide how much {e.name} may do without asking. You can change this any time.</p>
          {e.perms.map((p) => {
            const key = `${id}.${p.id}`;
            return (
              <Card key={key} surface="plain" className="flex flex-col gap-3 bg-white p-4 md:flex-row md:items-center">
                <p className="flex-1 text-sm font-medium text-neutral-900">{p.label}</p>
                {p.locked ? (
                  <p className="flex items-center gap-2 text-sm text-neutral-600"><Icon as={ShieldTick} size={16} /> {p.locked}</p>
                ) : (
                  <fieldset className="flex flex-wrap gap-x-5 gap-y-2">
                    <legend className="sr-only">{p.label}</legend>
                    {LEVELS.map((l) => (
                      <Radio key={l.key} name={key} label={l.label} title={l.hint} checked={s.perms[key] === l.key} onChange={() => setPerm(key, l.key)} />
                    ))}
                  </fieldset>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title={`Let ${e.name} go?`}
        description={`${e.name} stops working today and the €${e.price}/month ends. Their finished work stays.`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(false)}>Keep {e.name}</Button>
            <Button variant="destructive" onClick={() => { letGo(id); toast.show({ tone: 'success', message: `${e.name} left the team` }); go('team'); }}>Let go</Button>
          </>
        }
      >
        {null}
      </Modal>
    </Page>
  );
}
