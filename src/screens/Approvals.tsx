import { useState } from 'react';
import { Badge, Button, Card, EmptyState, SuccessIcon, Tabs } from '@channel-lift/ui';
import { employee, useStore } from '../store';
import { ApprovalDrawer, ApprovalRow, WaitingJobRow, Avatar, Page, PageHeader } from '../ui';

export function Approvals() {
  const { s, open, waiting } = useStore();
  const [tab, setTab] = useState('open');
  const [review, setReview] = useState<string | null>(null);
  const decided = s.approvals.filter((a) => a.decided);

  return (
    <Page>
      <PageHeader title="Approvals" sub="Your team does the work. These are the only things that wait for your yes." />
      <Tabs
        aria-label="Approvals"
        activeKey={tab}
        onChange={setTab}
        items={[
          { key: 'open', label: `Waiting for you (${open.length + waiting.length})` },
          { key: 'decided', label: `Decided (${decided.length})` },
        ]}
      />
      <div className="flex flex-col gap-3">
        {tab === 'open' &&
          (open.length + waiting.length ? (
            <Card surface="plain" className="divide-y divide-neutral-100 border-transparent">
              {waiting.map((r) => <WaitingJobRow key={r.id} run={r} />)}
              {open.map((a) => <ApprovalRow key={a.id} a={a} onOpen={() => setReview(a.id)} />)}
            </Card>
          ) : (
            <Card surface="plain">
              <EmptyState icon={<SuccessIcon className="h-10 w-10 text-success-600" />} title="Nothing waits for you" body="New decisions show up here and on Today." />
            </Card>
          ))}
        {tab === 'decided' &&
          (decided.length ? (
            decided.map((a) => (
              <Card key={a.id} surface="plain" className="flex items-center gap-3 p-4">
                <Avatar id={a.from} />
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-neutral-600">{employee(a.from).name}</p>
                  <p className="text-base font-medium text-neutral-900">{a.title}</p>
                </div>
                <Badge variant={a.decided === 'approved' ? 'success' : 'neutral'}>{a.decided === 'approved' ? 'Approved' : 'Dismissed'}</Badge>
                <Button variant="ghost" size="sm" onClick={() => setReview(a.id)}>View</Button>
              </Card>
            ))
          ) : (
            <Card surface="plain">
              <EmptyState title="No decisions yet" body="What you approve or decline is kept here." />
            </Card>
          ))}
      </div>
      <ApprovalDrawer id={review} onClose={() => setReview(null)} />
    </Page>
  );
}
