import { useState } from 'react';
import { Button, Icon, Modal, RotateLeft, Tooltip } from '@channel-lift/ui';
import { useStore } from './store';

/** Back to the sign-up page from any screen; asks first, because it clears the demo's saved state. */
export function RestartDemo({ className, iconOnly }: { className?: string; /** For the icon sidebar in Team chat. */ iconOnly?: boolean }) {
  const { reset } = useStore();
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      {iconOnly ? (
        <Tooltip content="Restart demo" placement="right" strategy="fixed">
          <button type="button" aria-label="Restart demo" onClick={() => setConfirm(true)} className="flex h-10 w-10 items-center justify-center rounded-cl text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900"><Icon as={RotateLeft} size={20} /></button>
        </Tooltip>
      ) : (
        <Button variant="secondary" size="sm" className={className} onClick={() => setConfirm(true)}>Restart demo</Button>
      )}
      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Restart the demo?"
        description="You go back to the sign-up page. Your answers, approvals, agents and chats in this browser are cleared."
        footer={<><Button variant="secondary" onClick={() => setConfirm(false)}>Cancel</Button><Button variant="destructive" onClick={reset}>Restart</Button></>}
      >
        {null}
      </Modal>
    </>
  );
}
