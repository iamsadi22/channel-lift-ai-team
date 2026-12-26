import { ComponentType, ReactNode, useEffect, useState } from 'react';
import { Chart, ChannelsIcon, CloseIcon, Flash, HambergerMenu, HomeIcon, Icon, InboxIcon, Logo, Logout, Message, OrdersIcon, ProductsIcon, Setting2, Shop, Tooltip, TrendUp, User } from '@channel-lift/ui';
import { STORE } from './data';
import { SOURCES, useStore } from './store';
import { Avatar, SourceMark, demoState } from './ui';
import { TeamList } from './screens/Chat';
import { RestartDemo } from './RestartDemo';

type Glyph = Parameters<typeof Icon>[0]['as'];
interface Item { label: string; path: string; glyph?: Glyph; NavIcon?: ComponentType<{ className?: string }>; badge?: string; urgent?: boolean }

// Grouped menu with section labels. The packages/ui Sidebar has no section labels, so the
// prototype draws its own from the same tokens and icons.
export function Shell({ route, children }: { route: string; children: ReactNode }) {
  const { s, open, logout } = useStore();
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    setMenu(false);
  }, [route]);

  const sections: { title?: string; items: Item[] }[] = [
    {
      items: [
        { label: 'Home', path: 'home', NavIcon: HomeIcon },
        { label: 'Approvals', path: 'approvals', NavIcon: InboxIcon, badge: open.length && demoState() !== 'empty' ? String(open.length) : undefined, urgent: true },
        { label: 'Growth ideas', path: 'growth', glyph: TrendUp },
        { label: 'Team chat', path: 'chat', glyph: Message },
        { label: 'Activity', path: 'live', glyph: Flash },
        { label: 'Performance', path: 'performance', glyph: Chart },
      ],
    },
    { title: 'Store', items: [{ label: 'Products', path: 'products', NavIcon: ProductsIcon }, { label: 'Orders', path: 'orders', NavIcon: OrdersIcon }, { label: 'Sales channels', path: 'channels', NavIcon: ChannelsIcon }] },
    { title: 'Your team', items: [{ label: 'AI team', path: 'team', glyph: User }, { label: 'AI Marketplace', path: 'marketplace', glyph: Shop }] },
  ];
  // In Team chat the sidebar folds to icons on desktop, next to the teammate list; on a phone the menu opens as an overlay.
  const [page, room] = route.split('/');
  const inChat = page === 'chat';
  const active = (p: string) => route === p || route.startsWith(`${p}/`);

  const glyph = (it: Item) => (it.NavIcon ? <it.NavIcon className="h-5 w-5" /> : <Icon as={it.glyph!} size={20} />);

  const nav = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 pb-4 pt-5">
        <a href="#/home" aria-label="Channel Lift, home"><Logo className="h-8" /></a>
        <button type="button" aria-label="Close menu" onClick={() => setMenu(false)} className="rounded-cl p-2 text-neutral-600 hover:bg-neutral-100 md:hidden"><CloseIcon /></button>
      </div>
      <div className="mx-3 mb-3 flex items-center gap-3 rounded-cl border border-neutral-200 px-3 py-2">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-cl bg-neutral-50"><SourceMark /></span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-neutral-900">{STORE.name}</p>
          <p className="truncate text-xs text-neutral-600">{SOURCES[s.source].detail}</p>
        </div>
      </div>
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
      <div className="flex flex-col gap-1 border-t border-neutral-200 p-3">
        <RestartDemo className="mb-1 w-full" />
        <a href="#/settings" aria-current={active('settings') ? 'page' : undefined} className={`flex h-10 items-center gap-3 rounded-cl px-3 text-sm ${active('settings') ? 'bg-primary-50 font-semibold text-primary' : 'text-neutral-700 hover:bg-neutral-100'}`}>
          <Icon as={Setting2} size={20} /> Settings
        </a>
        <div className="flex items-center gap-3 px-3 py-2">
          <Avatar id="you" size={32} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-neutral-900">{s.owner}</p>
            <p className="truncate text-xs text-neutral-600">Owner</p>
          </div>
          <button type="button" onClick={logout} aria-label="Log out" title="Log out" className="rounded-cl p-2 text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900">
            <Icon as={Logout} size={18} />
          </button>
        </div>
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
  // Icons only, for Team chat on desktop: same items and order as the full sidebar.
  const rail = (
    <div className="flex h-full flex-col items-center gap-1 py-4">
      <Tooltip content={`${STORE.name}, home`} placement="right" strategy="fixed">
        <a href="#/home" aria-label={`${STORE.name}, home`} className="mb-2 flex h-10 w-10 items-center justify-center rounded-cl border border-neutral-200 hover:bg-neutral-50"><span aria-hidden="true" className="flex"><SourceMark /></span></a>
      </Tooltip>
      <nav aria-label="Main" className="flex flex-1 flex-col items-center gap-1 overflow-y-auto">
        {sections.map((sec, i) => (
          <div key={i} className={`flex flex-col items-center gap-1 ${i ? 'border-t border-neutral-200 pt-2' : ''} pb-2`}>
            {sec.items.map(railLink)}
          </div>
        ))}
      </nav>
      <div className="flex flex-col items-center gap-1 border-t border-neutral-200 pt-2">
        <RestartDemo iconOnly />
        {railLink({ label: 'Settings', path: 'settings', glyph: Setting2 })}
        <Tooltip content="Log out" placement="right" strategy="fixed">
          <button type="button" onClick={logout} aria-label="Log out" className="flex h-10 w-10 items-center justify-center rounded-cl text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"><Icon as={Logout} size={18} /></button>
        </Tooltip>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 flex overflow-hidden bg-surface-page">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-cl focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary">Skip to content</a>
      {inChat ? (
        <>
          <aside className="hidden w-16 shrink-0 border-r border-neutral-200 bg-white md:block">{rail}</aside>
          <aside className={`${room ? 'hidden' : 'flex'} w-full shrink-0 flex-col border-r border-neutral-200 bg-white md:flex md:w-72`}>
            <TeamList room={room} onMenu={() => setMenu(true)} />
          </aside>
        </>
      ) : (
        <aside className="hidden w-64 shrink-0 border-r border-neutral-200 bg-white md:block">{nav}</aside>
      )}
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
        {/* In chat only the message list scrolls, so the composer stays at the bottom. */}
        <main id="main-content" tabIndex={-1} className={`flex min-h-0 min-w-0 flex-1 flex-col focus:outline-none ${inChat ? 'overflow-hidden' : 'overflow-y-auto'}`}>{children}</main>
      </div>
    </div>
  );
}
