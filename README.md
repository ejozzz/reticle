<p align="center">
  <img src="./assets/reticle-wordmark.svg" alt="Reticle — Optical DOM &amp; Visual Taste Auditor" width="420" />
</p>

<h3 align="center">Deterministic UI craft verification, optical telemetry overlays, and cross-agent design intelligence that stops coding agents from shipping AI slop.</h3>

<p align="center">
  <strong>v0.3.0</strong> · <strong>31 Deterministic Rules</strong> · <strong>12 Human-Taste Genomes</strong> · <strong>7 MCP Tools</strong> · <strong>100% Benchmark Precision/Recall</strong> · MIT License
</p>

<p align="center">
  <code>npx -y reticle-ui</code>
</p>

---

## Why Reticle Exists

Prompting a coding agent to *"make it clean, modern, and production-grade"* routinely produces the same measurable defects: off-grid spacing drift, flat typography, card-inside-card nesting, competing primary CTAs, cliché purple gradients, sluggish transitions, clipped labels, missing accessible names, broken mobile viewports, and layout shifts that look passable in a static screenshot and fall apart in real use.

**Reticle converts subjective visual taste into deterministic geometry, perceptual `OKLCH` color math, runtime telemetry, optical debug overlays, interactive state probing, and dependency-ordered repair plans.**

### The 10-Layer Verification Pipeline

1. **Computed DOM Geometry** — Extracts exact spacing entropy (`4px`/`8px` grid adherence), left-edge alignment axes, typography hierarchy contrast ratios, and above-the-fold ink-to-whitespace density from live `getComputedStyle()` and `getBoundingClientRect()`.
2. **Perceptual `OKLCH` Color & Contrast Math** — Converts CSS colors (including Color 4 `oklch()`, `oklab()`, `hsl()`, `color-mix()`) into `OKLCH` to enforce surface lightness stepping (`ΔL`), chroma restraint, hue limits, and WCAG contrast.
3. **12 Human-Taste Design Genomes** — Parameterizes aesthetics across 12 opinionated design schools (plus custom `extends` genomes in `reticle.config.json`) so anti-slop rules never collapse every app into the same generic SaaS template.
4. **Anti-Slop, Clipping & Accessibility Detectors** — Catches nested cards, competing CTAs, drop-shadow mud, neon/purple gradients, placeholder leaks, exact Canvas `measureText()` resting-state clipping (`RESIL-05`), sibling overlap (`STRUCT-04`), missing accessible names/form labels (`A11Y-01`), heading skips (`A11Y-02`), undersized touch targets (`CRAFT-03`), mixed SVG icon strokes (`CRAFT-04`), and live runtime/console errors (`RESIL-06`).
5. **Motion Physics & Perceived Speed Traces** — Lints CSS transition easing/duration/GPU-composited properties and captures multi-frame paint timelines (`100ms`, `500ms`, `1500ms`), `CLS`, and Time-to-Meaningful-Data (`TTMD`).
6. **Optical Telemetry Overlays & 2x Landmark Crops** — Injects alignment axes, spacing grids, and badges onto Playwright captures and slices crisp 2x DPR crops (`header`, `nav`, `main`, `aside`, `table`, `dialog`).
7. **State, Interactive Journey & Mobile (`390×844`) Fuzzing** — Tests default, empty, hostile unbroken-string overflow, `900px` split-screen, `390×844` mobile + touch targets, declarative click-journeys (`--journey`), and automatic safe modal/tab probing (`--probe-states`) with `Escape`-to-close verification.
8. **Cross-Route Consistency & Source-File Hints** — Crawls multiple routes to catch border-radius, canvas surface, font, and icon-stroke drift, and resolves offending DOM selectors back to workspace `file:line` locations.
9. **4-Phase Repair DAG, Reference Diffing & Per-Route Latching** — Emits a strict repair sequence (`Foundation → Structure → Resilience → Craft`), runs zero-dependency Canvas 2D pairwise reference PNG pixel diffing (`--reference-dir`), and latches baselines **per route** in `.reticle/latch.json`.
10. **20-Fixture Golden Eval Benchmark** — Every rule is precision/recall gated against 12 high-craft fixtures (covering every built-in genome) and 8 AI-slop fixtures at **100.0% precision / 100.0% recall / 0 false positives**.

---

## Quick Start

### Install & Run via npm (Recommended)

```bash
# Run directly with zero install (auto-detects local dev server & Design Genome)
npx -y reticle-ui

# Or install globally so `reticle` and `reticle-mcp` are always on PATH
npm install -g reticle-ui

# Or add as a project devDependency
npm install -D reticle-ui
```

> Reticle auto-detects installed system **Edge** or **Chrome** if Playwright's bundled Chromium isn't installed yet (`npx playwright install chromium` installs Chromium explicitly).

### Everyday Usage

> If installed globally with `npm install -g reticle-ui`, replace `npx -y reticle-ui` with `reticle`.

```bash
# Zero-config: auto-detects running local dev server & Design Genome, captures overlays + fuzz + latch
npx -y reticle-ui

# Recommend the best Human-Taste Design Genome for a new app prompt
npx -y reticle-ui pick "restaurant counter POS ordering app"

# Print ready-to-paste OKLCH starter tokens for any genome
npx -y reticle-ui tokens --genome warm-hospitality

# Automatically discover & audit safe modals/tabs and verify Escape closes dialogs
npx -y reticle-ui http://localhost:5190 --probe-states --open

# Live watch mode: re-audit automatically on file save (600ms debounce)
npx -y reticle-ui watch http://localhost:5190

# Full multi-route audit with declarative click journeys & reference pixel diffing
npx -y reticle-ui http://localhost:5190 \
  --routes /,/settings,/analytics \
  --genome telemetry-dark \
  --journey ./journey.json \
  --reference-dir ./refs \
  --out .reticle/reports
```

### Build From Source (Contributors)

```bash
git clone https://github.com/ejozzz/reticle.git
cd reticle
npm install
npm run build
```

---

## CLI Reference

| Command | Description |
| :--- | :--- |
| `reticle [url]` *(default: `audit`)* | Run a full optical, geometry, OKLCH, fuzz, mobile, a11y, runtime & overlay audit. Auto-detects local dev servers when `url` is omitted. |
| `reticle pick "<description>"` | Deterministically recommend the best Human-Taste Design Genome (with confidence, reason & alternatives) for a plain-English app prompt. |
| `reticle watch [url]` | Watch workspace UI files (`.html`, `.css`, `.tsx`, `.jsx`, `.ts`, `.js`, `.vue`, `.svelte`) and re-audit on save. |
| `reticle genomes` | List all 12 Human-Taste Design Genomes with polarity, taste profile, and exact mathematical bounds (`--json` supported). |
| `reticle tokens -g <genome>` | Emit ready-to-paste `OKLCH` CSS custom properties, typography scale, spacing tokens, and `:focus-visible` rules. |
| `reticle init` | Create `reticle.config.json` and install the bundled cross-agent skill into `.reticle/skills/reticle`. |
| `reticle latch` | Inspect the persisted per-route regression latch baseline (`.reticle/latch.json`). |
| `reticle bench` | Run the 20-fixture Golden Eval Benchmark (`--json` supported). |
| `reticle mcp` | Start the zero-dependency stdio MCP server (`reticle-mcp`). |

### Key `audit` Flags

| Flag | Default | Purpose |
| :--- | :---: | :--- |
| `-g, --genome <id>` | `auto` | Genome ID, custom genome name, or `auto` inference. |
| `-r, --routes <paths>` | single URL | Comma-separated routes to crawl (enables cross-route consistency rules). |
| `--probe-states` | `false` | Safely click modal/tab triggers, audit opened dialogs, and verify `Escape` closes them. |
| `--journey <path>` | — | Path to a JSON array of `click`/`fill`/`press`/`wait` journey steps. |
| `--reference-dir <dir>` | — | Directory of gold-standard `<slug>.png` reference images for Canvas 2D pixel diffing. |
| `--overlay` / `--no-overlay` | `--overlay` | Capture optical telemetry overlay, 3-frame paint timeline, and 2x landmark crops. |
| `--fuzz` / `--no-fuzz` | `--fuzz` | Run hostile 48+ char text fuzzing, `900px` split-screen, and `390×844` mobile sweeps. |
| `--latch` / `--no-latch` | `--latch` | Enforce monotonic per-route regression latching against `.reticle/latch.json`. |
| `--update-latch` | `false` | Force-update `.reticle/latch.json` when intentionally switching genomes or baselines. |
| `--min-score <n>` | `80` | Minimum passing score (`0..100`). |
| `--format <type>` | `terminal` | Output format: `terminal`, `markdown`, or `json`. |
| `--open` | `false` | Open the generated standalone HTML Optical Report in your default browser. |

---

## 12 Human-Taste Design Genomes

| Genome ID | Polarity | Grid | Max Chroma | Shadows / Blur | Taste & Best For |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **`dense-desktop`** | `either` | `4px` | `0.16` | `<= 2` (`18px`) | Precision workstation — IDEs, ops consoles, trading tools |
| **`telemetry-dark`** | `dark` | `4px` | `0.18` | `<= 2` (`20px`) | Night-shift mission control — observability, DevTools, AI monitors |
| **`swiss-editorial`** | `either` | `8px` | `0.14` | `<= 1` (`12px`) | International typographic clarity — docs, blogs, reading apps |
| **`tactile-light`** | `light` | `4px` | `0.17` | `<= 3` (`22px`) | Daylight studio utility — productivity, SaaS workspaces |
| **`warm-hospitality`** | `light` | `4px` | `0.18` | `<= 3` (`20px`) | Counter-ready warmth — cafés, restaurant/QSR POS, retail ordering |
| **`neo-brutalist`** | `either` | `4px` | `0.20` | `<= 2` (`4px`) | Poster-sharp graphic utility — `2px` ink borders, `0px`-blur offset shadows |
| **`quiet-luxury`** | `either` | `8px` | `0.10` | `<= 1` (`10px`) | Architectural gallery calm — luxury commerce, studios, private wealth |
| **`industrial-mono`** | `either` | `4px` | `0.19` | `<= 1` (`8px`) | Machined hardware faceplate — audio/hardware tools, CLI web consoles |
| **`soft-consumer`** | `light` | `4px` | `0.18` | `<= 3` (`24px`) | Friendly everyday companion — consumer web apps, health/wellness |
| **`editorial-dark`** | `dark` | `8px` | `0.14` | `<= 1` (`16px`) | Cinematic evening gallery — film/music, photography, portfolios |
| **`organic-craft`** | `light` | `8px` | `0.13` | `<= 2` (`16px`) | Tactile craft & botanical calm — roasters, journals, sustainable brands |
| **`fintech-ledger`** | `either` | `4px` | `0.15` | `<= 2` (`14px`) | Audited institutional precision — banking, accounting, payroll, treasury |

### `reticle.config.json` & Custom Genomes

Extend any built-in genome with your brand's exact thresholds:

```json
{
  "genome": "my-brand",
  "baseUrl": "http://127.0.0.1:5173",
  "routes": ["/", "/settings"],
  "minScore": 85,
  "autoProbe": true,
  "overlay": true,
  "fuzz": true,
  "customGenomes": {
    "my-brand": {
      "extends": "fintech-ledger",
      "name": "Acme Finance Design System",
      "color": {
        "maxAccentChroma": 0.12,
        "maxDistinctSaturatedHues": 2,
        "minBodyContrast": 4.8,
        "minLargeContrast": 3.2,
        "minSurfaceLightnessStep": 0.025
      }
    }
  }
}
```

---

## All 31 Deterministic Rules (4-Phase Repair DAG)

Reticle groups findings into a strict dependency order so fixing tokens never destabilizes layout fixes made earlier:

- **Phase 1 — Foundation:** `FOUND-01` (Spacing grid & entropy), `FOUND-02` (Typography hierarchy), `FOUND-03` (WCAG contrast), `FOUND-04` (`OKLCH` chroma & hue budget), `FOUND-05` (Font family discipline), `FOUND-06` (Canvas polarity & surface ΔL step), `XROUTE-03` (Cross-route font drift).
- **Phase 2 — Structure:** `STRUCT-01` (Left-edge alignment axes), `STRUCT-02` (Above-the-fold ink density), `STRUCT-03` (Border-radius entropy), `STRUCT-04` (Sibling element overlap), `SLOP-01` (Card-in-card nesting), `SLOP-03` (Competing primary CTAs, modal-aware), `A11Y-02` (Heading hierarchy skips & duplicate `<h1>`), `XROUTE-01` (Cross-route radius drift), `XROUTE-02` (Cross-route canvas tone drift).
- **Phase 3 — Resilience:** `RESIL-01` (Horizontal overflow), `RESIL-02` (`CLS` & `TTMD`), `RESIL-03` (Broken media/SVGs), `RESIL-04` (Hostile 48+ char text, blank empty states, `900px` split-screen & `390px` mobile overflow), `RESIL-05` (Resting-state clipping via exact Canvas `measureText()`), `RESIL-06` (Uncaught page errors & `console.error`, filtering benign `favicon.ico` 404s), `SLOP-05` (Placeholder/template copy leaks), `A11Y-01` (Missing accessible names & form labels).
- **Phase 4 — Craft:** `CRAFT-01` (Motion easing, duration & GPU-composited properties), `CRAFT-02` (Keyboard `:focus-visible` rings), `CRAFT-03` (Undersized desktop/mobile touch targets), `CRAFT-04` (Single-route SVG icon stroke consistency), `SLOP-02` (AI-cliché neon/purple gradients), `SLOP-04` (Drop-shadow mud), `XROUTE-04` (Cross-route icon stroke drift).

---

## Interactive Click Journeys & Reference Pixel Diffing

### Declarative Click Journey (`journey.json`)

```json
[
  { "name": "Open New Entry Modal", "action": "click", "selector": "#btn-new-entry", "waitMs": 150 },
  { "name": "Switch To Income", "action": "click", "selector": "button[data-entry-type='income']", "waitMs": 120 },
  { "name": "Close Modal", "action": "press", "key": "Escape", "waitMs": 120 }
]
```

Pass `--journey ./journey.json` to audit every intermediate state, capture step screenshots, and detect modal-scoped violations (`dialogOpen` & `escapeCloses`).

### Pairwise Reference Diffing

Place gold-standard PNGs inside `./refs/` named after each route slug (e.g. `index.png`, `settings.png`) and run with `--reference-dir ./refs`. Reticle generates a red-highlighted `<slug>-diff.png` and mismatch percentage using Chromium's native Canvas 2D API with zero extra native dependencies.

---

## AI Coding Agent & MCP Integration

Connect Reticle's zero-dependency stdio MCP server (`reticle-mcp`) to Claude Code, Cursor, Antigravity, or Gemini CLI with zero clone required:

```json
{
  "mcpServers": {
    "reticle": {
      "command": "npx",
      "args": ["-y", "-p", "reticle-ui", "reticle-mcp"]
    }
  }
}
```

> Alternatively, if installed globally (`npm install -g reticle-ui`), use `"command": "reticle-mcp"` directly. For a local source checkout, use `"command": "node", "args": ["./dist/mcp/server.js"]`.

### Exposed MCP Tools (7)

- `reticle_audit` — Run a live Playwright optical, mobile, a11y, runtime & interactive DOM craft audit (supports `autoProbe`, `journeys`, `referenceDir`, `workspaceDir`, and `genome`).
- `reticle_inspect_genome` — Inspect exact mathematical thresholds for any of the 12 Design Genomes.
- `reticle_scaffold_tokens` — Generate ready-to-paste `OKLCH` CSS starter tokens and `:focus-visible` rules for Commit 1.
- `reticle_recommend_genome` — Recommend the best Human-Taste Design Genome for a plain-English app description.
- `reticle_check_latch` — Read the persisted per-route regression latch baseline (`.reticle/latch.json`).
- `reticle_get_patch_plan` — Retrieve the dependency-ordered 4-phase Repair DAG from the latest audit report.
- `reticle_get_critic_prompt` — Generate the zero-context Hostile Visual Critic prompt bundle referencing optical overlays and 2x landmark crops.

Pair the MCP server with the bundled cross-agent skill in [`skills/reticle/SKILL.md`](./skills/reticle/SKILL.md) so plain-English prompts like *"check my UI and fix whatever looks off"* run the full audit-and-repair loop automatically.

---

## GitHub Action (`action.yml`)

Use Reticle as a CI visual craft gate on pull requests (posts the Markdown report to `$GITHUB_STEP_SUMMARY` and uploads `.reticle/reports` as an artifact):

```yaml
- name: Reticle Optical UI Gate
  uses: ejozzz/reticle@main
  with:
    url: http://127.0.0.1:4173
    genome: auto
    min-score: '85'
    probe-states: 'true'
    out-dir: .reticle/reports
```

---

## Golden Eval Benchmark & Tests

Run the full verification suite:

```bash
npm run typecheck
npm run build
npm test      # 5 test files / 30 tests (unit + live Chromium E2E + MCP stdio)
npm run bench # 20 golden fixtures (12 high-craft + 8 AI-slop): 100% precision / 100% recall / 0 FP
```

---

## Architecture & Documentation

- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — Core design principles, data flow, and rule architecture.
- [`ROADMAP.md`](./ROADMAP.md) — Completed v0.3 milestones and planned v0.4 work.
- [`skills/reticle/SKILL.md`](./skills/reticle/SKILL.md) — Cross-agent UI craft skill specification.
- [`skills/reticle/references/design-genomes.md`](./skills/reticle/references/design-genomes.md) — Full mathematical spec for all 12 Design Genomes.
- [`skills/reticle/references/anti-slop-banlist.md`](./skills/reticle/references/anti-slop-banlist.md) — Complete 31-rule anti-slop banlist.
- [`skills/reticle/references/patch-dag-protocol.md`](./skills/reticle/references/patch-dag-protocol.md) — 4-Phase Repair DAG & regression latching protocol.

## License

[MIT](./LICENSE)
