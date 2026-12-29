import React, { useEffect, useRef, useState } from 'react';
import type { ConversionResult } from '../utils/binaryUtils';

interface MultiFormatPreviewProps {
  result: ConversionResult;
  grouped: boolean;
  onToggleGrouped: () => void;
  onCopyValue: (value: string, label: string) => Promise<boolean>;
}

const CopyIcon: React.FC = () => (
  <svg
    width="12"
    height="12"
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
    width="12"
    height="12"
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

export const MultiFormatPreview: React.FC<MultiFormatPreviewProps> = ({
  result,
  grouped,
  onToggleGrouped,
  onCopyValue,
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  if (result.status !== 'success') return null;

  const { multiFormat, grouping } = result;
  const binaryDisplay = grouped ? multiFormat.binaryGrouped : multiFormat.binaryContinuous;

  const rows: Array<{
    key: string;
    label: string;
    value: string;
    copyValue: string | null;
    muted?: boolean;
    note?: string;
    isAscii?: boolean;
    isPrimary?: boolean;
  }> = [
    {
      key: 'binary',
      label: 'Binary',
      value: binaryDisplay,
      copyValue: binaryDisplay,
      note:
        grouping.hasIncomplete && grouped
          ? `${grouping.completeBytes.length} full byte${grouping.completeBytes.length === 1 ? '' : 's'} + ${grouping.incompleteBits.length} remaining bits`
          : undefined,
    },
    {
      key: 'decimal',
      label: 'Decimal',
      value: multiFormat.decimal,
      copyValue: multiFormat.decimal,
      isPrimary: result.mode === 'number',
    },
    {
      key: 'hex',
      label: 'Hexadecimal',
      value: multiFormat.hex,
      copyValue: multiFormat.hex,
    },
    {
      key: 'ascii',
      label: 'ASCII',
      value: multiFormat.asciiDisplay,
      copyValue: multiFormat.asciiCopyText,
      muted: multiFormat.asciiStatus === 'incomplete' || multiFormat.asciiStatus === 'out-of-range',
      note: multiFormat.asciiNote,
      isAscii: multiFormat.asciiStatus === 'ready',
      isPrimary: result.mode === 'ascii',
    },
  ];

  const handleCopy = async (key: string, value: string, label: string) => {
    const ok = await onCopyValue(value, label);
    if (!ok) return;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setCopiedKey(key);
    timerRef.current = window.setTimeout(() => {
      setCopiedKey(null);
      timerRef.current = null;
    }, 1500);
  };

  return (
    <section className="bp-multiformat-section" aria-label="Multi-format preview">
      <div className="bp-subhead-row">
        <span className="bp-eyebrow">All Formats</span>
        <div className="bp-group-toggle" role="group" aria-label="Binary grouping display">
          <button
            type="button"
            id="group-toggle-grouped"
            className={`bp-group-btn${grouped ? ' bp-group-btn--active' : ''}`}
            aria-pressed={grouped}
            onClick={() => {
              if (!grouped) onToggleGrouped();
            }}
          >
            8-bit Grouped
          </button>
          <button
            type="button"
            id="group-toggle-continuous"
            className={`bp-group-btn${!grouped ? ' bp-group-btn--active' : ''}`}
            aria-pressed={!grouped}
            onClick={() => {
              if (grouped) onToggleGrouped();
            }}
          >
            Continuous
          </button>
        </div>
      </div>

      <div className="bp-format-table" role="table" aria-label="Multi-format representations">
        {rows.map((row) => {
          const isCopied = copiedKey === row.key;
          return (
            <div
              key={row.key}
              className={`bp-format-row${row.isPrimary ? ' bp-format-row--primary' : ''}`}
              role="row"
            >
              <span className="bp-format-label" role="rowheader">
                {row.label}
              </span>
              <span className="bp-format-value-wrap" role="cell">
                <span
                  className={`bp-format-value${row.muted ? ' bp-format-value--muted' : ''}${row.isAscii ? ' bp-format-value--ascii' : ''}`}
                >
                  {row.key === 'binary' && grouped && grouping.hasIncomplete ? (
                    <>
                      {grouping.completeBytes.length > 0 && (
                        <span>{grouping.completeBytes.join(' ')} </span>
                      )}
                      <span
                        className="bp-incomplete-bits"
                        title={`Incomplete group (${grouping.incompleteBits.length}/8 bits)`}
                      >
                        {grouping.incompleteBits}
                      </span>
                    </>
                  ) : (
                    row.value
                  )}
                </span>
                {row.note && <span className="bp-format-note">{row.note}</span>}
              </span>
              <span className="bp-format-action" role="cell">
                <button
                  type="button"
                  className={`bp-mini-copy${isCopied ? ' bp-mini-copy--copied' : ''}`}
                  disabled={row.copyValue === null}
                  onClick={() =>
                    row.copyValue !== null &&
                    handleCopy(row.key, row.copyValue, row.label)
                  }
                  aria-label={isCopied ? `Copied ${row.label}` : `Copy ${row.label} value`}
                >
                  {isCopied ? <CheckIcon /> : <CopyIcon />}
                  <span>{isCopied ? 'Copied' : 'Copy'}</span>
                </button>
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
};
