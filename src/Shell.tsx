import { ComponentType, ReactNode, useCallback, useEffect, useState } from 'react';
import { Building, Button, Chart, ChannelsIcon, CloseIcon, Flash, HambergerMenu, HomeIcon, Icon, InboxIcon, Logo, Message, OrdersIcon, ProductsIcon, Setting2, Shop, Tooltip, TrendUp } from '@channel-lift/ui';
import { AccountBar, StoreMenu } from './AccountBar';
import { Search, SearchButton } from './Search';
import { DEMO, useStore } from './store';
import { demoState } from './ui';
import { Glyph } from './glyphs';
import { TeamList } from './screens/Chat';
import { RestartDemo } from './RestartDemo';

type NavGlyph = Parameters<typeof Icon>[0]['as'];
interface Item { label: string; path: string; glyph?: NavGlyph; NavIcon?: ComponentType<{ className?: string }>; badge?: string; urgent?: boolean }

const PeopleIcon = ({ className }: { className?: string }) => <Glyph name="people" size={20} className={className} />;

/** Today says it itself, and these pages are about the account, not about sample data. */
const OWN = ['today', 'stores', 'companies', 'company', 'account', 'add-store', 'add-company'];

// Grouped menu with section labels. The packages/ui Sidebar has no section labels, so the
// prototype draws its own from the same tokens and icons.
export function Shell({ route, children }: { route: string; children: ReactNode }) {
  const { s, open: decisions, waiting, setupOpen, continueSetup, setSlim, stores, openStore } = useStore();
  const open = [...decisions, ...waiting];
  const [menu, setMenu] = useState(false);
  const [searching, setSearching] = useState(false);
  const find = useCallback(() => { setMenu(false); setSearching(true); }, []);
  useEffect(() => {
    setMenu(false);
  }, [route, s.storeId]);

  const sections: { title?: string; items: Item[] }[] = [
    {
      items: [
        { label: 'Today', path: 'today', NavIcon: HomeIcon },
        { label: 'Team chat', path: 'chat', glyph: Message },
        { label: 'Approvals', path: 'approvals', NavIcon: InboxIcon, badge: open.length && !setupOpen && demoState() !== 'empty' ? String(open.length) : undefined, urgent: true },
        { label: 'Growth ideas', path: 'growth', glyph: TrendUp },
        { label: 'Live operations', path: 'live', glyph: Flash },
        { label: 'Performance', path: 'performance', glyph: Chart },
      ],
    },
    { title: 'Store', items: [{ label: 'Products', path: 'products', NavIcon: ProductsIcon }, { label: 'Orders', path: 'orders', NavIcon: OrdersIcon }, { label: 'Sales channels', path: 'channels', NavIcon: ChannelsIcon }] },
    { title: 'Your team', items: [{ label: 'Agents', path: 'team', NavIcon: PeopleIcon }, { label: 'AI Marketplace', path: 'marketplace', glyph: Shop }] },
  ];
  // In Team chat the sidebar folds to icons on desktop, next to the list of chats; on a phone the menu opens as an overlay.
  const [page, room] = route.split('/');
  const inChat = page === 'chat';
  const active = (p: string) => route === p || route.startsWith(`${p}/`);

  const glyph = (it: Item) => (it.NavIcon ? <it.NavIcon className="h-5 w-5" /> : <Icon as={it.glyph!} size={20} />);

  const nav = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 pb-4 pt-5">
        <a href="#/today" aria-label="Channel Lift, go to Today"><Logo className="h-8" /></a>
        <button type="button" aria-label="Close menu" onClick={() => setMenu(false)} className="rounded-cl p-2 text-neutral-600 hover:bg-neutral-100 md:hidden"><CloseIcon /></button>
      </div>
      <div className="mb-3 flex flex-col gap-3 border-b border-divider px-3 pb-4"><StoreMenu /><SearchButton onOpen={find} /></div>
      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3">
        {sections.map((sec, i) => (
          <div key={i} className="flex flex-col gap-0.5 pb-3">
            {sec.title && <p className="px-3 pb-1 pt-3 text-xs font-semibold uppercase tracking-wider text-neutral-500">{sec.title}</p>}
            {sec.items.map((it) => {
              const on = active(it.path);
              return (
                <a
                  key={it.path}
                  href={`#/${it.path}`}
                  aria-current={on ? 'page' : undefined}
                  className={`flex h-10 items-center gap-3 rounded-cl px-3 text-sm ${on ? 'bg-primary-50 font-semibold text-primary' : 'text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900'}`}
                >
                  {glyph(it)}
                  <span className="flex-1">{it.label}</span>
                  {it.badge && (
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${it.urgent ? 'bg-danger-100 text-danger-600' : 'bg-success-100 text-success-800'}`}>{it.badge}</span>
                  )}
                </a>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="flex flex-col gap-2 border-t border-divider p-3">
        <RestartDemo className="w-full" />
        <AccountBar settings={active('settings')} onSlim={menu ? undefined : () => setSlim(true)} />
      </div>
    </div>
  );

  const railLink = (it: Item) => {
    const on = active(it.path);
    return (
      <Tooltip key={it.path} content={it.label} placement="right" strategy="fixed">
        <a
          href={`#/${it.path}`}
          aria-label={it.badge ? `${it.label}, ${it.badge}` : it.label}
          aria-current={on ? 'page' : undefined}
          className={`relative flex h-10 w-10 items-center justify-center rounded-cl ${on ? 'bg-primary-50 text-primary' : 'text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900'}`}
        >
          {glyph(it)}
          {it.badge && <span aria-hidden="true" className={`absolute -right-0.5 -top-0.5 min-w-[1rem] rounded-full px-1 text-center text-[10px] font-semibold leading-4 ${it.urgent ? 'bg-danger-100 text-danger-600' : 'bg-success-100 text-success-800'}`}>{it.badge}</span>}
        </a>
      </Tooltip>
    );
  };
  // Icons only, for Team chat on desktop and when the owner folds the menu: same items and order as the full sidebar.
  const rail = (
    <div className="flex h-full flex-col items-center gap-1 py-4">
      <div className="w-10"><StoreMenu slim /></div>
      <div className="mb-1 border-b border-divider pb-2"><SearchButton slim onOpen={find} /></div>
      <nav aria-label="Main" className="flex flex-1 flex-col items-center gap-1 overflow-y-auto">
        {sections.map((sec, i) => (
          <div key={i} className={`flex flex-col items-center gap-1 ${i ? 'border-t border-neutral-200 pt-2' : ''} pb-2`}>
            {sec.items.map(railLink)}
          </div>
        ))}
      </nav>
      <div className="flex flex-col items-center gap-1 border-t border-neutral-200 pt-2">
        <RestartDemo iconOnly />
        <AccountBar slim settings={active('settings')} onSlim={inChat ? undefined : () => setSlim(false)} />
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 flex overflow-hidden bg-surface-page">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-cl focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary">Skip to content</a>
      {inChat ? (
        <>
          <aside className="hidden w-16 shrink-0 border-r border-neutral-200 bg-white md:block">{rail}</aside>
          <aside className={`${room ? 'hidden' : 'flex'} w-full shrink-0 flex-col border-r border-neutral-200 bg-surface-page md:flex md:w-[304px]`}>
            <TeamList room={room} onMenu={() => setMenu(true)} />
          </aside>
        </>
      ) : (
        <aside className={`hidden shrink-0 border-r border-neutral-200 bg-white md:block ${s.slim ? 'w-16' : 'w-64'}`}>{s.slim ? rail : nav}</aside>
      )}
      <Search open={searching} onOpen={find} onClose={() => setSearching(false)} pages={[...sections.flatMap((x) => x.items), { label: 'Settings', path: 'settings', glyph: Setting2 }, { label: 'My stores', path: 'stores', glyph: Building }].map((it) => ({ label: it.label, path: it.path, icon: glyph(it) }))} />
      {menu && (
        <div className="fixed inset-0 z-40 md:hidden">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-neutral-900/40" onClick={() => setMenu(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-white shadow-overlay">{nav}</aside>
        </div>
      )}
      <div className={`${inChat && !room ? 'hidden md:flex' : 'flex'} min-w-0 flex-1 flex-col`}>
        {!inChat && (
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-neutral-200 bg-white px-4 md:hidden">
          <button type="button" aria-label="Open menu" onClick={() => setMenu(true)} className="rounded-cl p-2 text-neutral-700 hover:bg-neutral-100"><Icon as={HambergerMenu} size={20} /></button>
          <Logo className="h-7" />
        </header>
        )}
        {s.storeId === DEMO && (
          <div className="flex shrink-0 items-center gap-3 border-b border-primary-200 bg-primary-50 px-4 py-2 md:px-6">
            <p className="min-w-0 flex-1 text-sm text-neutral-800">This is a demo store with sample data. Your own store isn’t touched.</p>
            <Button variant="secondary" size="sm" onClick={() => openStore(stores[0].id)}>Back to {stores[0].name}</Button>
          </div>
        )}
        {setupOpen && !OWN.includes(page) && (
          <div className="flex shrink-0 items-center gap-3 border-b border-primary-200 bg-primary-50 px-4 py-2 md:px-6">
            <p className="min-w-0 flex-1 text-sm text-neutral-800">You’re looking at sample data.</p>
            <Button variant="secondary" size="sm" onClick={continueSetup}>Continue setup</Button>
          </div>
        )}
        {/* In chat only the message list scrolls, so the composer stays at the bottom. */}
        <main id="main-content" tabIndex={-1} className={`flex min-h-0 min-w-0 flex-1 flex-col focus:outline-none ${inChat ? 'overflow-hidden' : 'overflow-y-auto'}`}>{children}</main>
      </div>
    </div>
  );
}
