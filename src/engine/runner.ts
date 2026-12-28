import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium, type Browser, type Page } from 'playwright';
import { evaluateCrossRouteConsistency } from '../core/cross-route.js';
import { inferDesignGenome, resolveGenome } from '../core/genomes.js';
import { compareAgainstLatch, loadLatchState, saveLatchState } from '../core/latch.js';
import { buildPatchPlan } from '../core/patch-planner.js';
import { evaluateRouteRules } from '../core/rules.js';
import { computeOverallScore, computePhaseScores, scoreToGrade } from '../core/scorer.js';
import type {
  AuditReport,
  DesignGenome,
  FocusCheckSample,
  GenomeSelection,
  JourneyStep,
  JourneyStepResult,
  LatchComparison,
  ReticleConfig,
  RouteAuditResult
} from '../core/types.js';
import { writeCriticPack } from './critic-pack.js';
import { computeReferenceDiff } from './diff.js';
import { discoverLocalDevServer } from './discovery.js';
import { browserDomProbe } from './dom-probe.js';
import { runHostileFuzzPass } from './fuzzing.js';
import { autoProbeInteractiveStates, runClickJourney } from './journey.js';
import { injectOpticalOverlay, removeOpticalOverlay } from './overlay.js';
import { attachSourceLocationHints } from './source-hints.js';
import { writeHtmlReport } from '../report/html-report.js';

export interface RunAuditOptions {
  baseUrl?: string;
  routes?: string[];
  genome?: GenomeSelection | string;
  customGenomes?: ReticleConfig['customGenomes'];
  journeys?: JourneyStep[];
  autoProbe?: boolean;
  workspaceDir?: string;
  outDir?: string;
  overlay?: boolean;
  fuzz?: boolean;
  latch?: boolean;
  latchPath?: string;
  updateLatch?: boolean;
  minScore?: number;
  referenceDir?: string;
  viewport?: { width: number; height: number };
}

/**
 * Launches Chromium with automatic fallback to system Edge/Chrome channels so developers
 * on Windows/macOS can run Reticle immediately without waiting on a 200MB browser download.
 */
async function launchBrowserWithFallback(): Promise<Browser> {
  const attempts: Array<() => Promise<Browser>> = [
    () => chromium.launch({ headless: true }),
    () => chromium.launch({ headless: true, channel: 'msedge' }),
    () => chromium.launch({ headless: true, channel: 'chrome' })
  ];

  let lastError: unknown;
  for (const launch of attempts) {
    try {
      return await launch();
    } catch (err) {
      lastError = err;
    }
  }
  throw new Error(
    `Failed to launch Chromium, Edge, or Chrome via Playwright. Run "npx playwright install chromium". Original error: ${String(lastError)}`
  );
}

/**
 * Resolves a route relative to baseUrl safely without corrupting pathnames, file extensions,
 * or query strings when auditing a single URL directly.
 */
export function resolveTargetRoute(baseUrl: string, route?: string): { routeLabel: string; targetUrl: string } {
  if (!route) {
    try {
      const parsed = new URL(baseUrl);
      const label = `${parsed.pathname || '/'}${parsed.search}`;
      return { routeLabel: label, targetUrl: baseUrl };
    } catch {
      return { routeLabel: '/', targetUrl: baseUrl };
    }
  }

  if (/^https?:\/\//i.test(route) || /^file:\/\//i.test(route)) {
    try {
      const parsed = new URL(route);
      return { routeLabel: `${parsed.pathname || '/'}${parsed.search}`, targetUrl: route };
    } catch {
      return { routeLabel: route, targetUrl: route };
    }
  }

  try {
    const resolved = new URL(route, baseUrl).toString();
    return { routeLabel: route, targetUrl: resolved };
  } catch {
    const base = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
    const rel = route.startsWith('/') ? route : `/${route}`;
    return { routeLabel: route, targetUrl: `${base}${rel}` };
  }
}

function safeSlug(route: string): string {
  return route.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'root';
}

/**
 * Probes keyboard focus indicators using real Playwright Tab navigation so `:focus-visible`
 * triggers authentically in Chromium instead of false-positiving on programmatic `el.focus()`.
 */
async function probeKeyboardFocus(page: Page): Promise<FocusCheckSample[]> {
  // Snapshot unfocused styles of visible interactive controls before keyboard traversal
  const candidateCount = await page.evaluate(() => {
    const win = window as unknown as {
      __reticleFocusBaselines?: WeakMap<
        Element,
        { outlineStyle: string; boxShadow: string; borderColor: string; backgroundColor: string }
      >;
    };
    const map = new WeakMap<
      Element,
      { outlineStyle: string; boxShadow: string; borderColor: string; backgroundColor: string }
    >();
    const interactive = Array.from(
      document.querySelectorAll('button, a[href], input, select, textarea, [tabindex="0"]')
    ).filter((el) => {
      if (el.hasAttribute('disabled')) return false;
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) < 0.05) {
        return false;
      }
      const rect = el.getBoundingClientRect();
      return rect.width > 0.5 && rect.height > 0.5;
    });

    for (const el of interactive) {
      const s = window.getComputedStyle(el);
      map.set(el, {
        outlineStyle: s.outlineStyle,
        boxShadow: s.boxShadow,
        borderColor: s.borderColor,
        backgroundColor: s.backgroundColor
      });
    }
    win.__reticleFocusBaselines = map;
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    return Math.min(interactive.length, 12);
  });

  if (candidateCount === 0) return [];

  const samples: FocusCheckSample[] = [];
  const visited = new Set<string>();

  for (let i = 0; i < candidateCount; i++) {
    await page.keyboard.press('Tab');
    const step = await page.evaluate(() => {
      const active = document.activeElement;
      if (!active || active === document.body || active === document.documentElement) return null;
      const tag = active.tagName.toLowerCase();
      const selector = active.id
        ? `${tag}#${active.id}`
        : active.getAttribute('data-testid')
          ? `${tag}[data-testid="${active.getAttribute('data-testid')}"]`
          : typeof active.className === 'string' && active.className.trim()
            ? `${tag}.${active.className
                .trim()
                .split(/\s+/)
                .filter((c) => c && !c.includes(':') && c.length < 32)
                .slice(0, 2)
                .join('.')}`
            : tag;

      const win = window as unknown as {
        __reticleFocusBaselines?: WeakMap<
          Element,
          { outlineStyle: string; boxShadow: string; borderColor: string; backgroundColor: string }
        >;
      };
      const before = win.__reticleFocusBaselines?.get(active);
      const after = window.getComputedStyle(active);

      const hasOutline = after.outlineStyle !== 'none' && parseFloat(after.outlineWidth) > 0;
      const changedShadow =
        before !== undefined && after.boxShadow !== before.boxShadow && after.boxShadow !== 'none';
      const changedBorder = before !== undefined && after.borderColor !== before.borderColor;
      const changedBg = before !== undefined && after.backgroundColor !== before.backgroundColor;

      return {
        selector,
        tag,
        hasVisibleFocusIndicator: hasOutline || changedShadow || changedBorder || changedBg,
        outlineStyle: `${before?.outlineStyle ?? 'none'}->${after.outlineStyle}`
      };
    });

    if (!step) break;
    if (visited.has(step.selector)) continue;
    visited.add(step.selector);
    samples.push(step);
  }

  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  });

  return samples;
}

export async function runLiveAudit(options: RunAuditOptions = {}): Promise<AuditReport> {
  const workspaceDir = options.workspaceDir ? path.resolve(options.workspaceDir) : process.cwd();
  const resolvedBaseUrl =
    options.baseUrl && options.baseUrl.trim()
      ? options.baseUrl.trim()
      : (await discoverLocalDevServer(workspaceDir)).url;

  const isAutoGenome = !options.genome || options.genome === 'auto';
  let activeGenome: DesignGenome | null = isAutoGenome
    ? null
    : resolveGenome(options.genome, options.customGenomes);
  let genomeSelectionReason: string | undefined;

  const hasExplicitRoutes = Boolean(options.routes && options.routes.length > 0);
  const targets = hasExplicitRoutes
    ? options.routes!.map((r) => resolveTargetRoute(resolvedBaseUrl, r))
    : [resolveTargetRoute(resolvedBaseUrl)];
  const outDir = options.outDir
    ? path.resolve(workspaceDir, options.outDir)
    : path.join(workspaceDir, '.reticle', 'reports');
  const viewport = options.viewport ?? { width: 1440, height: 900 };
  const minScore = options.minScore ?? 80;

  await fs.mkdir(outDir, { recursive: true });

  const browser = await launchBrowserWithFallback();
  const routeResults: RouteAuditResult[] = [];

  try {
    const context = await browser.newContext({
      viewport,
      deviceScaleFactor: 2
    });

    // Instrument Cumulative Layout Shift (CLS) and real browser Paint Timing (FCP/LCP)
    await context.addInitScript(() => {
      const w = window as unknown as {
        __reticleCls: number;
        __reticleFcp: number | null;
        __reticleLcp: number | null;
      };
      w.__reticleCls = 0;
      w.__reticleFcp = null;
      w.__reticleLcp = null;

      try {
        const clsObs = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            const layoutEntry = entry as PerformanceEntry & {
              hadRecentInput?: boolean;
              value?: number;
            };
            if (!layoutEntry.hadRecentInput && typeof layoutEntry.value === 'number') {
              w.__reticleCls += layoutEntry.value;
            }
          }
        });
        clsObs.observe({ type: 'layout-shift', buffered: true });
      } catch {
        // layout-shift unsupported
      }

      try {
        const paintObs = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.name === 'first-contentful-paint') {
              w.__reticleFcp = entry.startTime;
            }
          }
        });
        paintObs.observe({ type: 'paint', buffered: true });
      } catch {
        // paint observer unsupported
      }

      try {
        const lcpObs = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          const last = entries[entries.length - 1];
          if (last) {
            w.__reticleLcp = last.startTime;
          }
        });
        lcpObs.observe({ type: 'largest-contentful-paint', buffered: true });
      } catch {
        // LCP observer unsupported
      }
    });

    for (const { routeLabel: route, targetUrl } of targets) {
      const slug = safeSlug(route);
      const page = await context.newPage();
      const runtimeErrors: string[] = [];

      page.on('pageerror', (err) => {
        runtimeErrors.push(`PageError: ${err.message.slice(0, 160)}`);
      });
      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          const text = msg.text();
          const locUrl = msg.location()?.url ?? '';
          // Ignore benign favicon missing 404 noise in local dev servers
          if (/favicon\.ico/i.test(text) || /favicon\.ico/i.test(locUrl)) return;
          runtimeErrors.push(`ConsoleError: ${text.slice(0, 160)}${locUrl ? ` (${locUrl})` : ''}`);
        }
      });

      const navStart = Date.now();
      await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });

      const timelinePaths: string[] = [];
      // Multi-frame paint capture (100ms, 500ms, 1500ms) for perceived speed audits
      if (options.overlay) {
        const waitUntilMilestone = async (ms: number) => {
          const remaining = ms - (Date.now() - navStart);
          if (remaining > 0) await page.waitForTimeout(remaining);
        };

        await waitUntilMilestone(100);
        const t100 = path.join(outDir, `${slug}-t100ms.png`);
        await page.screenshot({ path: t100 });
        timelinePaths.push(t100);

        await waitUntilMilestone(500);
        const t500 = path.join(outDir, `${slug}-t500ms.png`);
        await page.screenshot({ path: t500 });
        timelinePaths.push(t500);

        try {
          await page.waitForLoadState('networkidle', { timeout: 2500 });
        } catch {
          // SPAs with live sockets/polling may not reach networkidle
        }

        await waitUntilMilestone(1500);
        const t1500 = path.join(outDir, `${slug}-t1500ms.png`);
        await page.screenshot({ path: t1500 });
        timelinePaths.push(t1500);
      } else {
        try {
          await page.waitForLoadState('networkidle', { timeout: 4000 });
        } catch {
          // SPAs with live sockets/polling may not reach networkidle; proceed cleanly
        }
        await page.waitForTimeout(200);
      }

      // Read authentic browser paint timing (LCP -> FCP -> DOMContentLoaded), never Reticle sleep overhead
      const perfMetrics = await page.evaluate(() => {
        const w = window as unknown as {
          __reticleCls?: number;
          __reticleFcp?: number | null;
          __reticleLcp?: number | null;
        };
        const paintEntries = performance.getEntriesByType('paint');
        const fcpEntry = paintEntries.find((e) => e.name === 'first-contentful-paint');
        const navEntry = performance.getEntriesByType('navigation')[0] as
          | PerformanceNavigationTiming
          | undefined;

        const fcp = w.__reticleFcp ?? fcpEntry?.startTime ?? null;
        const lcp = w.__reticleLcp ?? null;
        const navFallback = navEntry ? navEntry.domContentLoadedEventEnd : 0;

        // Prefer LCP when available and positive, otherwise FCP, otherwise DOMContentLoaded
        const firstMeaningfulMs =
          lcp !== null && lcp > 0
            ? lcp
            : fcp !== null && fcp > 0
              ? fcp
              : navFallback;

        return {
          cls: w.__reticleCls ?? 0,
          firstMeaningfulMs: Math.max(0, Math.round(firstMeaningfulMs))
        };
      });

      const telemetry = await page.evaluate(browserDomProbe, {
        route,
        url: targetUrl,
        viewport,
        cls: perfMetrics.cls,
        firstMeaningfulMs: perfMetrics.firstMeaningfulMs
      });

      const artifacts: RouteAuditResult['artifacts'] = {
        timelinePaths: timelinePaths.length > 0 ? timelinePaths : undefined
      };

      // 1. Capture pristine raw screenshot + 2x DPR landmark crops BEFORE focus/fuzz interaction
      const rawPath = path.join(outDir, `${slug}-raw.png`);
      await page.screenshot({ path: rawPath, fullPage: false });
      artifacts.rawScreenshotPath = rawPath;

      if (options.overlay) {
        const landmarkCropPaths: Array<{ role: string; path: string }> = [];
        for (let i = 0; i < Math.min(telemetry.landmarks.length, 6); i++) {
          const lm = telemetry.landmarks[i]!;
          if (lm.width >= 80 && lm.height >= 40) {
            const cropPath = path.join(outDir, `${slug}-crop-${lm.role}-${i + 1}.png`);
            try {
              await page.screenshot({
                path: cropPath,
                clip: {
                  x: Math.max(0, lm.x),
                  y: Math.max(0, lm.y),
                  width: Math.min(viewport.width - Math.max(0, lm.x), lm.width),
                  height: Math.min(viewport.height - Math.max(0, lm.y), lm.height)
                }
              });
              landmarkCropPaths.push({ role: lm.role, path: cropPath });
            } catch {
              // Skip clipped out-of-viewport landmarks
            }
          }
        }
        artifacts.landmarkCropPaths = landmarkCropPaths;
      }

      // 2. Authentic keyboard Tab focus craft check (triggers real :focus-visible in Chromium)
      telemetry.focusSamples = await probeKeyboardFocus(page);

      // 3. Optional hostile data & split-screen fuzz pass (mutates leaf text nodes only and restores cleanly)
      if (options.fuzz) {
        telemetry.fuzz = await runHostileFuzzPass(page);
      }

      if (runtimeErrors.length > 0) {
        telemetry.runtimeErrors = Array.from(new Set(runtimeErrors)).slice(0, 10);
      }

      // Lock Design Genome automatically on the first route when genome="auto"
      if (!activeGenome) {
        const inferred = inferDesignGenome(telemetry);
        activeGenome = inferred.genome;
        genomeSelectionReason = inferred.reason;
      }

      const violations = evaluateRouteRules(telemetry, activeGenome);
      const phaseScores = computePhaseScores(violations);
      const score = computeOverallScore(phaseScores);
      const grade = scoreToGrade(score);

      // 4. Optional pairwise reference PNG diff when referenceDir contains {slug}.png
      if (options.referenceDir) {
        const refPath = path.resolve(workspaceDir, options.referenceDir, `${slug}.png`);
        const diffPath = path.join(outDir, `${slug}-diff.png`);
        const diffRes = await computeReferenceDiff(page, rawPath, refPath, diffPath);
        if (diffRes) {
          artifacts.referenceDiff = diffRes;
        }
      }

      // 5. Inject optical calibration overlay with complete violation set (including focus & fuzz)
      if (options.overlay) {
        await injectOpticalOverlay(page, {
          genome: activeGenome,
          score,
          grade,
          telemetry,
          violations
        });
        const overlayPath = path.join(outDir, `${slug}-overlay.png`);
        await page.screenshot({ path: overlayPath, fullPage: false });
        artifacts.overlayScreenshotPath = overlayPath;
        await removeOpticalOverlay(page);
      }

      // 6. Optional interactive click-journey pass OR automatic safe modal/tab probing
      let journeys: JourneyStepResult[] | undefined;
      if (options.journeys && options.journeys.length > 0 && routeResults.length === 0) {
        journeys = await runClickJourney(page, options.journeys, {
          route,
          url: targetUrl,
          slug,
          outDir,
          viewport,
          genome: activeGenome,
          probeFocus: probeKeyboardFocus
        });
      } else if (options.autoProbe && routeResults.length === 0) {
        journeys = await autoProbeInteractiveStates(page, {
          route,
          url: targetUrl,
          slug,
          outDir,
          viewport,
          genome: activeGenome,
          probeFocus: probeKeyboardFocus
        });
      }

      routeResults.push({
        route,
        url: targetUrl,
        score,
        grade,
        phaseScores,
        violations,
        telemetry,
        artifacts,
        journeys
      });

      await page.close();
    }

    await context.close();
  } finally {
    await browser.close();
  }

  const genome = activeGenome ?? resolveGenome('dense-desktop');

  const crossRouteViolations = evaluateCrossRouteConsistency(
    routeResults.map((r) => r.telemetry),
    genome
  );

  const allViolations = [
    ...routeResults.flatMap((r) => [
      ...r.violations,
      ...(r.journeys ? r.journeys.flatMap((j) => j.violations) : [])
    ]),
    ...crossRouteViolations
  ];

  const avgRouteScore =
    routeResults.length > 0
      ? Math.round(routeResults.reduce((acc, r) => acc + r.score, 0) / routeResults.length)
      : 0;
  const crossPenalty = crossRouteViolations.length * 6;
  const overallScore = Math.max(0, avgRouteScore - crossPenalty);
  const grade = scoreToGrade(overallScore);

  await attachSourceLocationHints(allViolations, workspaceDir);

  const patchPlan = buildPatchPlan(allViolations, genome.id, resolvedBaseUrl);

  let latchComparison: LatchComparison | undefined;
  if (options.latch) {
    const latchPath = options.latchPath
      ? path.resolve(workspaceDir, options.latchPath)
      : path.join(workspaceDir, '.reticle', 'latch.json');
    const baseline = await loadLatchState(latchPath);
    latchComparison = compareAgainstLatch(baseline, routeResults, {
      genome: genome.id,
      overallScore,
      crossRouteViolations
    });

    // Monotonic ratchet: write baseline if none existed, if explicitly updating, or if latch passed
    if (!baseline || options.updateLatch || latchComparison.passed) {
      await saveLatchState(
        latchPath,
        genome.id,
        overallScore,
        routeResults,
        baseline,
        Boolean(options.updateLatch),
        crossRouteViolations
      );
    }
  }

  const report: AuditReport = {
    version: '0.3.1',
    generatedAt: new Date().toISOString(),
    genome,
    genomeSelectionReason,
    overallScore,
    grade,
    passed: overallScore >= minScore && (latchComparison ? latchComparison.passed : true),
    routes: routeResults,
    crossRouteViolations,
    patchPlan,
    latch: latchComparison
  };

  // Write JSON, HTML Optical Report, and Hostile Critic Pack
  const jsonPath = path.join(outDir, 'audit-report.json');
  await fs.writeFile(jsonPath, JSON.stringify(report, null, 2), 'utf8');

  const htmlPath = path.join(outDir, 'index.html');
  await writeHtmlReport(report, htmlPath);
  report.htmlReportPath = htmlPath;

  const criticPath = path.join(outDir, 'critic-pack.md');
  await writeCriticPack(report, criticPath, options.referenceDir);
  report.criticPackPath = criticPath;

  return report;
}
