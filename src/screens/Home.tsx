import { useState } from 'react';
import { Banner, Button, Card, ChatComposer, SelectChevronIcon, EmptyState, ProgressBar, Skeleton, SkeletonGroup, SuccessIcon } from '@channel-lift/ui';
import { STORE, Task } from '../data';
import { count, day, employee, useStore, visibleIdeas } from '../store';
import { ApprovalDrawer, ApprovalRow, Avatar, Metrics, Page, SampleNote, SectionTitle, TextLink, demoState, go } from '../ui';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function Home() {
  const { s, open, send, importing, setAway } = useStore();
  const idea = visibleIdeas(s)[0];
  const [review, setReview] = useState<string | null>(null);
  const state = demoState();
  const empty = state === 'empty';
  const decisions = empty ? [] : open;
  const tasks = empty ? [] : s.tasks;
  const done = tasks.filter((t) => t.status === 'done').length;

  // Natural counts from state; a clause with zero is left out.
  const sub = [
    done > 0 && `Your team completed ${plural(done, 'task', 'tasks')}.`,
    decisions.length > 0 && `${plural(decisions.length, 'decision needs', 'decisions need')} your attention.`,
  ].filter(Boolean).join(' ') || (empty ? 'Your team is reading your catalog. The first results show up here.' : 'Your team is watching your catalog and feeds.');

  const ask = (text: string) => {
    send('lifty', text);
    go('chat/lifty');
  };

  if (state === 'loading') return <HomeLoading />;

  return (
    <Page>
      <header className="-mb-2 flex flex-col gap-1">
        <h1 className="text-h4 font-bold text-neutral-900">Good morning, {STORE.owner}</h1>
        <p className="text-base text-neutral-600">{sub}</p>
      </header>

      {s.away && (
        <Banner tone="info" variant="subtle" action={<Button size="sm" variant="secondary" onClick={() => { setAway(null); go('chat/lifty'); }}>I’m back</Button>}>
          You’re away until {day(s.away)}. Your team works within your permissions, and decisions wait for you.
        </Banner>
      )}

      {state === 'error' && (
        <Banner tone="error" variant="subtle" action={<Button size="sm" variant="secondary" onClick={() => location.reload()}>Try again</Button>}>
          We couldn’t load your store data. Your team is still working; numbers will be back shortly.
        </Banner>
      )}

      {importing && !empty && <ImportRow />}

      <LiftyBriefing empty={empty} onAsk={ask} onReview={setReview} />

      <section className="flex flex-col gap-3">
        <SectionTitle title="Needs your attention" action={decisions.length > 3 && <TextLink onClick={() => go('approvals')}>View all {decisions.length}</TextLink>} />
        {decisions.length ? (
          <Card surface="plain" className="divide-y divide-neutral-100 border-transparent">
            {decisions.slice(0, 3).map((a) => <ApprovalRow key={a.id} a={a} onOpen={() => setReview(a.id)} />)}
          </Card>
        ) : (
          <Card surface="plain" className="border-transparent">
            <EmptyState icon={<SuccessIcon className="h-10 w-10 text-success-600" />} title="You’re all caught up" body="Your team brings you the next decision when there is one." />
          </Card>
        )}
      </section>

      {idea && !empty && (
        <a href="#/growth" className="-mt-4 flex items-center gap-3 rounded-cl px-1 py-1 text-sm text-neutral-700 hover:text-primary">
          <Avatar id={idea.from} size={24} />
          <span className="min-w-0 flex-1"><span className="font-medium text-neutral-900">{employee(idea.from).name} has an idea:</span> {idea.title.charAt(0).toLowerCase()}{idea.title.slice(1)}</span>
          <span className="shrink-0 font-medium text-primary">Growth ideas</span>
        </a>
      )}

      <section className="flex flex-col gap-3">
        <SectionTitle title="Business performance" action={<span className="flex items-center gap-3"><SampleNote /><TextLink onClick={() => go('performance')}>Open performance</TextLink></span>} />
        <Metrics state={state} />
        {!empty && state !== 'error' && (
          <Banner tone="warning" variant="subtle" action={<Button size="sm" variant="secondary" onClick={() => { send('theo', 'Which best sellers are low on stock?'); go('chat/theo'); }}>Ask Theo</Button>}>
            3 best sellers are out of stock. About €1,260 in sales is at risk this week (estimate).
          </Banner>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle title="Recent team activity" action={<TextLink onClick={() => go('live')}>See all activity</TextLink>} />
        <TeamActivity tasks={tasks} />
      </section>

      <ApprovalDrawer id={review} onClose={() => setReview(null)} />
    </Page>
  );
}

/** Quiet progress of a running catalog import; it leaves Home when the import finishes. */
function ImportRow() {
  const { s } = useStore();
  const c = s.catalog;
  return (
    <div className="-mb-4 flex flex-col gap-2" aria-live="polite">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Avatar id="gia" size={24} />
        <p className="min-w-0 flex-1 text-sm tabular-nums text-neutral-700">Importing your catalog · {count(c.read)} of {count(c.total)}</p>
        <ProgressBar value={(c.read / c.total) * 100} aria-label="Catalog import" className="w-full sm:w-48" />
      </div>
      {c.failed > 0 && <p className="pl-9 text-sm text-neutral-600">Some products couldn’t be read. Gia will retry.</p>}
    </div>
  );
}

/** Result first: the latest feed validation, then team updates folded away until asked for. */
function LiftyBriefing({ empty, onAsk, onReview }: { empty: boolean; onAsk: (text: string) => void; onReview: (id: string) => void }) {
  const { s, open, feed, importing } = useStore();
  const status = (id: string) => s.tasks.find((t) => t.id === id)?.status;
  const colourOpen = open.some((a) => a.id === 'a3');
  // Each row is derived from state, so it changes in place as work moves on.
  const updates = [
    { who: 'gia', did: 'Created the feed', now: feed.barcodes > 0 ? 'Adding barcodes' : 'Barcodes added' },
    {
      who: 'theo',
      did: 'Prepared 4 colour suggestions',
      now: colourOpen ? 'Ready for review' : status('t6') === 'done' ? 'Colour applied' : status('t6') === 'working' ? 'Applying colour' : 'Reviewed',
    },
    { who: 'penny', did: status('t1') === 'done' ? 'Investigated backpack sales' : 'Investigating backpack sales', now: status('t1') === 'done' ? 'Suggests a new price' : 'Working' },
  ];
  const suggestions = [
    { label: 'Show my feed', run: () => go('products') },
    colourOpen && { label: 'Review colour suggestions', run: () => onReview('a3') },
  ].filter((x): x is { label: string; run: () => void } => Boolean(x));

  return (
    <section aria-label="Lifty’s briefing" className="flex flex-col gap-4">
      <div className="flex items-start gap-3">
        <Avatar id="lifty" size={32} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          {empty ? (
            <>
              <p className="text-base font-medium text-neutral-900">Creating your first feed.</p>
              <p className="text-sm text-neutral-600">Counts of eligible and blocked products show here when the check is done.</p>
            </>
          ) : (
            <>
              <p className="text-base font-medium text-neutral-900">Your feed has been created.</p>
              <p className="text-sm text-neutral-600">
                {count(feed.eligible)} eligible products{importing ? ' so far' : ''}{feed.blocked > 0 ? ` · ${feed.blocked} need attention` : ' · none need attention'}
              </p>
              <details className="group mt-2">
                <summary className="flex w-fit cursor-pointer list-none items-center gap-2 text-sm text-neutral-700 marker:hidden hover:text-primary">
                  <span className="flex -space-x-1">
                    {updates.map((u) => <span key={u.who} className="rounded-full ring-2 ring-white"><Avatar id={u.who} size={20} /></span>)}
                  </span>
                  View team updates
                  <SelectChevronIcon className="transition-transform group-open:rotate-180" />
                </summary>
                <ul className="mt-2 divide-y divide-neutral-100">
                  {updates.map((u) => (
                    <li key={u.who} className="flex flex-wrap items-center gap-x-2 gap-y-1 py-2 text-sm">
                      <Avatar id={u.who} size={20} />
                      <span className="font-medium text-neutral-900">{employee(u.who).name}</span>
                      <span className="text-neutral-700">{u.did}</span>
                      <span className="ml-auto text-xs text-neutral-600">{u.now}</span>
                    </li>
                  ))}
                </ul>
              </details>
            </>
          )}
        </div>
      </div>
      {/* rows=1 grows with its text; the child min-height makes the empty field about 64px. */}
      <ChatComposer rows={1} className="*:min-h-16 *:items-center" label="Ask Lifty" placeholder="Ask Lifty about your catalog, feeds or sales…" onSend={onAsk} />
      {!empty && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Suggestions">
          {suggestions.map((q) => (
            <button key={q.label} type="button" onClick={q.run} className="rounded-cl border border-neutral-200 bg-white px-3 py-1.5 text-sm text-neutral-700 hover:border-primary hover:text-primary">
              {q.label}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

/** Running tasks first, then finished work newest first. Each entry opens to its result. */
export function TeamActivity({ tasks }: { tasks: Task[] }) {
  const items = [...tasks.filter((t) => t.status === 'working'), ...tasks.filter((t) => t.status === 'done')].slice(0, 6);
  if (!items.length) {
    return (
      <Card surface="plain" className="border-transparent">
        <EmptyState title="No activity yet" body="Finished work and running tasks show up here." />
      </Card>
    );
  }
  return (
    <Card surface="plain" className="divide-y divide-neutral-100 border-transparent">
      {items.map((t) => {
        const e = employee(t.who);
        return (
          <details key={t.id} className="group px-4 py-3 sm:px-5">
            <summary className="flex cursor-pointer list-none items-center gap-3 marker:hidden">
              <Avatar id={t.who} size={28} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-sm font-medium text-neutral-900">{t.title}</span>
                <span className="text-xs text-neutral-600">{e.name} · {e.role}</span>
              </span>
              <span className="shrink-0 text-xs text-neutral-600">{t.status === 'working' ? 'Running' : t.time}</span>
            </summary>
            <div className="mt-2 flex flex-col items-start gap-1 pl-10">
              <p className="text-sm text-neutral-700">
                {t.status === 'working' ? 'Running. The result shows here when it’s done.' : t.result ?? 'Finished without needing you.'}
              </p>
              {t.link && <TextLink onClick={() => go(t.link!.path)}>{t.link.label}</TextLink>}
            </div>
          </details>
        );
      })}
    </Card>
  );
}

function HomeLoading() {
  return (
    <Page>
      <SkeletonGroup label="Loading Home" className="flex flex-col gap-8">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-5 w-80 max-w-full" />
        </div>
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-56 w-full" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      </SkeletonGroup>
    </Page>
  );
}
