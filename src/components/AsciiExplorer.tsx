import React, { useEffect, useMemo, useRef, useState } from 'react';
import { STANDARD_ASCII_TABLE, type ReferenceRow } from '../utils/binaryUtils';

interface AsciiExplorerProps {
  open: boolean;
  onClose: () => void;
  onSelectCharacter: (row: ReferenceRow) => void;
  onCopyBinary: (binary: string) => Promise<boolean>;
}

type AsciiFilter = 'all' | 'printable' | 'control';

const CloseIcon: React.FC = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const SearchIcon: React.FC = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);

const CopyIcon: React.FC = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </svg>
);

const CheckIcon: React.FC = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

export const AsciiExplorer: React.FC<AsciiExplorerProps> = ({
  open,
  onClose,
  onSelectCharacter,
  onCopyBinary,
}) => {
  const [query, setQuery] = useState<string>('');
  const [filter, setFilter] = useState<AsciiFilter>('printable');
  const [copiedCode, setCopiedCode] = useState<number | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => searchRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return STANDARD_ASCII_TABLE.filter((row) => {
      if (filter === 'printable' && !row.isPrintable) return false;
      if (filter === 'control' && !row.isControl) return false;
      if (!q) return true;
      const cleanHex = q.startsWith('0x') ? q.slice(2) : q;
      return (
        row.display.toLowerCase() === q ||
        row.display.toLowerCase().includes(q) ||
        row.name.toLowerCase().includes(q) ||
        String(row.decimal) === q ||
        row.hex.toLowerCase() === cleanHex ||
        row.binary.includes(q)
      );
    });
  }, [query, filter]);

  if (!open) return null;

  const handleCopy = async (row: ReferenceRow) => {
    const ok = await onCopyBinary(row.binary);
    if (!ok) return;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setCopiedCode(row.decimal);
    timerRef.current = window.setTimeout(() => {
      setCopiedCode(null);
      timerRef.current = null;
    }, 1400);
  };

  return (
    <div className="bp-drawer-root" role="presentation">
      <div className="bp-drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <aside
        id="ascii-explorer-panel"
        className="bp-drawer bp-drawer--wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ascii-explorer-title"
      >
        <div className="bp-drawer-header">
          <div className="bp-drawer-title-group">
            <h2 id="ascii-explorer-title" className="bp-drawer-title">
              ASCII Reference Explorer
            </h2>
            <span className="bp-drawer-count">0–127</span>
          </div>
          <button
            id="explorer-close-btn"
            type="button"
            className="bp-icon-btn"
            onClick={onClose}
            aria-label="Close ASCII Reference Explorer"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="bp-explorer-controls">
          <div className="bp-search-wrap">
            <SearchIcon />
            <input
              ref={searchRef}
              id="ascii-search-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search char (A), decimal (65), hex (41)..."
              aria-label="Search ASCII table by character, decimal, hexadecimal, or binary"
              className="bp-search-input"
              autoComplete="off"
              spellCheck={false}
            />
          </div>

          <div className="bp-filter-pills" role="group" aria-label="Filter ASCII range">
            {(['printable', 'control', 'all'] as AsciiFilter[]).map((item) => (
              <button
                key={item}
                type="button"
                className={`bp-filter-btn${filter === item ? ' bp-filter-btn--active' : ''}`}
                aria-pressed={filter === item}
                onClick={() => setFilter(item)}
              >
                {item === 'printable'
                  ? 'Printable (32–126)'
                  : item === 'control'
                    ? 'Control (0–31, 127)'
                    : 'All (0–127)'}
              </button>
            ))}
          </div>
        </div>

        <div className="bp-drawer-body">
          {filtered.length === 0 ? (
            <div className="bp-history-empty">
              <p className="bp-history-empty-title">No matching ASCII characters.</p>
              <p className="bp-history-empty-text">
                Standard 7-bit ASCII covers decimals 0–127 (printable 32–126). Try searching A, 65, or 41.
              </p>
            </div>
          ) : (
            <table className="bp-explorer-table">
              <thead>
                <tr>
                  <th scope="col" className="bp-num-col">Dec</th>
                  <th scope="col" className="bp-num-col">Hex</th>
                  <th scope="col">Binary</th>
                  <th scope="col">Char</th>
                  <th scope="col" className="bp-action-col">Copy</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => {
                  const isCopied = copiedCode === row.decimal;
                  return (
                    <tr key={row.decimal} className="bp-explorer-row">
                      <td className="bp-mono-cell bp-num-col">{row.decimal}</td>
                      <td className="bp-mono-cell bp-num-col">{row.hex}</td>
                      <td className="bp-mono-cell">
                        <button
                          type="button"
                          className="bp-explorer-load-btn"
                          onClick={() => onSelectCharacter(row)}
                          title={`Load ${row.display} (${row.binary}) in ASCII mode`}
                        >
                          {row.binary}
                        </button>
                      </td>
                      <td>
                        {row.isControl ? (
                          <span className="bp-chunk-badge bp-chunk-badge--control" title={row.name}>
                            {row.display}
                          </span>
                        ) : row.decimal === 32 ? (
                          <span className="bp-chunk-badge bp-chunk-badge--space">Space</span>
                        ) : (
                          <strong className="bp-char-glyph">{row.display}</strong>
                        )}
                      </td>
                      <td className="bp-action-col">
                        <button
                          type="button"
                          className={`bp-mini-copy${isCopied ? ' bp-mini-copy--copied' : ''}`}
                          onClick={() => handleCopy(row)}
                          aria-label={
                            isCopied
                              ? `Copied binary for ${row.display}`
                              : `Copy binary ${row.binary} for ${row.display}`
                          }
                        >
                          {isCopied ? <CheckIcon /> : <CopyIcon />}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <div className="bp-drawer-footer bp-explorer-footer">
          <span className="bp-breakdown-caption">
            Showing {filtered.length} of 128 standard ASCII entries. Click any binary value to load it into the converter.
          </span>
        </div>
      </aside>
    </div>
  );
};
