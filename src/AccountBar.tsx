import { AnchorHTMLAttributes, ReactNode } from 'react';
import { Add, ArrowDown2, Building, EntitySwitcher, Icon, NotificationBell, Setting2, SidebarCollapseIcon, Tooltip } from '@channel-lift/ui';
// Not exported from packages/ui: the app shell there uses them directly.
import { AccountMenu } from '../../channel-lift/packages/ui/src/components/AccountMenu';
import { OpenUpward } from '../../channel-lift/packages/ui/src/components/Popover';
import { STORE_ICON_SRC } from '../../channel-lift/packages/ui/src/components/StoreNode';
import { STORE } from './data';
import { DEMO, SOURCES, employee, useStore } from './store';

const RING = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';
const FOOT = `flex w-full items-center gap-2 rounded-xs px-3 text-left text-menu text-neutral-700 hover:text-primary ${RING}`;
const TOOL = `flex h-9 w-9 shrink-0 items-center justify-center rounded-cl text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 ${RING}`;
const Anchor = (props: AnchorHTMLAttributes<HTMLAnchorElement> & { children: ReactNode }) => <a {...props} />;

/** The open store, and the list to change it: the same switcher as in the product. */
export function StoreMenu({ slim }: { slim?: boolean }) {
  const { s, stores, connected, openStore } = useStore();
  const demo = s.storeId === DEMO;
  const line = connected ? SOURCES[s.source].detail : s.client ? 'Not connected yet' : 'Sample store';
  const show = (id: string) => { openStore(id); location.hash = '#/today'; };
  return (
    <EntitySwitcher
      nouns={{ singular: 'Store', plural: 'Stores' }}
      items={stores.map(({ id, name }) => ({ id, name }))}
      activeId={s.storeId}
      onChange={show}
      trigger={(props) => {
        const button = (
          <button type="button" {...props} aria-label={`Store: ${STORE.name}`} className={`flex items-center rounded-cl hover:bg-neutral-100 ${slim ? 'h-10 w-10 justify-center' : 'w-full gap-3 px-2 py-1.5 text-left'} ${RING}`}>
            <img src={STORE_ICON_SRC} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover" />
            {!slim && <>
              <span className="flex min-w-0 flex-1 flex-col"><span className="truncate text-sm font-semibold text-neutral-900">{STORE.name}</span><span className="truncate text-xs text-neutral-600">{line}</span></span>
              <Icon as={ArrowDown2} size={16} className="shrink-0 text-neutral-600" />
            </>}
          </button>
        );
        return slim ? <Tooltip content={STORE.name} placement="right" strategy="fixed">{button}</Tooltip> : button;
      }}
      footer={(close) => (
        <>
          <div role="group" aria-label="Demo">
            <p className="px-3 text-sm text-neutral-500">Demo</p>
            <button type="button" aria-current={demo || undefined} onClick={() => { close(); show(DEMO); }} className={`${FOOT} ${demo ? 'font-medium text-primary' : ''}`}>Demo store</button>
          </div>
          <div className="border-t border-divider" />
          <a href="#/add-store" onClick={close} className={FOOT}><Icon as={Add} size={16} />Add store</a>
          <a href="#/stores" onClick={close} className={FOOT}><Icon as={Building} size={16} />My stores</a>
        </>
      )}
    />
  );
}

/** What the bell tells: decisions that wait, then what the agents finished. Nothing before the store is connected. */
function useNotes() {
  const { s, open, setupOpen } = useStore();
  if (setupOpen) return [];
  return [
    ...open.map((a) => ({ id: a.id, title: `${employee(a.from).name} needs your yes: ${a.title}`, timestamp: 'Waiting for you', href: '#/approvals' })),
    ...s.activity.filter((e) => e.who !== 'you').slice(0, 5).map((e) => ({ id: e.id, title: `${employee(e.who)?.name ?? 'Your team'}: ${e.title}`, timestamp: e.at, href: '#/live' })),
  ].map((n) => ({ ...n, read: s.read.includes(n.id) }));
}

/** Settings, notifications, account and the width of the menu, in one row at the bottom (one column on the icon menu). */
export function AccountBar({ slim, settings, onSlim }: { slim?: boolean; /** The settings page is open. */ settings: boolean; /** Left out where the width can't change. */ onSlim?: () => void }) {
  const { s, logout, markRead } = useStore();
  const notes = useNotes();
  const side = slim ? 'right' : 'top';
  return (
    <OpenUpward.Provider value={true}>
      <div className={`flex items-center gap-1 ${slim ? 'flex-col' : ''}`}>
        <Tooltip content="Settings" placement={side} strategy="fixed"><a href="#/settings" aria-label="Settings" aria-current={settings ? 'page' : undefined} className={`${TOOL} ${settings ? 'bg-primary-50 !text-primary' : ''}`}><Icon as={Setting2} size={18} /></a></Tooltip>
        <NotificationBell status="ready" items={notes} unreadCount={notes.filter((n) => !n.read).length} onMarkAllRead={() => markRead(notes.map((n) => n.id))} onItemActivate={(n) => markRead([n.id])} onRetry={() => {}} />
        <AccountMenu
          user={{ label: s.owner, displayName: s.owner, email: s.email }}
          railClassName={slim ? 'hidden' : ''}
          accountSettingsHref="#/account"
          companySettingsHref={`#/company/${s.companies.some((c) => c.id === s.company) ? s.company : s.companies[0].id}`}
          createCompanyHref="#/add-company"
          myCompaniesHref="#/companies"
          onLogout={logout}
          linkComponent={Anchor}
        />
        {onSlim && <Tooltip content={slim ? 'Expand menu' : 'Collapse menu'} placement={side} strategy="fixed" className={slim ? '' : 'ml-auto'}><button type="button" onClick={onSlim} aria-label={slim ? 'Expand menu' : 'Collapse menu'} className={TOOL}><SidebarCollapseIcon className={slim ? 'rotate-180' : ''} /></button></Tooltip>}
      </div>
    </OpenUpward.Provider>
  );
}
