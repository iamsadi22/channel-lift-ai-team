import { KeyboardEvent, ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { SendArrowIcon } from '@channel-lift/ui';

/** The message box of the chats. `before` and `after` sit beside the text; `insert` lets a menu add an @name. */
export function Ask({ label, placeholder = label, onSend, before, after, tall, className = '' }: { label: string; placeholder?: string; onSend: (text: string) => void; before?: (insert: (text: string) => void) => ReactNode; after?: ReactNode; tall?: boolean; className?: string }) {
  const [text, setText] = useState('');
  const field = useRef<HTMLTextAreaElement>(null);
  // The box grows with its text, up to six lines.
  useLayoutEffect(() => {
    const el = field.current!;
    el.style.height = 'auto';
    el.style.height = `${Math.min(152, Math.max(tall ? 56 : 32, el.scrollHeight))}px`;
  }, [text, tall]);
  const send = () => {
    if (!text.trim()) return;
    onSend(text.trim());
    setText('');
  };
  const key = (ev: KeyboardEvent) => {
    if (ev.key !== 'Enter' || ev.shiftKey || ev.nativeEvent.isComposing) return;
    ev.preventDefault();
    send();
  };
  return (
    <form onSubmit={(ev) => { ev.preventDefault(); send(); }} className={`flex items-end gap-1.5 bg-white p-2 ${className}`}>
      {before?.((add) => { setText((t) => `${add}${t}`); field.current?.focus(); })}
      <textarea ref={field} rows={1} aria-label={label} placeholder={placeholder} value={text} onChange={(ev) => setText(ev.target.value)} onKeyDown={key} className="my-0.5 min-w-0 flex-1 resize-none self-center bg-transparent px-2 py-1 text-base text-neutral-900 placeholder:text-neutral-600 focus:outline-none" />
      {after}
      <button type="submit" aria-label="Send message" aria-disabled={!text.trim()} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-cl bg-primary text-primary-contrast hover:bg-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"><SendArrowIcon /></button>
    </form>
  );
}
