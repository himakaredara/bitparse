/**
 * BitParse — Pure Base-2 conversion, grouping, bit-toggling,
 * validation, hex/decimal/ASCII calculations, and ASCII standard table.
 * Zero UI or framework dependencies.
 */

export type ConversionMode = 'number' | 'ascii';

export interface ExamplePreset {
  id: string;
  label: string;
  input: string;
  mode: ConversionMode;
  preview: string;
}

export interface ReferenceRow {
  binary: string;
  decimal: number;
  hex: string;
  display: string;
  name: string;
  isControl: boolean;
  isPrintable: boolean;
}

export interface InvalidCharOccurrence {
  char: string;
  label: string;
  position: number; // 1-based index in raw input
}

export interface BinaryGroupInfo {
  completeBytes: string[];
  incompleteBits: string;
  groupedDisplay: string;
  continuousDisplay: string;
  totalBits: number;
  hasIncomplete: boolean;
}

export interface ByteGroupSummary {
  index: number;
  bits: string;
  startBitIndex: number; // 0-based index inside normalizedBits
  isComplete: boolean;
  decimal: number | null;
  hex: string | null;
  char: string;
  displayLabel: string;
  description: string;
  isPrintable: boolean;
  isSpace: boolean;
  isControl: boolean;
  isOutOfRange: boolean;
  controlName?: string;
  activeExponents: number[];
  activeValues: number[];
  sumEquation: string;
}

export interface NumberBitTerm {
  bit: '0' | '1';
  bitIndex: number; // 0-based left-to-right index in normalizedBits
  exponent: number; // power of 2 position (right-to-left)
  powerValue: string; // 2^exponent
  contribution: string; // powerValue if bit === '1', else '0'
  isActive: boolean;
}

export interface MultiFormatPreviewData {
  binaryContinuous: string;
  binaryGrouped: string;
  decimal: string;
  hex: string;
  asciiText: string | null;
  asciiDisplay: string;
  asciiCopyText: string | null;
  asciiStatus: 'ready' | 'control' | 'out-of-range' | 'incomplete';
  asciiNote?: string;
}

export interface NumberConversionSuccess {
  status: 'success';
  mode: 'number';
  rawInput: string;
  normalizedBits: string;
  bitCount: number;
  grouping: BinaryGroupInfo;
  decimal: string;
  hex: string;
  terms: NumberBitTerm[];
  showTiles: boolean;
  activePowers: Array<{ exponent: number; value: string }>;
  totalActiveBits: number;
  truncatedTerms: boolean;
  equation: string;
  copyText: string;
  multiFormat: MultiFormatPreviewData;
  bytes: ByteGroupSummary[];
}

export interface AsciiConversionSuccess {
  status: 'success';
  mode: 'ascii';
  rawInput: string;
  normalizedBits: string;
  bitCount: number;
  byteCount: number;
  grouping: BinaryGroupInfo;
  decimal: string; // whole-sequence unsigned integer (BigInt)
  hex: string; // whole-sequence hex (BigInt)
  chunks: ByteGroupSummary[];
  text: string;
  copyText: string;
  canCopy: boolean;
  warnings: string[];
  infoNotes: string[];
  hasControlChars: boolean;
  hasOutOfRange: boolean;
  summaryTag: string;
  multiFormat: MultiFormatPreviewData;
}

export interface EmptyConversionResult {
  status: 'empty';
  mode: ConversionMode;
  bitCount: 0;
}

export type ValidationErrorType = 'invalid-chars' | 'incomplete-chunks';

export type ErrorSuggestionAction = 'switch-to-number' | 'remove-invalid' | 'clear';

export interface ErrorSuggestion {
  label: string;
  action: ErrorSuggestionAction;
}

export interface ErrorConversionResult {
  status: 'error';
  mode: ConversionMode;
  errorType: ValidationErrorType;
  title: string;
  detail: string;
  message: string;
  invalidChars: string[];
  invalidOccurrences: InvalidCharOccurrence[];
  completeBytes: ByteGroupSummary[];
  incompleteGroups: Array<{ groupNumber: number; bits: string; missingBits: number }>;
  bitCount: number;
  suggestions: ErrorSuggestion[];
}

export type ConversionResult =
  | EmptyConversionResult
  | ErrorConversionResult
  | NumberConversionSuccess
  | AsciiConversionSuccess;

export const EXAMPLE_PRESETS: readonly ExamplePreset[] = [
  {
    id: 'ascii-a',
    label: '01000001 → A',
    input: '01000001',
    mode: 'ascii',
    preview: 'A',
  },
  {
    id: 'num-10',
    label: '1010 → 10',
    input: '1010',
    mode: 'number',
    preview: '10',
  },
  {
    id: 'ascii-hi',
    label: '01001000 01101001 → Hi',
    input: '01001000 01101001',
    mode: 'ascii',
    preview: 'Hi',
  },
];

const ASCII_CONTROL_NAMES: Readonly<Record<number, { abbr: string; name: string }>> = {
  0: { abbr: 'NUL', name: 'Null' },
  1: { abbr: 'SOH', name: 'Start of Heading' },
  2: { abbr: 'STX', name: 'Start of Text' },
  3: { abbr: 'ETX', name: 'End of Text' },
  4: { abbr: 'EOT', name: 'End of Transmission' },
  5: { abbr: 'ENQ', name: 'Enquiry' },
  6: { abbr: 'ACK', name: 'Acknowledge' },
  7: { abbr: 'BEL', name: 'Bell' },
  8: { abbr: 'BS', name: 'Backspace' },
  9: { abbr: 'HT', name: 'Horizontal Tab' },
  10: { abbr: 'LF', name: 'Line Feed (Newline)' },
  11: { abbr: 'VT', name: 'Vertical Tab' },
  12: { abbr: 'FF', name: 'Form Feed' },
  13: { abbr: 'CR', name: 'Carriage Return' },
  14: { abbr: 'SO', name: 'Shift Out' },
  15: { abbr: 'SI', name: 'Shift In' },
  16: { abbr: 'DLE', name: 'Data Link Escape' },
  17: { abbr: 'DC1', name: 'Device Control 1' },
  18: { abbr: 'DC2', name: 'Device Control 2' },
  19: { abbr: 'DC3', name: 'Device Control 3' },
  20: { abbr: 'DC4', name: 'Device Control 4' },
  21: { abbr: 'NAK', name: 'Negative Acknowledge' },
  22: { abbr: 'SYN', name: 'Synchronous Idle' },
  23: { abbr: 'ETB', name: 'End of Transmission Block' },
  24: { abbr: 'CAN', name: 'Cancel' },
  25: { abbr: 'EM', name: 'End of Medium' },
  26: { abbr: 'SUB', name: 'Substitute' },
  27: { abbr: 'ESC', name: 'Escape' },
  28: { abbr: 'FS', name: 'File Separator' },
  29: { abbr: 'GS', name: 'Group Separator' },
  30: { abbr: 'RS', name: 'Record Separator' },
  31: { abbr: 'US', name: 'Unit Separator' },
  127: { abbr: 'DEL', name: 'Delete' },
};

function buildStandardAsciiTable(): ReferenceRow[] {
  const rows: ReferenceRow[] = [];
  for (let code = 0; code <= 127; code++) {
    const binary = code.toString(2).padStart(8, '0');
    const hex = code.toString(16).toUpperCase().padStart(2, '0');
    const ctrl = ASCII_CONTROL_NAMES[code];
    if (ctrl) {
      rows.push({
        binary,
        decimal: code,
        hex,
        display: ctrl.abbr,
        name: ctrl.name,
        isControl: true,
        isPrintable: false,
      });
    } else if (code === 32) {
      rows.push({
        binary,
        decimal: code,
        hex,
        display: 'Space',
        name: 'Space',
        isControl: false,
        isPrintable: true,
      });
    } else {
      const ch = String.fromCharCode(code);
      rows.push({
        binary,
        decimal: code,
        hex,
        display: ch,
        name: describePrintableAscii(code, ch),
        isControl: false,
        isPrintable: true,
      });
    }
  }
  return rows;
}

function describePrintableAscii(code: number, ch: string): string {
  if (code === 32) return 'SPACE';
  if (code >= 65 && code <= 90) return `UPPERCASE LATIN ${ch}`;
  if (code >= 97 && code <= 122) return `LOWERCASE LATIN ${ch}`;
  if (code >= 48 && code <= 57) return `DIGIT ${ch}`;
  return `ASCII SYMBOL ${ch}`;
}

export const STANDARD_ASCII_TABLE: readonly ReferenceRow[] = buildStandardAsciiTable();

export const REFERENCE_ROWS: readonly ReferenceRow[] = [
  STANDARD_ASCII_TABLE[10], // LF (10)
  STANDARD_ASCII_TABLE[32], // Space (32)
  STANDARD_ASCII_TABLE[48], // '0' (48)
  STANDARD_ASCII_TABLE[65], // 'A' (65)
  STANDARD_ASCII_TABLE[72], // 'H' (72)
  STANDARD_ASCII_TABLE[97], // 'a' (97)
  STANDARD_ASCII_TABLE[105], // 'i' (105)
];

const MAX_TILE_BITS = 16;
const MAX_DISPLAY_ACTIVE_TERMS = 24;

function formatCharForError(ch: string): string {
  const code = ch.codePointAt(0) ?? 0;
  if (code < 32 || code === 127) {
    return `U+${code.toString(16).toUpperCase().padStart(4, '0')}`;
  }
  return ch;
}

/**
 * Finds all invalid character occurrences (anything other than '0', '1', or whitespace)
 * along with their 1-based positions inside the raw input.
 */
export function findInvalidOccurrences(input: string): InvalidCharOccurrence[] {
  const occurrences: InvalidCharOccurrence[] = [];
  let pos = 1;
  for (const ch of input) {
    if (ch !== '0' && ch !== '1' && !/\s/.test(ch)) {
      occurrences.push({
        char: ch,
        label: formatCharForError(ch),
        position: pos,
      });
    }
    pos += 1;
  }
  return occurrences;
}

export function findInvalidCharacters(input: string): string[] {
  const seen = new Set<string>();
  const invalid: string[] = [];
  for (const occ of findInvalidOccurrences(input)) {
    if (!seen.has(occ.char)) {
      seen.add(occ.char);
      invalid.push(occ.char);
    }
  }
  return invalid;
}

export function formatInvalidCharsParts(
  invalidChars: string[],
  occurrences: InvalidCharOccurrence[],
): { title: string; detail: string } {
  const formatted = invalidChars.map((ch) => `'${formatCharForError(ch)}'`);
  const title =
    formatted.length === 1
      ? `Invalid character ${formatted[0]} detected.`
      : `Invalid characters ${formatted.join(', ')} detected.`;

  let posText = '';
  if (occurrences.length === 1) {
    posText = ` at position ${occurrences[0].position}`;
  } else if (occurrences.length > 1) {
    const positions = occurrences.slice(0, 4).map((o) => o.position).join(', ');
    const more = occurrences.length > 4 ? ` (+${occurrences.length - 4} more)` : '';
    posText = ` at positions ${positions}${more}`;
  }

  return {
    title,
    detail: `Enter only 0s and 1s (found${posText}). Spaces may be used to separate bytes.`,
  };
}

export function formatInvalidCharsMessage(invalidChars: string[]): string {
  const parts = formatInvalidCharsParts(invalidChars, []);
  return `${parts.title} ${parts.detail}`;
}

/**
 * Strips all characters except '0', '1', and whitespace (for explicit user action).
 */
export function stripInvalidCharacters(rawInput: string): string {
  return rawInput.replace(/[^01\s]/g, '');
}

/**
 * Groups a normalized binary string into 8-bit bytes without altering the underlying value.
 */
export function groupBinaryBytes(normalizedBits: string): BinaryGroupInfo {
  const completeBytes: string[] = [];
  const fullLength = Math.floor(normalizedBits.length / 8) * 8;
  for (let i = 0; i < fullLength; i += 8) {
    completeBytes.push(normalizedBits.slice(i, i + 8));
  }
  const incompleteBits = normalizedBits.slice(fullLength);
  const groupedDisplay = incompleteBits
    ? completeBytes.length > 0
      ? `${completeBytes.join(' ')} ${incompleteBits}`
      : incompleteBits
    : completeBytes.join(' ');

  return {
    completeBytes,
    incompleteBits,
    groupedDisplay,
    continuousDisplay: normalizedBits,
    totalBits: normalizedBits.length,
    hasIncomplete: incompleteBits.length > 0,
  };
}

/**
 * Toggles the bit at the given 0-based index (counting only '0' and '1' digits)
 * while preserving the user's whitespace separators.
 */
export function toggleBitAt(rawInput: string, targetBitIndex: number): string {
  let seenBits = 0;
  const chars = Array.from(rawInput);
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === '0' || ch === '1') {
      if (seenBits === targetBitIndex) {
        chars[i] = ch === '0' ? '1' : '0';
        break;
      }
      seenBits += 1;
    }
  }
  return chars.join('');
}

export function formatBitCounter(bitCount: number): string {
  if (bitCount === 0) return '0 bits';
  const bitLabel = bitCount === 1 ? '1 bit' : `${bitCount} bits`;
  if (bitCount % 8 === 0) {
    const bytes = bitCount / 8;
    const byteLabel = bytes === 1 ? '1 byte' : `${bytes} bytes`;
    return `${bitLabel} · ${byteLabel}`;
  }
  return bitLabel;
}

export function toSuperscript(value: number): string {
  const map: Record<string, string> = {
    '0': '⁰',
    '1': '¹',
    '2': '²',
    '3': '³',
    '4': '⁴',
    '5': '⁵',
    '6': '⁶',
    '7': '⁷',
    '8': '⁸',
    '9': '⁹',
  };
  return String(value)
    .split('')
    .map((digit) => map[digit] ?? digit)
    .join('');
}

function buildByteSummary(bits: string, index: number, startBitIndex: number): ByteGroupSummary {
  const isComplete = bits.length === 8;
  const activeExponents: number[] = [];
  const activeValues: number[] = [];
  for (let i = 0; i < bits.length; i++) {
    if (bits[i] === '1') {
      const exp = bits.length - 1 - i;
      activeExponents.push(exp);
      activeValues.push(2 ** exp);
    }
  }

  if (!isComplete) {
    const partialDec = parseInt(bits, 2);
    return {
      index,
      bits,
      startBitIndex,
      isComplete: false,
      decimal: partialDec,
      hex: partialDec.toString(16).toUpperCase(),
      char: '',
      displayLabel: `Incomplete (${bits.length}/8 bits)`,
      description: `Needs ${8 - bits.length} more ${8 - bits.length === 1 ? 'bit' : 'bits'} to complete an 8-bit ASCII byte`,
      isPrintable: false,
      isSpace: false,
      isControl: false,
      isOutOfRange: false,
      activeExponents,
      activeValues,
      sumEquation: activeValues.length > 0 ? `${activeValues.join(' + ')} = ${partialDec}` : '0 = 0',
    };
  }

  const decimal = parseInt(bits, 2);
  const hex = decimal.toString(16).toUpperCase().padStart(2, '0');
  const sumEquation = activeValues.length > 0 ? `${activeValues.join(' + ')} = ${decimal}` : '0 = 0';

  if (decimal > 127) {
    return {
      index,
      bits,
      startBitIndex,
      isComplete: true,
      decimal,
      hex,
      char: '',
      displayLabel: `Out of range (${decimal})`,
      description: `Decimal ${decimal} exceeds standard 7-bit ASCII (0–127)`,
      isPrintable: false,
      isSpace: false,
      isControl: false,
      isOutOfRange: true,
      activeExponents,
      activeValues,
      sumEquation,
    };
  }

  const control = ASCII_CONTROL_NAMES[decimal];
  if (control) {
    return {
      index,
      bits,
      startBitIndex,
      isComplete: true,
      decimal,
      hex,
      char: String.fromCharCode(decimal),
      displayLabel: control.abbr,
      description: `${control.name} (control character)`,
      isPrintable: false,
      isSpace: false,
      isControl: true,
      isOutOfRange: false,
      controlName: control.abbr,
      activeExponents,
      activeValues,
      sumEquation,
    };
  }

  const ch = String.fromCharCode(decimal);
  const isSpace = decimal === 32;
  return {
    index,
    bits,
    startBitIndex,
    isComplete: true,
    decimal,
    hex,
    char: ch,
    displayLabel: isSpace ? 'Space' : ch,
    description: describePrintableAscii(decimal, ch),
    isPrintable: true,
    isSpace,
    isControl: false,
    isOutOfRange: false,
    activeExponents,
    activeValues,
    sumEquation,
  };
}

function buildMultiFormatPreview(
  normalizedBits: string,
  bigValue: bigint,
  grouping: BinaryGroupInfo,
): MultiFormatPreviewData {
  const decimal = bigValue.toString(10);
  const hex = bigValue.toString(16).toUpperCase();

  if (grouping.hasIncomplete || grouping.completeBytes.length === 0) {
    return {
      binaryContinuous: grouping.continuousDisplay,
      binaryGrouped: grouping.groupedDisplay,
      decimal,
      hex,
      asciiText: null,
      asciiDisplay: `Requires 8-bit groups (${normalizedBits.length} bits entered)`,
      asciiCopyText: null,
      asciiStatus: 'incomplete',
      asciiNote: 'Pad or separate into complete 8-bit bytes for ASCII decoding.',
    };
  }

  const summaries = grouping.completeBytes.map((b, i) => buildByteSummary(b, i, i * 8));
  const hasOutOfRange = summaries.some((c) => c.isOutOfRange);
  const hasControl = summaries.some((c) => c.isControl);
  const allOutOfRange = summaries.every((c) => c.isOutOfRange);

  const display = summaries
    .map((c) => {
      if (c.isPrintable) return c.char;
      if (c.isControl) return `[${c.controlName}]`;
      return `[?${c.decimal}]`;
    })
    .join('');

  return {
    binaryContinuous: grouping.continuousDisplay,
    binaryGrouped: grouping.groupedDisplay,
    decimal,
    hex,
    asciiText: summaries.map((c) => (c.isPrintable ? c.char : '')).join(''),
    asciiDisplay: display,
    asciiCopyText: allOutOfRange ? null : display,
    asciiStatus: hasOutOfRange ? 'out-of-range' : hasControl ? 'control' : 'ready',
    asciiNote: hasOutOfRange
      ? 'Contains byte(s) > 127 outside standard 7-bit ASCII.'
      : hasControl
        ? 'Contains non-printable ASCII control character(s).'
        : undefined,
  };
}

/**
 * Converts validated binary input to an unsigned decimal integer using BigInt.
 */
export function convertBinaryToNumber(rawInput: string): ConversionResult {
  const trimmed = rawInput.trim();
  if (trimmed.length === 0) {
    return { status: 'empty', mode: 'number', bitCount: 0 };
  }

  const occurrences = findInvalidOccurrences(rawInput);
  if (occurrences.length > 0) {
    const invalidChars = findInvalidCharacters(rawInput);
    const parts = formatInvalidCharsParts(invalidChars, occurrences);
    return {
      status: 'error',
      mode: 'number',
      errorType: 'invalid-chars',
      title: parts.title,
      detail: parts.detail,
      message: `${parts.title} ${parts.detail}`,
      invalidChars,
      invalidOccurrences: occurrences,
      completeBytes: [],
      incompleteGroups: [],
      bitCount: 0,
      suggestions: [
        { label: 'Remove invalid characters', action: 'remove-invalid' },
        { label: 'Clear input', action: 'clear' },
      ],
    };
  }

  const normalizedBits = rawInput.replace(/\s+/g, '');
  const bitCount = normalizedBits.length;
  const bigValue = BigInt(`0b${normalizedBits}`);
  const decimal = bigValue.toString(10);
  const hex = bigValue.toString(16).toUpperCase();
  const grouping = groupBinaryBytes(normalizedBits);

  const showTiles = bitCount <= MAX_TILE_BITS;
  const terms: NumberBitTerm[] = [];
  const activePowers: Array<{ exponent: number; value: string }> = [];
  let totalActiveBits = 0;

  for (let i = 0; i < bitCount; i++) {
    const bit = normalizedBits[i] as '0' | '1';
    const exponent = bitCount - 1 - i;
    const isActive = bit === '1';

    if (isActive) {
      totalActiveBits += 1;
      if (activePowers.length < MAX_DISPLAY_ACTIVE_TERMS) {
        activePowers.push({
          exponent,
          value: (2n ** BigInt(exponent)).toString(10),
        });
      }
    }

    if (showTiles) {
      const powerValue = (2n ** BigInt(exponent)).toString(10);
      terms.push({
        bit,
        bitIndex: i,
        exponent,
        powerValue,
        contribution: isActive ? powerValue : '0',
        isActive,
      });
    }
  }

  const truncatedTerms = totalActiveBits > MAX_DISPLAY_ACTIVE_TERMS;
  const displayLeft =
    normalizedBits.length <= 32
      ? normalizedBits
      : `${normalizedBits.slice(0, 12)}…${normalizedBits.slice(-8)} (${bitCount} bits)`;

  let equation: string;
  if (totalActiveBits === 0) {
    equation = `${displayLeft} = 0`;
  } else if (truncatedTerms) {
    const preview = activePowers
      .slice(0, 4)
      .map((p) => (p.value.length > 10 ? `2${toSuperscript(p.exponent)}` : p.value))
      .join(' + ');
    equation = `${displayLeft} = ${preview} + … (${totalActiveBits} active powers of 2) = ${decimal}`;
  } else {
    const rhs = activePowers
      .map((p) => (bitCount <= 20 ? p.value : `2${toSuperscript(p.exponent)}`))
      .join(' + ');
    equation = `${displayLeft} = ${rhs} = ${decimal}`;
  }

  const bytes: ByteGroupSummary[] = grouping.completeBytes.map((b, i) =>
    buildByteSummary(b, i, i * 8),
  );
  if (grouping.incompleteBits) {
    bytes.push(
      buildByteSummary(
        grouping.incompleteBits,
        bytes.length,
        grouping.completeBytes.length * 8,
      ),
    );
  }

  return {
    status: 'success',
    mode: 'number',
    rawInput: trimmed,
    normalizedBits,
    bitCount,
    grouping,
    decimal,
    hex,
    terms,
    showTiles,
    activePowers,
    totalActiveBits,
    truncatedTerms,
    equation,
    copyText: decimal,
    multiFormat: buildMultiFormatPreview(normalizedBits, bigValue, grouping),
    bytes,
  };
}

/**
 * Converts validated binary input to standard 7-bit ASCII text.
 * Strictly requires complete 8-bit groups.
 */
export function convertBinaryToAscii(rawInput: string): ConversionResult {
  const trimmed = rawInput.trim();
  if (trimmed.length === 0) {
    return { status: 'empty', mode: 'ascii', bitCount: 0 };
  }

  const occurrences = findInvalidOccurrences(rawInput);
  if (occurrences.length > 0) {
    const invalidChars = findInvalidCharacters(rawInput);
    const parts = formatInvalidCharsParts(invalidChars, occurrences);
    return {
      status: 'error',
      mode: 'ascii',
      errorType: 'invalid-chars',
      title: parts.title,
      detail: parts.detail,
      message: `${parts.title} ${parts.detail}`,
      invalidChars,
      invalidOccurrences: occurrences,
      completeBytes: [],
      incompleteGroups: [],
      bitCount: 0,
      suggestions: [
        { label: 'Remove invalid characters', action: 'remove-invalid' },
        { label: 'Clear input', action: 'clear' },
      ],
    };
  }

  const tokens = trimmed.split(/\s+/);
  const normalizedBits = tokens.join('');
  const bitCount = normalizedBits.length;

  // Validate strict 8-bit grouping per token (or continuous stream)
  const completeBytes: ByteGroupSummary[] = [];
  const incompleteGroups: Array<{ groupNumber: number; bits: string; missingBits: number }> = [];
  let runningBitIndex = 0;

  if (tokens.length === 1) {
    const single = tokens[0];
    const fullCount = Math.floor(single.length / 8);
    for (let i = 0; i < fullCount; i++) {
      completeBytes.push(buildByteSummary(single.slice(i * 8, i * 8 + 8), i, i * 8));
    }
    const rem = single.slice(fullCount * 8);
    if (rem.length > 0) {
      incompleteGroups.push({
        groupNumber: fullCount + 1,
        bits: rem,
        missingBits: 8 - rem.length,
      });
    }
  } else {
    tokens.forEach((token, idx) => {
      if (token.length % 8 === 0) {
        for (let offset = 0; offset < token.length; offset += 8) {
          completeBytes.push(
            buildByteSummary(token.slice(offset, offset + 8), completeBytes.length, runningBitIndex + offset),
          );
        }
      } else {
        const rem = token.length % 8;
        incompleteGroups.push({
          groupNumber: idx + 1,
          bits: token,
          missingBits: 8 - rem,
        });
      }
      runningBitIndex += token.length;
    });
  }

  if (incompleteGroups.length > 0) {
    const first = incompleteGroups[0];
    const title =
      incompleteGroups.length === 1
        ? 'Incomplete byte detected.'
        : `${incompleteGroups.length} incomplete byte groups detected.`;
    const detail =
      tokens.length === 1 && completeBytes.length === 0
        ? `ASCII conversion requires groups of exactly 8 bits. Add ${first.missingBits} more ${first.missingBits === 1 ? 'bit' : 'bits'} to complete '${first.bits}'.`
        : `ASCII conversion requires groups of exactly 8 bits. Group ${first.groupNumber} ('${first.bits}') has ${first.bits.length % 8} bits and needs ${first.missingBits} more ${first.missingBits === 1 ? 'bit' : 'bits'}.`;

    return {
      status: 'error',
      mode: 'ascii',
      errorType: 'incomplete-chunks',
      title,
      detail,
      message: `${title} ${detail}`,
      invalidChars: [],
      invalidOccurrences: [],
      completeBytes,
      incompleteGroups,
      bitCount,
      suggestions: [
        { label: 'Switch to Decimal', action: 'switch-to-number' },
        { label: 'Clear input', action: 'clear' },
      ],
    };
  }

  const grouping = groupBinaryBytes(normalizedBits);
  const bigValue = BigInt(`0b${normalizedBits}`);
  const decimal = bigValue.toString(10);
  const hex = bigValue.toString(16).toUpperCase();

  const hasControlChars = completeBytes.some((c) => c.isControl);
  const hasOutOfRange = completeBytes.some((c) => c.isOutOfRange);
  const allOutOfRange = completeBytes.every((c) => c.isOutOfRange);

  const warnings: string[] = [];
  if (hasControlChars) {
    const ctrlChunks = completeBytes.filter((c) => c.isControl);
    const controlList = ctrlChunks
      .map((c) => `${c.controlName} (${c.decimal})`)
      .filter((value, index, self) => self.indexOf(value) === index)
      .join(', ');
    warnings.push(
      `Non-printable ASCII control character${ctrlChunks.length > 1 ? 's' : ''} detected: ${controlList}.`,
    );
  }

  if (hasOutOfRange) {
    const outChunks = completeBytes.filter((c) => c.isOutOfRange);
    const outList = outChunks
      .map((c) => String(c.decimal))
      .filter((value, index, self) => self.indexOf(value) === index)
      .join(', ');
    warnings.push(
      `Value${outChunks.length > 1 ? 's' : ''} ${outList} ${outChunks.length > 1 ? 'are' : 'is'} greater than 127 and outside standard 7-bit ASCII (0–127).`,
    );
  }

  const text = completeBytes.map((c) => (c.isPrintable ? c.char : '')).join('');
  const copyText = completeBytes
    .map((c) => {
      if (c.isPrintable) return c.char;
      if (c.isControl) return `[${c.controlName}]`;
      return `[?${c.decimal}]`;
    })
    .join('');

  let summaryTag: string;
  if (completeBytes.length === 1) {
    summaryTag = completeBytes[0].isOutOfRange
      ? 'OUTSIDE ASCII (0–127)'
      : completeBytes[0].isControl
        ? `CONTROL · ${completeBytes[0].controlName}`
        : completeBytes[0].description;
  } else {
    summaryTag = `${completeBytes.length} BYTES`;
  }

  return {
    status: 'success',
    mode: 'ascii',
    rawInput: trimmed,
    normalizedBits,
    bitCount,
    byteCount: completeBytes.length,
    grouping,
    decimal,
    hex,
    chunks: completeBytes,
    text,
    copyText,
    canCopy: !allOutOfRange,
    warnings,
    infoNotes: [],
    hasControlChars,
    hasOutOfRange,
    summaryTag,
    multiFormat: buildMultiFormatPreview(normalizedBits, bigValue, grouping),
  };
}

export function convertBinary(rawInput: string, mode: ConversionMode): ConversionResult {
  return mode === 'number'
    ? convertBinaryToNumber(rawInput)
    : convertBinaryToAscii(rawInput);
}
