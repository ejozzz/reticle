# Reticle Anti-Slop Banlist (31 Deterministic Rules)

Every pattern below is programmatically detected by Reticle's deterministic rule engine (27 single-route rules + 4 cross-route rules) and must be eliminated rather than rationalized.

| Rule ID | Anti-Pattern | Concrete DOM / Style Signature | Required Fix |
| :--- | :--- | :--- | :--- |
| `SLOP-01` | **Card-in-Card Nesting** | An elevated or bordered card container nested inside another card container (`depth >= 2`) | Flatten hierarchy: use `1px` dividers, whitespace rhythm, or subtle surface tint shifts instead of nested boxes |
| `SLOP-02` | **AI Gradient Cliché** | Saturated purple/violet/indigo-to-cyan/pink linear gradients on backgrounds, buttons, or hero headlines | Replace with restrained neutral surface stepping and a single calibrated `OKLCH` accent |
| `SLOP-03` | **Competing Primary CTAs** | More than 1 high-chroma/filled primary action button visible simultaneously inside the same viewport | Demote secondary actions to ghost, outline, or neutral-surface button styles |
| `SLOP-04` | **Drop-Shadow Mud** | Heavy multi-pixel blurred drop shadows (`blur > maxShadowBlurPx` or `> maxShadowLayers`) substituting for clean structure | Use `1px` hairline borders and subtle elevation luminance shifts; reserve blur shadows for floating popovers/modals |
| `SLOP-05` | **Placeholder & Generic Copy Leak** | Visible `Lorem ipsum`, `TBD`, `Sample Item`, `Acme Corp`, or unreplaced default framework titles (`Vite + React`) | Replace with realistic domain content and authentic custom branding |
| `FOUND-01` | **Spacing Entropy Drift** | Off-grid padding/margin/gap values or excessive distinct pixel spacing values on one screen | Snap all layout spacing to the locked genome's `4px`/`8px` token scale |
| `FOUND-02` | **Flat Typographic Hierarchy** | Insufficient rendered size/weight separation between `h1`, `h2`, and body text | Enforce genome scale ratios and clear weight/luminance stepping |
| `FOUND-03` | **Contrast Deficit** | Text contrast below WCAG AA (`4.5:1` body, `3.0:1` large, or genome ceiling) | Adjust foreground/background lightness in `OKLCH` until contrast passes |
| `FOUND-04` | **OKLCH Chroma & Hue Sprawl** | Accent chroma exceeding genome ceiling or too many competing saturated hue sectors | Pull accents inside genome `OKLCH` chroma cap and restrict saturated hue count |
| `FOUND-05` | **Font Family Sprawl** | More rendered primary font families than the genome budget | Consolidate to intentional UI sans + optional monospace stack |
| `FOUND-06` | **Polarity & Surface Step Mismatch** | Canvas lightness conflicts with genome polarity or elevated neutral surfaces have muddy `ΔL < minSurfaceLightnessStep` | Match genome dark/light polarity and separate elevated panels by at least `minSurfaceLightnessStep` |
| `STRUCT-01` | **Left-Edge Alignment Drift** | Stacked blocks drifting `3–10px` off their container's dominant x-axis | Align headers, controls, and cards to shared grid/padding axes |
| `STRUCT-02` | **Density Imbalance** | Above-the-fold ink ratio outside genome bounds | Compress oversized chrome or add breathing room |
| `STRUCT-03` | **Border Radius Entropy** | Too many distinct structural border radii on one route | Lock components to shared `--radius-*` tokens |
| `STRUCT-04` | **Sibling Element Overlap** | Non-nested visible controls or headings colliding (`>= 6×6px` overlap) | Fix wrapping, flex/grid gaps, or unintended negative margins |
| `A11Y-01` | **Missing Accessible Names / Labels** | Icon-only buttons/links without accessible name or inputs without associated `<label>` / `aria-label` | Add `aria-label` or explicit `<label for="...">` |
| `A11Y-02` | **Heading Hierarchy Skip / Duplicate H1** | Skipped heading level (`h1 → h4`) or multiple visible `<h1>` elements | Keep one `<h1>` and sequential `h1 → h2 → h3` outline |
| `RESIL-01` | **Horizontal Overflow** | Document `scrollWidth` exceeds viewport width | Add `min-width: 0`, wrapping, and scroll wrappers for tables |
| `RESIL-02` | **CLS / Slow TTMD** | Layout shift or slow first meaningful paint above genome budget | Reserve explicit dimensions and dimension-matched skeletons |
| `RESIL-03` | **Broken Media** | Zero-dimension or unloaded `<img>` / assets | Verify paths and provide crisp SVG fallbacks |
| `RESIL-04` | **Hostile Data, Split-Screen & Mobile Fragility** | Overflow under 48-char unbroken strings, blank empty containers, `900px` split-screen or `390px` mobile overflow | Add ellipsis truncation, empty-state UI, and responsive mobile stacking |
| `RESIL-05` | **Resting-State Clipping** | Buttons, action cells, headings, or input placeholders clipping at normal resting width (exact Canvas `measureText()`) | Widen tight columns/inputs or shorten copy so resting UI never shows unintended `...` |
| `RESIL-06` | **Runtime Console & Page Errors** | Uncaught JS exceptions or `console.error` events fired during page load or interactive probing | Fix underlying runtime exceptions and failed fetches before shipping |
| `CRAFT-01` | **Stiff / Sluggish / Abrupt Motion** | `linear` timing function on UI transitions, durations outside `[minDurationMs, maxDurationMs]`, or animating layout properties | Animate `transform` and `opacity` with fast ease-out curves (`cubic-bezier(0.2, 0, 0, 1)`) |
| `CRAFT-02` | **Missing Focus Craft** | Interactive controls with `outline: none` and no visible `:focus-visible` indicator under keyboard `Tab` | Provide a crisp high-contrast `:focus-visible` ring matching the genome accent |
| `CRAFT-03` | **Undersized Touch/Click Targets** | Desktop controls `< 24×24px` or mobile (`390px`) controls `< 28px` height | Size interactive targets comfortably (`>= 24px` desktop, `32–44px` mobile) |
| `CRAFT-04` | **Mixed SVG Icon Strokes** | More than 2 distinct SVG icon stroke widths mixed on the same page | Lock all icons to a single stroke weight (`1.5px`, `1.75px`, or `2px`) |
| `XROUTE-01..04` | **Cross-Route Drift** | Border radius, canvas lightness, primary font, or icon stroke drift across routes | Share canonical `:root` tokens across every route |
