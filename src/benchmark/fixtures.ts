import type { GenomeId, RouteTelemetry } from '../core/types.js';

export interface BenchmarkFixture {
  id: string;
  label: 'craft' | 'slop';
  genome: GenomeId;
  description: string;
  expectedMinScore?: number;
  expectedMaxScore?: number;
  expectedRules?: string[];
  telemetry: RouteTelemetry;
}

function makeCleanBaseTelemetry(overrides: Partial<RouteTelemetry> = {}): RouteTelemetry {
  return {
    route: '/',
    url: 'http://localhost:5190/',
    title: 'Databridge — Live Telemetry',
    viewport: { width: 1440, height: 900 },
    capturedAt: '2026-12-26T00:00:00.000Z',
    pageBackground: 'rgb(11, 13, 16)',
    surfaceBackgrounds: ['rgb(11, 13, 16)', 'rgb(17, 21, 27)', 'rgb(22, 28, 36)'],
    documentScrollWidth: 1440,
    viewportWidth: 1440,
    cls: 0.004,
    firstMeaningfulMs: 320,
    contentInkRatio: 0.54,
    spacingSamples: [
      { selector: 'main', property: 'paddingTop', px: 24 },
      { selector: 'main', property: 'paddingLeft', px: 24 },
      { selector: 'section.kpi', property: 'paddingTop', px: 16 },
      { selector: 'section.kpi', property: 'paddingLeft', px: 16 },
      { selector: 'section.kpi', property: 'columnGap', px: 12 },
      { selector: 'div.row', property: 'paddingTop', px: 8 },
      { selector: 'div.row', property: 'paddingBottom', px: 8 },
      { selector: 'header.top', property: 'paddingBottom', px: 16 },
      { selector: 'button.primary', property: 'paddingLeft', px: 12 },
      { selector: 'button.primary', property: 'paddingTop', px: 6 }
    ],
    typographySamples: [
      { selector: 'h1.title', tag: 'h1', fontSizePx: 24, fontWeight: 650, fontFamily: 'Inter, system-ui, sans-serif', lineHeightPx: 30, textSample: 'Cluster Telemetry' },
      { selector: 'h2.sec', tag: 'h2', fontSizePx: 17, fontWeight: 600, fontFamily: 'Inter, system-ui, sans-serif', lineHeightPx: 22, textSample: 'Active Workers' },
      { selector: 'p.body', tag: 'p', fontSizePx: 14, fontWeight: 400, fontFamily: 'Inter, system-ui, sans-serif', lineHeightPx: 20, textSample: 'All nodes reporting nominal latency.' },
      { selector: 'td.metric', tag: 'td', fontSizePx: 13, fontWeight: 500, fontFamily: 'JetBrains Mono, monospace', lineHeightPx: 18, textSample: '14.2ms' }
    ],
    contrastSamples: [
      { selector: 'h1.title', textSample: 'Cluster Telemetry', foreground: 'rgb(241, 245, 249)', background: 'rgb(11, 13, 16)', fontSizePx: 24, fontWeight: 650, isLargeText: true },
      { selector: 'p.body', textSample: 'All nodes reporting', foreground: 'rgb(203, 213, 225)', background: 'rgb(17, 21, 27)', fontSizePx: 14, fontWeight: 400, isLargeText: false },
      { selector: 'span.meta', textSample: 'Updated 2s ago', foreground: 'rgb(148, 163, 184)', background: 'rgb(17, 21, 27)', fontSizePx: 13, fontWeight: 400, isLargeText: false }
    ],
    accentSamples: [
      { selector: 'button.primary', property: 'backgroundColor', color: 'rgb(20, 148, 134)' },
      { selector: 'a.nav-active', property: 'color', color: 'rgb(45, 212, 191)' }
    ],
    alignmentBlocks: [
      { selector: 'header.top', containerSelector: 'main', x: 24, y: 24, width: 1152, height: 56 },
      { selector: 'section.kpis', containerSelector: 'main', x: 24, y: 96, width: 1152, height: 108 },
      { selector: 'section.table', containerSelector: 'main', x: 24, y: 220, width: 1152, height: 340 },
      { selector: 'section.logs', containerSelector: 'main', x: 24, y: 580, width: 1152, height: 220 }
    ],
    cards: [
      { selector: 'div.kpi-1', nestingDepth: 1, borderRadiusPx: 6, hasShadow: false, maxShadowBlurPx: 0, background: 'rgb(17, 21, 27)' },
      { selector: 'div.kpi-2', nestingDepth: 1, borderRadiusPx: 6, hasShadow: false, maxShadowBlurPx: 0, background: 'rgb(17, 21, 27)' }
    ],
    primaryCtas: [
      { selector: 'button.deploy', text: 'Deploy', background: 'rgb(20, 148, 134)', inInitialViewport: true, width: 96, height: 34 }
    ],
    gradients: [],
    transitions: [
      { selector: 'button.deploy', property: 'background-color', durationMs: 140, timingFunction: 'cubic-bezier(0.2, 0, 0, 1)' },
      { selector: 'div.row', property: 'opacity', durationMs: 160, timingFunction: 'ease-out' }
    ],
    focusSamples: [
      { selector: 'button.deploy', tag: 'button', hasVisibleFocusIndicator: true, outlineStyle: 'none->solid' },
      { selector: 'input.search', tag: 'input', hasVisibleFocusIndicator: true, outlineStyle: 'none->solid' }
    ],
    mediaSamples: [
      { selector: 'img.brand-mark', tag: 'img', broken: false, naturalWidth: 64, naturalHeight: 64 }
    ],
    borderRadiiPx: [4, 6, 6, 8],
    shadowSignatures: ['0px 2px 8px rgba(0, 0, 0, 0.35)'],
    iconStrokeWidths: [1.5, 1.5, 1.5],
    placeholderHits: [],
    landmarks: [
      { role: 'header', selector: 'header.top', x: 0, y: 0, width: 1440, height: 64 },
      { role: 'main', selector: 'main', x: 0, y: 64, width: 1440, height: 836 }
    ],
    fuzz: {
      overflowTriggeredCount: 0,
      overflowSelectors: [],
      emptyStateHandled: true,
      splitScreenOverflowPx: 0,
      viewportSweeps: [
        { width: 1440, height: 900, horizontalOverflowPx: 0 },
        { width: 1280, height: 720, horizontalOverflowPx: 0 },
        { width: 900, height: 720, horizontalOverflowPx: 0 }
      ]
    },
    ...overrides
  };
}

export const GOLDEN_BENCHMARK_FIXTURES: BenchmarkFixture[] = [
  // =========================================================================
  // HIGH-CRAFT GROUND TRUTH FIXTURES (Must achieve zero false positives)
  // =========================================================================
  {
    id: 'craft-dense-desktop-ide',
    label: 'craft',
    genome: 'dense-desktop',
    description: 'High-craft Electron workstation with 4px grid, crisp 1px borders, calibrated teal accent, and zero layout shift.',
    expectedMinScore: 95,
    telemetry: makeCleanBaseTelemetry()
  },
  {
    id: 'craft-telemetry-dark-ops',
    label: 'craft',
    genome: 'telemetry-dark',
    description: 'High-craft dark observability console with stepped neutral luminance and fast transitions.',
    expectedMinScore: 95,
    telemetry: makeCleanBaseTelemetry({
      title: 'Pipeline Monitor — Production',
      contentInkRatio: 0.62
    })
  },
  {
    id: 'craft-swiss-editorial-docs',
    label: 'craft',
    genome: 'swiss-editorial',
    description: 'High-craft Swiss editorial documentation layout with 8px rhythm, bold 2.1x H1 scale, and restrained neutral palette.',
    expectedMinScore: 95,
    telemetry: makeCleanBaseTelemetry({
      pageBackground: 'rgb(250, 250, 248)',
      spacingSamples: [
        { selector: 'article', property: 'paddingTop', px: 32 },
        { selector: 'article', property: 'paddingLeft', px: 32 },
        { selector: 'h2', property: 'paddingTop', px: 24 },
        { selector: 'p', property: 'paddingBottom', px: 16 },
        { selector: 'blockquote', property: 'paddingLeft', px: 16 },
        { selector: 'pre', property: 'paddingTop', px: 16 }
      ],
      typographySamples: [
        { selector: 'h1', tag: 'h1', fontSizePx: 36, fontWeight: 700, fontFamily: 'Newsreader, serif', lineHeightPx: 42, textSample: 'Optical Calibration' },
        { selector: 'h2', tag: 'h2', fontSizePx: 23, fontWeight: 600, fontFamily: 'Inter, sans-serif', lineHeightPx: 30, textSample: 'Perceptual Color Math' },
        { selector: 'p', tag: 'p', fontSizePx: 17, fontWeight: 400, fontFamily: 'Inter, sans-serif', lineHeightPx: 28, textSample: 'Clear readable editorial copy.' }
      ],
      contrastSamples: [
        { selector: 'h1', textSample: 'Optical Calibration', foreground: 'rgb(15, 23, 42)', background: 'rgb(250, 250, 248)', fontSizePx: 36, fontWeight: 700, isLargeText: true },
        { selector: 'p', textSample: 'Clear readable copy', foreground: 'rgb(30, 41, 59)', background: 'rgb(250, 250, 248)', fontSizePx: 17, fontWeight: 400, isLargeText: false }
      ],
      accentSamples: [
        { selector: 'a.link', property: 'color', color: 'rgb(28, 92, 138)' }
      ],
      cards: [],
      borderRadiiPx: [4, 4],
      shadowSignatures: [],
      contentInkRatio: 0.42
    })
  },
  {
    id: 'craft-tactile-light-saas',
    label: 'craft',
    genome: 'tactile-light',
    description: 'High-craft light utility workspace with neutral paper surfaces, tactile controls, and crisp focus indicators.',
    expectedMinScore: 95,
    telemetry: makeCleanBaseTelemetry({
      pageBackground: 'rgb(248, 249, 250)',
      typographySamples: [
        { selector: 'h1', tag: 'h1', fontSizePx: 26, fontWeight: 650, fontFamily: 'Inter, sans-serif', lineHeightPx: 32, textSample: 'Workspace Settings' },
        { selector: 'h2', tag: 'h2', fontSizePx: 19, fontWeight: 600, fontFamily: 'Inter, sans-serif', lineHeightPx: 26, textSample: 'Access Policies' },
        { selector: 'p', tag: 'p', fontSizePx: 15, fontWeight: 400, fontFamily: 'Inter, sans-serif', lineHeightPx: 22, textSample: 'Manage local daemon permissions.' }
      ],
      contrastSamples: [
        { selector: 'h1', textSample: 'Workspace Settings', foreground: 'rgb(17, 24, 39)', background: 'rgb(248, 249, 250)', fontSizePx: 26, fontWeight: 650, isLargeText: true },
        { selector: 'p', textSample: 'Manage local daemon', foreground: 'rgb(55, 65, 81)', background: 'rgb(248, 249, 250)', fontSizePx: 15, fontWeight: 400, isLargeText: false }
      ],
      accentSamples: [
        { selector: 'button.save', property: 'backgroundColor', color: 'rgb(24, 118, 178)' }
      ],
      primaryCtas: [
        { selector: 'button.save', text: 'Save Changes', background: 'rgb(24, 118, 178)', inInitialViewport: true, width: 120, height: 36 }
      ],
      contentInkRatio: 0.48
    })
  },

  // =========================================================================
  // AI-SLOP & DEFECTIVE UI FIXTURES (Must be caught with exact rule IDs)
  // =========================================================================
  {
    id: 'slop-nested-cards-cta-chaos',
    label: 'slop',
    genome: 'dense-desktop',
    description: 'Classic AI dashboard: card-in-card nesting (depth 3), 3 competing primary buttons, and heavy drop-shadow mud.',
    expectedMaxScore: 76,
    expectedRules: ['SLOP-01', 'SLOP-03', 'SLOP-04'],
    telemetry: makeCleanBaseTelemetry({
      cards: [
        { selector: 'div.outer-card', nestingDepth: 1, borderRadiusPx: 12, hasShadow: true, maxShadowBlurPx: 28, background: 'rgb(20, 24, 32)' },
        { selector: 'div.inner-card', nestingDepth: 2, borderRadiusPx: 10, hasShadow: true, maxShadowBlurPx: 32, background: 'rgb(26, 31, 41)' },
        { selector: 'div.deep-card', nestingDepth: 3, borderRadiusPx: 8, hasShadow: true, maxShadowBlurPx: 24, background: 'rgb(32, 38, 50)' }
      ],
      primaryCtas: [
        { selector: 'button.cta-1', text: 'Generate AI', background: 'rgb(124, 58, 237)', inInitialViewport: true, width: 120, height: 38 },
        { selector: 'button.cta-2', text: 'Upgrade Pro', background: 'rgb(37, 99, 235)', inInitialViewport: true, width: 120, height: 38 },
        { selector: 'button.cta-3', text: 'Export Now', background: 'rgb(16, 185, 129)', inInitialViewport: true, width: 120, height: 38 }
      ],
      shadowSignatures: [
        '0px 10px 28px rgba(0,0,0,0.4)',
        '0px 14px 32px rgba(0,0,0,0.5)',
        '0px 4px 24px rgba(124,58,237,0.4)'
      ]
    })
  },
  {
    id: 'slop-neon-purple-gradient',
    label: 'slop',
    genome: 'telemetry-dark',
    description: 'Generic AI SaaS gradient hero with saturated neon violet-to-cyan gradient and over-chroma accents.',
    expectedMaxScore: 84,
    expectedRules: ['SLOP-02', 'FOUND-04'],
    telemetry: makeCleanBaseTelemetry({
      gradients: [
        {
          selector: 'h1.hero',
          backgroundImage: 'linear-gradient(90deg, #8b5cf6 0%, #ec4899 50%, #06b6d4 100%)',
          isTextGradient: true
        }
      ],
      accentSamples: [
        { selector: 'button.glow', property: 'backgroundColor', color: 'rgb(255, 0, 230)' },
        { selector: 'span.tag-1', property: 'backgroundColor', color: 'rgb(0, 255, 180)' },
        { selector: 'span.tag-2', property: 'backgroundColor', color: 'rgb(255, 120, 0)' },
        { selector: 'span.tag-3', property: 'backgroundColor', color: 'rgb(0, 140, 255)' }
      ]
    })
  },
  {
    id: 'slop-spacing-alignment-flat-type',
    label: 'slop',
    genome: 'dense-desktop',
    description: 'Arbitrary off-grid padding values, 4px left-edge misalignment, and flat H1/body typography.',
    expectedMaxScore: 76,
    expectedRules: ['FOUND-01', 'FOUND-02', 'STRUCT-01'],
    telemetry: makeCleanBaseTelemetry({
      spacingSamples: [
        { selector: 'div.a', property: 'paddingTop', px: 13 },
        { selector: 'div.b', property: 'paddingLeft', px: 19 },
        { selector: 'div.c', property: 'paddingBottom', px: 27 },
        { selector: 'div.d', property: 'columnGap', px: 11 },
        { selector: 'div.e', property: 'paddingRight', px: 21 },
        { selector: 'div.f', property: 'rowGap', px: 17 }
      ],
      typographySamples: [
        { selector: 'h1', tag: 'h1', fontSizePx: 16, fontWeight: 500, fontFamily: 'Inter, sans-serif', lineHeightPx: 22, textSample: 'Overview' },
        { selector: 'h2', tag: 'h2', fontSizePx: 15, fontWeight: 500, fontFamily: 'Inter, sans-serif', lineHeightPx: 20, textSample: 'Stats' },
        { selector: 'p', tag: 'p', fontSizePx: 14, fontWeight: 400, fontFamily: 'Inter, sans-serif', lineHeightPx: 20, textSample: 'Summary data.' }
      ],
      alignmentBlocks: [
        { selector: 'div.b1', containerSelector: 'main', x: 24, y: 20, width: 600, height: 40 },
        { selector: 'div.b2', containerSelector: 'main', x: 24, y: 70, width: 600, height: 40 },
        { selector: 'div.b3', containerSelector: 'main', x: 29, y: 120, width: 600, height: 40 },
        { selector: 'div.b4', containerSelector: 'main', x: 31, y: 170, width: 600, height: 40 },
        { selector: 'div.b5', containerSelector: 'main', x: 28, y: 220, width: 600, height: 40 }
      ]
    })
  },
  {
    id: 'slop-low-contrast-placeholder-broken',
    label: 'slop',
    genome: 'telemetry-dark',
    description: 'Unreadable dark-on-dark muted text, leaked Vite + React / Lorem ipsum text, and broken avatar image.',
    expectedMaxScore: 72,
    expectedRules: ['FOUND-03', 'RESIL-03', 'SLOP-05'],
    telemetry: makeCleanBaseTelemetry({
      title: 'Vite + React',
      contrastSamples: [
        { selector: 'p.muted', textSample: 'Secondary label', foreground: 'rgb(52, 58, 68)', background: 'rgb(17, 21, 27)', fontSizePx: 13, fontWeight: 400, isLargeText: false }
      ],
      mediaSamples: [
        { selector: 'img.avatar', tag: 'img', broken: true, naturalWidth: 0, naturalHeight: 0 }
      ],
      placeholderHits: [
        { selector: 'title', matched: 'Vite + React' },
        { selector: 'p.desc', matched: 'Lorem ipsum' }
      ]
    })
  },
  {
    id: 'slop-stiff-motion-missing-focus',
    label: 'slop',
    genome: 'dense-desktop',
    description: 'Sluggish 600ms linear width/height transition and stripped keyboard focus outlines.',
    expectedMaxScore: 86,
    expectedRules: ['CRAFT-01', 'CRAFT-02'],
    telemetry: makeCleanBaseTelemetry({
      transitions: [
        { selector: 'div.sidebar', property: 'width', durationMs: 600, timingFunction: 'linear' },
        { selector: 'button.nav', property: 'all', durationMs: 450, timingFunction: 'linear' }
      ],
      focusSamples: [
        { selector: 'button.nav', tag: 'button', hasVisibleFocusIndicator: false, outlineStyle: 'none->none' },
        { selector: 'input.filter', tag: 'input', hasVisibleFocusIndicator: false, outlineStyle: 'none->none' }
      ]
    })
  },
  {
    id: 'slop-slow-cls-overflow-fuzz',
    label: 'slop',
    genome: 'dense-desktop',
    description: 'Slow 2.4s first meaningful paint, heavy 0.24 CLS layout jump, horizontal overflow, and split-screen breakage.',
    expectedMaxScore: 74,
    expectedRules: ['RESIL-01', 'RESIL-02', 'RESIL-04'],
    telemetry: makeCleanBaseTelemetry({
      documentScrollWidth: 1620,
      viewportWidth: 1440,
      cls: 0.24,
      firstMeaningfulMs: 2450,
      fuzz: {
        overflowTriggeredCount: 4,
        overflowSelectors: ['td.id', 'h1.title'],
        emptyStateHandled: false,
        splitScreenOverflowPx: 142,
        viewportSweeps: [
          { width: 1440, height: 900, horizontalOverflowPx: 180 },
          { width: 1280, height: 720, horizontalOverflowPx: 210 },
          { width: 900, height: 720, horizontalOverflowPx: 142 }
        ]
      }
    })
  },
  // =========================================================================
  // v0.2 EXPANDED HUMAN-TASTE CRAFT FIXTURES (6 new genomes)
  // =========================================================================
  {
    id: 'craft-neo-brutalist-kiosk',
    label: 'craft',
    genome: 'neo-brutalist',
    description: 'High-craft neo-brutalist kiosk with hard 0px-blur offset shadows, sharp 2px/4px corners, and high-contrast ink.',
    expectedMinScore: 95,
    telemetry: makeCleanBaseTelemetry({
      pageBackground: 'oklch(0.962 0.02 94)',
      typographySamples: [
        { selector: 'h1', tag: 'h1', fontSizePx: 30, fontWeight: 800, fontFamily: 'Inter, system-ui, sans-serif', lineHeightPx: 34, textSample: 'Street Drop' },
        { selector: 'h2', tag: 'h2', fontSizePx: 20, fontWeight: 800, fontFamily: 'Inter, system-ui, sans-serif', lineHeightPx: 24, textSample: 'All Drops' },
        { selector: 'p', tag: 'p', fontSizePx: 15, fontWeight: 500, fontFamily: 'Inter, system-ui, sans-serif', lineHeightPx: 22, textSample: 'Double spicy fillet with cheddar.' }
      ],
      contrastSamples: [
        { selector: 'h1', textSample: 'Street Drop', foreground: 'oklch(0.14 0.01 250)', background: 'oklch(0.962 0.02 94)', fontSizePx: 30, fontWeight: 800, isLargeText: true },
        { selector: 'p', textSample: 'Double spicy fillet', foreground: 'oklch(0.14 0.01 250)', background: 'oklch(0.998 0 0)', fontSizePx: 15, fontWeight: 500, isLargeText: false }
      ],
      cards: [
        { selector: 'article.drop', nestingDepth: 1, borderRadiusPx: 4, hasShadow: true, maxShadowBlurPx: 0, background: 'oklch(0.998 0 0)' }
      ],
      accentSamples: [
        { selector: 'button.pay', property: 'backgroundColor', color: 'oklch(0.45 0.185 26)' }
      ],
      borderRadiiPx: [2, 4],
      shadowSignatures: ['4px 4px 0px oklch(0.14 0.01 250)'],
      contentInkRatio: 0.48
    })
  },
  {
    id: 'craft-quiet-luxury-atelier',
    label: 'craft',
    genome: 'quiet-luxury',
    description: 'Alabaster stone atelier with whisper chroma, dramatic 2.25x serif display scale, and single hairline elevation.',
    expectedMinScore: 95,
    telemetry: makeCleanBaseTelemetry({
      pageBackground: 'oklch(0.978 0.004 82)',
      spacingSamples: [
        { selector: 'main', property: 'paddingTop', px: 32 },
        { selector: 'section', property: 'paddingTop', px: 24 },
        { selector: 'p', property: 'paddingBottom', px: 16 }
      ],
      typographySamples: [
        { selector: 'h1', tag: 'h1', fontSizePx: 36, fontWeight: 500, fontFamily: 'Georgia, serif', lineHeightPx: 44, textSample: 'Atelier Monolith' },
        { selector: 'h2', tag: 'h2', fontSizePx: 24, fontWeight: 500, fontFamily: 'Georgia, serif', lineHeightPx: 30, textSample: 'Selected Works' },
        { selector: 'p', tag: 'p', fontSizePx: 16, fontWeight: 400, fontFamily: 'Inter, sans-serif', lineHeightPx: 26, textSample: 'Architectural residences crafted in timber.' }
      ],
      contrastSamples: [
        { selector: 'h1', textSample: 'Atelier Monolith', foreground: 'oklch(0.19 0.008 60)', background: 'oklch(0.978 0.004 82)', fontSizePx: 36, fontWeight: 500, isLargeText: true },
        { selector: 'p', textSample: 'Architectural residences', foreground: 'oklch(0.24 0.008 60)', background: 'oklch(0.978 0.004 82)', fontSizePx: 16, fontWeight: 400, isLargeText: false }
      ],
      accentSamples: [
        { selector: 'a.cta', property: 'color', color: 'oklch(0.32 0.045 65)' }
      ],
      cards: [],
      borderRadiiPx: [2, 2],
      shadowSignatures: [],
      contentInkRatio: 0.36
    })
  },
  {
    id: 'craft-industrial-mono-deck',
    label: 'craft',
    genome: 'industrial-mono',
    description: 'Matte anodized hardware console with mono-forward alignment and single signal orange accent.',
    expectedMinScore: 95,
    telemetry: makeCleanBaseTelemetry({
      pageBackground: 'oklch(0.925 0.005 90)',
      typographySamples: [
        { selector: 'h1', tag: 'h1', fontSizePx: 20, fontWeight: 700, fontFamily: 'JetBrains Mono, monospace', lineHeightPx: 26, textSample: 'OP-DECK 04' },
        { selector: 'h2', tag: 'h2', fontSizePx: 16, fontWeight: 600, fontFamily: 'JetBrains Mono, monospace', lineHeightPx: 22, textSample: 'SIGNAL BUS' },
        { selector: 'p', tag: 'p', fontSizePx: 13, fontWeight: 400, fontFamily: 'JetBrains Mono, monospace', lineHeightPx: 18, textSample: 'Sync lock nominal at 48kHz.' }
      ],
      contrastSamples: [
        { selector: 'h1', textSample: 'OP-DECK 04', foreground: 'oklch(0.16 0.008 90)', background: 'oklch(0.925 0.005 90)', fontSizePx: 20, fontWeight: 700, isLargeText: true },
        { selector: 'p', textSample: 'Sync lock nominal', foreground: 'oklch(0.16 0.008 90)', background: 'oklch(0.962 0.004 90)', fontSizePx: 13, fontWeight: 400, isLargeText: false }
      ],
      accentSamples: [
        { selector: 'button.rec', property: 'backgroundColor', color: 'oklch(0.56 0.175 40)' }
      ],
      cards: [
        { selector: 'div.panel', nestingDepth: 1, borderRadiusPx: 2, hasShadow: false, maxShadowBlurPx: 0, background: 'oklch(0.962 0.004 90)' }
      ],
      borderRadiiPx: [2, 4],
      shadowSignatures: [],
      contentInkRatio: 0.56
    })
  },
  {
    id: 'craft-warm-hospitality-pos',
    label: 'craft',
    genome: 'warm-hospitality',
    description: 'Warm linen counter POS with espresso inks and appetizing warm accent discipline.',
    expectedMinScore: 95,
    telemetry: makeCleanBaseTelemetry({
      pageBackground: 'oklch(0.962 0.012 68)',
      typographySamples: [
        { selector: 'h1', tag: 'h1', fontSizePx: 26, fontWeight: 700, fontFamily: 'Inter, system-ui, sans-serif', lineHeightPx: 32, textSample: 'Counter Register' },
        { selector: 'h2', tag: 'h2', fontSizePx: 20, fontWeight: 650, fontFamily: 'Inter, system-ui, sans-serif', lineHeightPx: 26, textSample: 'Lunch Menu' },
        { selector: 'p', tag: 'p', fontSizePx: 15, fontWeight: 400, fontFamily: 'Inter, system-ui, sans-serif', lineHeightPx: 22, textSample: 'Freshly prepared counter favorites.' }
      ],
      contrastSamples: [
        { selector: 'h1', textSample: 'Counter Register', foreground: 'oklch(0.20 0.018 42)', background: 'oklch(0.962 0.012 68)', fontSizePx: 26, fontWeight: 700, isLargeText: true },
        { selector: 'p', textSample: 'Freshly prepared', foreground: 'oklch(0.26 0.018 42)', background: 'oklch(0.996 0.004 68)', fontSizePx: 15, fontWeight: 400, isLargeText: false }
      ],
      cards: [
        { selector: 'article.item', nestingDepth: 1, borderRadiusPx: 8, hasShadow: true, maxShadowBlurPx: 6, background: 'oklch(0.996 0.004 68)' }
      ],
      accentSamples: [
        { selector: 'button.charge', property: 'backgroundColor', color: 'oklch(0.50 0.16 28)' }
      ],
      borderRadiiPx: [6, 12],
      shadowSignatures: ['0px 2px 6px rgba(35, 25, 18, 0.06)'],
      contentInkRatio: 0.52
    })
  },
  {
    id: 'craft-editorial-dark-cinema',
    label: 'craft',
    genome: 'editorial-dark',
    description: 'Low-glare matte charcoal cinema journal with serif display headlines and warm gold restraint.',
    expectedMinScore: 95,
    telemetry: makeCleanBaseTelemetry({
      pageBackground: 'oklch(0.14 0.006 60)',
      spacingSamples: [
        { selector: 'main', property: 'paddingTop', px: 32 },
        { selector: 'article', property: 'paddingTop', px: 24 },
        { selector: 'p', property: 'paddingBottom', px: 16 }
      ],
      typographySamples: [
        { selector: 'h1', tag: 'h1', fontSizePx: 36, fontWeight: 600, fontFamily: 'Georgia, serif', lineHeightPx: 44, textSample: 'Evening Screening' },
        { selector: 'h2', tag: 'h2', fontSizePx: 24, fontWeight: 500, fontFamily: 'Georgia, serif', lineHeightPx: 30, textSample: 'Director Notes' },
        { selector: 'p', tag: 'p', fontSizePx: 16, fontWeight: 400, fontFamily: 'Inter, sans-serif', lineHeightPx: 26, textSample: 'Shot on 35mm across northern coastal towns.' }
      ],
      contrastSamples: [
        { selector: 'h1', textSample: 'Evening Screening', foreground: 'oklch(0.94 0.008 75)', background: 'oklch(0.14 0.006 60)', fontSizePx: 36, fontWeight: 600, isLargeText: true },
        { selector: 'p', textSample: 'Shot on 35mm', foreground: 'oklch(0.86 0.008 75)', background: 'oklch(0.14 0.006 60)', fontSizePx: 16, fontWeight: 400, isLargeText: false }
      ],
      accentSamples: [
        { selector: 'a.watch', property: 'color', color: 'oklch(0.74 0.115 72)' }
      ],
      cards: [],
      borderRadiiPx: [2, 2],
      shadowSignatures: [],
      contentInkRatio: 0.38
    })
  },
  {
    id: 'craft-fintech-ledger-sheet',
    label: 'craft',
    genome: 'fintech-ledger',
    description: 'Audited institutional balance sheet with strict tabular rhythm and razor hairline elevation.',
    expectedMinScore: 95,
    telemetry: makeCleanBaseTelemetry({
      pageBackground: 'oklch(0.968 0.004 242)',
      typographySamples: [
        { selector: 'h1', tag: 'h1', fontSizePx: 24, fontWeight: 650, fontFamily: 'Inter, system-ui, sans-serif', lineHeightPx: 30, textSample: 'Treasury Ledger' },
        { selector: 'h2', tag: 'h2', fontSizePx: 18, fontWeight: 600, fontFamily: 'Inter, system-ui, sans-serif', lineHeightPx: 24, textSample: 'Operating Accounts' },
        { selector: 'p', tag: 'p', fontSizePx: 14, fontWeight: 400, fontFamily: 'Inter, system-ui, sans-serif', lineHeightPx: 20, textSample: 'Reconciled balances as of December 2026.' }
      ],
      contrastSamples: [
        { selector: 'h1', textSample: 'Treasury Ledger', foreground: 'oklch(0.19 0.014 252)', background: 'oklch(0.968 0.004 242)', fontSizePx: 24, fontWeight: 650, isLargeText: true },
        { selector: 'p', textSample: 'Reconciled balances', foreground: 'oklch(0.26 0.014 252)', background: 'oklch(0.998 0.001 242)', fontSizePx: 14, fontWeight: 400, isLargeText: false }
      ],
      cards: [
        { selector: 'section.ledger', nestingDepth: 1, borderRadiusPx: 8, hasShadow: false, maxShadowBlurPx: 0, background: 'oklch(0.998 0.001 242)' }
      ],
      accentSamples: [
        { selector: 'button.export', property: 'backgroundColor', color: 'oklch(0.44 0.125 252)' }
      ],
      borderRadiiPx: [4, 8],
      shadowSignatures: [],
      contentInkRatio: 0.50
    })
  },
  // =========================================================================
  // v0.2 SLOP FIXTURES (Clipping, Overlap, A11y, Touch Targets, Stroke Chaos)
  // =========================================================================
  {
    id: 'slop-clipping-overlap-a11y',
    label: 'slop',
    genome: 'tactile-light',
    description: 'Resting-state clipped action icons, colliding buttons, missing accessible names, and skipped headings.',
    expectedMaxScore: 76,
    expectedRules: ['RESIL-05', 'STRUCT-04', 'A11Y-01', 'A11Y-02'],
    telemetry: makeCleanBaseTelemetry({
      pageBackground: 'rgb(248, 249, 250)',
      contrastSamples: [
        { selector: 'h1', textSample: 'Dashboard', foreground: 'rgb(20, 24, 30)', background: 'rgb(248, 249, 250)', fontSizePx: 26, fontWeight: 700, isLargeText: true }
      ],
      typographySamples: [
        { selector: 'h1', tag: 'h1', fontSizePx: 26, fontWeight: 700, fontFamily: 'Inter, sans-serif', lineHeightPx: 32, textSample: 'Dashboard' },
        { selector: 'p', tag: 'p', fontSizePx: 15, fontWeight: 400, fontFamily: 'Inter, sans-serif', lineHeightPx: 22, textSample: 'Summary overview.' }
      ],
      clippedElements: [
        { selector: 'td.col-act', tag: 'td', kind: 'controls', overflowPx: 18 },
        { selector: 'input#search', tag: 'input', kind: 'placeholder', overflowPx: 22, textSample: 'Search merchant or memo' }
      ],
      overlapHits: [
        { selectorA: 'button.save', selectorB: 'button.cancel', overlapWidthPx: 14, overlapHeightPx: 28 }
      ],
      a11y: {
        missingAccessibleNames: ['button.icon-only'],
        unlabelledInputs: ['input#search'],
        headingSkips: ['h1->h4 (h4.sub)'],
        duplicateH1Count: 1
      }
    })
  },
  {
    id: 'slop-mobile-targets-stroke-chaos',
    label: 'slop',
    genome: 'dense-desktop',
    description: 'Tiny 18x18 touch targets, 390px mobile horizontal overflow, and 3 mixed SVG icon stroke weights.',
    expectedMaxScore: 86,
    expectedRules: ['RESIL-04', 'CRAFT-03', 'CRAFT-04'],
    telemetry: makeCleanBaseTelemetry({
      smallTargets: [
        { selector: 'button.tiny', tag: 'button', width: 18, height: 18 }
      ],
      iconStrokeWidths: [1.25, 1.75, 2.5],
      fuzz: {
        overflowTriggeredCount: 0,
        overflowSelectors: [],
        emptyStateHandled: true,
        splitScreenOverflowPx: 0,
        mobileOverflowPx: 120,
        mobileSmallTargets: [
          { selector: 'button.chip', tag: 'button', width: 48, height: 22 }
        ],
        viewportSweeps: [
          { width: 1440, height: 900, horizontalOverflowPx: 0 },
          { width: 1280, height: 720, horizontalOverflowPx: 0 },
          { width: 900, height: 720, horizontalOverflowPx: 0 },
          { width: 390, height: 844, horizontalOverflowPx: 120 }
        ]
      }
    })
  },
  // =========================================================================
  // v0.3 FINAL 2 CRAFT FIXTURES (All 12 built-in genomes covered!)
  // =========================================================================
  {
    id: 'craft-soft-consumer-app',
    label: 'craft',
    genome: 'soft-consumer',
    description: 'Approachable consumer wellness app with airy rounded cards, gentle lift, and friendly contrast.',
    expectedMinScore: 95,
    telemetry: makeCleanBaseTelemetry({
      pageBackground: 'oklch(0.968 0.008 220)',
      typographySamples: [
        { selector: 'h1', tag: 'h1', fontSizePx: 28, fontWeight: 700, fontFamily: 'Inter, system-ui, sans-serif', lineHeightPx: 34, textSample: 'Daily Check-In' },
        { selector: 'h2', tag: 'h2', fontSizePx: 20, fontWeight: 600, fontFamily: 'Inter, system-ui, sans-serif', lineHeightPx: 26, textSample: 'Morning Habits' },
        { selector: 'p', tag: 'p', fontSizePx: 15, fontWeight: 400, fontFamily: 'Inter, system-ui, sans-serif', lineHeightPx: 24, textSample: 'Keep a steady pace through your day.' }
      ],
      contrastSamples: [
        { selector: 'h1', textSample: 'Daily Check-In', foreground: 'oklch(0.21 0.018 240)', background: 'oklch(0.968 0.008 220)', fontSizePx: 28, fontWeight: 700, isLargeText: true },
        { selector: 'p', textSample: 'Keep a steady pace', foreground: 'oklch(0.28 0.018 240)', background: 'oklch(0.998 0.002 220)', fontSizePx: 15, fontWeight: 400, isLargeText: false }
      ],
      cards: [
        { selector: 'article.habit', nestingDepth: 1, borderRadiusPx: 16, hasShadow: true, maxShadowBlurPx: 16, background: 'oklch(0.998 0.002 220)' }
      ],
      accentSamples: [
        { selector: 'button.start', property: 'backgroundColor', color: 'oklch(0.54 0.155 188)' }
      ],
      borderRadiiPx: [8, 16],
      shadowSignatures: ['0px 4px 16px rgba(25, 35, 45, 0.06)'],
      contentInkRatio: 0.46
    })
  },
  {
    id: 'craft-organic-craft-roaster',
    label: 'craft',
    genome: 'organic-craft',
    description: 'Warm oat-paper botanical coffee roaster with muted forest accents and literary serif headings.',
    expectedMinScore: 95,
    telemetry: makeCleanBaseTelemetry({
      pageBackground: 'oklch(0.962 0.014 86)',
      spacingSamples: [
        { selector: 'main', property: 'paddingTop', px: 32 },
        { selector: 'section', property: 'paddingTop', px: 24 },
        { selector: 'p', property: 'paddingBottom', px: 16 }
      ],
      typographySamples: [
        { selector: 'h1', tag: 'h1', fontSizePx: 32, fontWeight: 600, fontFamily: 'Georgia, serif', lineHeightPx: 40, textSample: 'Single Origin Roast' },
        { selector: 'h2', tag: 'h2', fontSizePx: 22, fontWeight: 500, fontFamily: 'Georgia, serif', lineHeightPx: 28, textSample: 'Harvest Notes' },
        { selector: 'p', tag: 'p', fontSizePx: 16, fontWeight: 400, fontFamily: 'Inter, sans-serif', lineHeightPx: 26, textSample: 'Washed bourbon lots roasted in small batches.' }
      ],
      contrastSamples: [
        { selector: 'h1', textSample: 'Single Origin Roast', foreground: 'oklch(0.22 0.016 70)', background: 'oklch(0.962 0.014 86)', fontSizePx: 32, fontWeight: 600, isLargeText: true },
        { selector: 'p', textSample: 'Washed bourbon lots', foreground: 'oklch(0.26 0.016 70)', background: 'oklch(0.994 0.006 86)', fontSizePx: 16, fontWeight: 400, isLargeText: false }
      ],
      cards: [
        { selector: 'article.lot', nestingDepth: 1, borderRadiusPx: 8, hasShadow: false, maxShadowBlurPx: 0, background: 'oklch(0.994 0.006 86)' }
      ],
      accentSamples: [
        { selector: 'button.order', property: 'backgroundColor', color: 'oklch(0.43 0.095 148)' }
      ],
      borderRadiiPx: [4, 8],
      shadowSignatures: [],
      contentInkRatio: 0.44
    })
  }
];
