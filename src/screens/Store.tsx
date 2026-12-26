import { Badge, Button, Card, StatusChip, Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '@channel-lift/ui';
import { ORDERS, PRODUCTS } from '../data';
import { SOURCES, count, employee, useStore } from '../store';
import { Avatar, Page, PageHeader, SourceMark, eur, go } from '../ui';

const TONE: Record<string, 'success' | 'warning' | 'danger' | 'neutral'> = { Eligible: 'success', 'Low stock': 'warning', 'Blocked: missing colour': 'warning', 'Out of stock in feed': 'neutral' };

/** Scrolls to the row that search opened. */
const reveal = (el: HTMLElement | null) => el?.closest('tr')?.scrollIntoView({ block: 'center' });

export function Products({ pick }: { pick?: string }) {
  const { s } = useStore();
  return (
    <Page>
      <PageHeader title="Products" sub={`12 of ${count(s.catalog.total)} sample products.`+ ' The Catalog Specialist keeps them complete; the Feed Specialist keeps each one eligible in your feed.'} />
      <Table scrollRegionLabel="Products">
        <TableHead>
          <TableRow>
            <TableHeaderCell dense>Product</TableHeaderCell>
            <TableHeaderCell dense>Price</TableHeaderCell>
            <TableHeaderCell dense>Stock</TableHeaderCell>
            <TableHeaderCell dense>Status</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {PRODUCTS.map((p) => {
            const price = s.prices[p.title] ?? p.price;
            return (
              <TableRow key={p.sku} selected={p.sku === pick}>
                <TableCell>
                  <p ref={p.sku === pick ? reveal : undefined} className="text-sm font-medium text-neutral-900">{p.title}</p>
                  <p className="text-xs text-neutral-600">{p.sku}</p>
                </TableCell>
                <TableCell className="tabular-nums">
                  {eur(price)}
                  {price !== p.price && <span className="ml-2 text-xs text-neutral-600 line-through">{eur(p.price)}</span>}
                </TableCell>
                <TableCell className="tabular-nums">{p.stock}</TableCell>
                <TableCell><StatusChip tone={TONE[p.status]} size="sm">{p.status}</StatusChip></TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Page>
  );
}

export function Orders({ pick }: { pick?: string }) {
  return (
    <Page>
      <PageHeader title="Orders" sub="Latest sample orders. The Order & Stock Specialist matches every order with your stock." />
      <Table scrollRegionLabel="Orders">
        <TableHead>
          <TableRow>
            {['Order', 'Customer', 'Items', 'Total', 'From', 'When'].map((h) => <TableHeaderCell key={h} dense>{h}</TableHeaderCell>)}
          </TableRow>
        </TableHead>
        <TableBody>
          {ORDERS.map((o) => (
            <TableRow key={o.id} selected={o.id === `#${pick}`}>
              <TableCell className="font-medium"><span ref={o.id === `#${pick}` ? reveal : undefined}>{o.id}</span></TableCell>
              <TableCell>{o.customer}</TableCell>
              <TableCell className="tabular-nums">{o.items}</TableCell>
              <TableCell className="tabular-nums">{eur(o.total)}</TableCell>
              <TableCell>{o.channel}</TableCell>
              <TableCell className="text-neutral-600">{o.when}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Page>
  );
}

const CHANNELS = [
  { name: '', logo: '', source: true, owner: 'catalog', line: '', status: 'Connected' },
  { name: 'Google Shopping', logo: './google-logo.png', owner: 'feed', line: '', status: '', approval: 'a1' },
  { name: 'Instagram & Facebook', logo: './meta-logo.png', owner: 'instagram', line: 'Sell in Instagram and Facebook shops from the same clean data.', status: 'Not started' },
  { name: 'eBay', logo: '', owner: 'ebay', line: 'A second marketplace, with stock kept in sync.', status: 'Not started' },
];

export function Channels() {
  const { s, feed, connectGoogle, importing } = useStore();
  return (
    <Page>
      <PageHeader title="Channels" sub="Where you sell. Each channel has an agent who looks after it." />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {CHANNELS.map((c) => {
          const staffed = s.team.includes(c.owner);
          const live = c.approval ? s.approvals.find((a) => a.id === c.approval)?.decided === 'approved' : false;
          const google = c.approval === 'a1';
          const did = (job: string, scene: string) => s.runs.some((r) => r.job === job && r.steps.some((x) => x.scene === scene));
          const status = did('ebay', 'list') && c.owner === 'ebay' ? 'Selling' : did('meta', 'sent') && c.owner === 'instagram' ? 'Sent for Meta review' : google ? (live ? 'Sent for Google review' : s.google ? 'Connected' : 'Feed created') : staffed && c.status === 'Not started' ? 'Being set up' : c.status;
          const line = google
            ? s.google
              ? `Google is connected. ${count(feed.eligible)} eligible products wait for your yes to publish.`
              : `Feed created: ${count(feed.eligible)} eligible, ${feed.blocked} blocked. Connecting Google is optional; nothing is sent without your yes.`
            : c.source
              ? importing ? `Your source: importing, ${count(s.catalog.read)} of ${count(s.catalog.total)} products read so far.` : `Your source: ${count(s.catalog.total)} products, ${s.source === 'file' ? 'read from your file' : 'synced every hour'}.`
              : c.line;
          return (
            <Card key={c.owner} surface="plain" className="flex flex-col gap-4 bg-white p-5">
              <div className="flex items-center gap-3">
                {c.source ? <span className="flex h-8 w-8 items-center justify-center"><SourceMark /></span> : c.logo ? <img src={c.logo} alt="" className="h-8 w-8 object-contain" /> : <span className="flex h-8 w-8 items-center justify-center rounded-cl bg-neutral-100 text-sm font-bold text-neutral-700">e</span>}
                <p className="flex-1 text-base font-semibold text-neutral-900">{c.source ? (s.source === 'file' ? 'Product file' : `${SOURCES[s.source].name} store`) : c.name}</p>
                <Badge variant={status === 'Not started' ? 'neutral' : status === 'Feed created' || status === 'Connected' ? 'info' : 'success'}>{status}</Badge>
              </div>
              <p className="text-sm text-neutral-700">{line}</p>
              <div className="mt-auto flex items-center justify-between gap-2">
                {staffed ? (
                  <button type="button" onClick={() => go(`team/${c.owner}`)} className="flex items-center gap-2 text-sm text-neutral-700 hover:text-neutral-900">
                    <Avatar id={c.owner} size={24} /> Run by {employee(c.owner).name}
                  </button>
                ) : (
                  <span className="text-sm text-neutral-600">{employee(c.owner).name} can run this for €{employee(c.owner).price}/month</span>
                )}
                {!staffed && <Button size="sm" onClick={() => go(`marketplace/${c.owner}`)}>See {employee(c.owner).name}</Button>}
                {google && !s.google && <Button size="sm" variant="secondary" onClick={connectGoogle}>Connect Google</Button>}
                {google && s.google && !live && <Button size="sm" variant="secondary" onClick={() => go(s.runs.some((r) => r.job === 'google' && !r.over) ? 'chat/team' : 'approvals')}>Review</Button>}
              </div>
            </Card>
          );
        })}
      </div>
    </Page>
  );
}
