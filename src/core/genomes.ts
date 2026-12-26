import { cssToOklch } from './oklch.js';
import type { DesignGenome, GenomeId, GenomeRecommendation, ReticleConfig, RouteTelemetry } from './types.js';

export const GENOME_IDS: readonly GenomeId[] = [
  'dense-desktop',
  'telemetry-dark',
  'swiss-editorial',
  'tactile-light',
  'warm-hospitality',
  'neo-brutalist',
  'quiet-luxury',
  'industrial-mono',
  'soft-consumer',
  'editorial-dark',
  'organic-craft',
  'fintech-ledger'
] as const;

export const DESIGN_GENOMES: Record<GenomeId, DesignGenome> = {
  'dense-desktop': {
    id: 'dense-desktop',
    name: 'Dense Pro Desktop',
    summary: 'Electron/Tauri workstations, IDEs, ops consoles, and trading tools with crisp 1px hairlines and compact rhythm.',
    polarity: 'either',
    taste: {
      vibe: 'Precision workstation',
      surfaceMaterial: 'Flat matte panes with crisp 1px structural hairlines',
      typographyStyle: 'Compact UI sans paired with tabular monospace',
      bestFor: ['IDEs', 'ops consoles', 'trading workstations', 'Tauri/Electron tools']
    },
    spacing: {
      baseUnitPx: 4,
      allowHalfStep: true,
      maxUniqueValues: 10,
      maxOffGridRatio: 0.12
    },
    typography: {
      minH1ToBodyRatio: 1.45,
      minH2ToBodyRatio: 1.15,
      minBodySizePx: 12,
      maxBodySizePx: 15,
      maxFontFamilies: 2
    },
    color: {
      maxAccentChroma: 0.16,
      maxDistinctSaturatedHues: 3,
      minBodyContrast: 4.5,
      minLargeContrast: 3.0,
      minSurfaceLightnessStep: 0.025
    },
    structure: {
      maxCardNestingDepth: 1,
      maxPrimaryCtasPerViewport: 1,
      maxBorderRadii: 3,
      maxShadowLayers: 2,
      maxShadowBlurPx: 18,
      alignmentTolerancePx: 2,
      maxAlignmentDriftCount: 2,
      minContentInkRatio: 0.25,
      maxContentInkRatio: 0.88
    },
    motion: {
      minDurationMs: 60,
      maxDurationMs: 240,
      allowLinearUiEasing: false
    },
    resilience: {
      maxCls: 0.05,
      maxFirstMeaningfulMs: 900
    }
  },

  'telemetry-dark': {
    id: 'telemetry-dark',
    name: 'Telemetry Dark',
    summary: 'Observability dashboards, DevTools, and AI control planes with stepped neutral dark surfaces and tabular density.',
    polarity: 'dark',
    taste: {
      vibe: 'Night-shift mission control',
      surfaceMaterial: 'Stepped obsidian surfaces separated by ΔL >= 0.03',
      typographyStyle: 'Clean grotesque sans with high-legibility tabular numbers',
      bestFor: ['observability dashboards', 'DevTools', 'AI monitors', 'cloud consoles']
    },
    spacing: {
      baseUnitPx: 4,
      allowHalfStep: true,
      maxUniqueValues: 11,
      maxOffGridRatio: 0.14
    },
    typography: {
      minH1ToBodyRatio: 1.5,
      minH2ToBodyRatio: 1.18,
      minBodySizePx: 12.5,
      maxBodySizePx: 16,
      maxFontFamilies: 2
    },
    color: {
      maxAccentChroma: 0.18,
      maxDistinctSaturatedHues: 3,
      minBodyContrast: 4.5,
      minLargeContrast: 3.0,
      minSurfaceLightnessStep: 0.03
    },
    structure: {
      maxCardNestingDepth: 1,
      maxPrimaryCtasPerViewport: 1,
      maxBorderRadii: 3,
      maxShadowLayers: 2,
      maxShadowBlurPx: 20,
      alignmentTolerancePx: 2,
      maxAlignmentDriftCount: 2,
      minContentInkRatio: 0.24,
      maxContentInkRatio: 0.86
    },
    motion: {
      minDurationMs: 70,
      maxDurationMs: 250,
      allowLinearUiEasing: false
    },
    resilience: {
      maxCls: 0.05,
      maxFirstMeaningfulMs: 1000
    }
  },

  'swiss-editorial': {
    id: 'swiss-editorial',
    name: 'Swiss Editorial',
    summary: 'Documentation, reading interfaces, and knowledge tools driven by bold typography, 8px rhythm, and restrained chrome.',
    polarity: 'either',
    taste: {
      vibe: 'International typographic clarity',
      surfaceMaterial: 'Archival paper grounds with hairline rules and minimal chrome',
      typographyStyle: 'Bold display scale (>= 1.85x) with editorial serif or neo-grotesk',
      bestFor: ['documentation', 'knowledge bases', 'blogs', 'reading-first sites']
    },
    spacing: {
      baseUnitPx: 8,
      allowHalfStep: true,
      maxUniqueValues: 9,
      maxOffGridRatio: 0.1
    },
    typography: {
      minH1ToBodyRatio: 1.85,
      minH2ToBodyRatio: 1.3,
      minBodySizePx: 15,
      maxBodySizePx: 19,
      maxFontFamilies: 3
    },
    color: {
      maxAccentChroma: 0.14,
      maxDistinctSaturatedHues: 2,
      minBodyContrast: 4.8,
      minLargeContrast: 3.2,
      minSurfaceLightnessStep: 0.025
    },
    structure: {
      maxCardNestingDepth: 1,
      maxPrimaryCtasPerViewport: 1,
      maxBorderRadii: 2,
      maxShadowLayers: 1,
      maxShadowBlurPx: 12,
      alignmentTolerancePx: 2,
      maxAlignmentDriftCount: 1,
      minContentInkRatio: 0.18,
      maxContentInkRatio: 0.72
    },
    motion: {
      minDurationMs: 80,
      maxDurationMs: 280,
      allowLinearUiEasing: false
    },
    resilience: {
      maxCls: 0.04,
      maxFirstMeaningfulMs: 900
    }
  },

  'tactile-light': {
    id: 'tactile-light',
    name: 'Tactile Light Utility',
    summary: 'Clean daytime productivity workspaces with layered neutral paper elevation, tactile controls, and disciplined color.',
    polarity: 'light',
    taste: {
      vibe: 'Daylight studio utility',
      surfaceMaterial: 'Layered crisp white cards over cool neutral paper canvas',
      typographyStyle: 'Neutral humanist sans with balanced tabular metrics',
      bestFor: ['productivity apps', 'SaaS workspaces', 'project trackers', 'internal tools']
    },
    spacing: {
      baseUnitPx: 4,
      allowHalfStep: true,
      maxUniqueValues: 11,
      maxOffGridRatio: 0.14
    },
    typography: {
      minH1ToBodyRatio: 1.6,
      minH2ToBodyRatio: 1.22,
      minBodySizePx: 13.5,
      maxBodySizePx: 16.5,
      maxFontFamilies: 2
    },
    color: {
      maxAccentChroma: 0.17,
      maxDistinctSaturatedHues: 3,
      minBodyContrast: 4.5,
      minLargeContrast: 3.0,
      minSurfaceLightnessStep: 0.02
    },
    structure: {
      maxCardNestingDepth: 1,
      maxPrimaryCtasPerViewport: 1,
      maxBorderRadii: 4,
      maxShadowLayers: 3,
      maxShadowBlurPx: 22,
      alignmentTolerancePx: 2,
      maxAlignmentDriftCount: 2,
      minContentInkRatio: 0.2,
      maxContentInkRatio: 0.8
    },
    motion: {
      minDurationMs: 80,
      maxDurationMs: 260,
      allowLinearUiEasing: false
    },
    resilience: {
      maxCls: 0.05,
      maxFirstMeaningfulMs: 1000
    }
  },

  'warm-hospitality': {
    id: 'warm-hospitality',
    name: 'Warm Hospitality & Counter',
    summary: 'Inviting cream-and-espresso surfaces with energetic warm accents engineered for fast counter ordering and guest clarity.',
    polarity: 'light',
    taste: {
      vibe: 'Counter-ready warmth',
      surfaceMaterial: 'Warm linen paper with soft tactile borders and appetizing accents',
      typographyStyle: 'Readable humanist sans with clear pricing and fast scan targets',
      bestFor: ['cafés', 'restaurant & QSR POS', 'hospitality', 'retail ordering']
    },
    spacing: {
      baseUnitPx: 4,
      allowHalfStep: true,
      maxUniqueValues: 11,
      maxOffGridRatio: 0.14
    },
    typography: {
      minH1ToBodyRatio: 1.55,
      minH2ToBodyRatio: 1.2,
      minBodySizePx: 14,
      maxBodySizePx: 17,
      maxFontFamilies: 2
    },
    color: {
      maxAccentChroma: 0.18,
      maxDistinctSaturatedHues: 3,
      minBodyContrast: 4.5,
      minLargeContrast: 3.0,
      minSurfaceLightnessStep: 0.025
    },
    structure: {
      maxCardNestingDepth: 1,
      maxPrimaryCtasPerViewport: 1,
      maxBorderRadii: 4,
      maxShadowLayers: 3,
      maxShadowBlurPx: 20,
      alignmentTolerancePx: 2,
      maxAlignmentDriftCount: 2,
      minContentInkRatio: 0.22,
      maxContentInkRatio: 0.84
    },
    motion: {
      minDurationMs: 90,
      maxDurationMs: 280,
      allowLinearUiEasing: false
    },
    resilience: {
      maxCls: 0.05,
      maxFirstMeaningfulMs: 1000
    }
  },

  'neo-brutalist': {
    id: 'neo-brutalist',
    name: 'Neo-Brutalist Utility',
    summary: 'Unapologetic ink borders, crisp zero-blur offset shadows, sharp radii, and punchy high-contrast accents.',
    polarity: 'either',
    taste: {
      vibe: 'Poster-sharp graphic utility',
      surfaceMaterial: 'Flat blocks framed by 2px ink borders and hard 0px-blur offset shadows',
      typographyStyle: 'Heavy bold display headlines with utilitarian sans or mono body',
      bestFor: ['indie tools', 'creator commerce', 'bold kiosks', 'event microsites']
    },
    spacing: {
      baseUnitPx: 4,
      allowHalfStep: true,
      maxUniqueValues: 10,
      maxOffGridRatio: 0.12
    },
    typography: {
      minH1ToBodyRatio: 1.75,
      minH2ToBodyRatio: 1.25,
      minBodySizePx: 14,
      maxBodySizePx: 17,
      maxFontFamilies: 2
    },
    color: {
      maxAccentChroma: 0.2,
      maxDistinctSaturatedHues: 3,
      minBodyContrast: 5.5,
      minLargeContrast: 3.5,
      minSurfaceLightnessStep: 0.03
    },
    structure: {
      maxCardNestingDepth: 1,
      maxPrimaryCtasPerViewport: 1,
      maxBorderRadii: 2,
      maxShadowLayers: 2,
      maxShadowBlurPx: 4,
      alignmentTolerancePx: 2,
      maxAlignmentDriftCount: 2,
      minContentInkRatio: 0.22,
      maxContentInkRatio: 0.82
    },
    motion: {
      minDurationMs: 60,
      maxDurationMs: 180,
      allowLinearUiEasing: false
    },
    resilience: {
      maxCls: 0.05,
      maxFirstMeaningfulMs: 900
    }
  },

  'quiet-luxury': {
    id: 'quiet-luxury',
    name: 'Quiet Luxury & Atelier',
    summary: 'Gallery whitespace, whisper-low chroma, sculpted serif headlines, and restrained single-shadow elevation.',
    polarity: 'either',
    taste: {
      vibe: 'Architectural gallery calm',
      surfaceMaterial: 'Alabaster or charcoal stone with ultra-fine hairlines and zero clutter',
      typographyStyle: 'High-contrast serif display paired with airy refined sans',
      bestFor: ['luxury commerce', 'architecture studios', 'private wealth', 'boutique hotels']
    },
    spacing: {
      baseUnitPx: 8,
      allowHalfStep: true,
      maxUniqueValues: 9,
      maxOffGridRatio: 0.1
    },
    typography: {
      minH1ToBodyRatio: 2.0,
      minH2ToBodyRatio: 1.35,
      minBodySizePx: 14.5,
      maxBodySizePx: 18,
      maxFontFamilies: 3
    },
    color: {
      maxAccentChroma: 0.1,
      maxDistinctSaturatedHues: 2,
      minBodyContrast: 4.8,
      minLargeContrast: 3.2,
      minSurfaceLightnessStep: 0.025
    },
    structure: {
      maxCardNestingDepth: 1,
      maxPrimaryCtasPerViewport: 1,
      maxBorderRadii: 2,
      maxShadowLayers: 1,
      maxShadowBlurPx: 10,
      alignmentTolerancePx: 2,
      maxAlignmentDriftCount: 1,
      minContentInkRatio: 0.16,
      maxContentInkRatio: 0.66
    },
    motion: {
      minDurationMs: 120,
      maxDurationMs: 300,
      allowLinearUiEasing: false
    },
    resilience: {
      maxCls: 0.04,
      maxFirstMeaningfulMs: 950
    }
  },

  'industrial-mono': {
    id: 'industrial-mono',
    name: 'Industrial Hardware & Terminal',
    summary: 'Dieter Rams / Teenage Engineering inspired matte chassis, strict monospaced alignment, and crisp signal accents.',
    polarity: 'either',
    taste: {
      vibe: 'Machined hardware faceplate',
      surfaceMaterial: 'Anodized flat neutral panels with recessed keylines and zero soft blur',
      typographyStyle: 'Monospace-forward numeric & label alignment with taut hierarchy',
      bestFor: ['hardware & audio instruments', 'engineering tools', 'CLI web consoles', 'robotics']
    },
    spacing: {
      baseUnitPx: 4,
      allowHalfStep: true,
      maxUniqueValues: 10,
      maxOffGridRatio: 0.1
    },
    typography: {
      minH1ToBodyRatio: 1.45,
      minH2ToBodyRatio: 1.15,
      minBodySizePx: 12.5,
      maxBodySizePx: 15,
      maxFontFamilies: 2
    },
    color: {
      maxAccentChroma: 0.19,
      maxDistinctSaturatedHues: 2,
      minBodyContrast: 4.8,
      minLargeContrast: 3.2,
      minSurfaceLightnessStep: 0.03
    },
    structure: {
      maxCardNestingDepth: 1,
      maxPrimaryCtasPerViewport: 1,
      maxBorderRadii: 2,
      maxShadowLayers: 1,
      maxShadowBlurPx: 8,
      alignmentTolerancePx: 2,
      maxAlignmentDriftCount: 1,
      minContentInkRatio: 0.25,
      maxContentInkRatio: 0.86
    },
    motion: {
      minDurationMs: 60,
      maxDurationMs: 180,
      allowLinearUiEasing: false
    },
    resilience: {
      maxCls: 0.05,
      maxFirstMeaningfulMs: 900
    }
  },

  'soft-consumer': {
    id: 'soft-consumer',
    name: 'Soft Consumer & Friendly',
    summary: 'Approachable rounded surfaces, gentle ambient elevation, open breathing room, and optimistic brand color.',
    polarity: 'light',
    taste: {
      vibe: 'Friendly everyday companion',
      surfaceMaterial: 'Soft rounded cards with generous radii and airy ambient lift',
      typographyStyle: 'Open humanist sans with warm friendly heading contrast',
      bestFor: ['consumer web apps', 'health & wellness', 'personal finance', 'onboarding flows']
    },
    spacing: {
      baseUnitPx: 4,
      allowHalfStep: true,
      maxUniqueValues: 11,
      maxOffGridRatio: 0.14
    },
    typography: {
      minH1ToBodyRatio: 1.65,
      minH2ToBodyRatio: 1.24,
      minBodySizePx: 14,
      maxBodySizePx: 17,
      maxFontFamilies: 2
    },
    color: {
      maxAccentChroma: 0.18,
      maxDistinctSaturatedHues: 3,
      minBodyContrast: 4.5,
      minLargeContrast: 3.0,
      minSurfaceLightnessStep: 0.025
    },
    structure: {
      maxCardNestingDepth: 1,
      maxPrimaryCtasPerViewport: 1,
      maxBorderRadii: 4,
      maxShadowLayers: 3,
      maxShadowBlurPx: 24,
      alignmentTolerancePx: 2,
      maxAlignmentDriftCount: 2,
      minContentInkRatio: 0.2,
      maxContentInkRatio: 0.78
    },
    motion: {
      minDurationMs: 100,
      maxDurationMs: 280,
      allowLinearUiEasing: false
    },
    resilience: {
      maxCls: 0.05,
      maxFirstMeaningfulMs: 1000
    }
  },

  'editorial-dark': {
    id: 'editorial-dark',
    name: 'Noir Editorial & Cinema',
    summary: 'Low-glare matte charcoal canvases, poetic serif typography, dramatic scale contrast, and gallery restraint.',
    polarity: 'dark',
    taste: {
      vibe: 'Cinematic evening gallery',
      surfaceMaterial: 'Velvet obsidian matte grounds with quiet rules and zero glow clutter',
      typographyStyle: 'Editorial serif display paired with poised light-on-dark reading copy',
      bestFor: ['film & music platforms', 'photography galleries', 'creative portfolios', 'longform essays']
    },
    spacing: {
      baseUnitPx: 8,
      allowHalfStep: true,
      maxUniqueValues: 9,
      maxOffGridRatio: 0.12
    },
    typography: {
      minH1ToBodyRatio: 1.9,
      minH2ToBodyRatio: 1.3,
      minBodySizePx: 15,
      maxBodySizePx: 18.5,
      maxFontFamilies: 3
    },
    color: {
      maxAccentChroma: 0.14,
      maxDistinctSaturatedHues: 2,
      minBodyContrast: 4.8,
      minLargeContrast: 3.2,
      minSurfaceLightnessStep: 0.03
    },
    structure: {
      maxCardNestingDepth: 1,
      maxPrimaryCtasPerViewport: 1,
      maxBorderRadii: 2,
      maxShadowLayers: 1,
      maxShadowBlurPx: 16,
      alignmentTolerancePx: 2,
      maxAlignmentDriftCount: 1,
      minContentInkRatio: 0.18,
      maxContentInkRatio: 0.72
    },
    motion: {
      minDurationMs: 100,
      maxDurationMs: 300,
      allowLinearUiEasing: false
    },
    resilience: {
      maxCls: 0.04,
      maxFirstMeaningfulMs: 1000
    }
  },

  'organic-craft': {
    id: 'organic-craft',
    name: 'Organic Paper & Botanical',
    summary: 'Earthy uncoated-paper warmth, botanical muted hues, serene 8px pacing, and natural literary typography.',
    polarity: 'light',
    taste: {
      vibe: 'Tactile craft & botanical calm',
      surfaceMaterial: 'Warm sand & oat paper tones with soft earthen borders',
      typographyStyle: 'Warm literary serif headings balanced with grounded sans copy',
      bestFor: ['artisanal roasters', 'wellness journals', 'sustainable brands', 'independent shops']
    },
    spacing: {
      baseUnitPx: 8,
      allowHalfStep: true,
      maxUniqueValues: 10,
      maxOffGridRatio: 0.12
    },
    typography: {
      minH1ToBodyRatio: 1.7,
      minH2ToBodyRatio: 1.25,
      minBodySizePx: 14.5,
      maxBodySizePx: 17.5,
      maxFontFamilies: 3
    },
    color: {
      maxAccentChroma: 0.13,
      maxDistinctSaturatedHues: 3,
      minBodyContrast: 4.6,
      minLargeContrast: 3.1,
      minSurfaceLightnessStep: 0.025
    },
    structure: {
      maxCardNestingDepth: 1,
      maxPrimaryCtasPerViewport: 1,
      maxBorderRadii: 3,
      maxShadowLayers: 2,
      maxShadowBlurPx: 16,
      alignmentTolerancePx: 2,
      maxAlignmentDriftCount: 2,
      minContentInkRatio: 0.18,
      maxContentInkRatio: 0.76
    },
    motion: {
      minDurationMs: 100,
      maxDurationMs: 280,
      allowLinearUiEasing: false
    },
    resilience: {
      maxCls: 0.05,
      maxFirstMeaningfulMs: 1000
    }
  },

  'fintech-ledger': {
    id: 'fintech-ledger',
    name: 'Institutional Ledger & Banking',
    summary: 'High-trust balance sheets with strict optical alignment, disciplined chroma, and crisp tabular numeric clarity.',
    polarity: 'either',
    taste: {
      vibe: 'Audited institutional precision',
      surfaceMaterial: 'Ultra-clean cool ledger sheets with razor hairlines and calm elevation',
      typographyStyle: 'Trustworthy sans with strict tabular-nums right-aligned figures',
      bestFor: ['banking', 'treasury', 'accounting & expenses', 'payroll & B2B finance']
    },
    spacing: {
      baseUnitPx: 4,
      allowHalfStep: true,
      maxUniqueValues: 10,
      maxOffGridRatio: 0.1
    },
    typography: {
      minH1ToBodyRatio: 1.55,
      minH2ToBodyRatio: 1.2,
      minBodySizePx: 13,
      maxBodySizePx: 15.5,
      maxFontFamilies: 2
    },
    color: {
      maxAccentChroma: 0.15,
      maxDistinctSaturatedHues: 3,
      minBodyContrast: 4.8,
      minLargeContrast: 3.2,
      minSurfaceLightnessStep: 0.025
    },
    structure: {
      maxCardNestingDepth: 1,
      maxPrimaryCtasPerViewport: 1,
      maxBorderRadii: 3,
      maxShadowLayers: 2,
      maxShadowBlurPx: 14,
      alignmentTolerancePx: 2,
      maxAlignmentDriftCount: 1,
      minContentInkRatio: 0.22,
      maxContentInkRatio: 0.82
    },
    motion: {
      minDurationMs: 70,
      maxDurationMs: 220,
      allowLinearUiEasing: false
    },
    resilience: {
      maxCls: 0.04,
      maxFirstMeaningfulMs: 900
    }
  }
};

export function resolveGenome(
  id: string | undefined,
  customGenomes?: ReticleConfig['customGenomes']
): DesignGenome {
  if (!id || id === 'auto') return DESIGN_GENOMES['dense-desktop'];
  if (id in DESIGN_GENOMES) {
    return DESIGN_GENOMES[id as GenomeId];
  }
  if (customGenomes && id in customGenomes) {
    const def = customGenomes[id]!;
    const baseId: GenomeId = def.extends && def.extends in DESIGN_GENOMES ? def.extends : 'tactile-light';
    const base = DESIGN_GENOMES[baseId];
    return {
      ...base,
      ...def,
      id: id as GenomeId,
      name: def.name ?? `${id} (Custom)`,
      summary: def.summary ?? `Custom genome extending ${base.id}.`,
      polarity: def.polarity ?? base.polarity,
      taste: def.taste ?? base.taste,
      spacing: { ...base.spacing, ...(def.spacing ?? {}) },
      typography: { ...base.typography, ...(def.typography ?? {}) },
      color: { ...base.color, ...(def.color ?? {}) },
      structure: { ...base.structure, ...(def.structure ?? {}) },
      motion: { ...base.motion, ...(def.motion ?? {}) },
      resilience: { ...base.resilience, ...(def.resilience ?? {}) }
    };
  }
  const available = [...GENOME_IDS, ...(customGenomes ? Object.keys(customGenomes) : [])].join(', ');
  throw new Error(`Unknown Design Genome "${id}". Available genomes: auto, ${available}`);
}

/**
 * Automatically selects the closest Design Genome across all 12 human-taste presets
 * from live page telemetry so non-developers never have to guess or memorize genome IDs.
 */
export function inferDesignGenome(telemetry: RouteTelemetry): {
  genome: DesignGenome;
  reason: string;
} {
  const bgOklch = cssToOklch(telemetry.pageBackground);
  const isDark = bgOklch ? bgOklch.l < 0.35 : false;
  const hasTable = telemetry.landmarks.some((l) => l.role === 'table');
  const hasMono = telemetry.typographySamples.some((t) =>
    /(mono|consolas|menlo|jetbrains|fira code|sfmono)/i.test(t.fontFamily)
  );
  const bodyFontSamples = telemetry.typographySamples.filter((t) =>
    ['p', 'li', 'span', 'div'].includes(t.tag)
  );
  const primaryBodyFont = bodyFontSamples[0]?.fontFamily ?? '';
  const isMonoPrimary = /(mono|consolas|menlo|jetbrains|fira code|sfmono)/i.test(primaryBodyFont);
  const hasSerif = telemetry.typographySamples.some((t) =>
    /(georgia|garamond|baskerville|times|playfair|merriweather|\bserif\b)/i.test(
      t.fontFamily.replace(/sans-serif/gi, '')
    )
  );
  const bodySizes = telemetry.typographySamples
    .filter((t) => ['p', 'li'].includes(t.tag))
    .map((t) => t.fontSizePx);
  const avgBody =
    bodySizes.length > 0 ? bodySizes.reduce((a, b) => a + b, 0) / bodySizes.length : 14;
  const h1Size =
    telemetry.typographySamples.find((t) => t.tag === 'h1')?.fontSizePx ?? avgBody;
  const h1Ratio = avgBody > 0 ? h1Size / avgBody : 1;
  const maxStructuralRadius = telemetry.borderRadiiPx
    .filter((r) => r > 0 && r < 40)
    .reduce((max, r) => Math.max(max, r), 0);
  const maxShadowBlur = telemetry.cards.reduce(
    (max, c) => Math.max(max, c.maxShadowBlurPx),
    0
  );
  const maxAccentChroma = telemetry.accentSamples.reduce((max, s) => {
    const ok = cssToOklch(s.color);
    return ok && ok.c > max ? ok.c : max;
  }, 0);

  if (isDark) {
    if (telemetry.cards.length <= 1 && !hasTable && (hasSerif || avgBody >= 15.5)) {
      return {
        genome: DESIGN_GENOMES['editorial-dark'],
        reason: `Auto-selected editorial-dark (dark canvas L=${(bgOklch?.l ?? 0).toFixed(2)} with cinema/editorial typography).`
      };
    }
    if (isMonoPrimary && maxStructuralRadius <= 4 && telemetry.shadowSignatures.length <= 1 && !hasTable) {
      return {
        genome: DESIGN_GENOMES['industrial-mono'],
        reason: `Auto-selected industrial-mono (dark canvas L=${(bgOklch?.l ?? 0).toFixed(2)} with mono-primary faceplate geometry).`
      };
    }
    if (hasTable || hasMono || telemetry.cards.length >= 2) {
      return {
        genome: DESIGN_GENOMES['telemetry-dark'],
        reason: `Auto-selected telemetry-dark (dark canvas L=${(bgOklch?.l ?? 0).toFixed(2)} with dashboard/data components).`
      };
    }
    return {
      genome: DESIGN_GENOMES['dense-desktop'],
      reason: `Auto-selected dense-desktop (dark canvas L=${(bgOklch?.l ?? 0).toFixed(2)} workstation layout).`
    };
  }

  // Light canvas: detect crisp neo-brutalist hard-offset shadows first
  const hasHardOffsetShadow = telemetry.shadowSignatures.some((sig) => {
    const pxMatches = sig.match(/-?\d+(?:\.\d+)?px/g);
    if (!pxMatches || pxMatches.length < 3) return false;
    const x = Math.abs(parseFloat(pxMatches[0]!));
    const y = Math.abs(parseFloat(pxMatches[1]!));
    const blur = Math.abs(parseFloat(pxMatches[2]!));
    return (x >= 2 || y >= 2) && blur === 0;
  });
  if (hasHardOffsetShadow && maxStructuralRadius <= 4) {
    return {
      genome: DESIGN_GENOMES['neo-brutalist'],
      reason: `Auto-selected neo-brutalist (light canvas with hard 0px-blur offset shadows and sharp corners).`
    };
  }

  // Industrial mono light faceplate
  if (isMonoPrimary && maxStructuralRadius <= 4 && telemetry.shadowSignatures.length <= 1) {
    return {
      genome: DESIGN_GENOMES['industrial-mono'],
      reason: `Auto-selected industrial-mono (mono-primary body with crisp sharp geometry).`
    };
  }

  // Warm paper canvas: distinguish botanical organic-craft from warm-hospitality
  const isWarmCanvas =
    bgOklch !== null && bgOklch.c >= 0.01 && bgOklch.h >= 40 && bgOklch.h <= 115;
  if (isWarmCanvas) {
    if (hasSerif && telemetry.cards.length <= 2) {
      return {
        genome: DESIGN_GENOMES['organic-craft'],
        reason: `Auto-selected organic-craft (warm paper canvas H=${Math.round(bgOklch.h)}° with serif craft typography).`
      };
    }
    return {
      genome: DESIGN_GENOMES['warm-hospitality'],
      reason: `Auto-selected warm-hospitality (warm paper canvas H=${Math.round(bgOklch.h)}° with counter/utility cards).`
    };
  }

  // Quiet luxury: neutral alabaster gallery whitespace, ultra-muted chroma, dramatic H1 scale, razor sharp edges
  if (
    h1Ratio >= 2.0 &&
    maxAccentChroma <= 0.075 &&
    maxStructuralRadius <= 2 &&
    telemetry.contentInkRatio <= 0.66 &&
    telemetry.shadowSignatures.length <= 1
  ) {
    return {
      genome: DESIGN_GENOMES['quiet-luxury'],
      reason: `Auto-selected quiet-luxury (gallery whitespace, whisper chroma C<=${maxAccentChroma.toFixed(2)}, and ${h1Ratio.toFixed(2)}x headline scale).`
    };
  }

  // Fintech ledger: tabular numeric light workspace with table landmark and tight elevation
  if (hasTable && avgBody <= 15.2 && maxShadowBlur <= 14) {
    return {
      genome: DESIGN_GENOMES['fintech-ledger'],
      reason: `Auto-selected fintech-ledger (light tabular ledger workspace with restrained elevation).`
    };
  }

  // Soft consumer: generous rounded cards (>= 12px radius)
  if (maxStructuralRadius >= 12 && telemetry.cards.length >= 1) {
    return {
      genome: DESIGN_GENOMES['soft-consumer'],
      reason: `Auto-selected soft-consumer (light rounded cards with radius ${Math.round(maxStructuralRadius)}px).`
    };
  }

  // Light neutral canvas: distinguish reading/editorial pages from SaaS/utility workspaces
  const hasEditorialTypography = avgBody >= 15.5 && telemetry.cards.length <= 1;
  if (hasEditorialTypography) {
    return {
      genome: DESIGN_GENOMES['swiss-editorial'],
      reason: `Auto-selected swiss-editorial (light canvas L=${(bgOklch?.l ?? 1).toFixed(2)} with reading-first typography).`
    };
  }

  return {
    genome: DESIGN_GENOMES['tactile-light'],
    reason: `Auto-selected tactile-light (light canvas L=${(bgOklch?.l ?? 1).toFixed(2)} utility workspace).`
  };
}

export function listGenomes(): DesignGenome[] {
  return GENOME_IDS.map((id) => DESIGN_GENOMES[id]);
}

const GENOME_KEYWORDS: Record<GenomeId, string[]> = {
  'warm-hospitality': ['cafe', 'coffee', 'bakery', 'restaurant', 'qsr', 'fast-casual', 'burger', 'food', 'menu', 'pos', 'dining', 'hospitality', 'bistro', 'retail counter', 'order'],
  'fintech-ledger': ['bank', 'banking', 'fintech', 'treasury', 'ledger', 'accounting', 'expense', 'income', 'invoice', 'payroll', 'tax', 'budget', 'finance', 'bookkeeping'],
  'neo-brutalist': ['brutalist', 'neo-brutalist', 'kiosk', 'street', 'drop', 'poster', 'punk', 'bold', 'indie', 'creator', 'zine', 'sticker', 'merch', 'loud'],
  'quiet-luxury': ['luxury', 'atelier', 'hotel', 'boutique', 'jewelry', 'fashion', 'architect', 'architecture', 'gallery', 'private wealth', 'bespoke', 'minimalist luxury', 'spa'],
  'industrial-mono': ['hardware', 'synth', 'synthesizer', 'audio', 'modular', 'teenage engineering', 'dieter rams', 'cli', 'terminal', 'robotics', 'firmware', 'instrument', 'oscilloscope', 'rack'],
  'editorial-dark': ['cinema', 'film', 'movie', 'music', 'photography', 'photo', 'noir', 'dark editorial', 'portfolio', 'essay', 'streaming', 'exhibition'],
  'organic-craft': ['organic', 'botanical', 'roaster', 'tea', 'artisan', 'handmade', 'sustainable', 'eco', 'apothecary', 'skincare', 'craft', 'ceramic', 'farm'],
  'soft-consumer': ['wellness', 'habit', 'meditation', 'fitness', 'friendly', 'playful', 'consumer', 'mobile app', 'family', 'health', 'companion', 'onboarding', 'journal'],
  'swiss-editorial': ['docs', 'documentation', 'wiki', 'blog', 'knowledge', 'article', 'magazine', 'editorial', 'reading', 'manual', 'spec', 'handbook', 'research'],
  'dense-desktop': ['ide', 'desktop', 'electron', 'tauri', 'workstation', 'trading', 'orderbook', 'pro tool', 'ops console', 'cad', 'editor'],
  'telemetry-dark': ['telemetry', 'observability', 'metrics', 'logs', 'monitoring', 'devtools', 'analytics', 'ai monitor', 'control plane', 'dark dashboard', 'cluster', 'kubernetes'],
  'tactile-light': ['saas', 'workspace', 'productivity', 'project', 'task', 'crm', 'kanban', 'internal tool', 'portal', 'team', 'settings', 'dashboard']
};

/**
 * Deterministically recommends the best Human-Taste Design Genome for a plain-English
 * app prompt so agents and non-developers avoid defaulting every app to tactile-light.
 */
export function recommendGenomeForPrompt(description: string): GenomeRecommendation {
  const lower = description.toLowerCase();
  const scores = GENOME_IDS.map((id) => {
    const kws = GENOME_KEYWORDS[id];
    const matches: string[] = [];
    let score = 0;
    for (const kw of kws) {
      if (lower.includes(kw)) {
        matches.push(kw);
        score += kw.includes(' ') ? 3 : 2;
      }
    }
    return { id, score, matches };
  }).sort((a, b) => b.score - a.score);

  const top = scores[0]!;
  if (top.score === 0) {
    return {
      genome: DESIGN_GENOMES['tactile-light'],
      confidence: 'low',
      reason: 'No specific domain or aesthetic keywords matched — defaulting to tactile-light.',
      alternatives: ['fintech-ledger', 'warm-hospitality', 'telemetry-dark']
    };
  }

  const confidence: GenomeRecommendation['confidence'] =
    top.score >= 4 ? 'high' : top.score >= 2 ? 'medium' : 'low';
  const alternatives = scores
    .slice(1, 4)
    .filter((s) => s.score > 0)
    .map((s) => s.id);
  const fallbackAlts: GenomeId[] = alternatives.length > 0
    ? alternatives
    : scores.slice(1, 3).map((s) => s.id);

  return {
    genome: DESIGN_GENOMES[top.id],
    confidence,
    reason: `Matched ${top.id} (${DESIGN_GENOMES[top.id].taste?.vibe ?? DESIGN_GENOMES[top.id].name}) on: ${top.matches.join(', ')}.`,
    alternatives: fallbackAlts
  };
}

const GENOME_STARTER_CSS: Record<GenomeId, string> = {
  'dense-desktop': `:root {
  /* Reticle Starter Tokens — dense-desktop (4px grid, crisp hairlines, OKLCH chroma <= 0.16) */
  --bg-canvas: oklch(0.16 0.008 250);
  --bg-surface: oklch(0.20 0.008 250);
  --bg-elevated: oklch(0.24 0.008 250);
  --border-hairline: oklch(0.29 0.01 250);
  --text-primary: oklch(0.94 0.006 250);
  --text-muted: oklch(0.72 0.012 250);
  --accent: oklch(0.66 0.14 178);
  --accent-ink: oklch(0.14 0.01 250);

  --font-sans: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  --font-mono: ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace;
  --text-body: 14px;
  --text-h2: 18px;
  --text-h1: 22px;

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --radius-sm: 4px;
  --radius-md: 6px;
  --ease-ui: cubic-bezier(0.2, 0, 0, 1);
  --dur-fast: 140ms;
}

body {
  margin: 0;
  background: var(--bg-canvas);
  color: var(--text-primary);
  font: 400 var(--text-body)/1.5 var(--font-sans);
  font-variant-numeric: tabular-nums;
}

:where(button, a, input, select, textarea):focus { outline: none; }
:where(button, a, input, select, textarea):focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}`,

  'telemetry-dark': `:root {
  /* Reticle Starter Tokens — telemetry-dark (4px grid, >=0.03 OKLCH surface step, chroma <= 0.18) */
  --bg-canvas: oklch(0.15 0.01 255);
  --bg-surface: oklch(0.195 0.01 255);
  --bg-elevated: oklch(0.235 0.01 255);
  --border-hairline: oklch(0.28 0.012 255);
  --text-primary: oklch(0.94 0.006 250);
  --text-muted: oklch(0.73 0.014 250);
  --accent: oklch(0.72 0.14 176);
  --accent-ink: oklch(0.14 0.01 255);

  --font-sans: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  --font-mono: ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace;
  --text-body: 14px;
  --text-h2: 18px;
  --text-h1: 24px;

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --radius-sm: 4px;
  --radius-md: 6px;
  --ease-ui: cubic-bezier(0.2, 0, 0, 1);
  --dur-fast: 150ms;
}

body {
  margin: 0;
  background: var(--bg-canvas);
  color: var(--text-primary);
  font: 400 var(--text-body)/1.5 var(--font-sans);
  font-variant-numeric: tabular-nums;
}

:where(button, a, input, select, textarea):focus { outline: none; }
:where(button, a, input, select, textarea):focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}`,

  'swiss-editorial': `:root {
  /* Reticle Starter Tokens — swiss-editorial (8px grid, >=1.85x H1 scale, OKLCH chroma <= 0.14) */
  --bg-canvas: oklch(0.985 0.004 95);
  --bg-surface: oklch(0.955 0.004 95);
  --border-hairline: oklch(0.86 0.006 95);
  --text-primary: oklch(0.20 0.012 255);
  --text-muted: oklch(0.45 0.014 255);
  --accent: oklch(0.46 0.11 245);
  --accent-ink: oklch(0.99 0 0);

  --font-sans: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  --font-serif: Georgia, 'Times New Roman', serif;
  --font-mono: ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace;
  --text-body: 17px;
  --text-h2: 24px;
  --text-h1: 36px;

  --space-1: 8px;
  --space-2: 16px;
  --space-3: 24px;
  --space-4: 32px;
  --space-6: 48px;
  --radius-sm: 4px;
  --ease-ui: cubic-bezier(0.2, 0, 0, 1);
  --dur-fast: 160ms;
}

body {
  margin: 0;
  background: var(--bg-canvas);
  color: var(--text-primary);
  font: 400 var(--text-body)/1.65 var(--font-sans);
}

:where(button, a, input, select, textarea):focus { outline: none; }
:where(button, a, input, select, textarea):focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}`,

  'tactile-light': `:root {
  /* Reticle Starter Tokens — tactile-light (4px grid, layered paper neutral, OKLCH chroma <= 0.17) */
  --bg-canvas: oklch(0.975 0.004 250);
  --bg-surface: oklch(0.998 0.002 250);
  --bg-subtle: oklch(0.945 0.006 250);
  --border-hairline: oklch(0.87 0.008 250);
  --text-primary: oklch(0.20 0.015 255);
  --text-muted: oklch(0.46 0.015 255);
  --accent: oklch(0.52 0.14 242);
  --accent-ink: oklch(0.99 0 0);

  --font-sans: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  --font-mono: ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace;
  --text-body: 15px;
  --text-h2: 20px;
  --text-h1: 26px;

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --radius-sm: 4px;
  --radius-md: 8px;
  --ease-ui: cubic-bezier(0.2, 0, 0, 1);
  --dur-fast: 150ms;
}

body {
  margin: 0;
  background: var(--bg-canvas);
  color: var(--text-primary);
  font: 400 var(--text-body)/1.5 var(--font-sans);
  font-variant-numeric: tabular-nums;
}

:where(button, a, input, select, textarea):focus { outline: none; }
:where(button, a, input, select, textarea):focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}`,

  'warm-hospitality': `:root {
  /* Reticle Starter Tokens — warm-hospitality (4px grid, warm linen & espresso, OKLCH chroma <= 0.18) */
  --bg-canvas: oklch(0.962 0.012 68);
  --bg-surface: oklch(0.996 0.004 68);
  --bg-subtle: oklch(0.928 0.014 68);
  --border-hairline: oklch(0.865 0.016 62);
  --text-primary: oklch(0.20 0.018 42);
  --text-muted: oklch(0.46 0.016 42);
  --accent: oklch(0.50 0.16 28);
  --accent-secondary: oklch(0.56 0.12 72);
  --accent-ink: oklch(0.99 0 0);

  --font-sans: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  --font-mono: ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace;
  --text-body: 15px;
  --text-h2: 20px;
  --text-h1: 26px;

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --radius-sm: 6px;
  --radius-md: 12px;
  --shadow-card: 0 2px 6px oklch(0.22 0.02 42 / 0.06);
  --ease-ui: cubic-bezier(0.2, 0, 0, 1);
  --dur-fast: 160ms;
}

body {
  margin: 0;
  background: var(--bg-canvas);
  color: var(--text-primary);
  font: 400 var(--text-body)/1.5 var(--font-sans);
  font-variant-numeric: tabular-nums;
}

:where(button, a, input, select, textarea):focus { outline: none; }
:where(button, a, input, select, textarea):focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}`,

  'neo-brutalist': `:root {
  /* Reticle Starter Tokens — neo-brutalist (4px grid, 2px ink borders, 0px-blur offset shadows) */
  --bg-canvas: oklch(0.97 0.018 96);
  --bg-surface: oklch(0.998 0 0);
  --bg-subtle: oklch(0.93 0.022 96);
  --border-hairline: oklch(0.16 0.01 250);
  --text-primary: oklch(0.14 0.01 250);
  --text-muted: oklch(0.36 0.012 250);
  --accent: oklch(0.62 0.19 32);
  --accent-ink: oklch(0.99 0 0);

  --font-sans: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  --font-mono: ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace;
  --text-body: 15px;
  --text-h2: 20px;
  --text-h1: 30px;

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --radius-sm: 2px;
  --radius-md: 4px;
  --shadow-hard: 4px 4px 0 oklch(0.14 0.01 250);
  --ease-ui: cubic-bezier(0.2, 0, 0, 1);
  --dur-fast: 110ms;
}

body {
  margin: 0;
  background: var(--bg-canvas);
  color: var(--text-primary);
  font: 500 var(--text-body)/1.45 var(--font-sans);
  font-variant-numeric: tabular-nums;
}

:where(button, a, input, select, textarea):focus { outline: none; }
:where(button, a, input, select, textarea):focus-visible {
  outline: 2px solid var(--text-primary);
  outline-offset: 2px;
}`,

  'quiet-luxury': `:root {
  /* Reticle Starter Tokens — quiet-luxury (8px grid, alabaster stone, whisper chroma <= 0.10) */
  --bg-canvas: oklch(0.978 0.004 82);
  --bg-surface: oklch(0.998 0.002 82);
  --bg-subtle: oklch(0.946 0.006 82);
  --border-hairline: oklch(0.88 0.006 82);
  --text-primary: oklch(0.19 0.008 60);
  --text-muted: oklch(0.45 0.008 60);
  --accent: oklch(0.32 0.045 65);
  --accent-ink: oklch(0.99 0 0);

  --font-serif: Georgia, 'Times New Roman', serif;
  --font-sans: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  --font-mono: ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace;
  --text-body: 16px;
  --text-h2: 24px;
  --text-h1: 36px;

  --space-1: 8px;
  --space-2: 16px;
  --space-3: 24px;
  --space-4: 32px;
  --space-6: 48px;
  --radius-sm: 2px;
  --ease-ui: cubic-bezier(0.2, 0, 0, 1);
  --dur-fast: 200ms;
}

body {
  margin: 0;
  background: var(--bg-canvas);
  color: var(--text-primary);
  font: 400 var(--text-body)/1.65 var(--font-sans);
  letter-spacing: 0.005em;
}

:where(button, a, input, select, textarea):focus { outline: none; }
:where(button, a, input, select, textarea):focus-visible {
  outline: 1px solid var(--accent);
  outline-offset: 3px;
}`,

  'industrial-mono': `:root {
  /* Reticle Starter Tokens — industrial-mono (4px grid, matte faceplate, mono-forward, chroma <= 0.19) */
  --bg-canvas: oklch(0.925 0.005 90);
  --bg-surface: oklch(0.962 0.004 90);
  --bg-subtle: oklch(0.885 0.006 90);
  --border-hairline: oklch(0.75 0.008 90);
  --text-primary: oklch(0.16 0.008 90);
  --text-muted: oklch(0.41 0.01 90);
  --accent: oklch(0.56 0.175 40);
  --accent-ink: oklch(0.99 0 0);

  --font-mono: ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace;
  --font-sans: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  --text-body: 13px;
  --text-h2: 16px;
  --text-h1: 20px;

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --radius-sm: 2px;
  --radius-md: 4px;
  --ease-ui: cubic-bezier(0.2, 0, 0, 1);
  --dur-fast: 100ms;
}

body {
  margin: 0;
  background: var(--bg-canvas);
  color: var(--text-primary);
  font: 400 var(--text-body)/1.45 var(--font-mono);
  font-variant-numeric: tabular-nums;
}

:where(button, a, input, select, textarea):focus { outline: none; }
:where(button, a, input, select, textarea):focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}`,

  'soft-consumer': `:root {
  /* Reticle Starter Tokens — soft-consumer (4px grid, airy rounded cards, OKLCH chroma <= 0.18) */
  --bg-canvas: oklch(0.968 0.008 220);
  --bg-surface: oklch(0.998 0.002 220);
  --bg-subtle: oklch(0.938 0.012 220);
  --border-hairline: oklch(0.89 0.012 220);
  --text-primary: oklch(0.21 0.018 240);
  --text-muted: oklch(0.47 0.016 240);
  --accent: oklch(0.54 0.155 188);
  --accent-ink: oklch(0.99 0 0);

  --font-sans: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  --font-mono: ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace;
  --text-body: 15px;
  --text-h2: 20px;
  --text-h1: 28px;

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --radius-sm: 8px;
  --radius-md: 16px;
  --shadow-card: 0 4px 16px oklch(0.22 0.02 240 / 0.06);
  --ease-ui: cubic-bezier(0.2, 0, 0, 1);
  --dur-fast: 180ms;
}

body {
  margin: 0;
  background: var(--bg-canvas);
  color: var(--text-primary);
  font: 400 var(--text-body)/1.55 var(--font-sans);
  font-variant-numeric: tabular-nums;
}

:where(button, a, input, select, textarea):focus { outline: none; }
:where(button, a, input, select, textarea):focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}`,

  'editorial-dark': `:root {
  /* Reticle Starter Tokens — editorial-dark (8px grid, noir charcoal, serif display, chroma <= 0.14) */
  --bg-canvas: oklch(0.14 0.006 60);
  --bg-surface: oklch(0.185 0.006 60);
  --border-hairline: oklch(0.27 0.008 60);
  --text-primary: oklch(0.94 0.008 75);
  --text-muted: oklch(0.72 0.01 75);
  --accent: oklch(0.74 0.115 72);
  --accent-ink: oklch(0.14 0.01 60);

  --font-serif: Georgia, 'Times New Roman', serif;
  --font-sans: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  --font-mono: ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace;
  --text-body: 16px;
  --text-h2: 24px;
  --text-h1: 36px;

  --space-1: 8px;
  --space-2: 16px;
  --space-3: 24px;
  --space-4: 32px;
  --space-6: 48px;
  --radius-sm: 2px;
  --ease-ui: cubic-bezier(0.2, 0, 0, 1);
  --dur-fast: 200ms;
}

body {
  margin: 0;
  background: var(--bg-canvas);
  color: var(--text-primary);
  font: 400 var(--text-body)/1.65 var(--font-sans);
}

:where(button, a, input, select, textarea):focus { outline: none; }
:where(button, a, input, select, textarea):focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}`,

  'organic-craft': `:root {
  /* Reticle Starter Tokens — organic-craft (8px grid, oat paper & botanical hues, chroma <= 0.13) */
  --bg-canvas: oklch(0.962 0.014 86);
  --bg-surface: oklch(0.994 0.006 86);
  --bg-subtle: oklch(0.928 0.018 86);
  --border-hairline: oklch(0.848 0.02 82);
  --text-primary: oklch(0.22 0.016 70);
  --text-muted: oklch(0.45 0.018 70);
  --accent: oklch(0.43 0.095 148);
  --accent-ink: oklch(0.99 0 0);

  --font-serif: Georgia, 'Times New Roman', serif;
  --font-sans: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  --font-mono: ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace;
  --text-body: 16px;
  --text-h2: 22px;
  --text-h1: 32px;

  --space-1: 8px;
  --space-2: 16px;
  --space-3: 24px;
  --space-4: 32px;
  --space-6: 48px;
  --radius-sm: 4px;
  --radius-md: 8px;
  --ease-ui: cubic-bezier(0.2, 0, 0, 1);
  --dur-fast: 190ms;
}

body {
  margin: 0;
  background: var(--bg-canvas);
  color: var(--text-primary);
  font: 400 var(--text-body)/1.6 var(--font-sans);
}

:where(button, a, input, select, textarea):focus { outline: none; }
:where(button, a, input, select, textarea):focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}`,

  'fintech-ledger': `:root {
  /* Reticle Starter Tokens — fintech-ledger (4px grid, cool balance sheet, chroma <= 0.15) */
  --bg-canvas: oklch(0.968 0.004 242);
  --bg-surface: oklch(0.998 0.001 242);
  --bg-subtle: oklch(0.938 0.006 242);
  --border-hairline: oklch(0.868 0.008 242);
  --text-primary: oklch(0.19 0.014 252);
  --text-muted: oklch(0.45 0.014 252);
  --accent: oklch(0.44 0.125 252);
  --accent-positive: oklch(0.44 0.115 158);
  --accent-negative: oklch(0.47 0.125 24);
  --accent-ink: oklch(0.99 0 0);

  --font-sans: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  --font-mono: ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace;
  --text-body: 14px;
  --text-h2: 18px;
  --text-h1: 24px;

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --radius-sm: 4px;
  --radius-md: 8px;
  --ease-ui: cubic-bezier(0.2, 0, 0, 1);
  --dur-fast: 140ms;
}

body {
  margin: 0;
  background: var(--bg-canvas);
  color: var(--text-primary);
  font: 400 var(--text-body)/1.5 var(--font-sans);
  font-variant-numeric: tabular-nums;
}

:where(button, a, input, select, textarea):focus { outline: none; }
:where(button, a, input, select, textarea):focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}`
};

/**
 * Generates ready-to-paste CSS custom properties and focus-visible rules calibrated to
 * pass every Reticle Foundation and Craft check from Commit 1 on brand-new apps.
 */
export function generateGenomeStarterTokens(id: GenomeId): {
  genome: DesignGenome;
  css: string;
} {
  const genome = resolveGenome(id);
  return {
    genome,
    css: GENOME_STARTER_CSS[genome.id]
  };
}
