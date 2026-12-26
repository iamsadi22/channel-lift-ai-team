import { useStore, useRoute } from './store';
import { Shell } from './Shell';
import { Signup } from './screens/Signup';
import { Onboarding } from './screens/Onboarding';
import { Home } from './screens/Home';
import { Approvals } from './screens/Approvals';
import { Chat } from './screens/Chat';
import { Team, Profile } from './screens/Team';
import { Live } from './screens/Live';
import { Marketplace } from './screens/Marketplace';
import { Channels, Orders, Products } from './screens/Store';
import { Settings } from './screens/Settings';
import { Performance } from './screens/Performance';
import { Growth } from './screens/Growth';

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
      case 'team': return arg ? <Profile id={arg} /> : <Team />;
      case 'live': return <Live />;
      case 'marketplace': return <Marketplace focus={arg} />;
      case 'products': return <Products />;
      case 'orders': return <Orders />;
      case 'channels': return <Channels />;
      case 'settings': return <Settings />;
      default: return <Home />;
    }
  })();

  return <Shell route={route}>{screen}</Shell>;
}
