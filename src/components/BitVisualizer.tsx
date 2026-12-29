import React from 'react';
import { toSuperscript, type ConversionResult } from '../utils/binaryUtils';

interface BitVisualizerProps {
  result: ConversionResult;
  grouped: boolean;
  selectedByteIndex: number | null;
  onToggleBit: (bitIndex: number) => void;
  onSelectByte: (byteIndex: number) => void;
}

const MAX_INTERACTIVE_BITS = 64;

export const BitVisualizer: React.FC<BitVisualizerProps> = ({
  result,
  grouped,
  selectedByteIndex,
  onToggleBit,
  onSelectByte,
}) => {
  if (result.status !== 'success') return null;

  const { normalizedBits, bitCount } = result;
  if (bitCount > MAX_INTERACTIVE_BITS) {
    return (
      <section className="bp-breakdown-section" aria-label="Interactive bit visualizer">
        <div className="bp-subhead-row">
          <span className="bp-eyebrow">Interactive Bit Visualizer</span>
          <span className="bp-subtle-meta">{bitCount} bits</span>
        </div>
        <div className="bp-breakdown-card">
          <p className="bp-breakdown-caption">
            Interactive bit toggling is enabled for sequences up to {MAX_INTERACTIVE_BITS} bits. Edit directly in the input above for {bitCount}-bit integers.
          </p>
        </div>
      </section>
    );
  }

  // ASCII mode (or Number mode with grouped view and full bytes) — grouped by byte
  const useByteGroups = result.mode === 'ascii' || (grouped && result.bytes.length > 1);

  if (useByteGroups) {
    const byteList = result.mode === 'ascii' ? result.chunks : result.bytes;
    return (
      <section className="bp-breakdown-section" aria-label="Interactive bit visualizer">
        <div className="bp-subhead-row">
          <span className="bp-eyebrow">Interactive Bit Visualizer</span>
          <span className="bp-subtle-meta">Click any bit to toggle 0 ↔ 1</span>
        </div>

        <div className="bp-visualizer-bytes">
          {byteList.map((byte) => {
            const isSelected = selectedByteIndex === byte.index;
            return (
              <div
                key={`vis-byte-${byte.index}`}
                className={`bp-vis-byte${isSelected ? ' bp-vis-byte--selected' : ''}${!byte.isComplete ? ' bp-vis-byte--incomplete' : ''}`}
                onClick={() => onSelectByte(byte.index)}
              >
                <div className="bp-vis-byte-head">
                  <span className="bp-vis-byte-label">
                    {byte.isComplete ? `Byte ${byte.index + 1}` : `Remainder (${byte.bits.length}/8)`}
                  </span>
                  <span className="bp-vis-byte-meta">
                    {byte.isComplete
                      ? `DEC ${byte.decimal} · HEX ${byte.hex}${byte.isPrintable ? ` · ${byte.displayLabel}` : byte.isControl ? ` · ${byte.controlName}` : ''}`
                      : `Incomplete`}
                  </span>
                </div>
                <div className="bp-vis-row">
                  {Array.from(byte.bits).map((bit, localIdx) => {
                    const globalIdx = byte.startBitIndex + localIdx;
                    const posInByte = byte.bits.length - 1 - localIdx;
                    const weight = 2 ** posInByte;
                    const isActive = bit === '1';
                    return (
                      <button
                        key={`bit-btn-${globalIdx}`}
                        type="button"
                        data-bit-index={globalIdx}
                        className={`bp-vis-bit${isActive ? ' bp-vis-bit--active' : ''}`}
                        aria-pressed={isActive}
                        aria-label={`Byte ${byte.index + 1} bit position ${posInByte}, currently ${bit}, value ${isActive ? weight : 0}. Click to toggle.`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleBit(globalIdx);
                        }}
                      >
                        <span className="bp-vis-digit">{bit}</span>
                        <span className="bp-vis-pos">2{toSuperscript(posInByte)}</span>
                        <span className="bp-vis-contrib">{isActive ? weight : 0}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  // Number mode compact table/tiles (single sequence)
  const bitsArray = Array.from(normalizedBits);
  return (
    <section className="bp-breakdown-section" aria-label="Interactive bit visualizer">
      <div className="bp-subhead-row">
        <span className="bp-eyebrow">Interactive Bit Visualizer</span>
        <span className="bp-subtle-meta">Click any bit to toggle 0 ↔ 1</span>
      </div>

      <div className="bp-breakdown-card">
        <div className="bp-vis-row bp-vis-row--wrap" role="group" aria-label="Toggle binary digits">
          {bitsArray.map((bit, idx) => {
            const exponent = bitsArray.length - 1 - idx;
            const powerValue = (2n ** BigInt(exponent)).toString(10);
            const isActive = bit === '1';
            return (
              <button
                key={`num-bit-${idx}`}
                type="button"
                data-bit-index={idx}
                className={`bp-vis-bit bp-vis-bit--num${isActive ? ' bp-vis-bit--active' : ''}`}
                aria-pressed={isActive}
                aria-label={`Bit position ${exponent}, currently ${bit}, power of two ${powerValue}, contribution ${isActive ? powerValue : '0'}. Click to toggle.`}
                onClick={() => onToggleBit(idx)}
              >
                <span className="bp-vis-digit">{bit}</span>
                <span className="bp-vis-pos">pos {exponent}</span>
                <span className="bp-vis-pow">2{toSuperscript(exponent)}</span>
                <span className="bp-vis-contrib">
                  {powerValue.length <= 7 ? (isActive ? `+${powerValue}` : '0') : isActive ? 'on' : '0'}
                </span>
              </button>
            );
          })}
        </div>

        {result.mode === 'number' && (
          <div className="bp-breakdown-summary">
            <span className="bp-equation">{result.equation}</span>
            <span className="bp-breakdown-caption">Active powers of 2 summed</span>
          </div>
        )}
      </div>
    </section>
  );
};
