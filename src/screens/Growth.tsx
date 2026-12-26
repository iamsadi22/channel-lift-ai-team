import { Badge, Button, Card, EmptyState, useToast } from '@channel-lift/ui';
import { Idea } from '../data';
import { employee, useStore, visibleIdeas } from '../store';
import { Avatar, Page, PageHeader, SampleNote, TextLink, demoState, go } from '../ui';

/** Longer-term proposals with no urgency. Changes ready to make now live in Approvals. */
export function Growth() {
  const { s } = useStore();
  const ideas = demoState() === 'empty' ? [] : visibleIdeas(s);
  return (
    <Page>
      <PageHeader
        title="Growth ideas"
        sub={<>Longer-term ideas from your team. Nothing here needs a decision; changes ready to make now are in <TextLink onClick={() => go('approvals')}>Approvals</TextLink>.</>}
        actions={<SampleNote />}
      />
      {ideas.length ? (
        <Card surface="plain" className="divide-y divide-neutral-100 border-transparent">
          {ideas.map((i) => <IdeaRow key={i.id} idea={i} />)}
        </Card>
      ) : (
        <Card surface="plain" className="border-transparent">
          <EmptyState title="No ideas right now" body="Lifty adds them as your store grows." />
        </Card>
      )}
    </Page>
  );
}

function IdeaRow({ idea: i }: { idea: Idea }) {
  const { explore, hideIdea } = useStore();
  const toast = useToast();
  const e = employee(i.from);
  return (
    <article className="flex flex-col gap-3 px-4 py-4 sm:px-5">
      <div className="flex items-start gap-3">
        <Avatar id={i.from} size={36} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="text-xs text-neutral-600">{e.name} · {e.role}</p>
          <h2 className="text-base font-medium text-neutral-900">{i.title}</h2>
          <dl className="mt-1 flex flex-col gap-2 text-sm">
            <div>
              <dt className="text-xs text-neutral-600">Why <span className="text-neutral-500">· sample data</span></dt>
              <dd className="text-neutral-800">{i.why}</dd>
            </div>
            <div>
              <dt className="text-xs text-neutral-600">What it takes</dt>
              <dd className="text-neutral-800">{i.takes}</dd>
            </div>
            {i.estimate && (
              <div className="flex flex-wrap items-center gap-2">
                <dt className="sr-only">Estimate</dt>
                <dd className="flex flex-wrap items-center gap-2 text-neutral-800"><Badge variant="neutral">Estimated</Badge>{i.estimate.replace(/^Estimated /, '').replace(/^./, (x) => x.toUpperCase())}</dd>
              </div>
            )}
          </dl>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 pl-12">
        <Button size="sm" variant="secondary" onClick={() => { explore(i); go('chat/lifty'); }}>Explore</Button>
        <Button size="sm" variant="ghost" onClick={() => { hideIdea(i.id, 30); toast.show({ tone: 'success', message: 'Hidden for 30 days' }); }}>Not now</Button>
        <Button size="sm" variant="ghost" onClick={() => { hideIdea(i.id); toast.show({ tone: 'success', message: 'Idea dismissed' }); }}>Dismiss</Button>
        {i.next && <span className="ml-auto"><TextLink onClick={() => go(i.next!.path)}>{i.next.label}</TextLink></span>}
      </div>
    </article>
  );
}
