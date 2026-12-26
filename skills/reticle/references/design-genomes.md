# Reticle Design Genomes Reference (12 Human-Taste Presets)

Each Design Genome defines hard mathematical bounds enforced by `src/core/genomes.ts` and `src/core/rules.ts`, paired with a distinct human-taste material and typographic direction so agents do not collapse every interface into one generic theme.

## 1. `dense-desktop` (Dense Pro Desktop)
- **Vibe:** Precision workstation — flat matte panes, crisp `1px` hairlines, compact UI sans + tabular mono
- **Polarity:** `either` | **Grid:** `4px` (max `10` tokens, `<= 12%` off-grid)
- **Type:** Body `12–15px` | Max families `2` | `h1/body >= 1.45` | `h2/body >= 1.15`
- **Color:** Max chroma `0.16` | Max hues `3` | Contrast `4.5:1` / `3.0:1` | Min `ΔL 0.025`
- **Structure:** Radii `<= 3` | Shadows `<= 2` (blur `<= 18px`) | Ink `25%–88%` | Drift `<= 2`
- **Motion & Resilience:** `60–240ms` | `CLS <= 0.05` | `TTMD <= 900ms`

## 2. `telemetry-dark` (Telemetry Dark)
- **Vibe:** Night-shift mission control — stepped obsidian surfaces, tabular telemetry density
- **Polarity:** `dark` (`L <= 0.35`) | **Grid:** `4px` (max `11` tokens, `<= 14%` off-grid)
- **Type:** Body `12.5–16px` | Max families `2` | `h1/body >= 1.50` | `h2/body >= 1.18`
- **Color:** Max chroma `0.18` | Max hues `3` | Contrast `4.5:1` / `3.0:1` | Min `ΔL 0.03`
- **Structure:** Radii `<= 3` | Shadows `<= 2` (blur `<= 20px`) | Ink `24%–86%` | Drift `<= 2`
- **Motion & Resilience:** `70–250ms` | `CLS <= 0.05` | `TTMD <= 1000ms`

## 3. `swiss-editorial` (Swiss Editorial)
- **Vibe:** International typographic clarity — archival paper grounds, bold display scale, minimal chrome
- **Polarity:** `either` | **Grid:** `8px` (max `9` tokens, `<= 10%` off-grid)
- **Type:** Body `15–19px` | Max families `3` | `h1/body >= 1.85` | `h2/body >= 1.30`
- **Color:** Max chroma `0.14` | Max hues `2` | Contrast `4.8:1` / `3.2:1` | Min `ΔL 0.025`
- **Structure:** Radii `<= 2` | Shadows `<= 1` (blur `<= 12px`) | Ink `18%–72%` | Drift `<= 1`
- **Motion & Resilience:** `80–280ms` | `CLS <= 0.04` | `TTMD <= 900ms`

## 4. `tactile-light` (Tactile Light Utility)
- **Vibe:** Daylight studio utility — layered crisp white cards over cool neutral paper canvas
- **Polarity:** `light` (`L >= 0.72`) | **Grid:** `4px` (max `11` tokens, `<= 14%` off-grid)
- **Type:** Body `13.5–16.5px` | Max families `2` | `h1/body >= 1.60` | `h2/body >= 1.22`
- **Color:** Max chroma `0.17` | Max hues `3` | Contrast `4.5:1` / `3.0:1` | Min `ΔL 0.02`
- **Structure:** Radii `<= 4` | Shadows `<= 3` (blur `<= 22px`) | Ink `20%–80%` | Drift `<= 2`
- **Motion & Resilience:** `80–260ms` | `CLS <= 0.05` | `TTMD <= 1000ms`

## 5. `warm-hospitality` (Warm Hospitality & Counter)
- **Vibe:** Counter-ready warmth — warm linen paper, espresso inks, appetizing accents for cafés/QSR/POS
- **Polarity:** `light` (`L >= 0.72`) | **Grid:** `4px` (max `11` tokens, `<= 14%` off-grid)
- **Type:** Body `14–17px` | Max families `2` | `h1/body >= 1.55` | `h2/body >= 1.20`
- **Color:** Max chroma `0.18` | Max hues `3` | Contrast `4.5:1` / `3.0:1` | Min `ΔL 0.025`
- **Structure:** Radii `<= 4` | Shadows `<= 3` (blur `<= 20px`) | Ink `22%–84%` | Drift `<= 2`
- **Motion & Resilience:** `90–280ms` | `CLS <= 0.05` | `TTMD <= 1000ms`

## 6. `neo-brutalist` (Neo-Brutalist Utility)
- **Vibe:** Poster-sharp graphic utility — `2px` ink borders, hard `0px`-blur offset shadows, bold high contrast
- **Polarity:** `either` | **Grid:** `4px` (max `10` tokens, `<= 12%` off-grid)
- **Type:** Body `14–17px` | Max families `2` | `h1/body >= 1.75` | `h2/body >= 1.25`
- **Color:** Max chroma `0.20` | Max hues `3` | Contrast `5.5:1` / `3.5:1` | Min `ΔL 0.03`
- **Structure:** Radii `<= 2` | Shadows `<= 2` (blur `<= 4px`) | Ink `22%–82%` | Drift `<= 2`
- **Motion & Resilience:** `60–180ms` | `CLS <= 0.05` | `TTMD <= 900ms`

## 7. `quiet-luxury` (Quiet Luxury & Atelier)
- **Vibe:** Architectural gallery calm — alabaster stone, whisper chroma, dramatic serif display
- **Polarity:** `either` | **Grid:** `8px` (max `9` tokens, `<= 10%` off-grid)
- **Type:** Body `14.5–18px` | Max families `3` | `h1/body >= 2.00` | `h2/body >= 1.35`
- **Color:** Max chroma `0.10` | Max hues `2` | Contrast `4.8:1` / `3.2:1` | Min `ΔL 0.025`
- **Structure:** Radii `<= 2` | Shadows `<= 1` (blur `<= 10px`) | Ink `16%–66%` | Drift `<= 1`
- **Motion & Resilience:** `120–300ms` | `CLS <= 0.04` | `TTMD <= 950ms`

## 8. `industrial-mono` (Industrial Hardware & Terminal)
- **Vibe:** Machined hardware faceplate — anodized neutral panels, mono-forward grids, crisp signal orange/amber
- **Polarity:** `either` | **Grid:** `4px` (max `10` tokens, `<= 10%` off-grid)
- **Type:** Body `12.5–15px` | Max families `2` | `h1/body >= 1.45` | `h2/body >= 1.15`
- **Color:** Max chroma `0.19` | Max hues `2` | Contrast `4.8:1` / `3.2:1` | Min `ΔL 0.03`
- **Structure:** Radii `<= 2` | Shadows `<= 1` (blur `<= 8px`) | Ink `25%–86%` | Drift `<= 1`
- **Motion & Resilience:** `60–180ms` | `CLS <= 0.05` | `TTMD <= 900ms`

## 9. `soft-consumer` (Soft Consumer & Friendly)
- **Vibe:** Friendly everyday companion — airy rounded cards, gentle ambient lift, optimistic accents
- **Polarity:** `light` (`L >= 0.72`) | **Grid:** `4px` (max `11` tokens, `<= 14%` off-grid)
- **Type:** Body `14–17px` | Max families `2` | `h1/body >= 1.65` | `h2/body >= 1.24`
- **Color:** Max chroma `0.18` | Max hues `3` | Contrast `4.5:1` / `3.0:1` | Min `ΔL 0.025`
- **Structure:** Radii `<= 4` | Shadows `<= 3` (blur `<= 24px`) | Ink `20%–78%` | Drift `<= 2`
- **Motion & Resilience:** `100–280ms` | `CLS <= 0.05` | `TTMD <= 1000ms`

## 10. `editorial-dark` (Noir Editorial & Cinema)
- **Vibe:** Cinematic evening gallery — velvet matte charcoal, poetic serif headlines, low-glare reading
- **Polarity:** `dark` (`L <= 0.35`) | **Grid:** `8px` (max `9` tokens, `<= 12%` off-grid)
- **Type:** Body `15–18.5px` | Max families `3` | `h1/body >= 1.90` | `h2/body >= 1.30`
- **Color:** Max chroma `0.14` | Max hues `2` | Contrast `4.8:1` / `3.2:1` | Min `ΔL 0.03`
- **Structure:** Radii `<= 2` | Shadows `<= 1` (blur `<= 16px`) | Ink `18%–72%` | Drift `<= 1`
- **Motion & Resilience:** `100–300ms` | `CLS <= 0.04` | `TTMD <= 1000ms`

## 11. `organic-craft` (Organic Paper & Botanical)
- **Vibe:** Tactile craft & botanical calm — oat/sand uncoated paper tones, muted botanical accents, serif warmth
- **Polarity:** `light` (`L >= 0.72`) | **Grid:** `8px` (max `10` tokens, `<= 12%` off-grid)
- **Type:** Body `14.5–17.5px` | Max families `3` | `h1/body >= 1.70` | `h2/body >= 1.25`
- **Color:** Max chroma `0.13` | Max hues `3` | Contrast `4.6:1` / `3.1:1` | Min `ΔL 0.025`
- **Structure:** Radii `<= 3` | Shadows `<= 2` (blur `<= 16px`) | Ink `18%–76%` | Drift `<= 2`
- **Motion & Resilience:** `100–280ms` | `CLS <= 0.05` | `TTMD <= 1000ms`

## 12. `fintech-ledger` (Institutional Ledger & Banking)
- **Vibe:** Audited institutional precision — razor hairlines, strict optical alignment, tabular balance sheets
- **Polarity:** `either` | **Grid:** `4px` (max `10` tokens, `<= 10%` off-grid)
- **Type:** Body `13–15.5px` | Max families `2` | `h1/body >= 1.55` | `h2/body >= 1.20`
- **Color:** Max chroma `0.15` | Max hues `3` | Contrast `4.8:1` / `3.2:1` | Min `ΔL 0.025`
- **Structure:** Radii `<= 3` | Shadows `<= 2` (blur `<= 14px`) | Ink `22%–82%` | Drift `<= 1`
- **Motion & Resilience:** `70–220ms` | `CLS <= 0.04` | `TTMD <= 900ms`
