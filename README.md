# BitParse

A focused, light-mode binary conversion utility built with React and TypeScript. BitParse converts base-2 binary sequences into unsigned decimal integers (`BigInt`-safe), hexadecimal values, and standard 7-bit ASCII text — paired with an interactive bit visualizer, per-character byte breakdowns, persistent conversion history, and a searchable ASCII explorer.

---

## Overview

BitParse is designed for students learning number systems, developers inspecting byte values, and anyone who needs fast, transparent base-2 conversion without clutter. Every representation derives from a single pure conversion module (`src/utils/binaryUtils.ts`), ensuring results remain synchronized across the primary output, multi-format table, visualizer, and breakdown views.

---

## Key Features

- **Dual Conversion Modes:** Switch cleanly between `To Number` (unsigned decimal integer) and `To Letter (ASCII)` (strict 8-bit byte decoding).
- **BigInt Precision:** Handles arbitrarily large binary sequences without floating-point overflow or precision loss.
- **Multi-Format Preview:** View synchronized **Binary**, **Decimal**, **Hexadecimal**, and **ASCII** representations with per-row copy actions.
- **Automatic 8-Bit Grouping:** Toggle between `8-bit Grouped` and `Continuous` display without altering the underlying binary value; incomplete trailing bits are isolated clearly.
- **Interactive Bit Visualizer:** Click any bit (`≤ 64` bits) to toggle `0 ↔ 1` and watch every output, equation, and preview update immediately.
- **Per-Character Byte Breakdown:** Inspect each byte's binary, decimal, hexadecimal, and ASCII character mapping. Selecting a byte highlights its 8 bits in the visualizer.
- **Improved Error Intelligence:** Reports exact 1-based positions for invalid characters, enforces 8-bit grouping in ASCII mode, preserves valid complete bytes when trailing groups are incomplete, and offers non-destructive quick actions (`Switch to Decimal`, `Remove invalid characters`, `Clear input`).
- **Persistent Conversion History:** Right-side slide-over drawer (full-width on mobile) backed by `localStorage` (`bitparse.history.v1`, latest 50 conversions), with deduplication, restore, copy, individual deletion, and inline clear-all confirmation.
- **ASCII Reference Explorer:** Searchable standard 7-bit ASCII table (`0–127`) with Printable (`32–126`), Control (`0–31`, `127`), and All filters, binary copy, and click-to-load into the converter.
- **Keyboard Shortcuts:** Platform-aware `Ctrl`/`⌘` shortcuts (`Enter`, `Shift+C`, `Backspace`, `1`, `2`, `Esc`) plus an accessible shortcuts reference modal.
- **Session Intro Animation:** Plays a `4.625s` full-viewport intro video once per browser session (`sessionStorage`), with reduced-motion skipping, autoplay/error fallbacks, and clean framing that crops the embedded bottom-right watermark.
- **Accessible & Responsive:** Semantic HTML, labeled inputs, `aria-live="polite"` status/error announcements, plain open `0` typography, and responsive layouts verified across `1440px`, `1280px`, `768px`, and `375px`.

---

## Screenshots

| Empty State (1440px) | Decimal Mode & Visualizer (1280px) |
| --- | --- |
| ![BitParse empty state](docs/screenshots/empty-state.png) | ![BitParse decimal mode](docs/screenshots/decimal-mode.png) |

| ASCII Mode & Byte Breakdown (1280px) | Incomplete Byte Error Intelligence (1280px) |
| --- | --- |
| ![BitParse ASCII mode](docs/screenshots/ascii-mode.png) | ![BitParse error intelligence](docs/screenshots/error-intelligence.png) |

| Conversion History Drawer (1280px) | ASCII Reference Explorer (1280px) |
| --- | --- |
| ![BitParse history drawer](docs/screenshots/history-drawer.png) | ![BitParse ASCII explorer](docs/screenshots/ascii-explorer.png) |

### Mobile Layout (375px)

<p align="center">
  <img src="docs/screenshots/mobile-layout.png" alt="BitParse mobile layout" width="320" />
</p>

---

## Technologies Used

- **React 18** + **TypeScript 5**
- **Vite 6** (build tooling & dev server)
- **CSS Custom Properties** (zero CSS framework dependencies)
- **Space Grotesk** & **JetBrains Mono** typography (with plain unslashed `0` override)
- **Browser APIs:** `BigInt`, `localStorage`, `sessionStorage`, Clipboard API, HTML5 Video

---

## Installation

Prerequisites: **Node.js 20+** (or 22 LTS) and **npm**.

```bash
git clone https://github.com/himakaredara/bitparse.git
cd bitparse
npm install
```

---

## Running Locally

Start the development server:

```bash
npm run dev
```

Type-check and build for production:

```bash
npm run typecheck
npm run build
npm run preview
```

### Zero-Build Preview

You can also open `standalone.html` directly in a modern browser without installing Node.js. Keep `public/intro/bitparse-intro.mp4` alongside it if you want the intro video to play.

---

## How Binary-to-Decimal Conversion Works

Each binary digit represents a power of 2 based on its zero-indexed position from right to left. Only active `1` bits contribute to the sum:

```text
Input:  1010
        │││└─ 2⁰ = 1  (0 × 1 = 0)
        ││└── 2¹ = 2  (1 × 2 = 2)
        │└─── 2² = 4  (0 × 4 = 0)
        └──── 2³ = 8  (1 × 8 = 8)

Result: 8 + 2 = 10
```

BitParse strips visual whitespace and parses the full sequence with JavaScript's `BigInt('0b' + bits)` so large integers never lose precision. The same `BigInt` value is converted to uppercase hexadecimal via `.toString(16)`.

---

## How Binary-to-ASCII Conversion Works

In ASCII mode, BitParse requires complete **8-bit bytes**. Each byte is evaluated as an unsigned integer from `0` to `255` and mapped against standard **7-bit ASCII (`0–127`)**:

```text
Input:  01001000 01101001

Byte 1: 01001000 → 64 + 8 = 72             → 0x48 → H
Byte 2: 01101001 → 64 + 32 + 8 + 1 = 105   → 0x69 → i

ASCII Output:         Hi
Whole-Sequence Value: 18537 (decimal) · 4869 (hex)
```

- Printable ASCII spans decimals `32` (`Space`) through `126` (`~`).
- Control characters (`0–31` and `127`) are identified by standard abbreviations (`LF`, `CR`, `ESC`, `DEL`, etc.) with a non-printable warning.
- Values `128–255` are explicitly flagged as outside standard 7-bit ASCII.

---

## Project Structure

```text
bitparse/
├── public/
│   └── intro/
│       └── bitparse-intro.mp4    # Full-viewport session intro animation
├── docs/
│   └── screenshots/              # Verified UI screenshots for documentation
├── src/
│   ├── components/
│   │   ├── AsciiExplorer.tsx     # Searchable 0–127 ASCII reference drawer
│   │   ├── BinaryInput.tsx       # Monospace input, counter, examples, error actions
│   │   ├── BitBreakdown.tsx      # Positional & connected per-byte breakdown tables
│   │   ├── BitVisualizer.tsx     # Clickable bit toggles with byte-group framing
│   │   ├── ConverterToggle.tsx   # Accessible mode segmented control
│   │   ├── HistoryPanel.tsx      # Slide-over localStorage history drawer
│   │   ├── IntroScreen.tsx       # Dynamic-duration intro video overlay
│   │   ├── MultiFormatPreview.tsx# Binary / Decimal / Hex / ASCII rows & grouping toggle
│   │   ├── ReferenceTable.tsx    # Collapsible quick-reference table
│   │   ├── ResultPanel.tsx       # Primary output readout, warnings, Copy Result
│   │   └── ShortcutsModal.tsx    # Platform-aware keyboard shortcuts modal
│   ├── utils/
│   │   ├── binaryUtils.ts        # Pure parsing, BigInt, hex, grouping & ASCII logic
│   │   └── historyUtils.ts       # Safe localStorage history persistence (max 50)
│   ├── App.tsx                   # State coordination, shortcuts & drawers
│   ├── index.css                 # Design tokens, typography & responsive styles
│   └── main.tsx                  # React entry point
├── index.html                    # Vite HTML entry
├── standalone.html               # Build-free single-page mirror
├── vercel.json                   # Vercel Vite deployment configuration
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## Future Improvements

- Permanently re-encode `bitparse-intro.mp4` with `ffmpeg` to crop the bottom watermark natively and reduce file size further.
- Add automated unit tests (e.g. Vitest) and CI checks for `src/utils/binaryUtils.ts` and `src/utils/historyUtils.ts`.
- Optional reverse mode (`Text / Decimal → Binary`) if expanded beyond base-2 input in the future.
