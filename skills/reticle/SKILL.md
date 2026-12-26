---
name: reticle
description: Zero-config UI craft, optical DOM geometry, and anti-slop verification workflow. Activate whenever the user asks to design, build, scaffold, polish, review, fix, or audit a frontend UI, dashboard, web app, or desktop interface — even with casual prompts like "build me a dashboard", "check my UI", "make this look clean", or "fix whatever looks off".
---

# Reticle — Zero-Config Optical UI Craft Skill

You are operating under **Reticle**, an automated engineering workflow that prevents generic AI-generated UI ("AI slop") through starter Design Genome tokens, deterministic DOM geometry checks, `OKLCH` color math, optical overlay inspection, and dependency-ordered repair phases.

## Zero-Friction Rule (For Non-Devs & Devs Alike)

Never ask the user to supply localhost URLs, port numbers, Design Genome IDs, or CLI flags when they simply say *"build me a clean app"*, *"check my UI"*, *"fix the design"*, or *"make this look better"*.
- Pick sensible defaults automatically and explain outcomes in plain language unless the user asks for low-level telemetry.
- If no local server is running yet when it is time to verify, start the project's dev server yourself, then run `reticle_audit`.

## Choose the Right Mode Automatically

### Mode A — Building a Brand-New App From Scratch (Greenfield)
1. **Auto-pick the closest Human Taste Design Genome** from the user's app domain — do NOT reuse `tactile-light` for every app! (See `references/design-genomes.md`):
   - **`tactile-light`** — Productivity, SaaS workspaces, project trackers, internal tools.
   - **`telemetry-dark`** — Dashboards, analytics consoles, observability, AI monitors.
   - **`dense-desktop`** — Electron/Tauri workstations, IDEs, ops or trading tools.
   - **`swiss-editorial`** — Documentation, knowledge bases, blogs, reading-first sites.
   - **`warm-hospitality`** — Cafés, restaurant & QSR POS, hospitality, retail ordering.
   - **`neo-brutalist`** — Indie tools, creator commerce, bold kiosks, event microsites.
   - **`quiet-luxury`** — Luxury commerce, architecture studios, private wealth, boutique hotels.
   - **`industrial-mono`** — Hardware/audio instruments, engineering tools, CLI web consoles.
   - **`soft-consumer`** — Consumer mobile web apps, health/wellness, friendly onboarding.
   - **`editorial-dark`** — Film/music platforms, photography galleries, creative portfolios.
   - **`organic-craft`** — Artisanal roasters, wellness journals, sustainable/botanical brands.
   - **`fintech-ledger`** — Banking, treasury, accounting, income/expenses, payroll, B2B finance.
2. **Scaffold starter tokens FIRST:** Call `reticle_scaffold_tokens` with the chosen genome and write the returned CSS custom properties, typography scale, spacing tokens, and `:focus-visible` rules into the global stylesheet (`index.css` / `globals.css`) on Commit 1.
3. **Build all 5 states from Commit 1** following `references/anti-slop-banlist.md`:
   - **Default** (realistic density, not 3 curated mock cards)
   - **Loading** (dimension-matched skeletons — zero layout shift, zero blank flash)
   - **Empty** (actionable guidance, never a dead blank box)
   - **Error** (inline recovery action with preserved user input)
   - **Overflow** (40+ character unbroken titles, large numeric tables with `font-variant-numeric: tabular-nums`, cramped `900px` split-screen width)
4. **Verify & lock baseline:** Start the dev server once the first view renders, call `reticle_audit` with `{ workspaceDir, genome }` (this creates `.reticle/latch.json`), and follow **`Next Action for Agent`** until clean.

### Mode B — Auditing & Fixing an Existing App
1. **Run zero-config audit:** Call `reticle_audit` with **only `{ workspaceDir }`** (or run `npx reticle` in the project folder). Reticle automatically discovers the running local dev server, infers the matching Design Genome (`auto`), captures optical overlays, runs hostile fuzzing, and enforces regression latching.
2. **Execute the 4-Phase Repair DAG strictly in order** using the **`Next Action for Agent`** section returned by `reticle_audit` (`references/patch-dag-protocol.md`):
   - **Phase 1 — Foundation:** Spacing grid adherence, typographic scale ratios, `OKLCH` contrast/chroma, font discipline, polarity & surface stepping.
   - **Phase 2 — Structure:** Left-edge alignment axes, card-in-card nesting, single primary CTA per viewport, ink-to-whitespace density, cross-route consistency.
   - **Phase 3 — Resilience:** Load latency, CLS, horizontal overflow, broken assets, placeholder leaks, hostile text/empty/split-screen resilience.
   - **Phase 4 — Craft:** Non-linear easing, GPU-composited transitions, crisp `:focus-visible` rings, border/shadow restraint, zero AI gradients.
3. Fix **only the active blocking phase**, then re-run `reticle_audit`. If the Regression Latch rejects an edit, revert or fix the regression immediately before advancing.

## Final Hostile Critic Visual Pass (Both Modes)
Once deterministic checks pass with **0 regressions**, inspect the generated optical overlay PNG and 2x landmark crops using the adversarial rubric in `prompts/hostile-critic.md`, resolve any subtle visual gap, and share the finished result and HTML report path with the user.
