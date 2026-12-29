import React from 'react';
import type { ByteGroupSummary, ConversionMode, ConversionResult } from '../utils/binaryUtils';

interface ResultPanelProps {
  mode: ConversionMode;
  result: ConversionResult;
  copied: boolean;
  confirmed: boolean;
  onCopy: () => void;
}

const CopyIcon: React.FC = () => (
  <svg
    width="14"
    height="14"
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
    width="14"
    height="14"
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

const WarningIcon: React.FC = () => (
  <svg
    className="bp-alert-icon"
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);

function renderAsciiStream(chunks: ByteGroupSummary[]): React.ReactNode {
  return (
    <span className="bp-result-token-stream">
      {chunks.map((chunk, idx) => {
        if (chunk.isOutOfRange) {
          return (
            <span
              key={`${chunk.bits}-${idx}`}
              className="bp-token-invalid"
              title={chunk.description}
            >
              ?{chunk.decimal}
            </span>
          );
        }
        if (chunk.isControl) {
          return (
            <span
              key={`${chunk.bits}-${idx}`}
              className="bp-token-control"
              title={chunk.description}
            >
              {chunk.controlName}
            </span>
          );
        }
        if (chunk.isSpace) {
          return (
            <span
              key={`${chunk.bits}-${idx}`}
              className="bp-token-space"
              title="Space (32)"
              aria-label="space"
            >
              {' '}
            </span>
          );
        }
        return <span key={`${chunk.bits}-${idx}`}>{chunk.char}</span>;
      })}
    </span>
  );
}

export const ResultPanel: React.FC<ResultPanelProps> = ({
  mode,
  result,
  copied,
  confirmed,
  onCopy,
}) => {
  const canCopy =
    result.status === 'success' && (result.mode === 'number' || result.canCopy);

  const heading =
    result.status === 'success'
      ? result.mode === 'number'
        ? 'Decimal Output'
        : 'ASCII Output'
      : 'Output';

  const isLongNumber =
    result.status === 'success' && result.mode === 'number' && result.decimal.length > 18;

  return (
    <section
      id="converter-result-region"
      className="bp-result-section"
      aria-label="Conversion result"
    >
      <div className="bp-result-header">
        <span className="bp-eyebrow">{heading}</span>
        <button
          id="copy-btn"
          type="button"
          className={`bp-copy-btn${copied ? ' bp-copy-btn--copied' : ''}`}
          disabled={!canCopy}
          onClick={onCopy}
          aria-label={copied ? 'Result copied to clipboard' : 'Copy converted result'}
        >
          {copied ? <CheckIcon /> : <CopyIcon />}
          <span>{copied ? 'Copied!' : 'Copy Result'}</span>
        </button>
      </div>

      <div
        className={`bp-result-panel${confirmed ? ' bp-result-panel--confirmed' : ''}`}
        aria-live="polite"
      >
        {result.status === 'empty' && (
          <div className="bp-result-empty">
            <p className="bp-result-empty-title">Your result will appear here.</p>
            <p className="bp-result-empty-text">
              Enter a binary sequence above or select an example to parse.
            </p>
          </div>
        )}

        {result.status === 'error' && (
          <div className="bp-result-empty">
            <p className="bp-result-empty-title">Waiting for valid binary input.</p>
            <p className="bp-result-empty-text">
              {result.errorType === 'invalid-chars'
                ? 'Fix the highlighted input above to compute output.'
                : mode === 'ascii'
                  ? 'Provide complete 8-bit bytes above to decode ASCII.'
                  : 'Review your binary input above to compute output.'}
            </p>
          </div>
        )}

        {result.status === 'success' && result.mode === 'number' && (
          <div className="bp-result-primary-row">
            <output
              htmlFor="binary-input"
              className={`bp-result-value${isLongNumber ? ' bp-result-value--long' : ''}`}
            >
              {result.decimal}
            </output>
            <span className="bp-result-tag">BASE-10 · HEX {result.hex}</span>
          </div>
        )}

        {result.status === 'success' && result.mode === 'ascii' && (
          <div className="bp-result-primary-row">
            <output htmlFor="binary-input" className="bp-result-value bp-result-value--ascii">
              {renderAsciiStream(result.chunks)}
            </output>
            <span className="bp-result-tag">{result.summaryTag}</span>
          </div>
        )}
      </div>

      {result.status === 'success' && result.mode === 'ascii' && result.warnings.length > 0 && (
        <div className="bp-notices">
          {result.warnings.map((warning, idx) => (
            <div
              key={`warn-${idx}`}
              role="status"
              aria-live="polite"
              className="bp-alert bp-alert--warning"
            >
              <WarningIcon />
              <span>{warning}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
