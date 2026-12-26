import { Fragment } from 'react';
import { useStore, useRoute } from './store';
import { Shell } from './Shell';
import { Signup } from './screens/Signup';
import { Onboarding } from './screens/Onboarding';
import { Today } from './screens/Today';
import { Approvals } from './screens/Approvals';
import { Chat } from './screens/Chat';
import { Team, Profile } from './screens/Team';
import { Live } from './screens/Live';
import { Marketplace } from './screens/Marketplace';
import { CreateProvider } from './Create';
import { Channels, Orders, Products } from './screens/Store';
import { Settings } from './screens/Settings';
import { Performance } from './screens/Performance';
import { Growth } from './screens/Growth';
import { AccountSettings, AddCompany, AddStore, Companies, CompanySettings, Stores } from './screens/Account';

export function App() {
  const { s } = useStore();
  const route = useRoute();
  if (s.stage === 'signup' || s.stage === 'login') return <Signup />;
  if (s.stage === 'onboarding') return <Onboarding />;

  const [page, arg] = route.split('/');
  const screen = (() => {
    switch (page) {
      case 'approvals': return <Approvals />;
      case 'growth': return <Growth />;
      case 'chat': return <Chat room={arg ?? 'lifty'} />;
      case 'performance': return <Performance />;
      case 'marketplace': return arg ? <Profile id={arg} /> : <Marketplace />;
      case 'team': return arg ? <Profile id={arg} /> : <Team />;
      case 'live': return <Live />;
      case 'products': return <Products pick={arg} />;
      case 'orders': return <Orders pick={arg} />;
      case 'stores': return <Stores />;
      case 'add-store': return <AddStore key={arg} company={arg} />;
      case 'companies': return <Companies />;
      case 'add-company': return <AddCompany />;
      case 'company': return <CompanySettings id={arg} />;
      case 'account': return <AccountSettings />;
      case 'channels': return <Channels />;
      case 'settings': return <Settings />;
      default: return <Today />;
    }
  })();

  return <CreateProvider><Shell route={route}><Fragment key={s.storeId}>{screen}</Fragment></Shell></CreateProvider>;
}
