# HTML Deck: Hardened Masterplan (v3 — Fully Customizable HTML)

## 1. Goal & 2-Step Workflow
Replace PPT/PPTX with plain HTML/CSS/JS decks that open directly from `file://` with networking off.
- **Step 1 (once):** Antigravity builds the entire `engine/`, `vendor/`, and `tools/` folders.
- **Step 2 (every talk):** The owner edits **only `index.html`** and has **full freedom to customize every slide** (layout, columns, alignment, spacing, colours, typography, cards, tables, SVGs, images, PDFs, videos, speaker notes) purely in HTML — never touching CSS or JavaScript.

Three slide types only: `front`, `content`, `end`.

## 2. Hard Rules (Security & Offline Only — Zero Rigid Layout Locks)
- Works by double-clicking `index.html` (`file://`) with networking off.
- Classic `<script>` tags only, one `window.Deck` namespace. No ES modules, local `fetch()`, frameworks, build steps, or CDNs.
- Engine scripts (`stage.js`, `nav.js`, `media.js`, `pdf.js`, `presenter.js`, `print.js`) register functions only and make **zero** DOM mutations at load time. Only `boot.js` runs initialization.
- All slides live in `index.html`. All asset paths are relative.
- **Still forbidden** for offline/security safety: `<source>`, `<track>`, `<iframe>`, and CSS `url()`.
- **Allowed for full customization:** Any number/order of HTML elements inside any slide (no rigid child-count errors!), HTML utility classes, `data-*` slide attributes, inline `<svg>`, and **per-slide inline `style="..."` attributes** when the owner wants one-off tweaks (never use `style="...url(...)"`).
- Default interface palette comes from Section 7 tokens (WCAG 2.1 checked); owner media and explicit per-slide overrides keep the owner's choices.
- Out of scope for v1: animations, transitions, visual editor, PPTX import.

## 3. Folder Structure
```text
html-deck/
  AGENTS.md  HTML_DECK_MASTERPLAN.md  KICKOFF_PROMPT.md
  index.html                  # the ONLY file you ever edit
  engine/ tokens.css stage.css layouts.css print.css
          core.js stage.js nav.js media.js pdf.js presenter.js print.js boot.js
  vendor/ pdf.min.js pdf.worker.min.js LICENSE
  assets/ chart.png demo.mp4 demo.jpg paper.pdf paper.pdf.js
  tools/  pdf2js.html pack.html
```
Vendor files: `npm pack pdfjs-dist@3.11.174`; copy `legacy/build/pdf.min.js`, `legacy/build/pdf.worker.min.js`, and `LICENSE` from the **exact same tarball**.

## 4. Built-In HTML Customization System (`layouts.css`)
Every `<section class="slide">` is a fixed `1920x1080` canvas scaled cleanly to any screen. Inside any slide, the owner can mix **any HTML** freely:

### Slide-Level `data-*` Attributes (optional)
| Attribute | Values | Effect |
|---|---|---|
| `data-type` | `front`, `content` (default), `end` | Base visual template (`front` = vertical-center cover, `content` = normal slide, `end` = dark closing slide) |
| `data-layout` | `free` (default), `text`, `split`, `media`, `full`, `center` | Starting layout preset (`free` = clean vertical stack allowing any number of children!) |
| `data-pad` | `none`, `tight` (48px), `normal` (96px 120px), `wide` (140px 180px) | Slide padding |
| `data-bg` | `bg`, `front`, `end`, `panel`, `sage`, `rose`, or any CSS color | Slide background override |
| `data-color` | `text`, `muted`, `inverse`, `accent`, `accent-end`, or any CSS color | Slide text color override |
| `data-align` | `left`, `center`, `right` | Horizontal text alignment |
| `data-valign` | `top`, `middle`, `bottom` | Vertical content alignment |

### Ready-to-Use HTML Utility Classes
- **Grids & stacks:** `.stack` (vertical flex, gap 24px), `.row` (horizontal flex, gap 36px, wraps), `.grid-2`, `.grid-3`, `.grid-4` (equal CSS grids, gap 36px), `.fill` (`flex: 1; min-height: 0`), `.center` (centered both ways), `.spacer` (`flex: 1`).
- **Boxes & accents:** `.card` (`--panel` bg, `--radius`, 36px padding), `.chip` (`--chip-sage` inline pill), `.chip-rose` (`--chip-rose` inline pill), `.divider` (decorative `--rule` line), `.note-box` (left `--accent` bar + `--panel` bg).
- **Typography:** `.big` (`64px`), `.huge` (`104px`), `.small` (`--fs-small`, `26px`), `.muted` (`--text-muted`, use on `--bg`), `.accent` (`--accent`, large headings/graphics), `.bold`, `.mono`.
- **Media:** `<figure>` + `<img>` + optional `<figcaption>` auto-fits without overflowing; inline `<svg>` inherits `currentColor`.
- **Per-slide one-offs:** Inline `style="..."` works directly on any slide or element (e.g. `style="grid-template-columns: 2fr 1fr; gap: 60px"`). `boot.js` blocks only `url(...)` inside `style`.

## 5. Stage & Layout CSS (`engine/stage.css` + `layouts.css`)
```css
#viewport { position: fixed; inset: 0; overflow: hidden; background: var(--letterbox); }
#stage { position: absolute; left: 50%; top: 50%; width: 1920px; height: 1080px; }
.slide {
  position: absolute; inset: 0; box-sizing: border-box; padding: 96px 120px;
  overflow: hidden; display: flex; flex-direction: column; visibility: hidden; gap: 32px;
  background: var(--bg); color: var(--text);
  font-family: var(--font); font-size: var(--fs-body); line-height: 1.4;
}
.slide.active { visibility: visible; }
.slide > * { min-width: 0; min-height: 0; margin: 0; }
.slide h1 { font-size: var(--fs-title); line-height: 1.08; color: var(--text); }
.slide h2 { font-size: var(--fs-h2); line-height: 1.15; color: var(--accent); }
.slide[data-type="end"] h2 { color: var(--accent-end); }
.slide .subtitle { font-size: 44px; line-height: 1.25; }
.slide .meta { font-size: var(--fs-small); line-height: 1.3; }
.slide img, .slide video { max-width: 100%; max-height: 100%; object-fit: contain; }
.slide figure { display: flex; flex-direction: column; gap: 12px; width: 100%; flex: 1; min-height: 0; }
.slide figure > img, .slide figure > video { flex: 1; min-height: 0; width: 100%; height: auto; display: block; object-fit: contain; }
.slide figcaption { flex: 0 0 auto; font-size: var(--fs-small); }
.pdf { position: relative; display: flex; flex-direction: column; width: 100%; flex: 1; min-height: 0; }
.pdf-stage { position: relative; flex: 1; min-height: 0; }
.print-only { display: none !important; }
.notes { display: none; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
```
Never hide slides with `display: none` (PDF boxes would measure `0x0`). Always toggle `slide.inert = !active` and `slide.setAttribute('aria-hidden', String(!active))` alongside `.active`. Keep `.controls`, `.blank`, `.warn-badge`, `.error-overlay`, and `.sr-only` as siblings of `#stage` inside `#viewport` — **never** inside `#stage`.

## 6. Hardened Engine Behaviour & `boot.js` Init Order
1. **Validate first** (non-blocking for layout freedom):
   - Fatal errors: forbidden `<source>`, `<track>`, `<iframe>`, `url(` in inline styles; invalid `data-pdf` name (must match `[a-z0-9-]+`) or missing PDF data; `data-page` out of PDF page range; `<video>` missing `poster`.
   - Soft warnings (console + `.warn-badge`): missing `alt` on `<img>`; first slide not `front` or last slide not `end`; slide or child overflow (`scrollHeight > clientHeight + 1` or horizontal overflow) after waiting for images (`load`, `error`, or `img.complete`).
2. `Deck.stage.init()` — `translate(-50%,-50%) scale(Math.min(innerWidth/1920, innerHeight/1080))` on `#stage`, updated on `resize` and `fullscreenchange`.
3. `Deck.media.init()` — add `<img class="print-only">` posters beside videos; blur `<video>` **only on `pointerup`** (keeps keyboard video controls accessible); handle `data-autoplay` + `muted`; pause on slide leave; catch rejected `play()`.
4. `Deck.pdf.init()` — single centralized `Deck.openPdf(name)` calling `getDocument({ data: Uint8Array, isEvalSupported: false })` (CVE-2024-4367 mitigation for `pdfjs-dist@3.11.174`). Catch/ignore `RenderingCancelledException`. Backing canvas capped at `Math.min(stageScale * devicePixelRatio, 2)`. Render with `intent: 'print'`.
5. `Deck.nav.init()` — keys below, `#/n` hash routing, `inert`/`aria-hidden`, `aria-live="polite"` announcer, controls auto-hide (3 s), `.catch()` on `requestFullscreen()`.
6. `Deck.presenter.init()` — `S` opens `#presenter` via `window.open(..., 'deck-presenter')`, `postMessage({ app:'deck', ... }, '*')`, `try/catch` around `event.source.opener === window`, wall-clock `Date.now() - startMs` timer (immune to Chrome 88+ tab throttling), `ready` heartbeat on load + `visibilitychange` + 1 s interval.
7. Run overflow + `alt` warnings.

**Key Map (`nav.js`):**
- `ArrowRight`, `ArrowDown`, `Space`, `PageDown` → next (`preventDefault()`)
- `ArrowLeft`, `ArrowUp`, `PageUp`, `Backspace` → previous (`preventDefault()`)
- `Home`, `End` → first / last
- Digits + `Enter` → jump (`1..totalSlides`, buffer clears after 1.5 s; out-of-range clears silently)
- `[`, `]` → previous / next PDF page
- `K` → play/pause video (no-op if no `<video>` on active slide)
- `B`, `.` (`Period`) → toggle blank screen (`--letterbox` overlay) — Logitech R400/R800 clicker safe
- `Escape` → exit blank screen
- `F`, `S`, `P` → fullscreen, presenter, print (`Promise.allSettled` + 8 s timeout)

Ignore keys inside `input`, `textarea`, `select`, `contenteditable`, or focused `<video>` (except `K`). Ignore Ctrl/Meta/Alt combos except `Ctrl/Cmd+P`.

## 7. Design Tokens & Default WCAG 2.1 Guardrails
```css
:root {
  --bg: #F4E8D8; --bg-front: #F1D6D0; --bg-end: #4A4143; --panel: #E8D8C5;
  --text: #4A4143; --text-muted: #596B73; --text-inverse: #F4E8D8;
  --accent: #A65F5B; --accent-end: #E5B77E;
  --chip-sage: #B7C6B8; --chip-rose: #E8B7B9;
  --rule: #C2B8A6; --letterbox: #4A4143; --focus: #4A4143;
  --font: system-ui, "Segoe UI", Roboto, sans-serif;
  --fs-title: 104px; --fs-h2: 64px; --fs-body: 36px; --fs-small: 26px;
  --radius: 16px;
}
.slide[data-type="end"] { --focus: var(--accent-end); }
```
- `--text` on `--bg`/`--bg-front`/`--panel`: `7.08–8.17:1` (AAA).
- `--text-inverse` on `--bg-end`: `8.17:1` (AAA).
- `--accent-end` on `--bg-end`: `5.36:1` (AA).
- `--text-muted` **only** on `--bg` (`4.60:1` AA; fails on `--bg-front` `4.04:1` and `--panel` `3.99:1`).
- `--accent` **only** for large headings/graphics (`3.42–3.94:1`; never put `--text-inverse` on `--accent`).
- `--rule` is **decorative only** (`1.41–1.62:1`; use `--text` or `--focus` for interactive borders).

## 8. Print CSS (`engine/print.css`) & Tools
```css
@page { size: 20in 11.25in; margin: 0; }
html, body { margin: 0; }
#viewport { position: static; overflow: visible !important; }
#stage { position: static; width: auto !important; height: auto !important; transform: none !important; }
.slide {
  position: relative !important; inset: auto !important;
  width: 1920px; height: 1080px; visibility: visible !important;
  overflow: hidden; break-inside: avoid; break-after: page;
  print-color-adjust: exact; -webkit-print-color-adjust: exact;
}
.slide:last-child { break-after: auto; }
.pdf { position: relative; }
.pdf canvas:not(.print-only), .pdf .bar, .controls, .warn-badge, .blank, .error-overlay, .sr-only { display: none !important; }
.pdf canvas.print-only { display: block !important; position: absolute; inset: 0; width: 100% !important; height: 100% !important; object-fit: contain; }
.slide video { display: none !important; }
.slide img.print-only { display: block !important; width: 100%; height: 100%; object-fit: contain; }
```
- Export from **Chrome/Edge** (Margins: None, Background graphics: On).
- **`tools/pdf2js.html`**: Convert PDF → `name.pdf.js` calling `Deck.pdfData("name","<base64>")`; show exact `<script>` line and `<div class="pdf">` tag to paste.
- **`tools/pack.html`**: `<input webkitdirectory>` → single self-contained `.html` using `DOMParser` (+ `<!doctype html>`), safe JS escaping (`</script`, `<!--`), missing-file abort, `>50 MB` warning, and lazy `Blob`-URL decoding for large packed MP4 videos.

## 9. Verification Checklist (Step 1 Completion)
Antigravity runs all checks on both `http://localhost` and `file://` (Wi-Fi off) before handing back:
- Letterboxes cleanly at 4:3, 16:9, 21:9; freeform multi-element slides, 2/3-col grids, `<figure>`+`<figcaption>`, and per-slide inline `style`/`data-*` overrides all render cleanly without false validation errors.
- Every key works (including `.`, `Escape`, `Backspace`, digit jumps); `Tab` skips inactive slides; broken images don't hang overflow checks.
- Video pauses on slide change; keyboard user can Tab into controls; `K` is a no-op on non-video slides.
- 4-page sample PDF renders sharp on page 3 with zero `RenderingCancelledException` errors.
- Presenter view syncs both ways with covered audience window and wall-clock timer (log tested/untested browsers on `file://`).
- Print exports **exactly 1 PDF page per slide** via `P` and Chrome/Edge Print menu; corrupt PDF doesn't deadlock `P`.
- `tools/pack.html` produces a single `.html` that works offline in an empty folder (PDF, video seeking, presenter).
