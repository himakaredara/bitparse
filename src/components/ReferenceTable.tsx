import React from 'react';
import { REFERENCE_ROWS, type ReferenceRow } from '../utils/binaryUtils';

interface ReferenceTableProps {
  activeInput: string;
  onSelectRow: (row: ReferenceRow) => void;
  onOpenExplorer: () => void;
}

const TableIcon: React.FC = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <line x1="3" y1="9" x2="21" y2="9" />
    <line x1="3" y1="15" x2="21" y2="15" />
    <line x1="9" y1="3" x2="9" y2="21" />
    <line x1="15" y1="3" x2="15" y2="21" />
  </svg>
);

const ChevronIcon: React.FC = () => (
  <svg className="bp-ref-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

export const ReferenceTable: React.FC<ReferenceTableProps> = ({
  activeInput,
  onSelectRow,
  onOpenExplorer,
}) => {
  const normalizedActive = activeInput.replace(/\s+/g, '');

  return (
    <details className="bp-ref">
      <summary>
        <span className="bp-ref-title-group">
          <TableIcon />
          <span className="bp-ref-title">Quick Reference: Binary, Decimal, Hex &amp; ASCII</span>
        </span>
        <ChevronIcon />
      </summary>

      <div className="bp-ref-content">
        <table className="bp-table">
          <thead>
            <tr>
              <th scope="col">Binary</th>
              <th scope="col" className="bp-num-col">Decimal</th>
              <th scope="col" className="bp-num-col">Hex</th>
              <th scope="col">ASCII</th>
            </tr>
          </thead>
          <tbody>
            {REFERENCE_ROWS.map((row) => {
              const isMatch = normalizedActive === row.binary;
              return (
                <tr
                  key={row.binary}
                  tabIndex={0}
                  className={`bp-table-row${isMatch ? ' bp-table-row--active' : ''}`}
                  onClick={() => onSelectRow(row)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      onSelectRow(row);
                    }
                  }}
                  aria-label={`Load ${row.binary} (${row.decimal}, ${row.display}) into converter`}
                >
                  <td>{row.binary}</td>
                  <td className="bp-table-dec bp-num-col">{row.decimal}</td>
                  <td className="bp-table-dec bp-num-col">{row.hex}</td>
                  <td className={row.isControl ? 'bp-table-ascii--control' : 'bp-table-ascii'}>
                    {row.display}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="bp-ref-footer">
          <span className="bp-ref-note-inline">Select any row to load it in ASCII mode.</span>
          <button
            id="open-explorer-btn"
            type="button"
            className="bp-text-link-btn"
            onClick={onOpenExplorer}
          >
            Browse all 128 ASCII codes →
          </button>
        </div>
      </div>
    </details>
  );
};
