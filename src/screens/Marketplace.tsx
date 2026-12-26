import { useEffect, useState } from 'react';
import { Badge, Button, Card, Drawer, Icon, Magicpen, Modal, ShieldTick, Clock, ViewToggle, useToast } from '@channel-lift/ui';
import { EMPLOYEES, RECOMMENDED } from '../data';
import { employee, useStore } from '../store';
import { Avatar, Page, go } from '../ui';

const CATEGORIES = ['All', 'Channels', 'Content & SEO', 'Insights', 'Pricing'];
const SOON = [
  { name: 'Amazon seller', line: 'Lists and sells your products on Amazon.' },
  { name: 'TikTok Shop manager', line: 'Gets your products into TikTok Shop.' },
  { name: 'Review responder', line: 'Answers customer reviews in your voice.' },
];

export function Marketplace({ focus }: { focus?: string }) {
  const { s, hire } = useStore();
  const toast = useToast();
  const [cat, setCat] = useState('All');
  const [detail, setDetail] = useState<string | null>(focus ?? null);
  const [confirm, setConfirm] = useState<string | null>(null);
  useEffect(() => {
    setDetail(focus ?? null);
  }, [focus]);
  const list = EMPLOYEES.filter((e) => !e.inHouse && (cat === 'All' || e.category === cat)).sort((a, b) => Number(b.id in RECOMMENDED) - Number(a.id in RECOMMENDED));
  const d = detail ? employee(detail) : null;
  const c = confirm ? employee(confirm) : null;

  const HireButton = ({ id, size = 'sm' }: { id: string; size?: 'sm' | 'md' }) =>
    s.team.includes(id) ? (
      <Button size={size} variant="secondary" onClick={() => go(`team/${id}`)}>On your team</Button>
    ) : (
      <Button size={size} onClick={() => setConfirm(id)}>Hire {employee(id).name}</Button>
    );

  return (
    <Page>
      <Card className="flex flex-col gap-6 bg-primary-50 p-8 md:flex-row md:items-center">
        <div className="flex flex-1 flex-col gap-3">
          <Badge variant="brand" className="self-start">AI Employee Marketplace</Badge>
          <h1 className="text-h3 font-bold text-neutral-900">Grow your team, not your workload</h1>
          <p className="max-w-xl text-base text-neutral-700">Hire an AI employee for one job. They start in minutes, work around the clock, and ask you before anything big. Cancel any month.</p>
        </div>
        <ul className="flex flex-col gap-3 text-sm text-neutral-800">
          <li className="flex items-center gap-2"><Icon as={Clock} size={20} className="text-primary" /> Ready in minutes, no setup</li>
          <li className="flex items-center gap-2"><Icon as={ShieldTick} size={20} className="text-primary" /> You approve every big change</li>
          <li className="flex items-center gap-2"><Icon as={Magicpen} size={20} className="text-primary" /> First 14 days free</li>
        </ul>
      </Card>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-base font-semibold text-neutral-900">Employees you can hire</h2>
        <div className="overflow-x-auto">
          <ViewToggle tone="light" activeKey={cat} onChange={setCat} items={CATEGORIES.map((k) => ({ key: k, label: k }))} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((e) => (
          <Card key={e.id} surface="plain" className={`flex flex-col gap-4 bg-white p-5 ${e.id in RECOMMENDED ? 'border-primary-200 shadow-card' : ''}`}>
            <div className="flex items-start gap-3">
              <Avatar id={e.id} size={48} />
              <div className="min-w-0 flex-1">
                <p className="text-base font-semibold text-neutral-900">{e.name}</p>
                <p className="text-sm text-neutral-600">{e.role}</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-neutral-900">€{e.price}</p>
                <p className="text-xs text-neutral-600">per month</p>
              </div>
            </div>
            <p className="text-sm text-neutral-700">{e.outcome}</p>
            {e.id in RECOMMENDED && (
              <div className="rounded-cl bg-primary-50 p-3">
                <Badge variant="brand">Lifty recommends</Badge>
                <p className="mt-2 text-xs text-neutral-700">{RECOMMENDED[e.id]}</p>
              </div>
            )}
            <div className="mt-auto flex items-center justify-between gap-2">
              <Button size="sm" variant="ghost" onClick={() => setDetail(e.id)}>See details</Button>
              <HireButton id={e.id} />
            </div>
          </Card>
        ))}
      </div>

      {cat === 'All' && (
        <section className="flex flex-col gap-3">
          <h2 className="text-base font-semibold text-neutral-900">Coming soon</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {SOON.map((x) => (
              <Card key={x.name} surface="plain" className="flex flex-col gap-1 p-4 opacity-80">
                <p className="text-sm font-semibold text-neutral-900">{x.name}</p>
                <p className="text-sm text-neutral-600">{x.line}</p>
              </Card>
            ))}
          </div>
        </section>
      )}

      {d && (
        <Drawer open onClose={() => setDetail(null)} title={`${d.name} · ${d.role}`} footer={<div className="flex items-center justify-end gap-3"><span className="text-sm text-neutral-600">€{d.price}/month · first 14 days free</span><HireButton id={d.id} size="md" /></div>}>
          <div className="flex flex-col gap-6">
            <p className="text-base text-neutral-800">{d.outcome}</p>
            {d.id in RECOMMENDED && <div className="rounded-cl bg-primary-50 p-4 text-sm text-neutral-800"><strong>Why Lifty recommends {d.name}:</strong> {RECOMMENDED[d.id]}</div>}
            <section className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold text-neutral-900">What {d.name} does in your store</h3>
              <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-neutral-700">{d.does.map((x) => <li key={x}>{x}</li>)}</ul>
            </section>
            <section className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold text-neutral-900">What to expect</h3>
              <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-neutral-700">{d.results?.map((x) => <li key={x}>{x}</li>)}</ul>
            </section>
            <section className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold text-neutral-900">First job</h3>
              <p className="text-sm text-neutral-700">{d.firstTask}</p>
            </section>
            <section className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold text-neutral-900">What {d.name} needs</h3>
              <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-neutral-700">{d.needs?.map((x) => <li key={x}>{x}</li>)}</ul>
              <p className="text-xs text-neutral-600">You can change {d.name}’s permissions any time on their profile.</p>
            </section>
          </div>
        </Drawer>
      )}

      <Modal
        open={!!c}
        onClose={() => setConfirm(null)}
        title={c ? `Hire ${c.name} for €${c.price} a month?` : ''}
        description={c ? `${c.name} starts right away: ${c.firstTask?.toLowerCase()}. The first 14 days are free and you can cancel any month. Prototype: nothing is charged.` : ''}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(null)}>Cancel</Button>
            <Button
              onClick={() => {
                const hired = c!;
                hire(hired.id);
                setConfirm(null);
                setDetail(null);
                toast.show({ tone: 'success', message: `${hired.name} joined your team`, action: { label: 'Say hi', onAction: () => go(`chat/${hired.id}`) } });
              }}
            >
              Hire {c?.name}
            </Button>
          </>
        }
      >
        {null}
      </Modal>
    </Page>
  );
}
