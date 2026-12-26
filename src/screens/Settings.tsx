import { useState } from 'react';
import { Button, Card, Input, Modal, useToast } from '@channel-lift/ui';
import { STORE } from '../data';
import { SOURCES, count, day, employee, useStore } from '../store';
import { Page, PageHeader, SourceMark, go } from '../ui';

export function Settings() {
  const { s, reset, failImport } = useStore();
  const [confirm, setConfirm] = useState(false);
  const extra = s.team.filter((id) => !employee(id).inHouse);
  const monthly = 49 + extra.reduce((sum, id) => sum + (employee(id).price ?? 0), 0);

  return (
    <Page>
      <PageHeader title="Settings" />
      <Card surface="plain" className="flex flex-col gap-3 bg-white p-5">
        <h2 className="text-base font-semibold text-neutral-900">Store</h2>
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-cl bg-neutral-50"><SourceMark /></span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-neutral-900">{STORE.name}</p>
            <p className="truncate text-sm text-neutral-600">{SOURCES[s.source].name} · {SOURCES[s.source].detail} · {count(s.catalog.total)} products</p>
          </div>
        </div>
      </Card>
      <AwayMode />
      <Card surface="plain" className="flex flex-col gap-3 bg-white p-5">
        <h2 className="text-base font-semibold text-neutral-900">Plan</h2>
        <p className="text-sm text-neutral-700">Growth plan, €49/month: Lifty and five specialists included.</p>
        {extra.length > 0 && <p className="text-sm text-neutral-700">Added from AI Marketplace: {extra.map((id) => `${employee(id).name} (€${employee(id).price})`).join(', ')}.</p>}
        <p className="text-sm font-medium text-neutral-900">Total: €{monthly}/month (sample prices)</p>
      </Card>
      <Card surface="plain" className="flex flex-col items-start gap-3 bg-white p-5">
        <h2 className="text-base font-semibold text-neutral-900">Prototype</h2>
        <p className="text-sm text-neutral-700">Check how Today and Performance look while loading, with no data yet, or when data fails to load.</p>
        <div className="flex flex-wrap gap-2">
          {['loading', 'empty', 'error'].map((st) => (
            <a key={st} href={`?state=${st}#/today`} className="rounded-cl border border-neutral-200 px-3 py-1.5 text-sm text-neutral-700 hover:border-primary hover:text-primary">Show {st} state</a>
          ))}
          <a href="?#/today" className="rounded-cl px-3 py-1.5 text-sm text-primary hover:underline">Back to normal</a>
        </div>
        <p className="text-sm text-neutral-700">Check a catalog import: a large store of 8,500 products from sign-up, or part of the import failing and the Feed Specialist retrying.</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => { reset(); location.search = '?catalog=large'; }}>Restart with 8,500 products</Button>
          <Button variant="secondary" onClick={() => { failImport(); go('today'); }}>Show a partial import failure</Button>
        </div>
        <p className="text-sm text-neutral-700">Start again from sign-up with the sample data.</p>
        <Button variant="secondary" onClick={() => setConfirm(true)}>Restart demo</Button>
      </Card>
      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Restart the demo?"
        description="Your approvals, agents and chats in this browser are cleared."
        footer={<><Button variant="secondary" onClick={() => setConfirm(false)}>Cancel</Button><Button variant="destructive" onClick={reset}>Restart</Button></>}
      >
        {null}
      </Modal>
    </Page>
  );
}

/** Before the owner leaves, show what the team does alone and what waits, from the live permissions. */
function AwayMode() {
  const { s, setAway } = useStore();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [until, setUntil] = useState('');
  const rows = s.team.flatMap((id) => employee(id).perms.map((p) => ({ who: employee(id).name, label: p.label, alone: !p.locked && s.perms[`${id}.${p.id}`] !== 'ask' })));
  const list = (items: typeof rows) => (
    <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-neutral-700">{items.map((r) => <li key={r.who + r.label}>{r.who}: {r.label.charAt(0).toLowerCase() + r.label.slice(1)}</li>)}</ul>
  );
  const turnOn = () => {
    setAway(until);
    setOpen(false);
    toast.show({ tone: 'success', message: `Away mode on until ${day(until)}` });
  };

  return (
    <Card surface="plain" className="flex flex-col items-start gap-3 bg-white p-5">
      <h2 className="text-base font-semibold text-neutral-900">Away mode</h2>
      {s.away ? (
        <>
          <p className="text-sm text-neutral-700">You’re away until {day(s.away)}. Lifty sends one line a day, only when something waits for you.</p>
          <Button variant="secondary" onClick={() => { setAway(null); go('chat/lifty'); }}>I’m back</Button>
        </>
      ) : (
        <>
          <p className="text-sm text-neutral-700">Going on holiday? See what your team does alone and what waits for you, before you go.</p>
          <Button variant="secondary" onClick={() => setOpen(true)}>Plan time away</Button>
        </>
      )}
      <Modal
        open={open}
        size="lg"
        onClose={() => setOpen(false)}
        title="Plan time away"
        description="Based on your permissions today. Change a permission and these lists change with it."
        footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button disabled={!until} onClick={turnOn}>Turn on Away mode</Button></>}
      >
        <div className="flex flex-col gap-5">
          <div className="max-w-xs"><Input label="Back on" type="date" value={until} onChange={(ev) => setUntil(ev.target.value)} /></div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <section className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold text-neutral-900">Your team does this alone</h3>
              {list(rows.filter((r) => r.alone))}
            </section>
            <section className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold text-neutral-900">This waits for you</h3>
              {list(rows.filter((r) => !r.alone))}
            </section>
          </div>
          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-neutral-900">What you’ll hear</h3>
            <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-neutral-700">
              <li>One line a day from Lifty, only when something waits for you.</li>
              <li>A message from the Order & Stock Specialist if a best seller is about to run out.</li>
              <li>A decision older than 7 days expires. The agent prepares it again with fresh numbers when you’re back.</li>
            </ul>
          </section>
        </div>
      </Modal>
    </Card>
  );
}
