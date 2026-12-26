import { useState } from 'react';
import { AuthForm, Input, Logo, SourceIcon } from '@channel-lift/ui';
import { useStore } from '../store';
import { Avatar } from '../ui';

const CHANNELS = [
  { name: 'Google Shopping', logo: './channel-logos/google.svg' },
  { name: 'Instagram & Facebook', logo: './meta-logo.png' },
  { name: 'Amazon', logo: './amazon-logo.svg' },
  { name: 'eBay', logo: '' },
];

/** Navy brand panel beside the form: where products go, and who takes them there. */
function BrandPanel() {
  return (
    <aside className="relative hidden flex-col justify-between overflow-hidden bg-neutral-900 p-12 text-white md:flex md:w-[44%]">
      <div className="flex flex-col gap-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-success-400">Channel Lift</p>
        <h2 className="text-h2 font-bold leading-tight">Your products, live on every channel</h2>
        <p className="max-w-md text-base text-white/70">Connect your store once. Your AI team gets your products approved on Google Shopping and more, keeps them selling, and asks you only to approve.</p>
      </div>

      <div className="relative mx-auto my-10 grid w-full max-w-md grid-cols-2 gap-3">
        {CHANNELS.map((c) => (
          <div key={c.name} className="flex items-center gap-3 rounded-cl bg-white px-4 py-3 text-sm font-medium text-neutral-900 shadow-card">
            {c.logo ? <img src={c.logo} alt="" className="h-5 w-5 object-contain" /> : <span className="flex h-5 w-5 items-center justify-center rounded bg-neutral-100 text-xs font-bold">e</span>}
            {c.name}
          </div>
        ))}
        <div className="col-span-2 flex items-center justify-center gap-2 rounded-cl border border-dashed border-white/30 py-3 text-sm text-white/80">
          <span aria-hidden="true" className="flex"><SourceIcon kind="shopify" small /></span> Your store feeds them all
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-white/15 pt-6">
        <div className="flex -space-x-2">
          {['lifty', 'gia', 'theo', 'penny'].map((id) => (
            <span key={id} className="rounded-full ring-2 ring-neutral-900"><Avatar id={id} size={36} /></span>
          ))}
        </div>
        <p className="text-sm text-white/70">Lifty, Gia, Theo and Penny are included in every plan.</p>
      </div>
    </aside>
  );
}

export function Signup() {
  const { s, start, finish, toLogin, toSignup } = useStore();
  const login = s.stage === 'login';
  const [name, setName] = useState('');
  // No name typed: take it from the email, so sam.jones@shop.com becomes Sam Jones.
  const fromEmail = (email: string) => email.split('@')[0].split(/[._-]+/).filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') || 'there';
  return (
    <div className="flex min-h-screen bg-surface-page">
      <BrandPanel />
      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="flex w-full max-w-sm flex-col gap-8">
          <Logo className="h-8 self-start" />
          <div className="flex flex-col gap-2">
            <h1 className="text-h3 font-bold text-neutral-900">{login ? 'Log in to Channel Lift' : 'Sell on more channels'}</h1>
            <p className="text-sm text-neutral-600">
              {login ? 'See how your products are doing on each channel and approve what your team prepared.' : 'Create your account and connect your store. Setup takes about two minutes.'}
            </p>
          </div>
          <div className="flex flex-col gap-4">
            {!login && <Input label="Your name" name="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />}
            <AuthForm
              mode={login ? 'login' : 'signup'}
              onSubmit={
                login
                  ? () => {
                      location.hash = '#/home';
                      finish();
                    }
                  : (email: string) => start(name.trim() || fromEmail(email))
              }
            />
          </div>
          <p className="text-sm text-neutral-600">
            {login ? 'New to Channel Lift? ' : 'Already have an account? '}
            <button type="button" onClick={login ? toSignup : toLogin} className="font-medium text-primary hover:underline">
              {login ? 'Create an account' : 'Log in'}
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}
