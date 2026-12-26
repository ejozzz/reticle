import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  GenomeId,
  LatchComparison,
  LatchRegression,
  LatchState,
  RepairPhase,
  RouteAuditResult,
  Violation
} from './types.js';

const PHASES: RepairPhase[] = ['foundation', 'structure', 'resilience', 'craft'];

export async function loadLatchState(latchPath: string): Promise<LatchState | null> {
  try {
    const raw = await fs.readFile(latchPath, 'utf8');
    const parsed = JSON.parse(raw) as LatchState;
    if (parsed && parsed.version === 1 && parsed.routes) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function createLatchState(
  genome: string,
  overallScore: number,
  routes: RouteAuditResult[],
  crossRouteViolations: Violation[] = []
): LatchState {
  const now = new Date().toISOString();
  const routeMap: LatchState['routes'] = {};

  for (const r of routes) {
    routeMap[r.route] = {
      route: r.route,
      genome,
      score: r.score,
      phaseScores: {
        foundation: r.phaseScores.foundation.score,
        structure: r.phaseScores.structure.score,
        resilience: r.phaseScores.resilience.score,
        craft: r.phaseScores.craft.score
      },
      violationIds: Array.from(new Set(r.violations.map((v) => v.id))).sort(),
      updatedAt: now
    };
  }

  return {
    version: 1,
    genome,
    overallScore,
    crossRouteViolationIds: Array.from(new Set(crossRouteViolations.map((v) => v.id))).sort(),
    routes: routeMap,
    updatedAt: now
  };
}

export interface CompareLatchOptions {
  genome?: string;
  overallScore?: number;
  crossRouteViolations?: Violation[];
}

/**
 * Compares current route & cross-route results against the persisted latch baseline.
 * Genome locking is enforced per route so multi-app workspaces can keep distinct genomes
 * on different routes while still rejecting accidental genome switches on the same route.
 */
export function compareAgainstLatch(
  baseline: LatchState | null,
  currentRoutes: RouteAuditResult[],
  options: CompareLatchOptions = {}
): LatchComparison {
  if (!baseline) {
    return {
      hasBaseline: false,
      passed: true,
      regressions: [],
      improvements: ['No prior latch baseline found — establishing initial baseline.']
    };
  }

  const regressions: LatchRegression[] = [];
  const improvements: string[] = [];

  for (const current of currentRoutes) {
    const prev = baseline.routes[current.route];
    if (!prev) {
      improvements.push(`New route "${current.route}" audited at ${current.score}/100${options.genome ? ` (${options.genome})` : ''}.`);
      continue;
    }

    const prevGenome = prev.genome ?? baseline.genome;
    if (options.genome && prevGenome !== options.genome) {
      regressions.push({
        route: current.route,
        kind: 'genome_mismatch',
        detail: `Route "${current.route}" baseline genome "${prevGenome}" differs from current genome "${options.genome}". Re-run with --update-latch if switching intentionally.`,
        previous: prevGenome,
        current: options.genome
      });
      continue;
    }

    if (current.score < prev.score) {
      regressions.push({
        route: current.route,
        kind: 'score_drop',
        detail: `Overall route score dropped from ${prev.score} to ${current.score}`,
        previous: prev.score,
        current: current.score
      });
    } else if (current.score > prev.score) {
      improvements.push(
        `Route "${current.route}" improved ${prev.score} -> ${current.score} (+${current.score - prev.score}).`
      );
    }

    for (const phase of PHASES) {
      const prevPhaseScore = prev.phaseScores[phase] ?? 100;
      const currPhaseScore = current.phaseScores[phase].score;
      if (currPhaseScore < prevPhaseScore) {
        regressions.push({
          route: current.route,
          kind: 'phase_drop',
          detail: `Phase "${phase}" regressed from ${prevPhaseScore} to ${currPhaseScore}`,
          previous: prevPhaseScore,
          current: currPhaseScore
        });
      }
    }

    const prevRuleSet = new Set(prev.violationIds);
    const currRuleSet = new Set(current.violations.map((v) => v.id));

    for (const ruleId of currRuleSet) {
      if (!prevRuleSet.has(ruleId)) {
        regressions.push({
          route: current.route,
          kind: 'rule_reintroduced',
          detail: `Previously clean rule ${ruleId} was introduced/regressed`,
          previous: 'PASS',
          current: ruleId
        });
      }
    }

    for (const oldRuleId of prevRuleSet) {
      if (!currRuleSet.has(oldRuleId)) {
        improvements.push(`Resolved ${oldRuleId} on "${current.route}".`);
      }
    }
  }

  // Track cross-route violations and overall score drops across multi-route runs
  if (options.crossRouteViolations) {
    const prevCrossSet = new Set(baseline.crossRouteViolationIds ?? []);
    const currCrossSet = new Set(options.crossRouteViolations.map((v) => v.id));

    for (const ruleId of currCrossSet) {
      if (!prevCrossSet.has(ruleId)) {
        regressions.push({
          route: '*',
          kind: 'rule_reintroduced',
          detail: `Cross-route rule ${ruleId} was introduced/regressed`,
          previous: 'PASS',
          current: ruleId
        });
      }
    }
    for (const oldRuleId of prevCrossSet) {
      if (!currCrossSet.has(oldRuleId)) {
        improvements.push(`Resolved cross-route rule ${oldRuleId}.`);
      }
    }
  }

  const hasAnyExistingRoute = currentRoutes.some((r) => Boolean(baseline.routes[r.route]));
  if (
    hasAnyExistingRoute &&
    typeof options.overallScore === 'number' &&
    options.overallScore < baseline.overallScore &&
    !regressions.some((r) => r.kind === 'score_drop')
  ) {
    regressions.push({
      route: '*',
      kind: 'score_drop',
      detail: `Overall audit score dropped from ${baseline.overallScore} to ${options.overallScore}`,
      previous: baseline.overallScore,
      current: options.overallScore
    });
  }

  return {
    hasBaseline: true,
    passed: regressions.length === 0,
    regressions,
    improvements
  };
}

/**
 * Persists a merged latch state (monotonic ratchet: preserves existing routes including
 * routes locked under different genomes in multi-app workspaces).
 */
export async function saveLatchState(
  latchPath: string,
  genome: string,
  overallScore: number,
  routes: RouteAuditResult[],
  existing: LatchState | null,
  forceReset = false,
  crossRouteViolations: Violation[] = []
): Promise<LatchState> {
  const next = createLatchState(genome, overallScore, routes, crossRouteViolations);

  if (existing && !forceReset) {
    for (const [routeKey, prevRoute] of Object.entries(existing.routes)) {
      if (!next.routes[routeKey]) {
        next.routes[routeKey] = prevRoute;
      }
    }
  }

  await fs.mkdir(path.dirname(latchPath), { recursive: true });
  await fs.writeFile(latchPath, JSON.stringify(next, null, 2), 'utf8');
  return next;
}
