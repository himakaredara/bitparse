import React from 'react';
import type { ConversionMode } from '../utils/binaryUtils';

interface ConverterToggleProps {
  mode: ConversionMode;
  onChange: (nextMode: ConversionMode) => void;
}

const MODES: ReadonlyArray<{ id: ConversionMode; label: string }> = [
  { id: 'number', label: 'To Number' },
  { id: 'ascii', label: 'To Letter (ASCII)' },
];

export const ConverterToggle: React.FC<ConverterToggleProps> = ({ mode, onChange }) => {
  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const nextIndex = index === 0 ? 1 : 0;
      onChange(MODES[nextIndex].id);
      const targetId = `tab-${MODES[nextIndex].id}`;
      document.getElementById(targetId)?.focus();
    }
  };

  return (
    <div className="bp-mode-group">
      <span className="bp-section-label" id="converter-mode-label">
        Converter Mode
      </span>
      <div
        className="bp-segmented"
        role="tablist"
        aria-labelledby="converter-mode-label"
      >
        {MODES.map((item, index) => {
          const isActive = mode === item.id;
          return (
            <button
              key={item.id}
              id={`tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls="converter-result-region"
              tabIndex={isActive ? 0 : -1}
              className="bp-segment-btn"
              onClick={() => onChange(item.id)}
              onKeyDown={(e) => handleKeyDown(e, index)}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};
