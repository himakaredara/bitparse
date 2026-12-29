import React, { useEffect, useRef } from 'react';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const CloseIcon: React.FC = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

export function isMacPlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /mac/i.test(navigator.platform || navigator.userAgent);
}

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ open, onClose }) => {
  const closeRef = useRef<HTMLButtonElement>(null);
  const mod = isMacPlatform() ? '⌘' : 'Ctrl';

  useEffect(() => {
    if (open) closeRef.current?.focus();
  }, [open]);

  if (!open) return null;

  const items = [
    { keys: [`${mod}`, 'Enter'], action: 'Convert current input' },
    { keys: ['Enter'], action: 'Confirm conversion (Shift+Enter for newline)' },
    { keys: [`${mod}`, 'Shift', 'C'], action: 'Copy primary result' },
    { keys: [`${mod}`, 'Backspace'], action: 'Clear input' },
    { keys: [`${mod}`, '1'], action: 'Switch to Number mode' },
    { keys: [`${mod}`, '2'], action: 'Switch to ASCII mode' },
    { keys: ['Esc'], action: 'Close open panel, or clear input' },
  ];

  return (
    <div className="bp-modal-root" role="presentation">
      <div className="bp-drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <div
        id="shortcuts-modal"
        className="bp-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-modal-title"
      >
        <div className="bp-drawer-header">
          <h2 id="shortcuts-modal-title" className="bp-drawer-title">
            Keyboard Shortcuts
          </h2>
          <button
            ref={closeRef}
            id="shortcuts-close-btn"
            type="button"
            className="bp-icon-btn"
            onClick={onClose}
            aria-label="Close keyboard shortcuts"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="bp-modal-body">
          <ul className="bp-shortcut-list">
            {items.map((item) => (
              <li key={item.action} className="bp-shortcut-row">
                <span className="bp-shortcut-action">{item.action}</span>
                <span className="bp-shortcut-keys">
                  {item.keys.map((key) => (
                    <kbd key={key} className="bp-kbd">
                      {key}
                    </kbd>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
