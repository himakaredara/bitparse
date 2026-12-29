import React, { useEffect, useRef, useState } from 'react';
import {
  MAX_HISTORY_ITEMS,
  formatHistoryTimestamp,
  type HistoryRecord,
} from '../utils/historyUtils';

interface HistoryPanelProps {
  open: boolean;
  records: HistoryRecord[];
  onClose: () => void;
  onRestore: (record: HistoryRecord) => void;
  onCopyRecord: (record: HistoryRecord) => Promise<boolean>;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

const CloseIcon: React.FC = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const ClockIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
    <path d="M12 7v5l3 2" />
  </svg>
);

const CopyIcon: React.FC = () => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </svg>
);

const CheckIcon: React.FC = () => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const TrashIcon: React.FC = () => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    <path d="M10 11v6" />
    <path d="M14 11v6" />
    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
  </svg>
);

export const HistoryPanel: React.FC<HistoryPanelProps> = ({
  open,
  records,
  onClose,
  onRestore,
  onCopyRecord,
  onDelete,
  onClearAll,
}) => {
  const [confirmClear, setConfirmClear] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (open) {
      setConfirmClear(false);
      closeBtnRef.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    if (records.length === 0) {
      setConfirmClear(false);
    }
  }, [records.length]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  if (!open) return null;

  const handleCopy = async (record: HistoryRecord) => {
    const ok = await onCopyRecord(record);
    if (!ok) return;
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    setCopiedId(record.id);
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedId(null);
      copyTimerRef.current = null;
    }, 1600);
  };

  return (
    <div className="bp-drawer-root" role="presentation">
      <div className="bp-drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <aside
        id="history-panel"
        className="bp-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="history-panel-title"
      >
        <div className="bp-drawer-header">
          <div className="bp-drawer-title-group">
            <h2 id="history-panel-title" className="bp-drawer-title">
              History
            </h2>
            <span className="bp-drawer-count" aria-label={`${records.length} of ${MAX_HISTORY_ITEMS} records`}>
              {records.length} / {MAX_HISTORY_ITEMS}
            </span>
          </div>
          <button
            ref={closeBtnRef}
            id="history-close-btn"
            type="button"
            className="bp-icon-btn"
            onClick={onClose}
            aria-label="Close history panel"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="bp-drawer-body">
          {records.length === 0 ? (
            <div className="bp-history-empty">
              <span className="bp-history-empty-icon">
                <ClockIcon size={20} />
              </span>
              <p className="bp-history-empty-title">No conversion history yet.</p>
              <p className="bp-history-empty-text">
                Successful Decimal and ASCII conversions are saved here automatically.
              </p>
            </div>
          ) : (
            <ul className="bp-history-list" aria-label="Saved conversions">
              {records.map((record) => {
                const isCopied = copiedId === record.id;
                const modeLabel = record.mode === 'number' ? 'Decimal' : 'ASCII';
                return (
                  <li key={record.id} className="bp-history-item">
                    <button
                      type="button"
                      className="bp-history-restore"
                      onClick={() => onRestore(record)}
                      aria-label={`Restore ${modeLabel} conversion ${record.input} to ${record.result}`}
                    >
                      <span className="bp-history-item-top">
                        <span
                          className={`bp-mode-badge bp-mode-badge--${record.mode}`}
                        >
                          <span className="bp-mode-dot" aria-hidden="true" />
                          {modeLabel}
                        </span>
                        <time
                          className="bp-history-time"
                          dateTime={record.createdAt}
                        >
                          {formatHistoryTimestamp(record.createdAt)}
                        </time>
                      </span>
                      <span className="bp-history-conversion">
                        <span className="bp-history-input" title={record.input}>
                          {record.input}
                        </span>
                        <span className="bp-history-arrow" aria-hidden="true">
                          →
                        </span>
                        <span
                          className={`bp-history-result${record.mode === 'ascii' ? ' bp-history-result--ascii' : ''}`}
                          title={record.result}
                        >
                          {record.result}
                        </span>
                      </span>
                    </button>

                    <div className="bp-history-actions">
                      <button
                        type="button"
                        className={`bp-history-action-btn${isCopied ? ' bp-history-action-btn--copied' : ''}`}
                        onClick={() => handleCopy(record)}
                        disabled={!record.canCopy}
                        aria-label={
                          isCopied
                            ? 'Copied result'
                            : `Copy result ${record.copyText}`
                        }
                        title={isCopied ? 'Copied!' : 'Copy result'}
                      >
                        {isCopied ? <CheckIcon /> : <CopyIcon />}
                        <span>{isCopied ? 'Copied' : 'Copy'}</span>
                      </button>
                      <button
                        type="button"
                        className="bp-history-action-btn bp-history-action-btn--danger"
                        onClick={() => onDelete(record.id)}
                        aria-label={`Delete history entry ${record.input}`}
                        title="Delete entry"
                      >
                        <TrashIcon />
                        <span>Delete</span>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {records.length > 0 && (
          <div className="bp-drawer-footer">
            {confirmClear ? (
              <div className="bp-confirm-bar" role="alertdialog" aria-label="Confirm clear all history">
                <span className="bp-confirm-text">
                  Clear all {records.length} {records.length === 1 ? 'record' : 'records'}?
                </span>
                <div className="bp-confirm-actions">
                  <button
                    type="button"
                    className="bp-confirm-cancel"
                    onClick={() => setConfirmClear(false)}
                  >
                    Cancel
                  </button>
                  <button
                    id="history-confirm-clear-btn"
                    type="button"
                    className="bp-confirm-clear"
                    onClick={() => {
                      onClearAll();
                      setConfirmClear(false);
                    }}
                  >
                    Clear All
                  </button>
                </div>
              </div>
            ) : (
              <button
                id="history-clear-all-btn"
                type="button"
                className="bp-clear-all-btn"
                onClick={() => setConfirmClear(true)}
              >
                <TrashIcon />
                <span>Clear all history</span>
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
};
