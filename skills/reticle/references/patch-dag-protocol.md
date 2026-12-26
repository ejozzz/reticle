# 4-Phase Repair DAG & Regression Latch Protocol

When Reticle emits violations, do NOT apply ad-hoc fixes across unrelated rules in one chaotic edit. Follow the dependency DAG strictly:

## Phase 1: Foundation
Fix design tokens first. Changing typography scale or spacing grid shifts element heights and alignment downstream.
- Snap spacing values to base grid (`FOUND-01`)
- Establish typography hierarchy (`FOUND-02`)
- Fix WCAG contrast deficits (`FOUND-03`)
- Enforce `OKLCH` accent chroma & hue discipline (`FOUND-04`)
- Consolidate font families (`FOUND-05`, `XROUTE-03`)
- Match genome canvas polarity & neutral surface lightness stepping (`FOUND-06`)

## Phase 2: Structure
Fix macro geometry after tokens stabilize.
- Align primary left-edge axes (`STRUCT-01`)
- Eliminate card-in-card nesting (`SLOP-01`)
- Resolve competing primary CTAs (`SLOP-03`)
- Balance above-the-fold ink-to-whitespace density (`STRUCT-02`)
- Standardize border radius tokens (`STRUCT-03`, `XROUTE-01`)
- Unify cross-route surface canvas tone (`XROUTE-02`)

## Phase 3: Resilience
Harden the stabilized layout against real-world runtime conditions.
- Eliminate horizontal overflow (`RESIL-01`)
- Fix Cumulative Layout Shift & slow first meaningful render (`RESIL-02`)
- Eliminate broken images/SVGs and placeholder copy (`RESIL-03`, `SLOP-05`)
- Verify empty-state, 900px split-screen, and long-string truncation resilience (`RESIL-04`)

## Phase 4: Craft
Polish micro-interactions only after structure and resilience pass.
- Replace linear, abrupt, sluggish, or layout-thrashing transitions (`CRAFT-01`)
- Restore crisp keyboard `:focus-visible` states (`CRAFT-02`)
- Strip generic AI gradients and heavy drop-shadow mud (`SLOP-02`, `SLOP-04`)
- Unify SVG icon stroke widths across routes (`XROUTE-04`)

## Regression Latching
Run with `--latch` after each phase. If `.reticle/latch.json` detects that a Phase 3 or Phase 4 edit degraded any previously passing Phase 1 or Phase 2 metric, reintroduced a resolved route/cross-route rule, or switched genomes unexpectedly, stop immediately and fix the regression before continuing.
