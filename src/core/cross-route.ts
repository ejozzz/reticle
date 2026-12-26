import { cssToOklch } from './oklch.js';
import type { DesignGenome, RouteTelemetry, Violation } from './types.js';

/**
 * Crawls telemetry across multiple routes in a single audit run to detect macro-UX rot:
 * border-radius drift, typography drift, surface polarity drift, and icon stroke weight drift.
 */
export function evaluateCrossRouteConsistency(
  routes: RouteTelemetry[],
  genome: DesignGenome
): Violation[] {
  if (routes.length < 2) return [];

  const violations: Violation[] = [];

  // 1. Cross-route border radius sprawl
  const allRadii = new Set<number>();
  const radiiByRoute: string[] = [];
  for (const r of routes) {
    const clean = Array.from(
      new Set(r.borderRadiiPx.map((v) => Math.round(v)).filter((v) => v > 0 && v < 40))
    ).sort((a, b) => a - b);
    for (const v of clean) allRadii.add(v);
    radiiByRoute.push(`${r.route}: [${clean.join(', ')}px]`);
  }

  if (allRadii.size > genome.structure.maxBorderRadii + 1) {
    violations.push({
      id: 'XROUTE-01',
      ruleName: 'Cross-Route Radius & Token Drift',
      phase: 'structure',
      severity: 'major',
      route: '*',
      summary: `Border radii drift across routes (${allRadii.size} unique structural values app-wide).`,
      evidence: radiiByRoute.join(' | '),
      selectors: ['*'],
      remediation: 'Centralize border-radius tokens in root CSS variables and enforce shared primitives across every route.',
      metric: {
        actual: `${allRadii.size} radii app-wide`,
        expected: `<= ${genome.structure.maxBorderRadii + 1}`
      }
    });
  }

  // 2. Cross-route root surface lightness inconsistency (accidental dark/light mismatch between pages)
  const rootLightnesses = routes
    .map((r) => ({ route: r.route, bg: r.pageBackground, oklch: cssToOklch(r.pageBackground) }))
    .filter((entry): entry is { route: string; bg: string; oklch: NonNullable<typeof entry.oklch> } => entry.oklch !== null);

  if (rootLightnesses.length >= 2) {
    const ls = rootLightnesses.map((e) => e.oklch.l);
    const spread = Math.max(...ls) - Math.min(...ls);
    if (spread > 0.14) {
      violations.push({
        id: 'XROUTE-02',
        ruleName: 'Cross-Route Surface Canvas Drift',
        phase: 'structure',
        severity: 'major',
        route: '*',
        summary: `Root canvas lightness shifts sharply across routes (OKLCH L spread ${spread.toFixed(2)}).`,
        evidence: rootLightnesses.map((e) => `${e.route}: L=${e.oklch.l.toFixed(2)} (${e.bg})`).join(' | '),
        selectors: ['body'],
        remediation: 'Use a single global app shell background token so navigating between routes never flashes or shifts surface tone.'
      });
    }
  }

  // 3. Cross-route primary font drift
  const routePrimaryFonts = new Map<string, string>();
  for (const r of routes) {
    const body = r.typographySamples.find((s) => ['p', 'div', 'span', 'td'].includes(s.tag)) ?? r.typographySamples[0];
    const primary = body?.fontFamily.split(',')[0]?.trim().replace(/^["']|["']$/g, '').toLowerCase();
    if (primary) routePrimaryFonts.set(r.route, primary);
  }
  const distinctBodyFonts = new Set(routePrimaryFonts.values());
  if (distinctBodyFonts.size > 1) {
    violations.push({
      id: 'XROUTE-03',
      ruleName: 'Cross-Route Typography Drift',
      phase: 'foundation',
      severity: 'major',
      route: '*',
      summary: `Primary UI body typeface changes across routes (${distinctBodyFonts.size} different fonts).`,
      evidence: Array.from(routePrimaryFonts.entries())
        .map(([route, font]) => `${route}: ${font}`)
        .join(' | '),
      selectors: ['body'],
      remediation: 'Declare one canonical font-family stack on :root/body and remove ad-hoc per-page font overrides.'
    });
  }

  // 4. Icon stroke-width inconsistency across routes
  const allStrokes = new Set<number>();
  for (const r of routes) {
    for (const sw of r.iconStrokeWidths) {
      if (sw > 0) allStrokes.add(Number(sw.toFixed(2)));
    }
  }
  if (allStrokes.size > 2) {
    violations.push({
      id: 'XROUTE-04',
      ruleName: 'Icon Stroke Weight Inconsistency',
      phase: 'craft',
      severity: 'minor',
      route: '*',
      summary: `${allStrokes.size} distinct SVG icon stroke widths mixed across routes.`,
      evidence: `Stroke widths detected: ${Array.from(allStrokes).sort((a, b) => a - b).join(', ')}px`,
      selectors: ['svg'],
      remediation: 'Standardize on one icon set and lock stroke-width (e.g., 1.5px or 1.75px) globally.'
    });
  }

  return violations;
}
