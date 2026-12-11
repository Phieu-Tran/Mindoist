import { useEffect, useState } from 'react';
import { Xmark as X } from '@gravity-ui/icons';
import { ModalFrame } from './ui/modal-frame';
import { Button } from './ui/button';

const SHORTCUTS = [
  ['J / K', 'Move down / up'],
  ['Shift+J / K', 'Extend selection'],
  ['X', 'Select or unselect'],
  ['Enter', 'Open task details'],
  ['E', 'Complete task'],
  ['S', 'Schedule task'],
  ['T / W', 'Move to today / tomorrow'],
  ['1–4', 'Set priority'],
  ['#', 'Assign a tag'],
  ['Cmd/Ctrl+Z', 'Undo'],
  ['G then T/C/P/R', 'Go to a primary view'],
  ['Cmd/Ctrl+K', 'Open command bar'],
] as const;

export function ShortcutHelpDialog() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener('mindoist:shortcut-help', show);
    return () => window.removeEventListener('mindoist:shortcut-help', show);
  }, []);

  return (
    <ModalFrame
      open={open}
      onClose={() => setOpen(false)}
      aria-labelledby="shortcut-help-title"
      overlayClassName="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      dismissOn="mousedown"
      as="section"
      className="w-full max-w-lg rounded-panel border border-border bg-surface shadow-2xl"
      data-testid="shortcut-help-dialog"
    >
      <header className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 id="shortcut-help-title" className="m-0 text-lg font-semibold">Keyboard shortcuts</h2>
        <Button variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label="Close shortcuts"><X aria-hidden="true" /></Button>
      </header>
      <dl className="grid grid-cols-[max-content_1fr] gap-x-5 gap-y-3 p-4 text-sm">
        {SHORTCUTS.map(([keys, label]) => (
          <div key={keys} className="contents">
            <dt><kbd className="rounded-chip border border-border bg-default px-2 py-1 font-mono text-xs">{keys}</kbd></dt>
            <dd className="m-0 text-muted">{label}</dd>
          </div>
        ))}
      </dl>
    </ModalFrame>
  );
}
