# Reticle Architecture

Reticle is built on a single premise: **visual craft breaks in measurable ways before it ever becomes a matter of personal opinion.**

## Core Design Principles

1. **Deterministic Geometry First, Vision Second**
   Raw screenshots downsampled into a vision model hide 2–4px alignment drift, inconsistent padding tokens, and subtle hierarchy flatness. Reticle extracts exact computed styles and bounding boxes inside the browser (`src/engine/dom-probe.ts`), evaluates deterministic rules (`src/core/rules.ts`), and only invokes a vision pass after injecting explicit optical calibration lines (`src/engine/overlay.ts`) and slicing 2x DPR landmark crops.

2. **Perceptual Color Space (`OKLCH`)**
   Hex distance and HSL saturation do not match human visual weight. Reticle converts computed RGB colors into linear RGB → OKLab → `OKLCH` (`src/core/oklch.ts`) so chroma budgets, dark/light surface stepping, and WCAG contrast checks remain consistent across any hue.

3. **Anti-Uniformity via 12 Human-Taste Design Genomes**
   A single hardcoded aesthetic turns every audited project into a clone of one SaaS app. `src/core/genomes.ts` parameterizes density, spacing grid, typographic scale ratio, border-radius palette, shadow ceiling, OKLCH chroma budget, and transition physics into **12 distinct Human-Taste Design Genomes**, supports live auto-inference and prompt-based recommendation (`recommendGenomeForPrompt`), and allows user-authored `customGenomes` (with `extends`) in `reticle.config.json`.

4. **Dependency-Ordered Repair DAG + Per-Route Regression Latching**
   Dumping 30 flat lint warnings onto an autonomous coding agent causes oscillation: fixing padding breaks alignment, fixing contrast introduces card clutter. `src/core/patch-planner.ts` partitions all findings into four strict dependency phases:
   - **Phase 1: Foundation** (grid adherence, typography hierarchy, OKLCH contrast & chroma, font discipline)
   - **Phase 2: Structure** (left-edge alignment, card nesting, competing primary CTAs, overlap, heading outline, viewport density, cross-route consistency)
   - **Phase 3: Resilience** (loading speed, CLS, horizontal/mobile overflow, broken media, placeholder leaks, resting-state Canvas `measureText()` clipping, runtime/console errors, accessible names/labels)
   - **Phase 4: Craft** (animation easing/durations, GPU-composited transitions, keyboard focus indicators, touch/click targets, SVG icon stroke consistency, shadow/gradient restraint)

   `src/core/latch.ts` persists passing scores, resolved rule counts, and locked genome IDs **per route** in `.reticle/latch.json`. Subsequent runs flag any phase, metric, or same-route genome regression explicitly while allowing multi-app workspaces to keep distinct genomes on different routes.

5. **Test-Driven Taste Rules (20-Fixture Golden Eval Benchmark)**
   Every rule in `src/core/rules.ts` is evaluated by `src/benchmark/evaluator.ts` against **20 labeled telemetry fixtures** (12 high-craft covering every built-in genome + 8 AI-slop) in `src/benchmark/fixtures.ts`. Rules are gated at 100% precision (0 false positives) and 100% recall.

## Data Flow

```text
Target URL(s) + Design Genome (auto / built-in / custom)
        │
        ▼
Playwright Runner (src/engine/runner.ts)
  ├── Multi-viewport sweep (1440×900, 1280×720, 900×720, 390×844 mobile)
  ├── Paint timeline capture (100ms, 500ms, 1500ms + CLS)
  ├── Runtime console / uncaught pageerror listener
  ├── DOM Geometry, A11y & exact measureText() Probe (src/engine/dom-probe.ts)
  ├── Hostile Fuzz Pass (src/engine/fuzzing.ts)
  ├── Interactive Click Journeys & Auto-Probe States (src/engine/journey.ts)
  ├── Pairwise Reference PNG Pixel Diffing (src/engine/diff.ts)
  └── Optical Overlay + 2x Landmark Crops (src/engine/overlay.ts)
        │
        ▼
Deterministic Core & Source Resolution (src/core/*, src/engine/source-hints.ts)
  ├── OKLCH & Contrast Analysis (oklch.ts)
  ├── 27 Single-Route Craft, A11y & Runtime Rules (rules.ts)
  ├── 4 Cross-Route Consistency Fingerprinter Rules (cross-route.ts)
  ├── Workspace Source file:line Hint Resolver (source-hints.ts)
  ├── Calibrated Scorer (scorer.ts)
  ├── 4-Phase Repair DAG Planner (patch-planner.ts)
  └── Per-Route Regression Latch Comparator (latch.ts)
        │
        ▼
Outputs
  ├── Terminal Instrument Output (src/report/terminal.ts)
  ├── Standalone Mobile-Responsive HTML Optical Report (src/report/html-report.ts)
  ├── Agent Markdown & Hostile Critic Bundle (src/report/markdown.ts, critic-pack.ts)
  ├── Local stdio MCP Server (src/mcp/server.ts)
  └── Reusable GitHub Action (action.yml)
```
