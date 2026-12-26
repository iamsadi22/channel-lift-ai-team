import { Banner, Button, Card } from '@channel-lift/ui';
import { Metrics, Page, PageHeader, SampleNote, demoState, eur, go } from '../ui';

// Sample split of the last 7 days; revenue matches the figures on Today.
const CHANNELS = [
  { name: 'Online store', revenue: 5320, orders: 41 },
  { name: 'Google Shopping (free listings)', revenue: 3620, orders: 27 },
];

export function Performance() {
  const state = demoState();
  return (
    <Page>
      <PageHeader title="Performance" sub={<>Last 7 days (18–24 Dec) compared with the 7 days before. Tracked by the Profit Analyst. <SampleNote /></>} />
      <Metrics state={state} />
      {state !== 'empty' && state !== 'loading' && state !== 'error' && (
        <>
          <Banner tone="warning" variant="subtle" action={<Button size="sm" variant="secondary" onClick={() => go('products')}>Add cost prices</Button>}>
            4 products have no cost price, so profit is an estimate.
          </Banner>
          <section className="flex flex-col gap-3">
            <h2 className="text-base font-semibold text-neutral-900">Revenue by channel</h2>
            <Card surface="plain" className="divide-y divide-neutral-100 border-transparent">
              {CHANNELS.map((c) => (
                <div key={c.name} className="flex items-center gap-3 px-5 py-4">
                  <p className="min-w-0 flex-1 text-sm text-neutral-900">{c.name}</p>
                  <p className="text-sm text-neutral-600">{c.orders} orders</p>
                  <p className="w-20 text-right text-sm font-medium tabular-nums text-neutral-900">{eur(c.revenue)}</p>
                </div>
              ))}
            </Card>
          </section>
        </>
      )}
    </Page>
  );
}
