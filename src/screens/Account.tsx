import { FormEvent, ReactNode, useState } from 'react';
import { Button, Card, CompanyCard, Dropdown, EmptyState, Input, Modal, SearchField, StoreCard, useToast } from '@channel-lift/ui';
import { CHANNELS, progressOfJobs } from '../boards';
import { Company, useStore } from '../store';
import { Page, PageHeader, go } from '../ui';

const byName = <T extends { name: string }>(list: T[], query: string) => list.filter((x) => x.name.toLowerCase().includes(query.trim().toLowerCase()));

export function Stores() {
  const { s, stores, openStore, deleteStore } = useStore();
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [gone, setGone] = useState<string | null>(null);
  const shown = byName(stores, query);
  const leaving = stores.find((x) => x.id === gone);
  const enter = (id: string, path = 'today') => { openStore(id); go(path); };
  return (
    <Page>
      <PageHeader title="My stores" sub="Every store has its own team, chats and decisions." actions={<Button onClick={() => go('add-store')}>Add store</Button>} />
      {stores.length > 1 && <SearchField aria-label="Search stores" placeholder="Search stores" value={query} onChange={(ev) => setQuery(ev.target.value)} className="max-w-sm" />}
      {shown.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((x) => {
            const at = progressOfJobs(x.runs).channels;
            const live = CHANNELS.filter((c) => (at[c.id] && at[c.id]!.link !== 'none') || (c.id === 'google' && x.google));
            return (
              <StoreCard
                key={x.id} name={x.name} productCount={x.products} sources={x.connected ? [x.source] : []}
                feeds={live.map((c) => ({ key: c.id, label: c.name, count: 1, icon: c.logo ? <img src={c.logo} alt="" className="h-4 w-4 object-contain" /> : <span className="text-xs font-semibold">{c.name}</span> }))}
                onDelete={stores.length > 1 ? () => setGone(x.id) : undefined}
                actions={x.id === s.storeId ? <Button variant="secondary" size="sm" onClick={() => go('today')}>Go to Today</Button> : <Button size="sm" onClick={() => enter(x.id)}>Open store</Button>}
              />
            );
          })}
        </div>
      ) : <Card surface="plain" className="border-transparent"><EmptyState title="No stores found" body="Try another name." /></Card>}
      <Modal open={!!leaving} onClose={() => setGone(null)} title={`Delete ${leaving?.name}?`} description="Its team, chats and results are removed from this demo. This can’t be undone." footer={<><Button variant="secondary" onClick={() => setGone(null)}>Cancel</Button><Button variant="destructive" onClick={() => { deleteStore(gone!); setGone(null); toast.show({ tone: 'success', message: `${leaving?.name} deleted` }); }}>Delete store</Button></>}>{null}</Modal>
    </Page>
  );
}

/** One short form in the middle of the page, as in the product. */
function Narrow({ title, sub, onSubmit, children, action }: { title: string; sub: string; onSubmit: (form: FormData) => void; children: ReactNode; action: string }) {
  return (
    <Page>
      <Card surface="plain" className="mx-auto mt-4 w-full max-w-md border-transparent bg-white p-0 shadow-card">
        <header className="border-b border-divider px-6 py-5 text-center"><h1 className="text-h5 font-semibold text-neutral-900">{title}</h1><p className="mt-1 text-sm text-neutral-600">{sub}</p></header>
        <form className="flex flex-col gap-5 p-6" onSubmit={(ev: FormEvent<HTMLFormElement>) => { ev.preventDefault(); onSubmit(new FormData(ev.currentTarget)); }}>{children}<Button type="submit" size="lg" className="w-full">{action}</Button></form>
      </Card>
    </Page>
  );
}

export function AddStore({ company }: { company?: string }) {
  const { s, stores, addStore } = useStore();
  const [to, setTo] = useState(company ?? (s.companies.some((c) => c.id === s.company) ? s.company : s.companies[0].id));
  const [error, setError] = useState('');
  return (
    <Narrow title="Add store" sub="Lifty and the team set it up with you next." action="Continue" onSubmit={(form) => {
      const name = String(form.get('store')).trim();
      if (!name) return setError('Enter a store name.');
      if (stores.some((x) => x.name.toLowerCase() === name.toLowerCase())) return setError('You already have a store with this name.');
      addStore(name, to);
      go('today');
    }}>
      <Input label="Store name" name="store" placeholder="Easy Store" size="lg" maxLength={60} required error={error || undefined} onChange={() => setError('')} />
      {s.companies.length > 1 && <Dropdown label="Company" value={to} onChange={setTo} options={s.companies.map((c) => ({ value: c.id, label: c.name }))} />}
    </Narrow>
  );
}

export function Companies() {
  const { s, stores } = useStore();
  const [query, setQuery] = useState('');
  return (
    <Page>
      <PageHeader title="My companies" sub="A company holds one or more stores." actions={<Button onClick={() => go('add-company')}>Create company</Button>} />
      {s.companies.length > 1 && <SearchField aria-label="Search companies" placeholder="Search companies" value={query} onChange={(ev) => setQuery(ev.target.value)} className="max-w-sm" />}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {byName(s.companies, query).map((c) => {
          const mine = stores.filter((x) => x.company === c.id);
          return <CompanyCard key={c.id} name={c.name} stores={mine} storeCount={mine.length} actions={<><Button size="sm" variant="secondary" onClick={() => go(`add-store/${c.id}`)}>Add store</Button><Button size="sm" variant="secondary" onClick={() => go(`company/${c.id}`)}>Edit company</Button></>} />;
        })}
      </div>
      {!byName(s.companies, query).length && <Card surface="plain" className="border-transparent"><EmptyState title="No companies found" body="Try another name." /></Card>}
    </Page>
  );
}

export function AddCompany() {
  const { s, addCompany } = useStore();
  const [error, setError] = useState('');
  return (
    <Narrow title="Create new company" sub="Then add its first store." action="Continue" onSubmit={(form) => {
      const name = String(form.get('company')).trim();
      if (!name) return setError('Enter a company name.');
      if (s.companies.some((c) => c.name.toLowerCase() === name.toLowerCase())) return setError('You already have a company with this name.');
      go(`add-store/${addCompany(name)}`);
    }}>
      <Input label="Company name" name="company" size="lg" maxLength={60} required error={error || undefined} onChange={() => setError('')} />
    </Narrow>
  );
}

/** A settings card with its own Save, which wakes up after a change. */
function FormCard({ title, onSave, children }: { title: string; onSave: (form: FormData) => void; children: ReactNode }) {
  const toast = useToast();
  const [changed, setChanged] = useState(false);
  return (
    <Card surface="plain" className="max-w-3xl border-transparent bg-white p-0">
      <h2 className="border-b border-divider px-5 py-4 text-base font-semibold text-neutral-900">{title}</h2>
      <form className="grid gap-5 p-5 sm:grid-cols-2" onChange={() => setChanged(true)} onSubmit={(ev: FormEvent<HTMLFormElement>) => { ev.preventDefault(); onSave(new FormData(ev.currentTarget)); setChanged(false); toast.show({ tone: 'success', message: 'Changes saved' }); }}>
        {children}
        <div className="flex justify-end sm:col-span-2"><Button type="submit" disabled={!changed}>Save changes</Button></div>
      </form>
    </Card>
  );
}

const ADDRESS: [keyof Company, string, string][] = [['address1', 'Address line 1', 'sm:col-span-2'], ['address2', 'Address line 2', 'sm:col-span-2'], ['postal', 'Postal code', ''], ['city', 'City', ''], ['country', 'Country', '']];

export function CompanySettings({ id }: { id?: string }) {
  const { s, stores, saveCompany } = useStore();
  const c = s.companies.find((x) => x.id === id) ?? s.companies[0];
  const mine = stores.filter((x) => x.company === c.id);
  return (
    <Page>
      <PageHeader title="Company settings" sub={`${c.name} · ${mine.length} ${mine.length === 1 ? 'store' : 'stores'}`} />
      <FormCard key={c.id} title="General" onSave={(form) => { const text = (k: string) => String(form.get(k) ?? '').trim(); saveCompany({ id: c.id, name: text('name') || c.name, address1: text('address1'), address2: text('address2'), postal: text('postal'), city: text('city'), country: text('country') }); }}>
        <div className="sm:col-span-2"><Input label="Company name" name="name" defaultValue={c.name} maxLength={60} required /></div>
        {ADDRESS.map(([key, label, span]) => <div key={key} className={span}><Input label={label} name={key} defaultValue={c[key]} maxLength={120} /></div>)}
      </FormCard>
    </Page>
  );
}

export function AccountSettings() {
  const { s, setOwner } = useStore();
  const [first, ...rest] = s.owner.split(' ');
  return (
    <Page>
      <PageHeader title="Account settings" />
      <FormCard title="Name" onSave={(form) => setOwner(`${String(form.get('first')).trim()} ${String(form.get('last')).trim()}`.trim() || s.owner)}>
        <Input label="First name" name="first" defaultValue={first} maxLength={40} required />
        <Input label="Last name" name="last" defaultValue={rest.join(' ')} maxLength={40} />
      </FormCard>
      <Card surface="plain" className="max-w-3xl border-transparent bg-white p-0">
        <h2 className="border-b border-divider px-5 py-4 text-base font-semibold text-neutral-900">Email</h2>
        <p className="p-5 text-sm text-neutral-700">{s.email ? <><span className="block text-base font-medium text-neutral-900">{s.email}</span>Contact support to change your email.</> : 'You signed in without typing an email, so this demo has none to show.'}</p>
      </Card>
    </Page>
  );
}
