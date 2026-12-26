export type GenomeId =
  | 'dense-desktop'
  | 'telemetry-dark'
  | 'swiss-editorial'
  | 'tactile-light'
  | 'warm-hospitality'
  | 'neo-brutalist'
  | 'quiet-luxury'
  | 'industrial-mono'
  | 'soft-consumer'
  | 'editorial-dark'
  | 'organic-craft'
  | 'fintech-ledger';

export type GenomeSelection = GenomeId | 'auto';

export interface GenomeTasteProfile {
  vibe: string;
  surfaceMaterial: string;
  typographyStyle: string;
  bestFor: string[];
}

export type RepairPhase = 'foundation' | 'structure' | 'resilience' | 'craft';

export type Severity = 'critical' | 'major' | 'minor';

export interface RgbaColor {
  r: number; // 0..255
  g: number; // 0..255
  b: number; // 0..255
  a: number; // 0..1
}

export interface OklchColor {
  l: number; // 0..1 perceptual lightness
  c: number; // 0..~0.4 chroma
  h: number; // 0..360 hue angle in degrees
  a: number; // 0..1 alpha
}

export interface DesignGenome {
  id: GenomeId;
  name: string;
  summary: string;
  polarity: 'dark' | 'light' | 'either';
  taste?: GenomeTasteProfile;
  spacing: {
    baseUnitPx: number;
    allowHalfStep: boolean;
    maxUniqueValues: number;
    maxOffGridRatio: number;
  };
  typography: {
    minH1ToBodyRatio: number;
    minH2ToBodyRatio: number;
    minBodySizePx: number;
    maxBodySizePx: number;
    maxFontFamilies: number;
  };
  color: {
    maxAccentChroma: number;
    maxDistinctSaturatedHues: number;
    minBodyContrast: number;
    minLargeContrast: number;
    minSurfaceLightnessStep: number;
  };
  structure: {
    maxCardNestingDepth: number;
    maxPrimaryCtasPerViewport: number;
    maxBorderRadii: number;
    maxShadowLayers: number;
    maxShadowBlurPx: number;
    alignmentTolerancePx: number;
    maxAlignmentDriftCount: number;
    minContentInkRatio: number;
    maxContentInkRatio: number;
  };
  motion: {
    minDurationMs: number;
    maxDurationMs: number;
    allowLinearUiEasing: boolean;
  };
  resilience: {
    maxCls: number;
    maxFirstMeaningfulMs: number;
  };
}

export interface SpacingSample {
  selector: string;
  property: string;
  px: number;
}

export interface TypographySample {
  selector: string;
  tag: string;
  fontSizePx: number;
  fontWeight: number;
  fontFamily: string;
  lineHeightPx: number;
  textSample: string;
}

export interface ColorContrastSample {
  selector: string;
  textSample: string;
  foreground: string;
  background: string;
  fontSizePx: number;
  fontWeight: number;
  isLargeText: boolean;
}

export interface AccentSample {
  selector: string;
  property: 'backgroundColor' | 'color' | 'borderColor';
  color: string;
}

export interface AlignmentBlock {
  selector: string;
  containerSelector: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CardNode {
  selector: string;
  nestingDepth: number;
  borderRadiusPx: number;
  hasShadow: boolean;
  maxShadowBlurPx: number;
  background: string;
}

export interface PrimaryCtaNode {
  selector: string;
  text: string;
  background: string;
  inInitialViewport: boolean;
  width: number;
  height: number;
}

export interface GradientNode {
  selector: string;
  backgroundImage: string;
  isTextGradient: boolean;
}

export interface TransitionSample {
  selector: string;
  property: string;
  durationMs: number;
  timingFunction: string;
}

export interface FocusCheckSample {
  selector: string;
  tag: string;
  hasVisibleFocusIndicator: boolean;
  outlineStyle: string;
}

export interface MediaHealthSample {
  selector: string;
  tag: string;
  broken: boolean;
  naturalWidth: number;
  naturalHeight: number;
}

export interface LandmarkRect {
  role: string;
  selector: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ClippedElementSample {
  selector: string;
  tag: string;
  kind: 'text' | 'placeholder' | 'controls';
  overflowPx: number;
  textSample?: string;
}

export interface OverlapHit {
  selectorA: string;
  selectorB: string;
  overlapWidthPx: number;
  overlapHeightPx: number;
}

export interface SmallTargetSample {
  selector: string;
  tag: string;
  width: number;
  height: number;
}

export interface A11yDiagnostics {
  missingAccessibleNames: string[];
  unlabelledInputs: string[];
  headingSkips: string[];
  duplicateH1Count: number;
}

export interface JourneyStep {
  name: string;
  action: 'click' | 'fill' | 'press' | 'wait';
  selector?: string;
  value?: string;
  key?: string;
  waitMs?: number;
}

export interface SourceLocationHint {
  file: string;
  line: number;
  selector: string;
}

export interface GenomeRecommendation {
  genome: DesignGenome;
  confidence: 'high' | 'medium' | 'low';
  reason: string;
  alternatives: GenomeId[];
}

export interface JourneyStepResult {
  name: string;
  action: string;
  durationMs: number;
  score: number;
  grade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
  violations: Violation[];
  screenshotPath?: string;
  dialogOpen: boolean;
  escapeCloses?: boolean;
}

export interface ReferenceDiffResult {
  referencePath: string;
  diffImagePath: string;
  mismatchRatio: number;
}

export interface CustomGenomeDefinition extends Partial<Omit<DesignGenome, 'id'>> {
  id: string;
  extends?: GenomeId;
}

export interface FuzzDiagnostics {
  overflowTriggeredCount: number;
  overflowSelectors: string[];
  emptyStateHandled: boolean;
  splitScreenOverflowPx: number;
  mobileOverflowPx?: number;
  mobileSmallTargets?: SmallTargetSample[];
  viewportSweeps: Array<{
    width: number;
    height: number;
    horizontalOverflowPx: number;
  }>;
}

export interface RouteTelemetry {
  route: string;
  url: string;
  title: string;
  viewport: { width: number; height: number };
  capturedAt: string;
  pageBackground: string;
  surfaceBackgrounds: string[];
  documentScrollWidth: number;
  viewportWidth: number;
  cls: number;
  firstMeaningfulMs: number;
  contentInkRatio: number;
  spacingSamples: SpacingSample[];
  typographySamples: TypographySample[];
  contrastSamples: ColorContrastSample[];
  accentSamples: AccentSample[];
  alignmentBlocks: AlignmentBlock[];
  cards: CardNode[];
  primaryCtas: PrimaryCtaNode[];
  gradients: GradientNode[];
  transitions: TransitionSample[];
  focusSamples: FocusCheckSample[];
  mediaSamples: MediaHealthSample[];
  borderRadiiPx: number[];
  shadowSignatures: string[];
  iconStrokeWidths: number[];
  placeholderHits: Array<{ selector: string; matched: string }>;
  landmarks: LandmarkRect[];
  clippedElements?: ClippedElementSample[];
  overlapHits?: OverlapHit[];
  smallTargets?: SmallTargetSample[];
  a11y?: A11yDiagnostics;
  runtimeErrors?: string[];
  fuzz?: FuzzDiagnostics;
}

export interface Violation {
  id: string;
  ruleName: string;
  phase: RepairPhase;
  severity: Severity;
  route: string;
  summary: string;
  evidence: string;
  selectors: string[];
  remediation: string;
  sourceLocations?: SourceLocationHint[];
  metric?: {
    actual: number | string;
    expected: number | string;
    unit?: string;
  };
}

export interface PhaseScore {
  phase: RepairPhase;
  score: number; // 0..100
  violationCount: number;
  criticalCount: number;
  majorCount: number;
  minorCount: number;
}

export interface RouteAuditResult {
  route: string;
  url: string;
  score: number;
  grade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
  phaseScores: Record<RepairPhase, PhaseScore>;
  violations: Violation[];
  telemetry: RouteTelemetry;
  artifacts?: {
    rawScreenshotPath?: string;
    overlayScreenshotPath?: string;
    timelinePaths?: string[];
    landmarkCropPaths?: Array<{ role: string; path: string }>;
    referenceDiff?: ReferenceDiffResult;
  };
  journeys?: JourneyStepResult[];
}

export interface PatchStep {
  phase: RepairPhase;
  order: number;
  blockedBy: RepairPhase[];
  title: string;
  objective: string;
  violations: Violation[];
  verificationCommand: string;
}

export interface PatchPlan {
  genome: GenomeId;
  totalViolations: number;
  blockingPhase: RepairPhase | null;
  steps: PatchStep[];
}

export interface LatchBaselineRoute {
  route: string;
  genome?: string;
  score: number;
  phaseScores: Record<RepairPhase, number>;
  violationIds: string[];
  updatedAt: string;
}

export interface LatchState {
  version: 1;
  genome: string;
  overallScore: number;
  crossRouteViolationIds?: string[];
  routes: Record<string, LatchBaselineRoute>;
  updatedAt: string;
}

export interface LatchRegression {
  route: string;
  kind: 'score_drop' | 'phase_drop' | 'rule_reintroduced' | 'genome_mismatch';
  detail: string;
  previous: number | string;
  current: number | string;
}

export interface LatchComparison {
  hasBaseline: boolean;
  passed: boolean;
  regressions: LatchRegression[];
  improvements: string[];
}

export interface AuditReport {
  version: string;
  generatedAt: string;
  genome: DesignGenome;
  genomeSelectionReason?: string;
  overallScore: number;
  grade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
  passed: boolean;
  routes: RouteAuditResult[];
  crossRouteViolations: Violation[];
  patchPlan: PatchPlan;
  latch?: LatchComparison;
  criticPackPath?: string;
  htmlReportPath?: string;
}

export interface ReticleConfig {
  genome?: GenomeSelection | string;
  baseUrl?: string;
  routes?: string[];
  minScore?: number;
  outDir?: string;
  latchPath?: string;
  overlay?: boolean;
  fuzz?: boolean;
  referenceDir?: string;
  journeys?: JourneyStep[];
  autoProbe?: boolean;
  customGenomes?: Record<string, Omit<CustomGenomeDefinition, 'id'>>;
}
