import { useState } from 'react';
import { Badge, Button, Clock, Icon, Modal, ShieldTick, useToast } from '@channel-lift/ui';
import { Pills, SEARCH } from '../Create';
import { EMPLOYEES, RECOMMENDED } from '../data';
import { Glyph } from '../glyphs';
import { employee, useStore } from '../store';
import { Avatar, Page, PageHeader, go } from '../ui';

const CATEGORIES = ['All', 'Channels', 'Content & SEO', 'Insights', 'Pricing'].map((c) => [c, c] as const);
const SOON = [
  { name: 'Amazon Seller', line: 'Lists and sells your products on Amazon.' },
  { name: 'TikTok Shop Manager', line: 'Gets your products into TikTok Shop.' },
  { name: 'Review Responder', line: 'Answers customer reviews in your voice.' },
];

/** Adds an agent after the owner confirms the price. An agent already on the team opens its page instead. */
export function AddButton({ id, size, secondary, label = 'Add to your team', onAdded }: { id: string; size?: 'sm'; secondary?: boolean; label?: string; /** Instead of opening the new agent's chat. */ onAdded?: () => void }) {
  const { s, hire } = useStore();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const e = employee(id);
  if (s.team.includes(id)) return <Button size={size} variant="secondary" onClick={() => go(`team/${id}`)}>On your team<span className="sr-only">: {e.name}</span></Button>;
  const add = () => {
    hire(id);
    setConfirm(false);
    toast.show({ tone: 'success', message: `${e.name} joined your team` });
    if (onAdded) onAdded(); else go(`chat/${id}`);
  };
  return (
    <>
      <Button size={size} variant={secondary ? 'secondary' : 'primary'} onClick={() => setConfirm(true)}>{label}<span className="sr-only">: {e.name}</span></Button>
      <Modal open={confirm} onClose={() => setConfirm(false)} title={`Add ${e.name} for €${e.price} a month?`} description="It starts right away. The first 14 days are free, and you can stop any month. Prototype: nothing is charged." footer={<><Button variant="secondary" onClick={() => setConfirm(false)}>Cancel</Button><Button onClick={add}>Add {e.name}</Button></>}>{null}</Modal>
    </>
  );
}

/** Ready-made specialists the owner can add to the team, with their price. */
export function Marketplace() {
  const [category, setCategory] = useState('All');
  const [q, setQ] = useState('');
  const find = q.trim().toLowerCase();
  const list = EMPLOYEES.filter((e) => !e.inHouse && (category === 'All' || e.category === category) && `${e.name} ${e.role} ${e.outcome}`.toLowerCase().includes(find)).sort((a, b) => Number(b.id in RECOMMENDED) - Number(a.id in RECOMMENDED));
  return (
    <Page>
      <PageHeader title="AI Marketplace" sub="Ready-made specialists you can add to your team. Each one does one job." />
      <ul className="grid gap-3 rounded-panel bg-primary-50 p-5 text-sm font-medium text-neutral-900 sm:grid-cols-3">
        <li className="flex items-center gap-2.5"><Icon as={Clock} size={20} className="shrink-0 text-primary" />First 14 days free</li>
        <li className="flex items-center gap-2.5"><Icon as={ShieldTick} size={20} className="shrink-0 text-primary" />You approve every big change</li>
        <li className="flex items-center gap-2.5"><Glyph name="people" size={20} className="text-primary" />Works with the team you have</li>
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Pills label="Kind of specialist" items={CATEGORIES} value={category} onChange={setCategory} />
        <input type="search" aria-label="Search the marketplace" placeholder="Search the marketplace" value={q} onChange={(ev) => setQ(ev.target.value)} className={SEARCH} />
      </div>
      {list.length ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((e) => (
            <article key={e.id} className="relative flex flex-col gap-4 rounded-panel border border-neutral-200 bg-white p-5 hover:border-primary">
              <div className="flex items-start gap-3.5">
                <Avatar id={e.id} size={52} />
                <div className="min-w-0 flex-1"><h2 className="text-base font-semibold text-neutral-900"><a href={`#/marketplace/${e.id}`} className="after:absolute after:inset-0 after:rounded-panel hover:text-primary focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-primary">{e.name}</a></h2><p className="text-sm text-neutral-600">{e.category}</p></div>
              </div>
              <p className="text-sm text-neutral-700">{e.outcome}</p>
              {e.id in RECOMMENDED && <div className="flex flex-col items-start gap-2 rounded-cl bg-primary-50 p-3 text-sm text-neutral-700"><Badge variant="brand">Lifty recommends</Badge>{RECOMMENDED[e.id]}</div>}
              <div className="mt-auto flex items-center justify-between gap-3 border-t border-neutral-100 pt-4">
                <p className="text-sm text-neutral-600"><span className="text-lg font-bold text-neutral-900">€{e.price}</span> / month</p>
                <span className="relative"><AddButton id={e.id} size="sm" /></span>
              </div>
            </article>
          ))}
        </div>
      ) : <p className="text-sm text-neutral-600">No specialist matches. You can create your own on the Agents page.</p>}
      {category === 'All' && !find && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold text-neutral-900">Coming soon</h2>
          <div className="grid gap-3 sm:grid-cols-3">{SOON.map((x) => <div key={x.name} className="rounded-panel border border-dashed border-neutral-300 p-4 text-sm"><h3 className="font-semibold text-neutral-900">{x.name}</h3><p className="text-neutral-600">{x.line}</p></div>)}</div>
        </section>
      )}
      <p className="text-sm text-neutral-600">Sample prices.</p>
    </Page>
  );
}
