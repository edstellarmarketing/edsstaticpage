# Edstellar Page Builder — Application Plan

A Next.js application that ingests an existing webpage's content (HTML or DOCX),
analyses its structure into sections, lets the user map each old section onto a
newly-designed section style from a curated library, then generates a brand-new
HTML page — layouts first, content second — for download.

The new-design library is the **Edstellar AI Academy design system** already built
in `newtemplate.html` (navy / lime / paper palette; Sora · Cormorant Garamond ·
DM Sans · DM Mono type system). Each annotated section in that template is a
candidate layout in the library.

---

## 1. Goal & non-goals

**Goal.** Turn any messy/legacy page into an on-brand page by (a) understanding
its sections, (b) letting a human decide the new layout per section, (c)
generating clean HTML.

**Non-goals (v1).**
- No live CMS / hosting — output is a downloadable `.html` file.
- No pixel-perfect import of the *old* design (we keep the *content*, discard the styling).
- No AI image generation in v1 (image slots become placeholders the user fills later).
- No multi-page sites — one page per run.

---

## 2. End-to-end user flow

```
Upload ──► Analyse ──► Review summary ──► Map sections ──► Generate layouts ──► Fill content ──► Preview ──► Download
 (1)         (2)          (3)               (4)               (5)                 (6)             (7)          (8)
```

1. **Upload** — user drops an `.html` or `.docx` file.
2. **Analyse** — server parses the file into an ordered list of *source sections*.
3. **Review summary** — UI shows: total section count + per-section detected
   *content type* (e.g. `text+icon`, `text+stock-image`, `2-column`, `text+framework`).
4. **Map** — for each source section the user picks a *target layout* from the
   new-design library (with previews). Smart defaults are pre-selected from the
   detected type.
5. **Generate layouts** — assemble the chosen layout templates into one document
   skeleton (structure + styles only, placeholder content).
6. **Fill content** — map each source section's extracted text/lists/images into
   the target layout's named slots.
7. **Preview** — rendered result shown in an iframe; user can tweak mappings and regenerate.
8. **Download** — final self-contained `.html` file.

---

## 3. Architecture overview

```
┌─────────────────────────────────────────────────────────────────┐
│ Next.js (App Router)                                              │
│                                                                   │
│  Client (React)                Server (Route Handlers / Actions)  │
│  ─────────────                 ─────────────────────────────────  │
│  • Upload dropzone             • POST /api/parse   → SourceDoc    │
│  • Summary view                • POST /api/classify→ typed sects  │
│  • Mapping board               • POST /api/generate→ output HTML  │
│  • Preview iframe              • (optional) /api/ai-classify      │
│  • Download button                                                │
│                                                                   │
│  State: Zustand store (project = sections + mappings)             │
└─────────────────────────────────────────────────────────────────┘
            │
            ▼
   Section Library (data + templates)
   • taxonomy.ts        — source content-type definitions
   • layouts/*.ts       — new-design layout templates (HTML + slot schema)
   • registry.ts        — maps taxonomy types → recommended layouts
```

State is held client-side per project; parsing/generation are stateless server
calls. No database in v1 (everything in-memory + the uploaded file). Optional v2:
persist projects to a DB so users can resume.

---

## 4. Core data models

```ts
// A section extracted from the uploaded file
interface SourceSection {
  id: string;
  order: number;
  rawHtml: string;            // original markup (html) or reconstructed (docx)
  text: {
    heading?: string;
    subheading?: string;
    body: string[];           // paragraphs
    listItems?: string[];
    eyebrow?: string;
  };
  media: {
    images: { src: string; alt?: string }[];
    icons: number;            // detected icon count
    hasInfographic: boolean;
  };
  detectedType: SectionType;  // see taxonomy
  columnCount: 1 | 2 | 3 | 4 | 5;
  confidence: number;         // 0–1 classifier confidence
}

// Catalogue of content-type "shapes" (the summary vocabulary)
type SectionType =
  | 'hero'
  | 'text-only'
  | 'text+icon'
  | 'text+stock-image'
  | 'text+infographic'
  | 'text+framework'        // structured diagram (e.g. BOT flow)
  | '2-column'
  | '3-column'
  | 'card-grid'             // N cards
  | 'stat-band'             // metric strip
  | 'timeline'
  | 'quote'
  | 'cta'
  | 'footer'
  | 'unknown';

// A target layout from the new-design library
interface LayoutTemplate {
  id: string;                 // e.g. 'acq-framework', 'audience-grid'
  name: string;
  compatibleTypes: SectionType[];
  background: 'paper' | 'paper-warm' | 'near-white' | 'navy' | 'navy-deep' | 'navy-soft';
  previewSvg: string;         // thumbnail for the picker
  slots: SlotSchema[];        // named content slots + limits
  render: (content: FilledSlots) => string;  // → HTML string
}

interface SlotSchema {
  key: string;                // 'headline', 'lede', 'cards[].title'
  kind: 'text' | 'richtext' | 'list' | 'image' | 'repeatable';
  maxChars?: number;          // from the dev-note char limits in newtemplate.html
  required: boolean;
}

// The user's decision for one source section
interface Mapping {
  sourceSectionId: string;
  layoutTemplateId: string;
  slotAssignments: Record<string, string | string[]>;  // slot ← source field
}

interface Project {
  fileName: string;
  sourceSections: SourceSection[];
  mappings: Mapping[];
}
```

---

## 5. The Section Library (new-design layouts)

Derived directly from `newtemplate.html`. Each becomes a `LayoutTemplate` with a
slot schema and char limits already documented in that file's `dev-note` blocks.

| Library id        | Name                    | Background     | Compatible source types          |
|-------------------|-------------------------|----------------|----------------------------------|
| `hero-split`      | Hero (text + visual)    | paper-cream    | `hero`                           |
| `impact-band`     | Keyword strip (4 cells) | navy           | `stat-band`, `text-only`         |
| `mandate-split`   | Quote + stat list       | paper          | `2-column`, `quote`, `stat-band` |
| `what-grid`       | 3-col bordered grid     | navy           | `3-column`, `card-grid`          |
| `acq-framework`   | Callout + 5-col dims     | paper          | `text+framework`, `card-grid`    |
| `indices-grid`    | 3-card grid (1 featured)| near-white     | `card-grid`, `3-column`          |
| `audience-grid`   | 5-col role cards        | paper-warm     | `card-grid`, `text+icon`         |
| `bot-flow`        | 3-step flow + arrows    | navy           | `text+framework`, `timeline`     |
| `paths-academic`  | 3 path cards (featured) | paper          | `3-column`, `card-grid`          |
| `industries-grid` | 3-col sector cells (6)  | near-white     | `card-grid`, `text-only`         |
| `modes-grid`      | Stat-led cards (6)      | paper-warm     | `card-grid`, `stat-band`         |
| `timeline`        | Vertical phase rows     | navy           | `timeline`                       |
| `bench-arch`      | Intro + 2-col + note    | navy-soft      | `2-column`, `card-grid`          |
| `standard-panel`  | Emblem + 5-col dims      | paper          | `text+framework`, `card-grid`    |
| `benefits-split`  | 2-col numbered points   | paper-warm     | `2-column`                       |
| `council-frame`   | Centred statement frame | paper          | `quote`, `text-only`             |
| `apply-cta`       | CTA + 3 action cards    | navy + glow    | `cta`                            |
| `footer-cols`     | 4-col footer            | navy-deep      | `footer`                         |

**Background sequencing rule** (carried over from the template work): when two
adjacent generated sections share a background family, auto-apply the subtle
variation (`near-white #FFFFFF` for light, `#0D1A2E` for dark) so neighbours stay
visually distinct.

---

## 6. Stage detail

### Stage 2 — Parsing (`/api/parse`)

**HTML input**
- Parse with `node-html-parser` or `cheerio`.
- Split into sections by structural cues: `<section>`, `<header>`, `<footer>`,
  top-level `<div>` wrappers, or heading-led blocks (`<h2>` boundaries) as fallback.
- Extract text (headings, paragraphs, lists), images (`<img src/alt>`), and count
  icon-like elements (inline `<svg>`, `<i class>` icon fonts).

**DOCX input**
- Convert with `mammoth` → semantic HTML, then run the same HTML sectioniser.
- DOCX has weaker structure, so lean on heading styles (`Heading 1/2`) as section breaks.

Output: ordered `SourceSection[]` with raw text/media but **no type yet**.

### Stage 2b — Classification (`/api/classify`)

Two-tier, cheap-first:

1. **Heuristic rules** (deterministic, instant):
   - image count + text → `text+stock-image`
   - inline SVG/icon-font near each list item → `text+icon`
   - repeated sibling blocks with equal structure → `card-grid` + `columnCount`
   - large numbers / `%` tokens dominate → `stat-band`
   - date/phase-labelled rows → `timeline`
   - `<blockquote>` / quote punctuation → `quote`
   - mailto / button-heavy tail section → `cta`
2. **AI fallback** (optional, for low-confidence): send the section's text +
   structure summary to Claude (`claude-sonnet-4-6`) with the `SectionType` enum and
   ask for `{type, confidence, reasoning}`. Used only when heuristic confidence < 0.6.

Each section gets `detectedType`, `columnCount`, `confidence`.

### Stage 3 — Summary view (UI)

- Header stat: "**N sections detected**".
- Scrollable list; each row shows order #, detected type chip, column count,
  media badges (🖼 ×2, ◆ icon, 📊 infographic), and confidence bar.
- Inline override: user can correct a misdetected type before mapping.

### Stage 4 — Mapping board (UI)

- Two-column board: **left** = source sections (with detected type), **right** =
  chosen target layout.
- Each source row has a layout picker (dropdown or modal gallery) filtered to
  `compatibleTypes` of the detected type, **recommended layout pre-selected** via
  `registry.ts`.
- Picker shows the `previewSvg` thumbnail + name + background swatch.
- User can also pick "any" layout (show full library) if they want a non-obvious mapping.
- Validation: warn if a source section has more content than the target layout's
  slots/char-limits can hold (offer truncation or a roomier layout).

### Stage 5 — Layout generation

- Build the output skeleton: concatenate each chosen `LayoutTemplate`'s structural
  HTML with **placeholder** content (the same placeholders as `newtemplate.html`).
- Inject the shared `<style>` block + Google Fonts once in `<head>`.
- Apply the adjacent-background variation rule.
- Result: a valid, on-brand but content-less page (essentially a tailored
  `newtemplate.html`).

### Stage 6 — Content fill

- For each mapping, run `slotAssignments` to pour source text/lists/images into the
  layout's named slots via its `render(content)` function.
- Repeatable slots (cards, rows, list items): map source list items 1:1; if counts
  differ, pad with placeholders or drop extras (logged to the user).
- Images: insert `<img>` if source had a usable `src`; otherwise leave the styled
  placeholder slot with the dimension/label guidance.
- Enforce char limits (soft warning, not hard truncation).

### Stage 7 — Preview

- Render generated HTML into a sandboxed `<iframe srcDoc=...>`.
- Side panel: per-section "regenerate" / "change layout" without restarting.
- Toggle: show/hide the dev-guide overlays (boundaries + annotations) — reusing the
  `.dev-label`/`.dev-note` system already in the template.

### Stage 8 — Download

- Serialise the final HTML (inline `<style>`, fonts via CDN `<link>`).
- `Blob` → download as `<original-name>-edstellar.html`.
- Option: "clean export" (strip all dev overlays) vs "annotated export" (keep guides).

---

## 7. Tech stack

| Concern            | Choice                                              |
|--------------------|-----------------------------------------------------|
| Framework          | Next.js 14+ (App Router), TypeScript                |
| Styling (app UI)   | Tailwind CSS + shadcn/ui                            |
| State              | Zustand (single `Project` store)                    |
| HTML parsing       | `cheerio` / `node-html-parser`                      |
| DOCX parsing       | `mammoth`                                           |
| Drag/drop upload   | `react-dropzone`                                    |
| AI classify (opt.) | Anthropic SDK (`claude-sonnet-4-6`), prompt-cached  |
| Output templates   | Plain TS functions returning HTML strings           |
| Preview            | sandboxed `<iframe srcDoc>`                          |
| Download           | client-side `Blob` + `URL.createObjectURL`          |

Server work runs in Route Handlers (or Server Actions) — parsing and generation are
pure functions, easy to unit-test.

---

## 8. Project structure

```
app/
  page.tsx                     # wizard shell (stepper)
  api/
    parse/route.ts             # file → SourceSection[]
    classify/route.ts          # SourceSection[] → typed
    generate/route.ts          # Project → output HTML
components/
  UploadDropzone.tsx
  SummaryList.tsx
  MappingBoard.tsx
  LayoutPicker.tsx
  PreviewFrame.tsx
  DownloadButton.tsx
lib/
  parse/
    html.ts                    # HTML sectioniser
    docx.ts                    # mammoth → html → sectioniser
    sectionize.ts              # shared splitter
  classify/
    heuristics.ts
    aiClassify.ts              # optional
  library/
    taxonomy.ts                # SectionType definitions
    layouts/                   # one file per LayoutTemplate
      heroSplit.ts
      acqFramework.ts
      ...
    registry.ts                # type → recommended layouts
    designSystem.ts            # shared <style> + fonts (from newtemplate.html)
  generate/
    assemble.ts                # layout skeleton + bg-variation rule
    fill.ts                    # slot filling
    serialize.ts               # final HTML doc
store/
  project.ts                   # Zustand
```

---

## 9. Build phases / milestones

**Phase 1 — Foundations (skeleton + library)**
- Extract `newtemplate.html` styles into `designSystem.ts`.
- Author 4–5 `LayoutTemplate`s (hero, card-grid, 2-col, stat-band, cta) with slot schemas.
- Stub the wizard shell + Zustand store.

**Phase 2 — Ingest & analyse**
- HTML parser + sectioniser; DOCX via mammoth.
- Heuristic classifier + summary view with override.

**Phase 3 — Mapping**
- Registry of type→layout recommendations.
- Mapping board + layout picker with previews + validation warnings.

**Phase 4 — Generate & export**
- Assemble layouts (with background-variation rule).
- Slot filling + char-limit checks.
- Preview iframe + clean/annotated download.

**Phase 5 — Polish & optional AI**
- Complete the full 18-layout library.
- AI fallback classifier for low-confidence sections.
- Regenerate-per-section, dev-overlay toggle, truncation handling.

**Phase 6 (v2 ideas)**
- Persist projects (DB) + resume.
- AI-assisted slot mapping (auto-suggest which source field → which slot).
- Multi-page support; theme variants beyond the Edstellar system.

---

## 10. Key risks & mitigations

| Risk                                              | Mitigation                                               |
|---------------------------------------------------|----------------------------------------------------------|
| DOCX has poor section structure                   | Use heading styles as breaks; let user merge/split in UI |
| Misclassified section types                       | Show confidence + allow manual override before mapping   |
| Source content overflows target layout slots      | Char-limit validation + "roomier layout" suggestion      |
| Image `src` are relative/broken in old file       | Detect + fall back to styled placeholder slots           |
| Too many layouts to maintain                       | Single shared design system; templates are thin renderers|
| Content-type taxonomy never perfectly fits a page | `unknown` type → defaults to flexible `text-only` layout |

---

## 11. Definition of done (v1)

- Upload `.html` or `.docx` → see an accurate section summary with types & counts.
- Map every section to a chosen Edstellar layout (with sensible defaults).
- Generate → preview → download a single self-contained, on-brand `.html` file
  whose layouts are populated with the source content.
- Output passes the same quality bar as `newtemplate.html`: 0 console errors,
  responsive, brand-accurate type/colour.
