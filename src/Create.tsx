import { FormEvent, ReactNode, createContext, useContext, useEffect, useRef, useState } from 'react';
import { ArrowRight2, Button, Icon, Input, Modal, ShieldTick, Spinner, SuccessIcon, Switch, Textarea } from '@channel-lift/ui';
import { AUTOMATIONS, CATEGORIES, GROUP_IDEAS, TEMPLATES, Template, Tint, templateFor } from './agents';
import { AskOrAlone, LIST, Row } from './AgentDetails';
import { Avatar, Face, GroupAvatar, TINTS } from './Avatar';
import { Glyph } from './glyphs';
import { employee, useStore } from './store';
import { go } from './ui';

type Tab = 'agents' | 'groups' | 'autos';
type Open = (tab: Tab, template?: string) => void;
const Ctx = createContext<Open>(() => {});
/** Opens the Create dialog from any screen. */
export const useCreate = () => useContext(Ctx);

const CARD = 'flex w-full items-start gap-3.5 rounded-panel border border-neutral-200 bg-white p-4 text-left';
export const CARD_BUTTON = `${CARD} hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary`;
export const GALLERY = 'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3';
export function Pills<T extends string>({ label, items, value, onChange }: { label: string; items: readonly (readonly [T, string, ReactNode?])[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {items.map(([k, text, icon]) => <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)} className={`flex min-h-9 items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${value === k ? 'bg-primary-50 text-primary' : 'text-neutral-600 hover:bg-neutral-100'}`}>{icon}{text}</button>)}
    </div>
  );
}
export const CATEGORY_PILLS = CATEGORIES.map((c) => [c, c] as const);
export function TemplateCard({ t, onClick, on }: { t: Template; onClick: () => void; on?: boolean }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={`${CARD_BUTTON} ${on ? 'border-primary ring-1 ring-primary' : ''}`}>
      <Face face={t.id} tint={TINTS[t.tint]} size={44} />
      <span className="min-w-0 flex-1 text-sm"><span className="block text-neutral-600">{t.category}</span><span className="block font-semibold text-neutral-900">{t.name}</span><span className="block text-neutral-600">{t.job}</span></span>
    </button>
  );
}
const PLAIN_SKILLS: [string, string][] = [['Follow your description', 'Works from what you wrote'], ['Read your store', 'Products, channels and changes'], ['Ask when unsure', 'It never guesses']];
const BUILD = ['Understand the job', 'Choose the skills it needs', 'Link it to your store'];

/** Describe an agent, or start from an example; check it; done. */
function NewAgent({ template, onDone }: { template?: string; onDone: (room: string) => void }) {
  const { createAgent } = useStore();
  const [picked, setPicked] = useState(template ?? '');
  const [text, setText] = useState(TEMPLATES.find((t) => t.id === template)?.job ?? '');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [step, setStep] = useState<'describe' | 'build' | 'review'>('describe');
  const [at, setAt] = useState(0);
  const [name, setName] = useState('');
  const [tint, setTint] = useState<Tint>('primary');
  const [alone, setAlone] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const from = TEMPLATES.find((t) => t.id === picked) ?? templateFor(text);
  const face = from?.id ?? 'plain';

  useEffect(() => { if (step === 'describe') field.current?.focus(); }, [step]);
  useEffect(() => {
    if (step !== 'build') return;
    const id = setTimeout(() => (at < BUILD.length ? setAt(at + 1) : setStep('review')), at < BUILD.length ? 650 : 350);
    return () => clearTimeout(id);
  }, [step, at]);
  const build = (ev: FormEvent) => {
    ev.preventDefault();
    if (!text.trim()) return field.current?.focus();
    setName(from?.name ?? 'My agent');
    setTint(from?.tint ?? 'primary');
    setAt(0);
    setStep('build');
  };
  const create = (ev: FormEvent) => {
    ev.preventDefault();
    const n = name.trim() || 'My agent';
    onDone(createAgent(n, text.trim(), alone, { face, tint, skills: from?.skills ?? PLAIN_SKILLS, apps: from?.apps ?? ['store'], asks: from?.asks ?? ['What can you do?', 'What did you change?'], from: from?.id }, from?.category ?? 'Made by you'));
  };

  if (step === 'build') {
    return (
      <div className="mx-auto mt-10 flex max-w-md flex-col items-center gap-4 text-center" role="status">
        <Face face={face} tint={TINTS[tint]} size={96} />
        <h3 className="text-lg font-semibold text-neutral-900">Setting up {name}</h3>
        <ul className="flex flex-col gap-3 text-left text-base">{BUILD.map((b, i) => <li key={b} className={`flex items-center gap-3 ${i === at ? 'font-medium text-neutral-900' : 'text-neutral-600'}`}>{i < at ? <SuccessIcon className="h-[18px] w-[18px] text-success-800" /> : i === at ? <Spinner size={18} /> : <span className="h-[18px] w-[18px] rounded-full border-2 border-neutral-300" />}{b}</li>)}</ul>
      </div>
    );
  }
  if (step === 'review') {
    return (
      <form onSubmit={create} className="mx-auto grid max-w-4xl items-start gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-4 rounded-panel border border-neutral-200 bg-white p-5">
          <h3 className="text-lg font-semibold text-neutral-900">Check your agent</h3>
          <div className="flex flex-wrap items-center gap-4">
            <Face face={face} tint={TINTS[tint]} size={64} />
            <div role="group" aria-label="Colour" className="flex gap-2">{(Object.keys(TINTS) as Tint[]).map((t, i) => <button key={t} type="button" aria-label={`Colour ${i + 1}`} aria-pressed={tint === t} onClick={() => setTint(t)} className={`rounded-full border-2 p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${tint === t ? 'border-primary' : 'border-transparent'}`}><span className={`block h-7 w-7 rounded-full border ${TINTS[t]}`} /></button>)}</div>
          </div>
          <Input label="Name" maxLength={40} value={name} onChange={(ev) => setName(ev.target.value)} autoFocus />
          <Textarea label="What it does" rows={3} maxLength={300} value={text} onChange={(ev) => setText(ev.target.value)} />
          <AskOrAlone label="Small changes to your products" alone={alone} onChange={setAlone} />
        </div>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 rounded-panel border border-neutral-200 bg-white p-5">
            <h3 className="text-sm font-semibold text-neutral-900">Skills</h3>
            <div className={LIST}>{(from?.skills ?? PLAIN_SKILLS).map(([t, d]) => <Row key={t} top icon={<Glyph name="wand" />} title={t} sub={d} />)}</div>
            <p className="flex items-start gap-2 rounded-cl bg-surface-page px-3 py-2.5 text-sm text-neutral-700"><Icon as={ShieldTick} size={18} className="shrink-0 text-primary" />Prices, spending and first sends are always your decision.</p>
          </div>
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setStep('describe')}>Back</Button><Button type="submit" disabled={!text.trim()}>Create agent</Button></div>
        </div>
      </form>
    );
  }
  const shown = TEMPLATES.filter((t) => (category === 'All' || t.category === category) && `${t.name} ${t.job}`.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={build} className="mx-auto mb-1 flex w-full max-w-3xl flex-col gap-2 rounded-panel border border-neutral-200 bg-white p-3 focus-within:border-primary">
        <textarea ref={field} rows={2} aria-label="Describe the agent you need" placeholder="Describe the agent you need. For example: translate my products into German" value={text} onChange={(ev) => { setText(ev.target.value); setPicked(''); }} className="w-full resize-none bg-transparent px-1.5 py-1 text-base text-neutral-900 placeholder:text-neutral-600 focus:outline-none" />
        <Button type="submit" className="self-end" trailingIcon={<Icon as={ArrowRight2} size={14} />}>Create</Button>
      </form>
      <div className="flex flex-wrap items-center gap-3">
        <input type="search" aria-label="Search agents" placeholder="Search agents" value={query} onChange={(ev) => setQuery(ev.target.value)} className={SEARCH} />
        <Pills label="Kind of agent" items={CATEGORY_PILLS} value={category} onChange={setCategory} />
      </div>
      {shown.length ? <div className={GALLERY}>{shown.map((t) => <TemplateCard key={t.id} t={t} on={picked === t.id} onClick={() => { setPicked(t.id); setText(t.job); field.current?.focus(); }} />)}</div> : <p className="py-6 text-center text-sm text-neutral-600">No agents match. Describe the one you need in the box above.</p>}
    </div>
  );
}
export const SEARCH = 'h-9 w-full rounded-full border border-neutral-200 bg-white px-4 text-sm text-neutral-900 placeholder:text-neutral-600 hover:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:w-56';

function NewGroup({ onDone }: { onDone: (room: string) => void }) {
  const { s, createGroup } = useStore();
  const [goal, setGoal] = useState('');
  const [name, setName] = useState('');
  const [members, setMembers] = useState(['lifty']);
  const create = (ev: FormEvent) => {
    ev.preventDefault();
    const n = name || goal.trim().split(/\s+/).slice(0, 4).join(' ').replace(/[.,;:]$/, '') || 'New group';
    const title = n.charAt(0).toUpperCase() + n.slice(1);
    onDone(createGroup(title, goal.trim(), members));
  };
  return (
    <div className="flex flex-col gap-5">
      <form onSubmit={create} className="mx-auto flex w-full max-w-3xl flex-col gap-3 rounded-panel border border-neutral-200 bg-white p-3 focus-within:border-primary">
        <textarea rows={2} autoFocus aria-label="What should this group work on?" placeholder="What should this group work on? For example: get my spring collection live" value={goal} onChange={(ev) => { setGoal(ev.target.value); setName(''); }} className="w-full resize-none bg-transparent px-1.5 py-1 text-base text-neutral-900 placeholder:text-neutral-600 focus:outline-none" />
        <div role="group" aria-label="Agents in this group" className="flex flex-wrap gap-2">
          {s.team.map((id) => { const on = members.includes(id); return <button key={id} type="button" aria-pressed={on} onClick={() => setMembers(on ? members.filter((m) => m !== id) : [...members, id])} className={`flex items-center gap-2 rounded-full border py-1 pl-1 pr-3.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${on ? 'border-primary bg-primary-50 text-primary' : 'border-neutral-200 bg-white text-neutral-700 hover:border-primary'}`}><Avatar id={id} size={26} />{employee(id).name}</button>; })}
        </div>
        <Button type="submit" className="self-end" disabled={!members.length}>Create group</Button>
      </form>
      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-neutral-900">Start from an example</h3>
        <div className={GALLERY}>{GROUP_IDEAS.map((g) => <button key={g.name} type="button" className={`${CARD_BUTTON} ${name === g.name ? 'border-primary ring-1 ring-primary' : ''}`} onClick={() => { setGoal(g.goal); setName(g.name); setMembers(g.members); }}><GroupAvatar members={g.members} size={44} /><span className="min-w-0 flex-1 text-sm"><span className="block font-semibold text-neutral-900">{g.name}</span><span className="block text-neutral-600">{g.goal}</span></span></button>)}</div>
      </div>
    </div>
  );
}

function Automations() {
  const { s, setAuto } = useStore();
  return (
    <div className="flex flex-col gap-4">
      <p className="text-base text-neutral-700">Work your agents do by themselves, on a schedule or when something happens. They only report what matters.</p>
      <div className={GALLERY}>
        {AUTOMATIONS.map((a) => (
          <div key={a.id} className={CARD}>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-cl bg-primary-50 text-primary"><Glyph name={a.glyph} size={20} /></span>
            <div className="min-w-0 flex-1 text-sm"><p className="font-semibold text-neutral-900">{a.title}</p><p className="text-neutral-600">{a.text}</p><p className="mt-1.5 text-neutral-600">{a.when} · {employee(a.who).name}</p></div>
            <Switch hideLabel label={a.title} checked={s.autos[a.id] ?? a.on} onChange={(on) => setAuto(a.id, on)} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function CreateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ tab: Tab; template?: string } | null>(null);
  const close = () => setState(null);
  // The new chat opens and says it was created, so no toast is needed.
  const done = (room: string) => {
    close();
    go(`chat/${room}`);
  };
  return (
    <Ctx.Provider value={(tab, template) => setState({ tab, template })}>
      {children}
      {state && (
        <Modal open onClose={close} size="wide" aria-label="Create" closePlacement="inside" className="h-full max-h-[760px] max-w-[1092px] overflow-hidden rounded-panel bg-white shadow-overlay [&>div:first-child]:flex [&>div:first-child]:flex-col [&>div:first-child]:overflow-hidden [&>div:first-child]:bg-white [&>div:first-child]:p-0">
          <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-neutral-200 px-5 py-3 pr-14">
            <h2 className="text-lg font-semibold text-neutral-900 sm:w-24">Create</h2>
            <div className="sm:mx-auto"><Pills label="What to create" items={[['agents', 'Agents', <Glyph key="a" name="wand" size={16} />], ['groups', 'Groups', <Glyph key="g" name="pair" size={16} />], ['autos', 'Automations', <Glyph key="t" name="task" size={16} />]]} value={state.tab} onChange={(tab) => setState({ tab })} /></div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto bg-surface-page p-5 sm:p-6">
            {state.tab === 'agents' ? <NewAgent key={state.template} template={state.template} onDone={done} /> : state.tab === 'groups' ? <NewGroup onDone={done} /> : <Automations />}
          </div>
        </Modal>
      )}
    </Ctx.Provider>
  );
}
