import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AsciiExplorer } from './components/AsciiExplorer';
import { BinaryInput } from './components/BinaryInput';
import { BitBreakdown } from './components/BitBreakdown';
import { BitVisualizer } from './components/BitVisualizer';
import { ConverterToggle } from './components/ConverterToggle';
import { HistoryPanel } from './components/HistoryPanel';
import { IntroScreen } from './components/IntroScreen';
import { MultiFormatPreview } from './components/MultiFormatPreview';
import { ReferenceTable } from './components/ReferenceTable';
import { ResultPanel } from './components/ResultPanel';
import { ShortcutsModal, isMacPlatform } from './components/ShortcutsModal';
import {
  convertBinary,
  stripInvalidCharacters,
  toggleBitAt,
  type ConversionMode,
  type ConversionResult,
  type ErrorSuggestionAction,
  type ExamplePreset,
  type ReferenceRow,
} from './utils/binaryUtils';
import {
  buildHistoryRecord,
  loadHistory,
  saveHistory,
  upsertHistoryRecord,
  type HistoryRecord,
} from './utils/historyUtils';

const BrandMark: React.FC = () => (
  <svg
    className="bp-brand-mark"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    <rect x="1" y="1" width="22" height="22" rx="5.5" fill="#18181B" />
    <rect x="5.9" y="7" width="5.6" height="10" rx="2.8" stroke="#FFFFFF" strokeWidth="1.8" />
    <rect x="14.75" y="7" width="2.4" height="10" rx="1.2" fill="#EA580C" />
  </svg>
);

const HistoryClockIcon: React.FC = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
    <path d="M12 7v5l3 2" />
  </svg>
);

const TableNavIcon: React.FC = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <line x1="3" y1="9" x2="21" y2="9" />
    <line x1="9" y1="9" x2="9" y2="21" />
  </svg>
);

const KeyboardIcon: React.FC = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <line x1="6" y1="8" x2="6.01" y2="8" />
    <line x1="10" y1="8" x2="10.01" y2="8" />
    <line x1="14" y1="8" x2="14.01" y2="8" />
    <line x1="18" y1="8" x2="18.01" y2="8" />
    <line x1="6" y1="12" x2="6.01" y2="12" />
    <line x1="10" y1="12" x2="10.01" y2="12" />
    <line x1="14" y1="12" x2="14.01" y2="12" />
    <line x1="18" y1="12" x2="18.01" y2="12" />
    <line x1="7" y1="16" x2="17" y2="16" />
  </svg>
);

const AUTO_SAVE_DELAY_MS = 900;

async function copyStringToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }

  const fallback = document.createElement('textarea');
  fallback.value = text;
  fallback.setAttribute('readonly', '');
  fallback.style.position = 'fixed';
  fallback.style.opacity = '0';
  document.body.appendChild(fallback);
  fallback.select();
  let didCopy = false;
  try {
    didCopy = document.execCommand('copy');
  } catch {
    didCopy = false;
  }
  document.body.removeChild(fallback);
  return didCopy;
}

export const App: React.FC = () => {
  const [mode, setMode] = useState<ConversionMode>('number');
  const [input, setInput] = useState<string>('');
  const [grouped, setGrouped] = useState<boolean>(true);
  const [selectedByteIndex, setSelectedByteIndex] = useState<number | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [confirmed, setConfirmed] = useState<boolean>(false);
  const [announcement, setAnnouncement] = useState<string>('');

  const [historyOpen, setHistoryOpen] = useState<boolean>(false);
  const [explorerOpen, setExplorerOpen] = useState<boolean>(false);
  const [shortcutsOpen, setShortcutsOpen] = useState<boolean>(false);
  const [history, setHistory] = useState<HistoryRecord[]>(() => loadHistory());
  const [appReady, setAppReady] = useState<boolean>(
    () => typeof document !== 'undefined' && document.readyState === 'complete',
  );

  useEffect(() => {
    if (appReady) return;
    const markReady = () => setAppReady(true);
    window.addEventListener('load', markReady, { once: true });
    const safety = window.setTimeout(markReady, 4000);
    return () => {
      window.removeEventListener('load', markReady);
      window.clearTimeout(safety);
    };
  }, [appReady]);

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const historyBtnRef = useRef<HTMLButtonElement>(null);
  const explorerBtnRef = useRef<HTMLButtonElement>(null);
  const shortcutsBtnRef = useRef<HTMLButtonElement>(null);
  const copyTimerRef = useRef<number | null>(null);
  const confirmTimerRef = useRef<number | null>(null);
  const autoSaveTimerRef = useRef<number | null>(null);

  const modLabel = useMemo(() => (isMacPlatform() ? '⌘' : 'Ctrl'), []);

  // Single source of truth for all previews, visualizer, and breakdown
  const result = useMemo(() => convertBinary(input, mode), [input, mode]);

  const error = result.status === 'error' ? result : null;
  const bitCount = useMemo(() => {
    if (error?.errorType === 'invalid-chars') return 0;
    return input.replace(/[^01]/g, '').length;
  }, [input, error]);

  // Keep selectedByteIndex valid when input shrinks
  useEffect(() => {
    if (result.status !== 'success') {
      setSelectedByteIndex(null);
      return;
    }
    const count = result.mode === 'ascii' ? result.chunks.length : result.bytes.length;
    if (count === 0) {
      setSelectedByteIndex(null);
    } else if (selectedByteIndex === null || selectedByteIndex >= count) {
      setSelectedByteIndex(0);
    }
  }, [result, selectedByteIndex]);

  const cancelAutoSave = useCallback(() => {
    if (autoSaveTimerRef.current !== null) {
      window.clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
  }, []);

  const recordConversion = useCallback((conversion: ConversionResult) => {
    const entry = buildHistoryRecord(conversion);
    if (!entry) return;
    setHistory((prev) => {
      const next = upsertHistoryRecord(prev, entry);
      saveHistory(next);
      return next;
    });
  }, []);

  const resetCopied = useCallback(() => {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
    setCopied(false);
  }, []);

  const triggerConfirmPulse = useCallback(() => {
    if (confirmTimerRef.current !== null) {
      window.clearTimeout(confirmTimerRef.current);
    }
    setConfirmed(true);
    confirmTimerRef.current = window.setTimeout(() => {
      setConfirmed(false);
      confirmTimerRef.current = null;
    }, 200);
  }, []);

  const scheduleAutoSave = useCallback(
    (nextInput: string, nextMode: ConversionMode) => {
      cancelAutoSave();
      const nextResult = convertBinary(nextInput, nextMode);
      if (nextResult.status !== 'success') return;
      autoSaveTimerRef.current = window.setTimeout(() => {
        recordConversion(nextResult);
        autoSaveTimerRef.current = null;
      }, AUTO_SAVE_DELAY_MS);
    },
    [cancelAutoSave, recordConversion],
  );

  const handleModeChange = useCallback(
    (nextMode: ConversionMode) => {
      setMode(nextMode);
      resetCopied();
      scheduleAutoSave(input, nextMode);
    },
    [input, resetCopied, scheduleAutoSave],
  );

  const handleInputChange = useCallback(
    (nextValue: string) => {
      setInput(nextValue);
      resetCopied();
      scheduleAutoSave(nextValue, mode);
    },
    [mode, resetCopied, scheduleAutoSave],
  );

  const handleClear = useCallback(() => {
    cancelAutoSave();
    setInput('');
    setSelectedByteIndex(null);
    resetCopied();
    setAnnouncement('Input cleared.');
    inputRef.current?.focus();
  }, [cancelAutoSave, resetCopied]);

  const handleConvert = useCallback(() => {
    cancelAutoSave();
    triggerConfirmPulse();
    if (result.status === 'success') {
      recordConversion(result);
      const value = result.mode === 'number' ? result.decimal : result.copyText;
      setAnnouncement(`Converted result: ${value}`);
    } else if (result.status === 'error') {
      setAnnouncement(result.message);
      inputRef.current?.focus();
    } else {
      setAnnouncement('Enter a binary sequence to convert.');
      inputRef.current?.focus();
    }
  }, [cancelAutoSave, result, recordConversion, triggerConfirmPulse]);

  const handleToggleBit = useCallback(
    (bitIndex: number) => {
      const nextInput = toggleBitAt(input, bitIndex);
      setInput(nextInput);
      resetCopied();
      const byteIdx = Math.floor(bitIndex / 8);
      setSelectedByteIndex(byteIdx);
      scheduleAutoSave(nextInput, mode);
      const updated = convertBinary(nextInput, mode);
      if (updated.status === 'success') {
        setAnnouncement(
          updated.mode === 'number'
            ? `Bit toggled. Decimal is now ${updated.decimal}.`
            : `Bit toggled. ASCII is now ${updated.copyText}.`,
        );
      }
    },
    [input, mode, resetCopied, scheduleAutoSave],
  );

  const handleErrorAction = useCallback(
    (action: ErrorSuggestionAction) => {
      if (action === 'switch-to-number') {
        handleModeChange('number');
        setAnnouncement('Switched to Decimal mode.');
        inputRef.current?.focus();
      } else if (action === 'remove-invalid') {
        const cleaned = stripInvalidCharacters(input);
        setInput(cleaned);
        resetCopied();
        scheduleAutoSave(cleaned, mode);
        setAnnouncement('Removed invalid characters.');
        inputRef.current?.focus();
      } else {
        handleClear();
      }
    },
    [handleClear, handleModeChange, input, mode, resetCopied, scheduleAutoSave],
  );

  const handleSelectExample = useCallback(
    (preset: ExamplePreset) => {
      cancelAutoSave();
      setMode(preset.mode);
      setInput(preset.input);
      setSelectedByteIndex(0);
      resetCopied();
      triggerConfirmPulse();
      recordConversion(convertBinary(preset.input, preset.mode));
      setAnnouncement(`Loaded example ${preset.label}.`);
      inputRef.current?.focus();
    },
    [cancelAutoSave, recordConversion, resetCopied, triggerConfirmPulse],
  );

  const handleSelectReferenceRow = useCallback(
    (row: ReferenceRow) => {
      cancelAutoSave();
      setMode('ascii');
      setInput(row.binary);
      setSelectedByteIndex(0);
      setExplorerOpen(false);
      resetCopied();
      triggerConfirmPulse();
      recordConversion(convertBinary(row.binary, 'ascii'));
      setAnnouncement(`Loaded ${row.binary} (${row.display}).`);
      window.setTimeout(() => inputRef.current?.focus(), 0);
    },
    [cancelAutoSave, recordConversion, resetCopied, triggerConfirmPulse],
  );

  const handleCopyPrimary = useCallback(async () => {
    if (result.status !== 'success') return;
    if (result.mode === 'ascii' && !result.canCopy) return;

    const didCopy = await copyStringToClipboard(result.copyText);
    if (didCopy) {
      resetCopied();
      setCopied(true);
      setAnnouncement('Primary result copied to clipboard.');
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 1800);
    } else {
      setAnnouncement('Unable to copy automatically.');
    }
  }, [result, resetCopied]);

  const handleCopyValue = useCallback(async (value: string, label: string) => {
    const ok = await copyStringToClipboard(value);
    setAnnouncement(ok ? `${label} copied to clipboard.` : 'Unable to copy automatically.');
    return ok;
  }, []);

  const handleCloseHistory = useCallback(() => {
    setHistoryOpen(false);
    historyBtnRef.current?.focus();
  }, []);

  const handleCloseExplorer = useCallback(() => {
    setExplorerOpen(false);
    explorerBtnRef.current?.focus();
  }, []);

  const handleCloseShortcuts = useCallback(() => {
    setShortcutsOpen(false);
    shortcutsBtnRef.current?.focus();
  }, []);

  const handleRestoreHistory = useCallback(
    (record: HistoryRecord) => {
      cancelAutoSave();
      setMode(record.mode);
      setInput(record.input);
      setSelectedByteIndex(0);
      resetCopied();
      setHistoryOpen(false);
      triggerConfirmPulse();
      setAnnouncement(
        `Restored ${record.mode === 'number' ? 'Decimal' : 'ASCII'} conversion ${record.input}.`,
      );
      window.setTimeout(() => inputRef.current?.focus(), 0);
    },
    [cancelAutoSave, resetCopied, triggerConfirmPulse],
  );

  const handleCopyHistoryRecord = useCallback(async (record: HistoryRecord) => {
    if (!record.canCopy) return false;
    const didCopy = await copyStringToClipboard(record.copyText);
    setAnnouncement(didCopy ? 'History result copied.' : 'Unable to copy automatically.');
    return didCopy;
  }, []);

  const handleDeleteHistory = useCallback((id: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveHistory(next);
      return next;
    });
    setAnnouncement('History record removed.');
  }, []);

  const handleClearAllHistory = useCallback(() => {
    setHistory([]);
    saveHistory([]);
    setAnnouncement('All conversion history cleared.');
  }, []);

  // Global keyboard shortcuts (Feature 07)
  useEffect(() => {
    const onGlobalKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isUnrelatedInput =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) &&
        target.id !== 'binary-input';

      const mod = event.ctrlKey || event.metaKey;

      if (event.key === 'Escape') {
        if (shortcutsOpen) {
          event.preventDefault();
          handleCloseShortcuts();
        } else if (historyOpen) {
          event.preventDefault();
          handleCloseHistory();
        } else if (explorerOpen) {
          event.preventDefault();
          handleCloseExplorer();
        } else if (!isUnrelatedInput && input.length > 0) {
          event.preventDefault();
          handleClear();
        }
        return;
      }

      if (isUnrelatedInput || !mod) return;

      if (event.key === 'Enter') {
        event.preventDefault();
        handleConvert();
      } else if (event.shiftKey && event.key.toLowerCase() === 'c') {
        event.preventDefault();
        void handleCopyPrimary();
      } else if (event.key === 'Backspace') {
        event.preventDefault();
        handleClear();
      } else if (event.key === '1') {
        event.preventDefault();
        handleModeChange('number');
        setAnnouncement('Switched to Number mode.');
      } else if (event.key === '2') {
        event.preventDefault();
        handleModeChange('ascii');
        setAnnouncement('Switched to ASCII mode.');
      }
    };

    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, [
    explorerOpen,
    handleClear,
    handleCloseExplorer,
    handleCloseHistory,
    handleCloseShortcuts,
    handleConvert,
    handleCopyPrimary,
    handleModeChange,
    historyOpen,
    input.length,
    shortcutsOpen,
  ]);

  useEffect(() => {
    return () => {
      cancelAutoSave();
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      if (confirmTimerRef.current !== null) window.clearTimeout(confirmTimerRef.current);
    };
  }, [cancelAutoSave]);

  return (
    <div className="bp-shell">
      <header className="bp-header">
        <div className="bp-header-inner">
          <div className="bp-brand">
            <BrandMark />
            <span className="bp-brand-name">BitParse</span>
          </div>

          <nav className="bp-header-right" aria-label="Utility tools">
            <button
              ref={explorerBtnRef}
              id="explorer-toggle-btn"
              type="button"
              className={`bp-nav-btn${explorerOpen ? ' bp-nav-btn--active' : ''}`}
              aria-expanded={explorerOpen}
              aria-controls="ascii-explorer-panel"
              onClick={() => {
                setHistoryOpen(false);
                setShortcutsOpen(false);
                setExplorerOpen((prev) => !prev);
              }}
            >
              <TableNavIcon />
              <span className="bp-nav-label">ASCII</span>
            </button>

            <button
              ref={historyBtnRef}
              id="history-toggle-btn"
              type="button"
              className={`bp-nav-btn${historyOpen ? ' bp-nav-btn--active' : ''}`}
              aria-expanded={historyOpen}
              aria-controls="history-panel"
              onClick={() => {
                setExplorerOpen(false);
                setShortcutsOpen(false);
                setHistoryOpen((prev) => !prev);
              }}
            >
              <HistoryClockIcon />
              <span className="bp-nav-label">History</span>
              {history.length > 0 && (
                <span className="bp-history-badge" aria-label={`${history.length} saved`}>
                  {history.length}
                </span>
              )}
            </button>

            <button
              ref={shortcutsBtnRef}
              id="shortcuts-toggle-btn"
              type="button"
              className={`bp-nav-btn bp-nav-btn--icon${shortcutsOpen ? ' bp-nav-btn--active' : ''}`}
              aria-expanded={shortcutsOpen}
              aria-controls="shortcuts-modal"
              aria-label="Keyboard shortcuts"
              title="Keyboard shortcuts"
              onClick={() => {
                setHistoryOpen(false);
                setExplorerOpen(false);
                setShortcutsOpen((prev) => !prev);
              }}
            >
              <KeyboardIcon />
            </button>

            <span className="bp-header-divider" aria-hidden="true" />
            <span className="bp-descriptor">BASE-2</span>
          </nav>
        </div>
      </header>

      <main className="bp-main">
        <section className="bp-workspace" aria-label="Binary converter workspace">
          <ConverterToggle mode={mode} onChange={handleModeChange} />

          <BinaryInput
            value={input}
            mode={mode}
            bitCount={bitCount}
            error={error}
            inputRef={inputRef}
            onChange={handleInputChange}
            onClear={handleClear}
            onConvert={handleConvert}
            onSelectExample={handleSelectExample}
            onErrorAction={handleErrorAction}
          />

          <div className="bp-action-row">
            <button
              id="convert-btn"
              type="button"
              className={`bp-convert-btn${confirmed ? ' bp-convert-btn--confirmed' : ''}`}
              onClick={handleConvert}
            >
              Convert
            </button>
            <div className="bp-hints" aria-label="Keyboard shortcuts">
              <span className="bp-hint">
                <kbd className="bp-kbd">{modLabel}</kbd>+<kbd className="bp-kbd">↵</kbd> Convert
              </span>
              <span className="bp-hint">
                <kbd className="bp-kbd">{modLabel}</kbd>+<kbd className="bp-kbd">⇧</kbd>+<kbd className="bp-kbd">C</kbd> Copy
              </span>
            </div>
          </div>

          <hr className="bp-divider" />

          <ResultPanel
            mode={mode}
            result={result}
            copied={copied}
            confirmed={confirmed}
            onCopy={() => void handleCopyPrimary()}
          />

          <MultiFormatPreview
            result={result}
            grouped={grouped}
            onToggleGrouped={() => setGrouped((prev) => !prev)}
            onCopyValue={handleCopyValue}
          />

          <BitVisualizer
            result={result}
            grouped={grouped}
            selectedByteIndex={selectedByteIndex}
            onToggleBit={handleToggleBit}
            onSelectByte={setSelectedByteIndex}
          />

          <BitBreakdown
            result={result}
            selectedByteIndex={selectedByteIndex}
            onSelectByte={setSelectedByteIndex}
          />
        </section>

        <ReferenceTable
          activeInput={input}
          onSelectRow={handleSelectReferenceRow}
          onOpenExplorer={() => {
            setHistoryOpen(false);
            setShortcutsOpen(false);
            setExplorerOpen(true);
          }}
        />

        <div className="sr-only" aria-live="polite" role="status">
          {announcement}
        </div>
      </main>

      <HistoryPanel
        open={historyOpen}
        records={history}
        onClose={handleCloseHistory}
        onRestore={handleRestoreHistory}
        onCopyRecord={handleCopyHistoryRecord}
        onDelete={handleDeleteHistory}
        onClearAll={handleClearAllHistory}
      />

      <AsciiExplorer
        open={explorerOpen}
        onClose={handleCloseExplorer}
        onSelectCharacter={handleSelectReferenceRow}
        onCopyBinary={(binary) => handleCopyValue(binary, 'Binary')}
      />

      <ShortcutsModal open={shortcutsOpen} onClose={handleCloseShortcuts} />

      <IntroScreen appReady={appReady} />
    </div>
  );
};

export default App;
