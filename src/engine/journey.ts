import path from 'node:path';
import type { Page } from 'playwright';
import { evaluateRouteRules } from '../core/rules.js';
import { computeOverallScore, computePhaseScores, scoreToGrade } from '../core/scorer.js';
import type { DesignGenome, FocusCheckSample, JourneyStep, JourneyStepResult } from '../core/types.js';
import { browserDomProbe } from './dom-probe.js';

function safeName(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').toLowerCase() || 'step';
}

export interface RunJourneyOptions {
  route: string;
  url: string;
  slug: string;
  outDir: string;
  viewport: { width: number; height: number };
  genome: DesignGenome;
  probeFocus?: (page: Page) => Promise<FocusCheckSample[]>;
}

/**
 * Executes declarative click/fill/press/wait steps on a live page so Reticle can audit
 * opened modals, drawers, empty states, filtered views, and interactive transitions —
 * not just the initial resting paint.
 */
export async function runClickJourney(
  page: Page,
  steps: JourneyStep[],
  options: RunJourneyOptions
): Promise<JourneyStepResult[]> {
  const results: JourneyStepResult[] = [];

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i]!;
    const t0 = Date.now();

    if (step.action === 'click' && step.selector) {
      await page.locator(step.selector).first().click({ timeout: 5000 });
    } else if (step.action === 'fill' && step.selector) {
      await page.locator(step.selector).first().fill(step.value ?? '', { timeout: 5000 });
    } else if (step.action === 'press' && step.key) {
      await page.keyboard.press(step.key);
    } else if (step.action === 'wait') {
      await page.waitForTimeout(step.waitMs ?? 250);
    }

    await page.waitForTimeout(step.waitMs ?? 180);
    const durationMs = Date.now() - t0;

    const dialogOpen = await page.evaluate(() => {
      const dialogs = Array.from(document.querySelectorAll('[role="dialog"], dialog[open]'));
      return dialogs.some((el) => {
        const s = window.getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 40 && r.height > 40;
      });
    });

    const stepRoute = `${options.route} [step:${step.name}]`;
    const telemetry = await page.evaluate(browserDomProbe, {
      route: stepRoute,
      url: options.url,
      viewport: options.viewport,
      cls: 0,
      firstMeaningfulMs: Math.min(durationMs, options.genome.resilience.maxFirstMeaningfulMs)
    });

    if (options.probeFocus) {
      telemetry.focusSamples = await options.probeFocus(page);
    }

    const violations = evaluateRouteRules(telemetry, options.genome);
    const phaseScores = computePhaseScores(violations);
    const score = computeOverallScore(phaseScores);
    const grade = scoreToGrade(score);

    const screenshotPath = path.join(options.outDir, `${options.slug}-step-${i + 1}-${safeName(step.name)}.png`);
    await page.screenshot({ path: screenshotPath, fullPage: false });

    results.push({
      name: step.name,
      action: step.action,
      durationMs,
      score,
      grade,
      violations,
      screenshotPath,
      dialogOpen
    });
  }

  return results;
}

/**
 * Automatically discovers and safely probes up to 3 non-destructive interactive triggers
 * (modal openers, tabs, options/history/held drawers) so apps get modal & state coverage
 * even when no explicit --journey JSON file is supplied.
 */
export async function autoProbeInteractiveStates(
  page: Page,
  options: RunJourneyOptions
): Promise<JourneyStepResult[]> {
  const candidates = await page.evaluate(() => {
    const SAFE_TEXT = /^(new|add|create|options|held|history|settings|edit|open|view|filter)/i;
    const UNSAFE_TEXT = /(delete|remove|clear|reset|logout|sign out|pay|charge|confirm|submit|buy|checkout|discard|print)/i;
    const buttons = Array.from(document.querySelectorAll('button, [role="tab"]'));
    const picks: Array<{ selector: string; label: string }> = [];
    const seen = new Set<string>();

    for (const el of buttons) {
      if (picks.length >= 3) break;
      if (el.hasAttribute('disabled')) continue;
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) < 0.05) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;

      const text = (el.textContent ?? '').trim().replace(/\s+/g, ' ');
      const aria = (el.getAttribute('aria-label') ?? '').trim();
      const label = text || aria;
      if (!label || UNSAFE_TEXT.test(label)) continue;

      const isDialogTrigger = el.getAttribute('aria-haspopup') === 'dialog';
      const isInactiveTab = el.getAttribute('role') === 'tab' && el.getAttribute('aria-selected') === 'false';
      const hasControls = el.hasAttribute('aria-controls');
      const matchesSafeText = SAFE_TEXT.test(text);
      if (!isDialogTrigger && !isInactiveTab && !hasControls && !matchesSafeText) continue;

      const sel = el.id
        ? `#${CSS.escape(el.id)}`
        : el.getAttribute('data-testid')
          ? `[data-testid="${el.getAttribute('data-testid')}"]`
          : el.getAttribute('aria-label')
            ? `${el.tagName.toLowerCase()}[aria-label="${el.getAttribute('aria-label')}"]`
            : `${el.tagName.toLowerCase()}:has-text("${text.slice(0, 28)}")`;

      if (seen.has(sel)) continue;
      seen.add(sel);
      picks.push({ selector: sel, label: label.slice(0, 32) });
    }
    return picks;
  });

  if (candidates.length === 0) return [];

  const initialUrl = page.url();
  const results: JourneyStepResult[] = [];

  for (let i = 0; i < candidates.length; i++) {
    const c = candidates[i]!;
    const t0 = Date.now();
    try {
      await page.locator(c.selector).first().click({ timeout: 2500 });
    } catch {
      continue;
    }

    await page.waitForTimeout(180);

    // Abort probe cleanly if click navigated away from the audited page
    if (page.url() !== initialUrl) {
      await page.goto(initialUrl, { waitUntil: 'domcontentloaded', timeout: 10000 }).catch(() => {});
      continue;
    }

    const durationMs = Date.now() - t0;
    const dialogOpen = await page.evaluate(() => {
      const dialogs = Array.from(document.querySelectorAll('[role="dialog"], dialog[open]'));
      return dialogs.some((el) => {
        const s = window.getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 40 && r.height > 40;
      });
    });

    const stepRoute = `${options.route} [probe:${c.label}]`;
    const telemetry = await page.evaluate(browserDomProbe, {
      route: stepRoute,
      url: options.url,
      viewport: options.viewport,
      cls: 0,
      firstMeaningfulMs: Math.min(durationMs, options.genome.resilience.maxFirstMeaningfulMs)
    });

    if (options.probeFocus) {
      telemetry.focusSamples = await options.probeFocus(page);
    }

    const violations = evaluateRouteRules(telemetry, options.genome);
    const phaseScores = computePhaseScores(violations);
    const score = computeOverallScore(phaseScores);
    const grade = scoreToGrade(score);

    const screenshotPath = path.join(options.outDir, `${options.slug}-probe-${i + 1}-${safeName(c.label)}.png`);
    await page.screenshot({ path: screenshotPath, fullPage: false });

    let escapeCloses: boolean | undefined;
    if (dialogOpen) {
      await page.keyboard.press('Escape');
      await page.waitForTimeout(140);
      const stillOpen = await page.evaluate(() => {
        const dialogs = Array.from(document.querySelectorAll('[role="dialog"], dialog[open]'));
        return dialogs.some((el) => {
          const s = window.getComputedStyle(el);
          const r = el.getBoundingClientRect();
          return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 40 && r.height > 40;
        });
      });
      escapeCloses = !stillOpen;
      if (stillOpen) {
        const closeBtn = page.locator('[role="dialog"] button[aria-label*="Close" i], dialog[open] button[aria-label*="Close" i]').first();
        await closeBtn.click({ timeout: 1000 }).catch(() => {});
        await page.waitForTimeout(100);
      }
    }

    results.push({
      name: c.label,
      action: 'auto-click',
      durationMs,
      score,
      grade,
      violations,
      screenshotPath,
      dialogOpen,
      escapeCloses
    });
  }

  return results;
}
