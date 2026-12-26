import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { GOLDEN_BENCHMARK_FIXTURES } from '../src/benchmark/fixtures.js';
import { evaluateCrossRouteConsistency } from '../src/core/cross-route.js';
import { generateGenomeStarterTokens, inferDesignGenome, listGenomes, recommendGenomeForPrompt, resolveGenome } from '../src/core/genomes.js';
import { evaluateRouteRules } from '../src/core/rules.js';
import { attachSourceLocationHints } from '../src/engine/source-hints.js';

describe('Deterministic craft & cross-route rules', () => {
  it('flags genome polarity mismatch when telemetry-dark receives a bright light canvas', () => {
    const base = structuredClone(GOLDEN_BENCHMARK_FIXTURES[0]!.telemetry);
    base.pageBackground = 'rgb(252, 252, 252)';
    const violations = evaluateRouteRules(base, resolveGenome('telemetry-dark'));
    expect(violations.some((v) => v.id === 'FOUND-06')).toBe(true);
  });

  it('flags muddy neutral surface elevation below genome minSurfaceLightnessStep', () => {
    const base = structuredClone(GOLDEN_BENCHMARK_FIXTURES[0]!.telemetry);
    base.pageBackground = 'oklch(0.16 0.005 250)';
    base.cards = [
      {
        selector: 'div.muddy-panel',
        nestingDepth: 1,
        borderRadiusPx: 6,
        hasShadow: false,
        maxShadowBlurPx: 0,
        background: 'oklch(0.172 0.005 250)' // deltaL = 0.012 < 0.03 for telemetry-dark
      }
    ];
    const violations = evaluateRouteRules(base, resolveGenome('telemetry-dark'));
    expect(violations.some((v) => v.id === 'FOUND-06')).toBe(true);
  });

  it('flags abrupt transitions shorter than genome minDurationMs', () => {
    const base = structuredClone(GOLDEN_BENCHMARK_FIXTURES[0]!.telemetry);
    base.transitions = [
      { selector: 'button.twitch', property: 'opacity', durationMs: 20, timingFunction: 'ease-out' }
    ];
    const violations = evaluateRouteRules(base, resolveGenome('telemetry-dark'));
    expect(violations.some((v) => v.id === 'CRAFT-01')).toBe(true);
  });

  it('flags blank unhandled empty data containers in RESIL-04', () => {
    const base = structuredClone(GOLDEN_BENCHMARK_FIXTURES[0]!.telemetry);
    base.fuzz = {
      overflowTriggeredCount: 0,
      overflowSelectors: [],
      emptyStateHandled: false,
      splitScreenOverflowPx: 0,
      viewportSweeps: []
    };
    const violations = evaluateRouteRules(base, resolveGenome('dense-desktop'));
    expect(violations.some((v) => v.id === 'RESIL-04')).toBe(true);
  });

  it('detects cross-route border-radius, canvas surface, font, and icon stroke drift', () => {
    const routeA = structuredClone(GOLDEN_BENCHMARK_FIXTURES[0]!.telemetry);
    const routeB = structuredClone(GOLDEN_BENCHMARK_FIXTURES[0]!.telemetry);
    routeB.route = '/settings';
    routeB.pageBackground = 'rgb(245, 245, 245)';
    routeB.borderRadiiPx = [2, 10, 14, 18];
    routeB.typographySamples = routeB.typographySamples.map((s) => ({
      ...s,
      fontFamily: 'Roboto, sans-serif'
    }));
    routeB.iconStrokeWidths = [1.25, 2.0, 2.5];

    const crossViolations = evaluateCrossRouteConsistency(
      [routeA, routeB],
      resolveGenome('dense-desktop')
    );

    const ids = crossViolations.map((v) => v.id);
    expect(ids).toContain('XROUTE-01');
    expect(ids).toContain('XROUTE-02');
    expect(ids).toContain('XROUTE-03');
    expect(ids).toContain('XROUTE-04');
  });

  it('generates ready-to-paste starter CSS tokens with taste metadata, :root, --bg-canvas, and :focus-visible for all 12 genomes', () => {
    const genomes = listGenomes();
    expect(genomes).toHaveLength(12);
    for (const g of genomes) {
      expect(g.taste).toBeDefined();
      expect(g.taste?.bestFor.length).toBeGreaterThan(0);
      const { genome, css } = generateGenomeStarterTokens(g.id);
      expect(genome.id).toBe(g.id);
      expect(css).toContain(':root');
      expect(css).toContain('--bg-canvas:');
      expect(css).toContain(':focus-visible');
    }
  });

  it('enforces distinct human-taste guardrails across new genomes', () => {
    // neo-brutalist rejects blurry drop shadows (> 4px blur)
    const brutal = structuredClone(GOLDEN_BENCHMARK_FIXTURES[3]!.telemetry);
    brutal.cards = [
      {
        selector: 'div.blur-card',
        nestingDepth: 1,
        borderRadiusPx: 2,
        hasShadow: true,
        maxShadowBlurPx: 14,
        background: 'rgb(255, 255, 255)'
      }
    ];
    expect(evaluateRouteRules(brutal, resolveGenome('neo-brutalist')).some((v) => v.id === 'SLOP-04')).toBe(true);

    // quiet-luxury rejects chroma > 0.10
    const luxury = structuredClone(GOLDEN_BENCHMARK_FIXTURES[2]!.telemetry);
    luxury.accentSamples = [
      { selector: 'button.loud', property: 'backgroundColor', color: 'oklch(0.55 0.16 250)' }
    ];
    expect(evaluateRouteRules(luxury, resolveGenome('quiet-luxury')).some((v) => v.id === 'FOUND-04')).toBe(true);

    // editorial-dark rejects bright light canvas
    const noir = structuredClone(GOLDEN_BENCHMARK_FIXTURES[2]!.telemetry);
    noir.pageBackground = 'oklch(0.97 0.005 90)';
    expect(evaluateRouteRules(noir, resolveGenome('editorial-dark')).some((v) => v.id === 'FOUND-06')).toBe(true);

    // warm-hospitality and organic-craft reject dark canvas
    const darkBase = structuredClone(GOLDEN_BENCHMARK_FIXTURES[0]!.telemetry);
    expect(evaluateRouteRules(darkBase, resolveGenome('warm-hospitality')).some((v) => v.id === 'FOUND-06')).toBe(true);
    expect(evaluateRouteRules(darkBase, resolveGenome('organic-craft')).some((v) => v.id === 'FOUND-06')).toBe(true);
  });

  it('infers new human-taste genomes accurately from live telemetry signals', () => {
    // neo-brutalist: hard 0px-blur offset shadow + sharp corners
    const brutal = structuredClone(GOLDEN_BENCHMARK_FIXTURES[3]!.telemetry);
    brutal.shadowSignatures = ['4px 4px 0px rgb(20, 20, 20)'];
    brutal.borderRadiiPx = [2, 4];
    expect(inferDesignGenome(brutal).genome.id).toBe('neo-brutalist');

    // warm-hospitality: warm paper canvas with utility/counter cards
    const warm = structuredClone(GOLDEN_BENCHMARK_FIXTURES[3]!.telemetry);
    warm.pageBackground = 'oklch(0.96 0.015 68)';
    warm.shadowSignatures = ['0px 2px 6px rgba(30, 20, 15, 0.06)'];
    expect(inferDesignGenome(warm).genome.id).toBe('warm-hospitality');

    // organic-craft: warm paper canvas + serif typography + minimal cards
    const organic = structuredClone(GOLDEN_BENCHMARK_FIXTURES[2]!.telemetry);
    organic.pageBackground = 'oklch(0.962 0.016 86)';
    organic.typographySamples = [
      { ...organic.typographySamples[0]!, fontFamily: 'Georgia, serif' }
    ];
    organic.cards = [];
    expect(inferDesignGenome(organic).genome.id).toBe('organic-craft');

    // editorial-dark: dark canvas + serif typography + no table + <= 1 card
    const noir = structuredClone(GOLDEN_BENCHMARK_FIXTURES[0]!.telemetry);
    noir.pageBackground = 'oklch(0.14 0.006 60)';
    noir.landmarks = [];
    noir.cards = [];
    noir.typographySamples = [
      { ...noir.typographySamples[0]!, tag: 'p', fontSizePx: 16, fontFamily: 'Georgia, serif' }
    ];
    expect(inferDesignGenome(noir).genome.id).toBe('editorial-dark');

    // industrial-mono: mono-primary body + sharp radii + minimal shadows
    const mono = structuredClone(GOLDEN_BENCHMARK_FIXTURES[12]!.telemetry);
    expect(inferDesignGenome(mono).genome.id).toBe('industrial-mono');

    // quiet-luxury: light gallery + dramatic 2.25x H1 + whisper chroma
    const luxury = structuredClone(GOLDEN_BENCHMARK_FIXTURES[11]!.telemetry);
    expect(inferDesignGenome(luxury).genome.id).toBe('quiet-luxury');

    // fintech-ledger: light table workspace with restrained elevation
    const ledger = structuredClone(GOLDEN_BENCHMARK_FIXTURES[15]!.telemetry);
    ledger.landmarks = [{ role: 'table', selector: 'table', x: 0, y: 0, width: 800, height: 300 }];
    expect(inferDesignGenome(ledger).genome.id).toBe('fintech-ledger');

    // soft-consumer: light rounded cards >= 12px radius
    const soft = structuredClone(GOLDEN_BENCHMARK_FIXTURES[3]!.telemetry);
    soft.borderRadiiPx = [8, 16];
    soft.cards = [{ selector: 'div.card', nestingDepth: 1, borderRadiusPx: 16, hasShadow: false, maxShadowBlurPx: 0, background: 'rgb(255, 255, 255)' }];
    expect(inferDesignGenome(soft).genome.id).toBe('soft-consumer');
  });

  it('supports custom user-authored genomes extending built-in genomes', () => {
    const custom = resolveGenome('brand-acme', {
      'brand-acme': {
        extends: 'fintech-ledger',
        color: {
          maxAccentChroma: 0.12,
          maxDistinctSaturatedHues: 2,
          minBodyContrast: 5.0,
          minLargeContrast: 3.4,
          minSurfaceLightnessStep: 0.025
        }
      }
    });
    expect(custom.id).toBe('brand-acme');
    expect(custom.color.maxAccentChroma).toBe(0.12);
    expect(custom.spacing.baseUnitPx).toBe(4);
  });

  it('enforces all 6 new v0.2 deterministic rules (clipping, overlap, a11y, targets, icon strokes)', () => {
    const slopA = GOLDEN_BENCHMARK_FIXTURES[16]!;
    const idsA = evaluateRouteRules(slopA.telemetry, resolveGenome(slopA.genome)).map((v) => v.id);
    expect(idsA).toContain('RESIL-05');
    expect(idsA).toContain('STRUCT-04');
    expect(idsA).toContain('A11Y-01');
    expect(idsA).toContain('A11Y-02');

    const slopB = GOLDEN_BENCHMARK_FIXTURES[17]!;
    const idsB = evaluateRouteRules(slopB.telemetry, resolveGenome(slopB.genome)).map((v) => v.id);
    expect(idsB).toContain('RESIL-04');
    expect(idsB).toContain('CRAFT-03');
    expect(idsB).toContain('CRAFT-04');
  });

  it('flags runtime console and uncaught page errors in RESIL-06', () => {
    const base = structuredClone(GOLDEN_BENCHMARK_FIXTURES[0]!.telemetry);
    base.runtimeErrors = ['PageError: Cannot read properties of undefined'];
    const violations = evaluateRouteRules(base, resolveGenome('dense-desktop'));
    const err = violations.find((v) => v.id === 'RESIL-06');
    expect(err).toBeDefined();
    expect(err?.severity).toBe('critical');
  });

  it('recommends matching human-taste genomes for plain-English app descriptions', () => {
    expect(recommendGenomeForPrompt('Fast-casual restaurant counter POS ordering app').genome.id).toBe('warm-hospitality');
    expect(recommendGenomeForPrompt('Personal income and expense ledger').genome.id).toBe('fintech-ledger');
    expect(recommendGenomeForPrompt('Bold neo-brutalist street drop kiosk').genome.id).toBe('neo-brutalist');
    expect(recommendGenomeForPrompt('Boutique luxury hotel atelier website').genome.id).toBe('quiet-luxury');
    expect(recommendGenomeForPrompt('Modular hardware audio synthesizer console').genome.id).toBe('industrial-mono');
  });

  it('resolves offending DOM selectors back to workspace source file:line hints', async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'reticle-hints-'));
    try {
      await fs.writeFile(
        path.join(tmp, 'app.html'),
        '<div>\n  <h1>Hello</h1>\n  <button id="btn-bad-contrast">Go</button>\n</div>\n',
        'utf8'
      );
      const violations = [
        {
          id: 'FOUND-03',
          ruleName: 'Contrast Deficit',
          phase: 'foundation' as const,
          severity: 'major' as const,
          route: '/',
          summary: 'Low contrast',
          evidence: 'test',
          selectors: ['button#btn-bad-contrast'],
          remediation: 'fix'
        }
      ];
      await attachSourceLocationHints(violations, tmp);
      expect(violations[0]?.sourceLocations?.[0]).toEqual({
        file: 'app.html',
        line: 3,
        selector: 'button#btn-bad-contrast'
      });
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });
});
