# Reticle Roadmap

## v0.3 (Current)
- [x] Computed DOM geometry, spacing entropy, alignment axes, typography hierarchy, and viewport density probe
- [x] Pure TypeScript `OKLCH` perceptual color & WCAG contrast engine
- [x] **12 Human-Taste Design Genomes** with full live auto-inference AND **`reticle pick` / MCP `reticle_recommend_genome`** prompt-based recommendation
- [x] **Custom user-authored Design Genomes** via `reticle.config.json` (`customGenomes` with `extends`)
- [x] **31 deterministic craft, anti-slop, a11y, runtime & cross-route rules** (27 single-route + 4 cross-route), including exact **Canvas `measureText()` placeholder clipping (`RESIL-05`)**, sibling overlap (`STRUCT-04`), touch/click targets (`CRAFT-03`), single-route icon strokes (`CRAFT-04`), accessible names/labels (`A11Y-01`), heading outline (`A11Y-02`), and **live runtime/console error detection (`RESIL-06`)**
- [x] **Mobile `390×844` viewport & touch-target sweep** in addition to `1440px`, `1280px`, and `900px` split-screen
- [x] **Interactive click-journey runner (`--journey`) + automatic safe modal/tab probing (`--probe-states` / `autoProbe`)** with `Escape`-to-close verification
- [x] **Workspace source-file `file:line` hints** mapping offending DOM selectors directly to source files
- [x] **Zero-dependency pairwise reference PNG pixel diffing** (`--reference-dir`) via Chromium Canvas 2D
- [x] **Per-route regression latching** in `.reticle/latch.json`
- [x] **Live watch mode** (`reticle watch`) with debounced re-audits on save
- [x] **Reusable GitHub Action** (`action.yml`) & CI workflow (`.github/workflows/reticle-ci.yml`)
- [x] **20-fixture Golden Eval Benchmark** (12 high-craft covering every built-in genome + 8 AI-slop) gated at 100% precision / 100% recall

## v0.4 (Future)
- [ ] Framework-specific sourcemap AST lookup (React Fiber / Vue / Svelte component names)
- [ ] Electron / Tauri native desktop window attachment mode via CDP port discovery
- [ ] Built-in browser extension / live floating inspector overlay
