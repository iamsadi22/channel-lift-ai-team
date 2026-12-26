import { FormEvent, ReactNode, useState } from 'react';
import { Button, Input, Logo, Modal, PasswordInput, useToast } from '@channel-lift/ui';
import { useStore } from '../store';
import { ProductTour } from './ProductTour';

const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const PROVIDERS: { name: string; icon: ReactNode }[] = [
  { name: 'Google', icon: <img src="./channel-logos/google.svg" alt="" className="h-5 w-5 object-contain" /> },
  {
    name: 'Apple',
    icon: (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
        <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
      </svg>
    ),
  },
  { name: 'Passkey', icon: <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" {...stroke}><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 15v2" /></svg> },
  { name: 'SSO', icon: <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" {...stroke}><path d="M8 9V7a4 4 0 0 1 8 0v2M8 15v2a4 4 0 0 0 8 0v-2M12 9v6" /></svg> },
];

/** Navy panel beside the form: the website's promise, a link to how it works, and a short tour that plays in place. */
function BrandPanel() {
  return (
    <aside className="hidden min-w-0 flex-col gap-6 overflow-hidden bg-neutral-900 pl-8 pt-8 text-white lg:gap-10 lg:pl-12 lg:pt-16 md:flex md:w-[53%]">
      <div className="flex flex-col items-start gap-3 pr-8 lg:gap-4 lg:pr-12">
        <p className="text-sm font-medium uppercase tracking-widest text-success-400">More profit. Fewer blind spots.</p>
        <h2 className="text-h3 font-medium lg:text-h2 leading-tight">Grow sales and profit. <span className="block">Let AI handle the work.</span></h2>
        <p className="max-w-xl text-base text-white/80">Reach more buyers across sales channels, see which products and channels make money, and let AI handle listing updates and channel fixes.</p>
        <a href="https://channel-lift.coderex.workers.dev/how-it-works" target="_blank" rel="noopener noreferrer" className="mt-2 flex items-center gap-2 border-b border-white pb-2 text-base font-medium hover:border-success-400 hover:text-success-400">
          See how it works<span className="sr-only"> (opens in a new tab)</span>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" {...stroke} strokeWidth={2}><path d="M6 18L18 6M8 6h10v10" /></svg>
        </a>
      </div>
      <ProductTour />
    </aside>
  );
}

/** Rendered outside the log-in form: the Modal stays in place in the DOM, and forms can't nest. */
function ResetPassword({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast();
  const send = (ev: FormEvent) => {
    ev.preventDefault();
    onClose();
    toast.show({ tone: 'success', message: 'If this email has an account, a reset link is on its way' });
  };
  return (
      <Modal
        open={open}
        onClose={onClose}
        title="Reset your password"
        description="Enter your email and we’ll send you a link to choose a new password."
        footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" form="reset-form">Send link</Button></>}
      >
        <form id="reset-form" onSubmit={send}><Input label="Email" name="reset-email" type="email" autoComplete="email" size="lg" required /></form>
      </Modal>
  );
}

export function Signup() {
  const { s, start, finish, toLogin, toSignup } = useStore();
  const login = s.stage === 'login';
  const [forgot, setForgot] = useState(false);
  // Sign-up asks for no name, so take one from the email: sam.jones@shop.com becomes Sam Jones. Shared inboxes such as info@ give no name.
  const nameFrom = (email: string) => {
    const box = email.split('@')[0];
    if (/^(info|hello|hi|contact|support|sales|admin|shop|store|team|office|mail)$/i.test(box)) return 'there';
    return box.split(/[._+\d-]+/).filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') || 'there';
  };
  const enter = (owner: string, email?: string) => {
    if (!login) return start(owner, email);
    location.hash = '#/today';
    finish(email);
  };
  const submit = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const email = String(new FormData(ev.currentTarget).get('email'));
    enter(nameFrom(email), email);
  };
  return (
    <div className="flex min-h-screen bg-white md:h-screen">
      <main className="flex min-w-0 flex-1 overflow-y-auto px-6 py-8">
        {/* Keyed, so typed values don't carry over between sign-up and log-in. */}
        <div key={s.stage} className="m-auto flex w-full max-w-xs flex-col gap-6">
          <Logo className="h-9 self-center" />
          <div className="flex flex-col gap-1 text-center">
            <h1 className="text-h4 font-semibold text-neutral-900">{login ? 'Welcome back' : 'Create your account'}</h1>
            {!login && <p className="text-sm text-neutral-600">Connect your store and sell on more channels.</p>}
          </div>
          <form onSubmit={submit} className="flex flex-col gap-4">
            <Input label="Email" name="email" type="email" autoComplete="email" size="lg" required />
            <PasswordInput label="Password" name="password" autoComplete={login ? 'current-password' : 'new-password'} size="lg" required />
            {login && <button type="button" onClick={() => setForgot(true)} className="self-start text-sm font-medium text-primary hover:underline">Forgot your password?</button>}
            <Button type="submit" size="lg" className="mt-1 w-full">{login ? 'Log in' : 'Create account'}</Button>
          </form>
          <p className="text-center text-sm text-neutral-600">or continue with</p>
          <div className="grid grid-cols-2 gap-3">
            {PROVIDERS.map((p) => (
              <button
                key={p.name}
                type="button"
                aria-label={`Continue with ${p.name}`}
                onClick={() => enter(s.owner)}
                className="flex flex-col items-start gap-1.5 rounded-panel border border-neutral-300 bg-white px-4 py-3 text-sm font-semibold text-neutral-900 hover:border-primary hover:bg-primary-50/40"
              >
                {p.icon}
                {p.name}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 text-sm text-neutral-600">
            {login ? 'Don’t have an account?' : 'Already have an account?'}
            <Button variant="secondary" size="sm" onClick={login ? toSignup : toLogin}>{login ? 'Let’s get started' : 'Log in'}</Button>
          </div>
        </div>
      </main>
      <BrandPanel />
      <ResetPassword open={forgot} onClose={() => setForgot(false)} />
    </div>
  );
}
