import React from 'react';
import { toSuperscript, type ConversionResult } from '../utils/binaryUtils';

interface BitBreakdownProps {
  result: ConversionResult;
  selectedByteIndex: number | null;
  onSelectByte: (index: number) => void;
}

export const BitBreakdown: React.FC<BitBreakdownProps> = ({
  result,
  selectedByteIndex,
  onSelectByte,
}) => {
  if (result.status !== 'success') {
    return null;
  }

  // Number mode shows concise summary table for <=16 bits
  if (result.mode === 'number') {
    if (result.showTiles) {
      return (
        <section className="bp-breakdown-section" aria-label="Positional breakdown">
          <span className="bp-eyebrow">Positional Breakdown</span>
          <div className="bp-table-wrap">
            <table className="bp-compact-table">
              <thead>
                <tr>
                  <th scope="col">Bit</th>
                  <th scope="col" className="bp-num-col">Position</th>
                  <th scope="col" className="bp-num-col">Power of 2</th>
                  <th scope="col" className="bp-num-col">Contribution</th>
                </tr>
              </thead>
              <tbody>
                {result.terms.map((term) => (
                  <tr
                    key={`pos-${term.exponent}`}
                    className={term.isActive ? 'bp-pos-row--active' : undefined}
                  >
                    <td className="bp-mono-cell">
                      <span className={`bp-bit-pill${term.isActive ? ' bp-bit-pill--active' : ''}`}>
                        {term.bit}
                      </span>
                    </td>
                    <td className="bp-mono-cell bp-num-col">{term.exponent}</td>
                    <td className="bp-mono-cell bp-num-col">{term.powerValue}</td>
                    <td className="bp-mono-cell bp-num-col bp-contrib-cell">
                      {term.contribution}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      );
    }

    return (
      <section className="bp-breakdown-section" aria-label="Positional breakdown">
        <span className="bp-eyebrow">Active Powers of 2</span>
        <div className="bp-breakdown-card">
          {result.activePowers.length > 0 ? (
            <div className="bp-active-powers">
              {result.activePowers.map((power) => (
                <span key={`pow-${power.exponent}`} className="bp-power-tag">
                  2{toSuperscript(power.exponent)}
                  {power.value.length <= 12 ? ` = ${power.value}` : ''}
                </span>
              ))}
              {result.truncatedTerms && (
                <span className="bp-power-tag">
                  +{result.totalActiveBits - result.activePowers.length} more
                </span>
              )}
            </div>
          ) : (
            <p className="bp-breakdown-caption">No active 1-bits set in this sequence.</p>
          )}
        </div>
      </section>
    );
  }

  // ASCII Mode — interactive per-character breakdown table
  const activeByte =
    selectedByteIndex !== null
      ? result.chunks.find((c) => c.index === selectedByteIndex) ?? result.chunks[0]
      : result.chunks[0];

  return (
    <section className="bp-breakdown-section" aria-label="Per-character ASCII breakdown">
      <div className="bp-subhead-row">
        <span className="bp-eyebrow">Per-Character Breakdown</span>
        <span className="bp-subtle-meta">Select a byte to highlight its bits</span>
      </div>

      <div className="bp-table-wrap">
        <table className="bp-compact-table">
          <thead>
            <tr>
              <th scope="col">Binary Byte</th>
              <th scope="col" className="bp-num-col">Decimal</th>
              <th scope="col" className="bp-num-col">Hex</th>
              <th scope="col">Character</th>
            </tr>
          </thead>
          <tbody>
            {result.chunks.map((chunk) => {
              const isSelected = activeByte?.index === chunk.index;
              return (
                <tr
                  key={`char-${chunk.index}`}
                  tabIndex={0}
                  className={`bp-byte-row${isSelected ? ' bp-byte-row--selected' : ''}`}
                  aria-selected={isSelected}
                  onClick={() => onSelectByte(chunk.index)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectByte(chunk.index);
                    }
                  }}
                >
                  <td className="bp-mono-cell">{chunk.bits}</td>
                  <td className="bp-mono-cell bp-num-col">{chunk.decimal}</td>
                  <td className="bp-mono-cell bp-num-col">{chunk.hex}</td>
                  <td>
                    {chunk.isOutOfRange ? (
                      <span className="bp-chunk-badge bp-chunk-badge--error">
                        &gt;127 (non-ASCII)
                      </span>
                    ) : chunk.isControl ? (
                      <span className="bp-chunk-badge bp-chunk-badge--control">
                        {chunk.controlName}
                      </span>
                    ) : chunk.isSpace ? (
                      <span className="bp-chunk-badge bp-chunk-badge--space">Space</span>
                    ) : (
                      <strong className="bp-char-glyph">{chunk.char}</strong>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {activeByte && (
          <div className="bp-byte-calc-bar">
            <span className="bp-byte-calc-eq">
              {activeByte.bits} → {activeByte.decimal} → 0x{activeByte.hex} →{' '}
              {activeByte.isOutOfRange ? `Out of range (${activeByte.decimal})` : activeByte.displayLabel}
            </span>
            <span className="bp-byte-calc-sum">{activeByte.sumEquation}</span>
          </div>
        )}
      </div>
    </section>
  );
};
