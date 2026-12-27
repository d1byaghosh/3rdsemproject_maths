# HTML Deck Project — Agent Instructions

Read `HTML_DECK_MASTERPLAN.md` before any work. It is the specification.

## Goal & 2-Step Workflow
- The owner wants to **customize every slide freely in `index.html` ONLY** — never editing CSS or JavaScript.
- Build the entire `engine/`, `vendor/`, and `tools/` in one clean pass, verify against Section 9, and hand back a working starter `index.html`.
- Do not edit `HTML_DECK_MASTERPLAN.md`. If anything is wrong or unclear, flag it and ask.
- Report exact tests/commands run and every browser you could not test on `file://`.

## Hard Rules (Offline & Security)
- Must work by double-clicking `index.html` (`file://`) with networking off.
- Classic `<script>` tags only, one `window.Deck` namespace. No ES modules, local `fetch()`, frameworks, build steps, or CDNs.
- All slides live in `index.html`; all asset paths are relative.
- **Forbidden** in deck markup/CSS: `<source>`, `<track>`, `<iframe>`, and CSS `url()` (including inside inline `style="..."`).
- **Allowed for full customization:** Any number/order of HTML elements inside any slide (no rigid child-count errors!), built-in utility classes, slide-level `data-*` attributes (`data-bg`, `data-color`, `data-align`, `data-valign`, `data-pad`, `data-layout`), inline `<svg>`, and per-slide inline `style="..."` attributes (as long as they contain no `url(`).
- Out of scope for v1: animations, transitions, visual editor, PPTX import.
- All overlays (`.controls`, `.blank`, `.warn-badge`, `.error-overlay`, `.sr-only` announcer) must live as siblings of `#stage` inside `#viewport` — **never** inside `#stage`.

## Script Lifecycle & `boot.js` Init Order
Engine scripts (`stage.js`, `nav.js`, `media.js`, `pdf.js`, `presenter.js`, `print.js`) must **register functions only** and perform **zero** top-level DOM mutations.

Only `boot.js` executes initialization, in this exact order:
1. Validate forbidden elements/attrs (`<source>`, `<track>`, `<iframe>`, `url(` in `style`), `data-pdf` names/data, `data-page` range, and `<video poster>`. Never reject valid multi-element freeform slides!
2. `Deck.stage.init()` — apply `#stage` scale transform and bind `resize` / `fullscreenchange`.
3. `Deck.media.init()` — insert `<img class="print-only">` posters beside videos; blur `<video>` **only on `pointerup`**; enforce `data-autoplay` + `muted`.
4. `Deck.pdf.init()` — build `.pdf-stage` + bar inside each `.pdf`, render active page and scale-2 `print-only` canvas via centralized `Deck.openPdf(name)`.
5. `Deck.nav.init()` — bind keys (including `.` blank key, `Escape`, `Backspace` `preventDefault()`), `#/n` hash routing, `inert`/`aria-hidden`, `aria-live="polite"` announcer, controls auto-hide (3 s), and `.catch()` on `requestFullscreen()`.
6. `Deck.presenter.init()` — in `#presenter`, skip URL hash writes and media playback; send `ready` on load, `visibilitychange` (visible), and 1 s interval; use `Date.now() - startMs` for elapsed time.
7. Run soft warnings (overflow, missing `alt`, first!=front / last!=end) after waiting on all `<img>` elements (resolve on `load`, `error`, or `img.complete`).

## Security, PDF & Print Guardrails
- Pin matching `pdf.min.js` and `pdf.worker.min.js` from `pdfjs-dist@3.11.174` (last classic UMD build; no 3.x backport for CVE-2024-4367).
- Route **all** PDF opens through one `Deck.openPdf(name)` helper that always passes `{ data: Uint8Array, isEvalSupported: false }`.
- Catch and ignore `err && err.name === 'RenderingCancelledException'`.
- Cap canvas backing scale at `Math.min(stageScale * devicePixelRatio, 2)` and render with `intent: 'print'`.
- Wrap `event.source.opener === window` in `try/catch` in `presenter.js`.
- Use `@page { size: 20in 11.25in; margin: 0; }` and `.slide:last-child { break-after: auto; }` in `print.css`, and wait for PDFs with `Promise.allSettled` + 8 s timeout before `window.print()`.

## Default Design Tokens & WCAG 2.1 Guardrails
- Build `tokens.css` using Section 7 defaults with no added shadows.
- `--text-muted` **only** on `--bg` (`4.60:1`). `--accent` **only** for large headings (`>=64px`) and graphics (`3.42–3.94:1`). `--rule` is **decorative only** (`1.41–1.62:1`). Controls use `--panel` with `--text` (`7.08:1`).
- Keep `visibility: hidden` (never `display: none`) on inactive slides so PDF boxes stay measurable, and toggle `slide.inert = !active` + `aria-hidden` alongside `.active`.
- Make `K` a no-op when the active slide has no `<video>`, and validate digit jumps strictly within `1..totalSlides`.
