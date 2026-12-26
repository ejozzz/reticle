import {
  contrastRatio,
  cssToOklch,
  formatOklch,
  hueBucket,
  isAiSlopGradientColors,
  parseCssColor
} from './oklch.js';
import type { DesignGenome, RouteTelemetry, Violation } from './types.js';

const LAYOUT_THRASH_PROPS = new Set([
  'width',
  'height',
  'top',
  'left',
  'right',
  'bottom',
  'margin',
  'padding',
  'font-size',
  'all'
]);

/**
 * Evaluates all 20 deterministic single-route Reticle craft & anti-slop rules on a route's telemetry.
 */
export function evaluateRouteRules(telemetry: RouteTelemetry, genome: DesignGenome): Violation[] {
  const violations: Violation[] = [];

  // =========================================================================
  // PHASE 1: FOUNDATION (Spacing, Typography, OKLCH Color, Font Discipline)
  // =========================================================================
  checkSpacingEntropy(telemetry, genome, violations);
  checkTypographyHierarchy(telemetry, genome, violations);
  checkContrastAndOklch(telemetry, genome, violations);
  checkFontFamilyDiscipline(telemetry, genome, violations);
  checkPolarityAndSurfaceStep(telemetry, genome, violations);

  // =========================================================================
  // PHASE 2: STRUCTURE (Alignment, Card Nesting, Competing CTAs, Density, Radii, Overlap, Headings)
  // =========================================================================
  checkAlignmentAxes(telemetry, genome, violations);
  checkCardNesting(telemetry, genome, violations);
  checkCompetingPrimaryCtas(telemetry, genome, violations);
  checkViewportInkDensity(telemetry, genome, violations);
  checkBorderRadiusEntropy(telemetry, genome, violations);
  checkElementOverlap(telemetry, violations);
  checkHeadingHierarchy(telemetry, violations);

  // =========================================================================
  // PHASE 3: RESILIENCE (Overflow, CLS/TTMD, Media Health, Placeholders, Fuzz, Clipping, A11y)
  // =========================================================================
  checkHorizontalOverflow(telemetry, violations);
  checkPerceivedPerformance(telemetry, genome, violations);
  checkMediaHealth(telemetry, violations);
  checkPlaceholderLeak(telemetry, violations);
  checkFuzzResilience(telemetry, violations);
  checkRestingClipping(telemetry, violations);
  checkAccessibleNames(telemetry, violations);
  checkRuntimeErrors(telemetry, violations);

  // =========================================================================
  // PHASE 4: CRAFT (Motion Physics, Focus Craft, AI Gradients, Shadow Mud, Targets, Icon Strokes)
  // =========================================================================
  checkAnimationPhysics(telemetry, genome, violations);
  checkFocusCraft(telemetry, violations);
  checkAiSlopGradients(telemetry, violations);
  checkShadowMud(telemetry, genome, violations);
  checkInteractiveTargets(telemetry, violations);
  checkSingleRouteIconStrokes(telemetry, violations);

  return violations;
}

function checkSpacingEntropy(
  telemetry: RouteTelemetry,
  genome: DesignGenome,
  violations: Violation[]
): void {
  const nonZero = telemetry.spacingSamples.filter((s) => s.px > 0);
  if (nonZero.length === 0) return;

  const step = genome.spacing.allowHalfStep ? genome.spacing.baseUnitPx / 2 : genome.spacing.baseUnitPx;
  const roundedValues = nonZero.map((s) => Math.round(s.px));
  const uniqueValues = new Set(roundedValues);

  const offGrid = nonZero.filter((s) => {
    const px = Math.round(s.px);
    if (px <= 2) return false; // 1px/2px micro hairlines are valid
    return px % step !== 0;
  });

  const offGridRatio = offGrid.length / nonZero.length;

  if (
    uniqueValues.size > genome.spacing.maxUniqueValues ||
    offGridRatio > genome.spacing.maxOffGridRatio
  ) {
    const sampleSelectors = Array.from(new Set(offGrid.map((s) => s.selector))).slice(0, 5);
    const offGridValues = Array.from(new Set(offGrid.map((s) => `${Math.round(s.px)}px`))).slice(0, 6);
    violations.push({
      id: 'FOUND-01',
      ruleName: 'Spacing Grid & Entropy Drift',
      phase: 'foundation',
      severity: offGridRatio > 0.25 || uniqueValues.size > genome.spacing.maxUniqueValues + 5 ? 'critical' : 'major',
      route: telemetry.route,
      summary: `Spacing drifts off the ${genome.spacing.baseUnitPx}px grid (${uniqueValues.size} unique values, ${(offGridRatio * 100).toFixed(0)}% off-grid).`,
      evidence:
        offGridValues.length > 0
          ? `Off-grid values detected: ${offGridValues.join(', ')}. Unique spacing count: ${uniqueValues.size}/${genome.spacing.maxUniqueValues}.`
          : `Too many distinct spacing tokens (${uniqueValues.size} vs ceiling ${genome.spacing.maxUniqueValues}).`,
      selectors: sampleSelectors.length > 0 ? sampleSelectors : ['body'],
      remediation: `Consolidate layout padding, margins, and gaps to strict multiples of ${genome.spacing.baseUnitPx}px (keep <= ${genome.spacing.maxUniqueValues} unique values per view).`,
      metric: {
        actual: `${uniqueValues.size} unique / ${(offGridRatio * 100).toFixed(0)}% off-grid`,
        expected: `<= ${genome.spacing.maxUniqueValues} unique / <= ${(genome.spacing.maxOffGridRatio * 100).toFixed(0)}% off-grid`
      }
    });
  }
}

function checkTypographyHierarchy(
  telemetry: RouteTelemetry,
  genome: DesignGenome,
  violations: Violation[]
): void {
  const samples = telemetry.typographySamples;
  if (samples.length === 0) return;

  const bodyCandidates = samples.filter((s) => ['p', 'span', 'td', 'li', 'div'].includes(s.tag));
  const h1Candidates = samples.filter((s) => s.tag === 'h1');
  const h2Candidates = samples.filter((s) => s.tag === 'h2');

  const medianBody = median(bodyCandidates.map((s) => s.fontSizePx)) ?? 14;
  const maxH1 = h1Candidates.length > 0 ? Math.max(...h1Candidates.map((s) => s.fontSizePx)) : null;
  const maxH2 = h2Candidates.length > 0 ? Math.max(...h2Candidates.map((s) => s.fontSizePx)) : null;

  const issues: string[] = [];
  const selectors: string[] = [];

  if (medianBody < genome.typography.minBodySizePx || medianBody > genome.typography.maxBodySizePx) {
    issues.push(
      `Body median size ${medianBody.toFixed(1)}px outside [${genome.typography.minBodySizePx}px, ${genome.typography.maxBodySizePx}px]`
    );
    selectors.push('body');
  }

  if (maxH1 !== null) {
    const ratio = maxH1 / medianBody;
    if (ratio < genome.typography.minH1ToBodyRatio) {
      issues.push(
        `H1/body ratio ${ratio.toFixed(2)}x (${maxH1}px / ${medianBody.toFixed(1)}px) below ${genome.typography.minH1ToBodyRatio}x`
      );
      selectors.push(h1Candidates[0]!.selector);
    }
  }

  if (maxH2 !== null) {
    const ratio = maxH2 / medianBody;
    const h2Weight = h2Candidates[0]!.fontWeight;
    const bodyWeight = median(bodyCandidates.map((s) => s.fontWeight)) ?? 400;
    if (ratio < genome.typography.minH2ToBodyRatio && h2Weight - bodyWeight < 150) {
      issues.push(
        `H2/body ratio ${ratio.toFixed(2)}x lacks clear size or weight separation (H2 weight ${h2Weight} vs body ${bodyWeight})`
      );
      selectors.push(h2Candidates[0]!.selector);
    }
  }

  if (issues.length > 0) {
    violations.push({
      id: 'FOUND-02',
      ruleName: 'Flat Typographic Hierarchy',
      phase: 'foundation',
      severity: 'major',
      route: telemetry.route,
      summary: `Typography scale fails ${genome.name} hierarchy ratios.`,
      evidence: issues.join('; '),
      selectors: Array.from(new Set(selectors)),
      remediation: `Establish a deliberate type scale: body ${genome.typography.minBodySizePx}-${genome.typography.maxBodySizePx}px, H1 >= ${(medianBody * genome.typography.minH1ToBodyRatio).toFixed(0)}px, H2 >= ${(medianBody * genome.typography.minH2ToBodyRatio).toFixed(0)}px with clear weight contrast.`,
      metric: {
        actual: maxH1 ? `${(maxH1 / medianBody).toFixed(2)}x H1/body` : `${medianBody.toFixed(1)}px body`,
        expected: `>= ${genome.typography.minH1ToBodyRatio}x H1/body`
      }
    });
  }
}

function checkContrastAndOklch(
  telemetry: RouteTelemetry,
  genome: DesignGenome,
  violations: Violation[]
): void {
  // 1. WCAG Contrast check
  const lowContrast: Array<{ selector: string; ratio: number; required: number }> = [];
  for (const sample of telemetry.contrastSamples) {
    const fg = parseCssColor(sample.foreground);
    const bg = parseCssColor(sample.background);
    if (!fg || !bg || fg.a < 0.05) continue;
    const ratio = contrastRatio(fg, bg);
    const required = sample.isLargeText ? genome.color.minLargeContrast : genome.color.minBodyContrast;
    if (ratio < required) {
      lowContrast.push({ selector: sample.selector, ratio, required });
    }
  }

  if (lowContrast.length > 0) {
    lowContrast.sort((a, b) => a.ratio - b.ratio);
    const worst = lowContrast[0]!;
    violations.push({
      id: 'FOUND-03',
      ruleName: 'Contrast Deficit',
      phase: 'foundation',
      severity: worst.ratio < 3.0 ? 'critical' : 'major',
      route: telemetry.route,
      summary: `${lowContrast.length} text element(s) fail contrast thresholds (lowest ${worst.ratio.toFixed(2)}:1).`,
      evidence: lowContrast
        .slice(0, 4)
        .map((item) => `${item.selector} (${item.ratio.toFixed(2)}:1 < ${item.required}:1)`)
        .join(', '),
      selectors: lowContrast.slice(0, 5).map((item) => item.selector),
      remediation: 'Adjust foreground/background lightness in OKLCH space until body text meets >= 4.5:1 and large headings meet >= 3.0:1.',
      metric: {
        actual: `${worst.ratio.toFixed(2)}:1`,
        expected: `>= ${worst.required}:1`
      }
    });
  }

  // 2. OKLCH Accent Chroma & Saturated Hue Budget
  const overChroma: Array<{ selector: string; oklch: string; chroma: number }> = [];
  const hueBuckets = new Set<number>();

  for (const sample of telemetry.accentSamples) {
    const oklch = cssToOklch(sample.color);
    if (!oklch || oklch.a < 0.2) continue;
    if (oklch.c >= 0.08) {
      hueBuckets.add(hueBucket(oklch.h));
    }
    if (oklch.c > genome.color.maxAccentChroma) {
      overChroma.push({ selector: sample.selector, oklch: formatOklch(oklch), chroma: oklch.c });
    }
  }

  if (overChroma.length > 0 || hueBuckets.size > genome.color.maxDistinctSaturatedHues) {
    overChroma.sort((a, b) => b.chroma - a.chroma);
    const worstChroma = overChroma[0];
    violations.push({
      id: 'FOUND-04',
      ruleName: 'OKLCH Chroma & Accent Discipline',
      phase: 'foundation',
      severity: 'major',
      route: telemetry.route,
      summary:
        overChroma.length > 0
          ? `${overChroma.length} accent(s) exceed ${genome.name} OKLCH chroma budget (${worstChroma!.chroma.toFixed(3)} > ${genome.color.maxAccentChroma}).`
          : `Excessive competing saturated hues (${hueBuckets.size} > ${genome.color.maxDistinctSaturatedHues}).`,
      evidence:
        overChroma.length > 0
          ? overChroma
              .slice(0, 4)
              .map((o) => `${o.selector} -> ${o.oklch}`)
              .join(', ')
          : `${hueBuckets.size} distinct saturated OKLCH hue sectors detected across interactive/surface accents.`,
      selectors: overChroma.length > 0 ? overChroma.slice(0, 5).map((o) => o.selector) : ['body'],
      remediation: `Pull primary/secondary accents inside OKLCH chroma <= ${genome.color.maxAccentChroma} and restrict saturated accents to <= ${genome.color.maxDistinctSaturatedHues} cohesive hue families.`,
      metric: {
        actual: worstChroma ? `C=${worstChroma.chroma.toFixed(3)}` : `${hueBuckets.size} hues`,
        expected: `C<=${genome.color.maxAccentChroma}, <=${genome.color.maxDistinctSaturatedHues} hues`
      }
    });
  }
}

function checkFontFamilyDiscipline(
  telemetry: RouteTelemetry,
  genome: DesignGenome,
  violations: Violation[]
): void {
  const primaryFamilies = new Set<string>();
  for (const sample of telemetry.typographySamples) {
    const primary = sample.fontFamily
      .split(',')[0]
      ?.trim()
      .replace(/^["']|["']$/g, '')
      .toLowerCase();
    if (primary) primaryFamilies.add(primary);
  }

  if (primaryFamilies.size > genome.typography.maxFontFamilies) {
    violations.push({
      id: 'FOUND-05',
      ruleName: 'Font Family Sprawl',
      phase: 'foundation',
      severity: 'minor',
      route: telemetry.route,
      summary: `${primaryFamilies.size} primary font families rendered (budget: ${genome.typography.maxFontFamilies}).`,
      evidence: `Rendered families: ${Array.from(primaryFamilies).join(', ')}`,
      selectors: ['body'],
      remediation: `Restrict the interface to at most ${genome.typography.maxFontFamilies} intentional font families (e.g., 1 UI sans + 1 technical monospace).`,
      metric: {
        actual: primaryFamilies.size,
        expected: `<= ${genome.typography.maxFontFamilies}`
      }
    });
  }
}

function checkPolarityAndSurfaceStep(
  telemetry: RouteTelemetry,
  genome: DesignGenome,
  violations: Violation[]
): void {
  const pageOklch = cssToOklch(telemetry.pageBackground);
  if (!pageOklch) return;

  const issues: string[] = [];
  const selectors: string[] = [];

  if (genome.polarity === 'dark' && pageOklch.l > 0.35) {
    issues.push(
      `Genome "${genome.id}" expects a dark canvas, but root surface OKLCH lightness is ${pageOklch.l.toFixed(2)} (${telemetry.pageBackground} -> ${formatOklch(pageOklch)})`
    );
    selectors.push('body');
  } else if (genome.polarity === 'light' && pageOklch.l < 0.72) {
    issues.push(
      `Genome "${genome.id}" expects a light canvas, but root surface OKLCH lightness is ${pageOklch.l.toFixed(2)} (${telemetry.pageBackground} -> ${formatOklch(pageOklch)})`
    );
    selectors.push('body');
  }

  // Validate neutral surface lightness stepping (catch muddy, barely perceptible elevation shifts)
  const muddySurfaces: string[] = [];
  for (const card of telemetry.cards) {
    const cardOklch = cssToOklch(card.background);
    if (!cardOklch || cardOklch.a < 0.5 || cardOklch.c > 0.04) continue;
    const deltaL = Math.abs(cardOklch.l - pageOklch.l);
    // Ignore exact same canvas color (delta <= 0.003); flag muddy micro-steps below genome minimum
    if (deltaL > 0.003 && deltaL < genome.color.minSurfaceLightnessStep) {
      muddySurfaces.push(`${card.selector} (ΔL=${deltaL.toFixed(3)} < ${genome.color.minSurfaceLightnessStep})`);
      selectors.push(card.selector);
    }
  }

  if (muddySurfaces.length > 0) {
    issues.push(`Muddy surface elevation stepping: ${muddySurfaces.slice(0, 3).join(', ')}`);
  }

  if (issues.length > 0) {
    violations.push({
      id: 'FOUND-06',
      ruleName: 'Genome Polarity & Surface Step Mismatch',
      phase: 'foundation',
      severity: 'major',
      route: telemetry.route,
      summary:
        muddySurfaces.length > 0 && selectors[0] !== 'body'
          ? `${muddySurfaces.length} elevated surface(s) fall below ${genome.name} minimum OKLCH lightness step (${genome.color.minSurfaceLightnessStep}).`
          : issues[0]!,
      evidence: issues.join('; '),
      selectors: Array.from(new Set(selectors)).slice(0, 5),
      remediation: `Align root canvas polarity with "${genome.id}" and separate elevated neutral panels from the canvas by at least ΔL >= ${genome.color.minSurfaceLightnessStep} in OKLCH lightness.`
    });
  }
}

function checkAlignmentAxes(
  telemetry: RouteTelemetry,
  genome: DesignGenome,
  violations: Violation[]
): void {
  // Group blocks by parent container and find near-miss left edges (2px..10px off the dominant x axis)
  const byContainer = new Map<string, typeof telemetry.alignmentBlocks>();
  for (const block of telemetry.alignmentBlocks) {
    const list = byContainer.get(block.containerSelector) ?? [];
    list.push(block);
    byContainer.set(block.containerSelector, list);
  }

  const driftHits: Array<{ selector: string; deltaPx: number; axisPx: number }> = [];

  for (const blocks of byContainer.values()) {
    if (blocks.length < 3) continue;
    // Count rounded x coordinates to locate dominant column axes
    const freq = new Map<number, number>();
    for (const b of blocks) {
      const rx = Math.round(b.x);
      freq.set(rx, (freq.get(rx) ?? 0) + 1);
    }
    const dominantAxes = Array.from(freq.entries())
      .filter(([, count]) => count >= 2)
      .map(([x]) => x);

    if (dominantAxes.length === 0) continue;

    for (const b of blocks) {
      const rx = Math.round(b.x);
      let nearestAxis = dominantAxes[0]!;
      let minDelta = Math.abs(rx - nearestAxis);
      for (const axis of dominantAxes) {
        const d = Math.abs(rx - axis);
        if (d < minDelta) {
          minDelta = d;
          nearestAxis = axis;
        }
      }
      // Flag subtle near-miss misalignment (between tolerance+1 and 10px) — larger offsets are intentional columns/indents
      if (minDelta > genome.structure.alignmentTolerancePx && minDelta <= 10) {
        driftHits.push({ selector: b.selector, deltaPx: minDelta, axisPx: nearestAxis });
      }
    }
  }

  if (driftHits.length > genome.structure.maxAlignmentDriftCount) {
    violations.push({
      id: 'STRUCT-01',
      ruleName: 'Left-Edge Alignment Drift',
      phase: 'structure',
      severity: 'major',
      route: telemetry.route,
      summary: `${driftHits.length} content blocks sit 3-10px off their container's dominant alignment axis.`,
      evidence: driftHits
        .slice(0, 5)
        .map((h) => `${h.selector} (off by ${h.deltaPx}px from x=${h.axisPx})`)
        .join(', '),
      selectors: driftHits.slice(0, 5).map((h) => h.selector),
      remediation: 'Align stacked headers, controls, and card bodies to shared container padding and grid tracks so vertical optical axes snap cleanly.',
      metric: {
        actual: `${driftHits.length} drifted blocks`,
        expected: `<= ${genome.structure.maxAlignmentDriftCount}`
      }
    });
  }
}

function checkCardNesting(
  telemetry: RouteTelemetry,
  genome: DesignGenome,
  violations: Violation[]
): void {
  const nested = telemetry.cards.filter((c) => c.nestingDepth > genome.structure.maxCardNestingDepth);
  if (nested.length > 0) {
    const deepest = Math.max(...nested.map((c) => c.nestingDepth));
    violations.push({
      id: 'SLOP-01',
      ruleName: 'Card-in-Card Nesting',
      phase: 'structure',
      severity: deepest >= 3 ? 'critical' : 'major',
      route: telemetry.route,
      summary: `${nested.length} redundant nested card container(s) detected (max depth ${deepest}).`,
      evidence: nested
        .slice(0, 5)
        .map((c) => `${c.selector} (depth=${c.nestingDepth})`)
        .join(', '),
      selectors: nested.slice(0, 5).map((c) => c.selector),
      remediation: 'Flatten boxed hierarchy: remove inner card borders/shadows and separate internal groups with 1px hairline dividers or whitespace rhythm.',
      metric: {
        actual: `depth ${deepest}`,
        expected: `<= ${genome.structure.maxCardNestingDepth}`
      }
    });
  }
}

function checkCompetingPrimaryCtas(
  telemetry: RouteTelemetry,
  genome: DesignGenome,
  violations: Violation[]
): void {
  const visibleCtas = telemetry.primaryCtas.filter((c) => c.inInitialViewport);
  if (visibleCtas.length > genome.structure.maxPrimaryCtasPerViewport) {
    violations.push({
      id: 'SLOP-03',
      ruleName: 'Competing Primary CTAs',
      phase: 'structure',
      severity: 'major',
      route: telemetry.route,
      summary: `${visibleCtas.length} high-emphasis primary action buttons compete in the initial viewport (max ${genome.structure.maxPrimaryCtasPerViewport}).`,
      evidence: visibleCtas.map((c) => `"${c.text}" (${c.selector})`).join(', '),
      selectors: visibleCtas.map((c) => c.selector),
      remediation: 'Keep one unmistakable primary CTA per viewport; demote secondary actions to subtle outline, ghost, or neutral surface buttons.',
      metric: {
        actual: visibleCtas.length,
        expected: `<= ${genome.structure.maxPrimaryCtasPerViewport}`
      }
    });
  }
}

function checkViewportInkDensity(
  telemetry: RouteTelemetry,
  genome: DesignGenome,
  violations: Violation[]
): void {
  const ratio = telemetry.contentInkRatio;
  if (ratio <= 0) return;

  if (ratio < genome.structure.minContentInkRatio) {
    violations.push({
      id: 'STRUCT-02',
      ruleName: 'Hollow / Under-Dense Above-the-Fold Viewport',
      phase: 'structure',
      severity: 'minor',
      route: telemetry.route,
      summary: `Above-the-fold meaningful content coverage is only ${(ratio * 100).toFixed(0)}% (below ${(genome.structure.minContentInkRatio * 100).toFixed(0)}% for ${genome.name}).`,
      evidence: `Ink ratio ${(ratio * 100).toFixed(1)}% indicates oversized hero chrome or excessive empty padding pushing primary workspace data below the fold.`,
      selectors: ['main'],
      remediation: 'Compress oversized headers and decorative spacing so actionable data occupies the primary viewport immediately.',
      metric: {
        actual: `${(ratio * 100).toFixed(0)}%`,
        expected: `${(genome.structure.minContentInkRatio * 100).toFixed(0)}%-${(genome.structure.maxContentInkRatio * 100).toFixed(0)}%`
      }
    });
  } else if (ratio > genome.structure.maxContentInkRatio) {
    violations.push({
      id: 'STRUCT-02',
      ruleName: 'Cramped / Over-Dense Viewport',
      phase: 'structure',
      severity: 'major',
      route: telemetry.route,
      summary: `Above-the-fold ink density reaches ${(ratio * 100).toFixed(0)}% (ceiling ${(genome.structure.maxContentInkRatio * 100).toFixed(0)}% for ${genome.name}).`,
      evidence: 'Lack of breathing room compresses visual hierarchy and harms scannability.',
      selectors: ['main'],
      remediation: 'Increase outer section margins, add breathing room between data groups, and move secondary metadata into progressive disclosure.',
      metric: {
        actual: `${(ratio * 100).toFixed(0)}%`,
        expected: `<=${(genome.structure.maxContentInkRatio * 100).toFixed(0)}%`
      }
    });
  }
}

function checkBorderRadiusEntropy(
  telemetry: RouteTelemetry,
  genome: DesignGenome,
  violations: Violation[]
): void {
  // Ignore 0px (flat) and >= 999px (pill/avatar circle) when counting structural radius tokens
  const structural = new Set(
    telemetry.borderRadiiPx
      .map((r) => Math.round(r))
      .filter((r) => r > 0 && r < 40)
  );

  if (structural.size > genome.structure.maxBorderRadii) {
    violations.push({
      id: 'STRUCT-03',
      ruleName: 'Border Radius Inconsistency',
      phase: 'structure',
      severity: 'minor',
      route: telemetry.route,
      summary: `${structural.size} distinct structural border radii detected (budget: ${genome.structure.maxBorderRadii}).`,
      evidence: `Radii found: ${Array.from(structural).sort((a, b) => a - b).map((r) => `${r}px`).join(', ')}`,
      selectors: ['body'],
      remediation: `Lock components to <= ${genome.structure.maxBorderRadii} shared radius tokens (e.g., --radius-sm, --radius-md, --radius-lg).`,
      metric: {
        actual: structural.size,
        expected: `<= ${genome.structure.maxBorderRadii}`
      }
    });
  }
}

function checkHorizontalOverflow(telemetry: RouteTelemetry, violations: Violation[]): void {
  const overflowPx = telemetry.documentScrollWidth - telemetry.viewportWidth;
  if (overflowPx > 2) {
    violations.push({
      id: 'RESIL-01',
      ruleName: 'Horizontal Viewport Overflow',
      phase: 'resilience',
      severity: 'critical',
      route: telemetry.route,
      summary: `Document overflows viewport horizontally by ${Math.round(overflowPx)}px at ${telemetry.viewport.width}px width.`,
      evidence: `scrollWidth (${telemetry.documentScrollWidth}px) > viewportWidth (${telemetry.viewportWidth}px)`,
      selectors: ['html', 'body'],
      remediation: 'Add min-w-0 to flex/grid children, enforce overflow-wrap/truncation on long labels, and contain wide tables inside scroll wrappers.',
      metric: {
        actual: `${Math.round(overflowPx)}px overflow`,
        expected: '0px'
      }
    });
  }
}

function checkPerceivedPerformance(
  telemetry: RouteTelemetry,
  genome: DesignGenome,
  violations: Violation[]
): void {
  const issues: string[] = [];
  if (telemetry.cls > genome.resilience.maxCls) {
    issues.push(`CLS ${telemetry.cls.toFixed(3)} exceeds ${genome.resilience.maxCls}`);
  }
  if (telemetry.firstMeaningfulMs > genome.resilience.maxFirstMeaningfulMs) {
    issues.push(
      `First meaningful content ${Math.round(telemetry.firstMeaningfulMs)}ms exceeds ${genome.resilience.maxFirstMeaningfulMs}ms`
    );
  }

  if (issues.length > 0) {
    violations.push({
      id: 'RESIL-02',
      ruleName: 'Layout Shift & Perceived Load Latency',
      phase: 'resilience',
      severity: telemetry.cls > 0.15 || telemetry.firstMeaningfulMs > 2000 ? 'critical' : 'major',
      route: telemetry.route,
      summary: `Perceived speed degrades feel: ${issues.join(' & ')}.`,
      evidence: issues.join('; '),
      selectors: ['main'],
      remediation: 'Reserve explicit dimensions for async panels/images, render immediate dimension-matched skeletons, and eliminate client data waterfalls.',
      metric: {
        actual: `CLS ${telemetry.cls.toFixed(3)} / ${Math.round(telemetry.firstMeaningfulMs)}ms`,
        expected: `CLS <= ${genome.resilience.maxCls} / <= ${genome.resilience.maxFirstMeaningfulMs}ms`
      }
    });
  }
}

function checkMediaHealth(telemetry: RouteTelemetry, violations: Violation[]): void {
  const broken = telemetry.mediaSamples.filter((m) => m.broken);
  if (broken.length > 0) {
    violations.push({
      id: 'RESIL-03',
      ruleName: 'Broken Media or Zero-Dimension Asset',
      phase: 'resilience',
      severity: 'critical',
      route: telemetry.route,
      summary: `${broken.length} broken or unloaded image/SVG element(s) detected.`,
      evidence: broken.slice(0, 5).map((b) => `${b.selector} (${b.naturalWidth}x${b.naturalHeight})`).join(', '),
      selectors: broken.slice(0, 5).map((b) => b.selector),
      remediation: 'Verify asset paths, inline crisp SVG fallbacks, and handle avatar/image load failures gracefully.'
    });
  }
}

function checkPlaceholderLeak(telemetry: RouteTelemetry, violations: Violation[]): void {
  if (telemetry.placeholderHits.length > 0) {
    violations.push({
      id: 'SLOP-05',
      ruleName: 'Placeholder Copy or Default Framework Branding',
      phase: 'resilience',
      severity: 'major',
      route: telemetry.route,
      summary: `${telemetry.placeholderHits.length} placeholder text or default template string(s) leaked into rendered UI.`,
      evidence: telemetry.placeholderHits
        .slice(0, 5)
        .map((h) => `${h.selector}: "${h.matched}"`)
        .join(', '),
      selectors: telemetry.placeholderHits.slice(0, 5).map((h) => h.selector),
      remediation: 'Replace all lorem ipsum, generic sample strings, and default framework page titles with authentic domain copy and custom branding.'
    });
  }
}

function checkFuzzResilience(telemetry: RouteTelemetry, violations: Violation[]): void {
  const fuzz = telemetry.fuzz;
  if (!fuzz) return;

  const issues: string[] = [];
  if (fuzz.overflowTriggeredCount > 0) {
    issues.push(`${fuzz.overflowTriggeredCount} container(s) broke layout under hostile 48-char strings`);
  }
  if (fuzz.splitScreenOverflowPx > 2) {
    issues.push(`split-screen 900px viewport overflowed horizontally by ${Math.round(fuzz.splitScreenOverflowPx)}px`);
  }
  if (typeof fuzz.mobileOverflowPx === 'number' && fuzz.mobileOverflowPx > 2) {
    issues.push(`mobile 390px viewport overflowed horizontally by ${Math.round(fuzz.mobileOverflowPx)}px`);
  }
  if (!fuzz.emptyStateHandled) {
    issues.push('empty data container(s) rendered blank with zero actionable empty-state guidance');
  }

  if (issues.length > 0) {
    violations.push({
      id: 'RESIL-04',
      ruleName: 'Hostile Data & Split-Screen Fragility',
      phase: 'resilience',
      severity: 'major',
      route: telemetry.route,
      summary: `UI breaks under hostile stress fuzzing: ${issues.join('; ')}.`,
      evidence: fuzz.overflowSelectors.slice(0, 5).join(', ') || issues.join('; '),
      selectors: fuzz.overflowSelectors.length > 0 ? fuzz.overflowSelectors.slice(0, 5) : ['main'],
      remediation: 'Apply text-overflow: ellipsis, min-w-0, responsive flex/grid wrapping, and explicit empty-state messaging so long identifiers, empty lists, and 900px split-screen panes never break.'
    });
  }
}

function checkAnimationPhysics(
  telemetry: RouteTelemetry,
  genome: DesignGenome,
  violations: Violation[]
): void {
  const linearViolations: string[] = [];
  const sluggishViolations: string[] = [];
  const abruptViolations: string[] = [];
  const thrashViolations: string[] = [];

  for (const t of telemetry.transitions) {
    if (t.durationMs === 0) continue;
    if (!genome.motion.allowLinearUiEasing && t.timingFunction.toLowerCase().includes('linear')) {
      linearViolations.push(t.selector);
    }
    if (t.durationMs > genome.motion.maxDurationMs) {
      sluggishViolations.push(`${t.selector} (${t.durationMs}ms)`);
    } else if (t.durationMs < genome.motion.minDurationMs) {
      abruptViolations.push(`${t.selector} (${t.durationMs}ms)`);
    }
    if (LAYOUT_THRASH_PROPS.has(t.property.toLowerCase())) {
      thrashViolations.push(`${t.selector} (${t.property})`);
    }
  }

  if (
    linearViolations.length > 0 ||
    sluggishViolations.length > 0 ||
    abruptViolations.length > 0 ||
    thrashViolations.length > 0
  ) {
    const parts: string[] = [];
    if (linearViolations.length > 0) parts.push(`${linearViolations.length} linear easing`);
    if (sluggishViolations.length > 0) parts.push(`${sluggishViolations.length} sluggish (>${genome.motion.maxDurationMs}ms)`);
    if (abruptViolations.length > 0) parts.push(`${abruptViolations.length} abrupt (<${genome.motion.minDurationMs}ms)`);
    if (thrashViolations.length > 0) parts.push(`${thrashViolations.length} layout-thrashing property transition(s)`);

    const selectors = Array.from(
      new Set([
        ...linearViolations,
        ...sluggishViolations.map((s) => s.split(' ')[0]!),
        ...abruptViolations.map((s) => s.split(' ')[0]!),
        ...thrashViolations.map((s) => s.split(' ')[0]!)
      ])
    ).slice(0, 5);

    violations.push({
      id: 'CRAFT-01',
      ruleName: 'Stiff or Layout-Thrashing Motion Physics',
      phase: 'craft',
      severity: thrashViolations.length > 0 ? 'major' : 'minor',
      route: telemetry.route,
      summary: `Transition physics feel stiff or janky: ${parts.join(', ')}.`,
      evidence:
        [...thrashViolations.slice(0, 3), ...sluggishViolations.slice(0, 3), ...abruptViolations.slice(0, 3)].join(', ') ||
        linearViolations.slice(0, 3).join(', '),
      selectors,
      remediation: `Animate GPU-composited transform/opacity/color properties within ${genome.motion.minDurationMs}-${genome.motion.maxDurationMs}ms using an ease-out curve such as cubic-bezier(0.2, 0, 0, 1).`
    });
  }
}

function checkFocusCraft(telemetry: RouteTelemetry, violations: Violation[]): void {
  const missingFocus = telemetry.focusSamples.filter((f) => !f.hasVisibleFocusIndicator);
  if (missingFocus.length > 0) {
    violations.push({
      id: 'CRAFT-02',
      ruleName: 'Suppressed Keyboard Focus Indicators',
      phase: 'craft',
      severity: 'major',
      route: telemetry.route,
      summary: `${missingFocus.length} interactive control(s) strip focus visibility without a replacement focus-visible ring.`,
      evidence: missingFocus.slice(0, 5).map((f) => `${f.selector} (outline: ${f.outlineStyle})`).join(', '),
      selectors: missingFocus.slice(0, 5).map((f) => f.selector),
      remediation: 'Never use outline: none without a crisp high-contrast :focus-visible ring (e.g., 2px solid accent with 2px offset).'
    });
  }
}

function checkAiSlopGradients(telemetry: RouteTelemetry, violations: Violation[]): void {
  const flagged = telemetry.gradients.filter((g) => isAiSlopGradientColors(g.backgroundImage));
  if (flagged.length > 0) {
    violations.push({
      id: 'SLOP-02',
      ruleName: 'AI-Cliché Neon/Purple Gradient',
      phase: 'craft',
      severity: 'major',
      route: telemetry.route,
      summary: `${flagged.length} high-chroma purple/rainbow gradient(s) trigger generic AI-template visual tells.`,
      evidence: flagged.slice(0, 4).map((g) => `${g.selector} (${g.isTextGradient ? 'text-gradient' : 'surface-gradient'})`).join(', '),
      selectors: flagged.slice(0, 5).map((g) => g.selector),
      remediation: 'Replace saturated multi-hue gradients with stepped neutral surfaces, 1px borders, and a single calibrated OKLCH accent.'
    });
  }
}

function checkShadowMud(
  telemetry: RouteTelemetry,
  genome: DesignGenome,
  violations: Violation[]
): void {
  const uniqueShadows = new Set(telemetry.shadowSignatures.filter((s) => s && s !== 'none'));
  const heavyCards = telemetry.cards.filter((c) => c.maxShadowBlurPx > genome.structure.maxShadowBlurPx);

  if (uniqueShadows.size > genome.structure.maxShadowLayers || heavyCards.length > 0) {
    violations.push({
      id: 'SLOP-04',
      ruleName: 'Drop-Shadow Mud',
      phase: 'craft',
      severity: 'minor',
      route: telemetry.route,
      summary: `Shadow styling exceeds ${genome.name} restraint (${uniqueShadows.size} layers, ${heavyCards.length} heavy blur > ${genome.structure.maxShadowBlurPx}px).`,
      evidence:
        heavyCards.length > 0
          ? heavyCards.slice(0, 4).map((c) => `${c.selector} (blur ${c.maxShadowBlurPx}px)`).join(', ')
          : `${uniqueShadows.size} distinct box-shadow signatures across static panels.`,
      selectors: heavyCards.length > 0 ? heavyCards.slice(0, 5).map((c) => c.selector) : ['body'],
      remediation: `Use 1px hairline borders and surface luminance steps for layout structure; restrict box-shadows to <= ${genome.structure.maxShadowLayers} crisp elevation layers with blur <= ${genome.structure.maxShadowBlurPx}px.`
    });
  }
}

function checkElementOverlap(telemetry: RouteTelemetry, violations: Violation[]): void {
  const hits = telemetry.overlapHits;
  if (!hits || hits.length === 0) return;

  violations.push({
    id: 'STRUCT-04',
    ruleName: 'Sibling Element Overlap',
    phase: 'structure',
    severity: 'major',
    route: telemetry.route,
    summary: `${hits.length} pair(s) of visible interactive controls or headings collide/overlap.`,
    evidence: hits
      .slice(0, 4)
      .map((h) => `${h.selectorA} × ${h.selectorB} (${Math.round(h.overlapWidthPx)}×${Math.round(h.overlapHeightPx)}px)`)
      .join(', '),
    selectors: Array.from(new Set(hits.flatMap((h) => [h.selectorA, h.selectorB]))).slice(0, 5),
    remediation: 'Resolve layout collisions using flex/grid gaps, proper wrapping, and removing unintended negative margins or overlapping absolute positioning.'
  });
}

function checkHeadingHierarchy(telemetry: RouteTelemetry, violations: Violation[]): void {
  const a11y = telemetry.a11y;
  if (!a11y) return;

  const issues: string[] = [];
  if (a11y.headingSkips.length > 0) {
    issues.push(`Skipped heading level(s): ${a11y.headingSkips.slice(0, 3).join(', ')}`);
  }
  if (a11y.duplicateH1Count > 1) {
    issues.push(`${a11y.duplicateH1Count} visible <h1> headings on one route`);
  }

  if (issues.length > 0) {
    violations.push({
      id: 'A11Y-02',
      ruleName: 'Heading Hierarchy & Structure Defect',
      phase: 'structure',
      severity: 'minor',
      route: telemetry.route,
      summary: `Semantic heading outline breaks structure: ${issues.join('; ')}.`,
      evidence: issues.join('; '),
      selectors: ['h1', 'h2', 'h3'],
      remediation: 'Keep exactly one visible <h1> per page and step heading levels sequentially (h1 -> h2 -> h3) without skipping levels.'
    });
  }
}

function checkRestingClipping(telemetry: RouteTelemetry, violations: Violation[]): void {
  const clipped = telemetry.clippedElements;
  if (!clipped || clipped.length === 0) return;

  violations.push({
    id: 'RESIL-05',
    ruleName: 'Unintended Resting-State Clipping',
    phase: 'resilience',
    severity: 'major',
    route: telemetry.route,
    summary: `${clipped.length} visible element(s) clip their own text, icons, or placeholder at resting viewport width.`,
    evidence: clipped
      .slice(0, 4)
      .map((c) => `${c.selector} (${c.kind}, +${Math.round(c.overflowPx)}px${c.textSample ? `: "${c.textSample}"` : ''})`)
      .join(', '),
    selectors: clipped.slice(0, 5).map((c) => c.selector),
    remediation: 'Widen tight columns/inputs, shorten placeholder copy, or add padding room so normal resting labels and action icons never clip into ellipses.'
  });
}

function checkAccessibleNames(telemetry: RouteTelemetry, violations: Violation[]): void {
  const a11y = telemetry.a11y;
  if (!a11y) return;

  const missingNames = a11y.missingAccessibleNames;
  const unlabelled = a11y.unlabelledInputs;
  if (missingNames.length === 0 && unlabelled.length === 0) return;

  const parts: string[] = [];
  if (missingNames.length > 0) parts.push(`${missingNames.length} button/link(s) missing accessible name`);
  if (unlabelled.length > 0) parts.push(`${unlabelled.length} input(s) missing associated label`);

  violations.push({
    id: 'A11Y-01',
    ruleName: 'Missing Accessible Names & Form Labels',
    phase: 'resilience',
    severity: 'major',
    route: telemetry.route,
    summary: `Accessibility gaps detected: ${parts.join(' & ')}.`,
    evidence: [
      ...missingNames.slice(0, 3).map((s) => `${s} (no aria-label/text)`),
      ...unlabelled.slice(0, 3).map((s) => `${s} (no label)`)
    ].join(', '),
    selectors: Array.from(new Set([...missingNames, ...unlabelled])).slice(0, 5),
    remediation: 'Add aria-label to icon-only buttons/links and associate every form control with a <label for="..."> or aria-label.'
  });
}

function checkRuntimeErrors(telemetry: RouteTelemetry, violations: Violation[]): void {
  const errors = telemetry.runtimeErrors;
  if (!errors || errors.length === 0) return;

  const hasFatal = errors.some((e) => /^(Uncaught|PageError)/i.test(e));
  violations.push({
    id: 'RESIL-06',
    ruleName: 'Runtime Console & Uncaught Page Errors',
    phase: 'resilience',
    severity: hasFatal ? 'critical' : 'major',
    route: telemetry.route,
    summary: `${errors.length} runtime console/page error(s) fired during load or interaction.`,
    evidence: errors.slice(0, 3).join(' | '),
    selectors: ['window'],
    remediation: 'Fix the underlying JS exceptions, failed fetches, or console errors so the UI renders and responds with zero runtime errors.'
  });
}

function checkInteractiveTargets(telemetry: RouteTelemetry, violations: Violation[]): void {
  const desktopSmall = telemetry.smallTargets ?? [];
  const mobileSmall = telemetry.fuzz?.mobileSmallTargets ?? [];
  if (desktopSmall.length === 0 && mobileSmall.length === 0) return;

  const parts: string[] = [];
  if (desktopSmall.length > 0) parts.push(`${desktopSmall.length} desktop control(s) < 24×24px`);
  if (mobileSmall.length > 0) parts.push(`${mobileSmall.length} mobile control(s) < 28px height at 390px`);

  const samples = [...desktopSmall, ...mobileSmall];
  violations.push({
    id: 'CRAFT-03',
    ruleName: 'Undersized Interactive Touch/Click Targets',
    phase: 'craft',
    severity: 'minor',
    route: telemetry.route,
    summary: `Interactive controls are too small for comfortable touch/pointer use: ${parts.join('; ')}.`,
    evidence: samples
      .slice(0, 4)
      .map((t) => `${t.selector} (${Math.round(t.width)}×${Math.round(t.height)}px)`)
      .join(', '),
    selectors: Array.from(new Set(samples.map((t) => t.selector))).slice(0, 5),
    remediation: 'Increase interactive button/input hit areas to at least 24×24px on desktop and 32–44px height on mobile viewports.'
  });
}

function checkSingleRouteIconStrokes(telemetry: RouteTelemetry, violations: Violation[]): void {
  const strokes = Array.from(
    new Set(telemetry.iconStrokeWidths.filter((w) => w > 0).map((w) => Number(w.toFixed(2))))
  );
  if (strokes.length <= 2) return;

  violations.push({
    id: 'CRAFT-04',
    ruleName: 'Mixed SVG Icon Stroke Weights',
    phase: 'craft',
    severity: 'minor',
    route: telemetry.route,
    summary: `${strokes.length} distinct SVG icon stroke widths mixed on the same page.`,
    evidence: `Stroke widths: ${strokes.sort((a, b) => a - b).join(', ')}px`,
    selectors: ['svg'],
    remediation: 'Standardize all UI icons on a single stroke weight (e.g., 1.5px, 1.75px, or 2px).'
  });
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1]! + sorted[mid]!) / 2 : sorted[mid]!;
}
