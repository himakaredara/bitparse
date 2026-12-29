/**
 * BitParse — Safe localStorage persistence for conversion history.
 * Stores only base-2 conversion records (max 50 entries).
 */

import type { ConversionMode, ConversionResult } from './binaryUtils';

export const HISTORY_STORAGE_KEY = 'bitparse.history.v1';
export const MAX_HISTORY_ITEMS = 50;

export interface HistoryRecord {
  id: string;
  input: string;
  normalizedBits: string;
  mode: ConversionMode;
  result: string;
  copyText: string;
  canCopy: boolean;
  createdAt: string;
}

function isValidRecord(value: unknown): value is HistoryRecord {
  if (!value || typeof value !== 'object') return false;
  const rec = value as Record<string, unknown>;
  return (
    typeof rec.id === 'string' &&
    rec.id.length > 0 &&
    typeof rec.input === 'string' &&
    rec.input.length > 0 &&
    typeof rec.normalizedBits === 'string' &&
    (rec.mode === 'number' || rec.mode === 'ascii') &&
    typeof rec.result === 'string' &&
    typeof rec.copyText === 'string' &&
    typeof rec.canCopy === 'boolean' &&
    typeof rec.createdAt === 'string' &&
    !Number.isNaN(Date.parse(rec.createdAt))
  );
}

/**
 * Loads and validates stored history records from localStorage.
 * Safely returns an empty array if storage is missing, blocked, or corrupted.
 */
export function loadHistory(): HistoryRecord[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidRecord).slice(0, MAX_HISTORY_ITEMS);
  } catch {
    return [];
  }
}

/**
 * Persists history records to localStorage without throwing on quota/privacy errors.
 */
export function saveHistory(records: HistoryRecord[]): void {
  try {
    const trimmed = records.slice(0, MAX_HISTORY_ITEMS);
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Storage unavailable (private mode or quota reached); fail silently.
  }
}

function createRecordId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Builds a storable HistoryRecord from a successful conversion result.
 * Returns null for empty or error results.
 */
export function buildHistoryRecord(result: ConversionResult): HistoryRecord | null {
  if (result.status !== 'success') return null;

  if (result.mode === 'number') {
    return {
      id: createRecordId(),
      input: result.rawInput,
      normalizedBits: result.normalizedBits,
      mode: 'number',
      result: result.decimal,
      copyText: result.copyText,
      canCopy: true,
      createdAt: new Date().toISOString(),
    };
  }

  return {
    id: createRecordId(),
    input: result.rawInput,
    normalizedBits: result.normalizedBits,
    mode: 'ascii',
    result: result.canCopy ? result.copyText : result.chunks.map((c) => (c.isOutOfRange ? `?${c.decimal}` : c.displayLabel)).join(''),
    copyText: result.copyText,
    canCopy: result.canCopy,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Inserts a new successful record at the top of the list, deduplicating
 * matching mode + raw input (or matching normalized bits when identical)
 * and enforcing MAX_HISTORY_ITEMS.
 */
export function upsertHistoryRecord(
  current: HistoryRecord[],
  incoming: HistoryRecord,
): HistoryRecord[] {
  const withoutDuplicate = current.filter(
    (item) => !(item.mode === incoming.mode && item.input === incoming.input),
  );
  return [incoming, ...withoutDuplicate].slice(0, MAX_HISTORY_ITEMS);
}

/**
 * Formats an ISO timestamp into a concise readable date and time label.
 */
export function formatHistoryTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}
