import React from 'react';
import {
  EXAMPLE_PRESETS,
  formatBitCounter,
  type ConversionMode,
  type ErrorConversionResult,
  type ErrorSuggestionAction,
  type ExamplePreset,
} from '../utils/binaryUtils';

interface BinaryInputProps {
  value: string;
  mode: ConversionMode;
  bitCount: number;
  error: ErrorConversionResult | null;
  inputRef: React.RefObject<HTMLTextAreaElement>;
  onChange: (value: string) => void;
  onClear: () => void;
  onConvert: () => void;
  onSelectExample: (preset: ExamplePreset) => void;
  onErrorAction: (action: ErrorSuggestionAction) => void;
}

const AlertIcon: React.FC = () => (
  <svg
    className="bp-alert-icon"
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
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="8" x2="12" y2="12" />
    <line x1="12" y1="16" x2="12.01" y2="16" />
  </svg>
);

export const BinaryInput: React.FC<BinaryInputProps> = ({
  value,
  mode,
  bitCount,
  error,
  inputRef,
  onChange,
  onClear,
  onConvert,
  onSelectExample,
  onErrorAction,
}) => {
  const hasInvalidChars = error?.errorType === 'invalid-chars';
  const hasError = error !== null;
  const errorId = 'binary-input-error';

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      onConvert();
    }
  };

  return (
    <div className="bp-input-section">
      <div className="bp-input-header">
        <label htmlFor="binary-input" className="bp-input-label">
          Binary Input (0s and 1s only)
        </label>
        <div className="bp-input-meta">
          <span
            className={`bp-counter${hasInvalidChars ? ' bp-counter--error' : ''}`}
            aria-label={
              hasInvalidChars ? 'Invalid binary sequence' : `${bitCount} binary bits entered`
            }
          >
            {hasInvalidChars ? 'Invalid sequence' : formatBitCounter(bitCount)}
          </span>
          <button
            id="clear-btn"
            type="button"
            className="bp-clear-btn"
            onClick={onClear}
            disabled={value.length === 0}
          >
            Clear
          </button>
        </div>
      </div>

      <textarea
        ref={inputRef}
        id="binary-input"
        rows={2}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        spellCheck={false}
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        inputMode="text"
        aria-invalid={hasError}
        aria-describedby={hasError ? errorId : undefined}
        placeholder={
          mode === 'ascii'
            ? '01000001 or 01001000 01101001'
            : '1010 or 1010 1100'
        }
        className={`bp-textarea${hasError ? ' bp-textarea--error' : ''}`}
      />

      <div aria-live="polite">
        {error && (
          <div id={errorId} role="alert" className="bp-alert bp-alert--error">
            <AlertIcon />
            <div className="bp-alert-body">
              <span className="bp-alert-title">{error.title}</span>
              <span className="bp-alert-detail">{error.detail}</span>

              {error.errorType === 'incomplete-chunks' &&
                (error.completeBytes.length > 0 || error.incompleteGroups.length > 0) && (
                  <div className="bp-error-groups">
                    {error.completeBytes.map((b) => (
                      <span key={`ok-${b.index}`} className="bp-group-pill bp-group-pill--ok">
                        {b.bits} → {b.isControl ? b.controlName : b.isOutOfRange ? `?${b.decimal}` : b.displayLabel}
                      </span>
                    ))}
                    {error.incompleteGroups.map((g) => (
                      <span
                        key={`inc-${g.groupNumber}`}
                        className="bp-group-pill bp-group-pill--bad"
                      >
                        {g.bits} ({g.bits.length % 8}/8 bits)
                      </span>
                    ))}
                  </div>
                )}

              {error.suggestions.length > 0 && (
                <div className="bp-error-actions">
                  {error.suggestions.map((suggestion) => (
                    <button
                      key={suggestion.action}
                      type="button"
                      className="bp-error-action-btn"
                      onClick={() => onErrorAction(suggestion.action)}
                    >
                      {suggestion.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="bp-examples">
        <span className="bp-examples-label">Examples:</span>
        {EXAMPLE_PRESETS.map((preset) => {
          const isSelected =
            value.trim() === preset.input && mode === preset.mode;
          return (
            <button
              key={preset.id}
              type="button"
              className={`bp-chip${isSelected ? ' bp-chip--active' : ''}`}
              onClick={() => onSelectExample(preset)}
            >
              {preset.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};
