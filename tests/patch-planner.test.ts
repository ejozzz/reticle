import { describe, expect, it } from 'vitest';
import { GOLDEN_BENCHMARK_FIXTURES } from '../src/benchmark/fixtures.js';
import { resolveGenome } from '../src/core/genomes.js';
import { compareAgainstLatch, createLatchState } from '../src/core/latch.js';
import { buildPatchPlan } from '../src/core/patch-planner.js';
import { evaluateRouteRules } from '../src/core/rules.js';
import { computeOverallScore, computePhaseScores, scoreToGrade } from '../src/core/scorer.js';
import type { RouteAuditResult, Violation } from '../src/core/types.js';

function buildRouteResult(fixtureIndex: number): RouteAuditResult {
  const fx = GOLDEN_BENCHMARK_FIXTURES[fixtureIndex]!;
  const violations = evaluateRouteRules(fx.telemetry, resolveGenome(fx.genome));
  const phaseScores = computePhaseScores(violations);
  const score = computeOverallScore(phaseScores);
  return {
    route: fx.telemetry.route,
    url: fx.telemetry.url,
    score,
    grade: scoreToGrade(score),
    phaseScores,
    violations,
    telemetry: fx.telemetry
  };
}

describe('4-Phase Repair DAG & Regression Latching', () => {
  it('orders violations into strict Foundation -> Structure -> Resilience -> Craft dependency phases', () => {
    const r1 = buildRouteResult(4); // structure + craft slop
    const r2 = buildRouteResult(6); // foundation + structure slop
    const plan = buildPatchPlan([...r1.violations, ...r2.violations], 'dense-desktop');

    expect(plan.steps.map((s) => s.phase)).toEqual([
      'foundation',
      'structure',
      'resilience',
      'craft'
    ]);
    expect(plan.blockingPhase).toBe('foundation');
    expect(plan.steps[1]!.blockedBy).toEqual(['foundation']);
    expect(plan.steps[3]!.blockedBy).toEqual(['foundation', 'structure', 'resilience']);
  });

  it('rejects edits that regress overall score, phase scores, or reintroduce resolved rules', () => {
    const cleanRoute = buildRouteResult(0);
    const baseline = createLatchState('dense-desktop', cleanRoute.score, [cleanRoute]);

    const regressedRoute = buildRouteResult(4); // drops score & introduces SLOP-01/03/04
    const comparison = compareAgainstLatch(baseline, [regressedRoute], {
      genome: 'dense-desktop',
      overallScore: regressedRoute.score
    });

    expect(comparison.hasBaseline).toBe(true);
    expect(comparison.passed).toBe(false);
    expect(comparison.regressions.some((r) => r.kind === 'score_drop')).toBe(true);
    expect(comparison.regressions.some((r) => r.kind === 'phase_drop')).toBe(true);
    expect(comparison.regressions.some((r) => r.kind === 'rule_reintroduced')).toBe(true);
  });

  it('rejects genome mismatches and newly introduced cross-route violations', () => {
    const cleanRoute = buildRouteResult(0);
    const baseline = createLatchState('dense-desktop', 100, [cleanRoute], []);

    const mismatch = compareAgainstLatch(baseline, [cleanRoute], { genome: 'tactile-light' });
    expect(mismatch.passed).toBe(false);
    expect(mismatch.regressions[0]?.kind).toBe('genome_mismatch');

    const crossViolation: Violation = {
      id: 'XROUTE-01',
      ruleName: 'Cross-Route Radius & Token Drift',
      phase: 'structure',
      severity: 'major',
      route: '*',
      summary: 'Radius drift',
      evidence: 'test',
      selectors: ['*'],
      remediation: 'fix'
    };
    const crossReg = compareAgainstLatch(baseline, [cleanRoute], {
      genome: 'dense-desktop',
      overallScore: 94,
      crossRouteViolations: [crossViolation]
    });
    expect(crossReg.passed).toBe(false);
    expect(crossReg.regressions.some((r) => r.kind === 'rule_reintroduced' && r.current === 'XROUTE-01')).toBe(true);
    expect(crossReg.regressions.some((r) => r.kind === 'score_drop')).toBe(true);
  });

  it('passes latch comparison when scores improve and violations are resolved', () => {
    const sloppyRoute = buildRouteResult(4);
    const baseline = createLatchState('dense-desktop', sloppyRoute.score, [sloppyRoute]);

    const improvedRoute = buildRouteResult(0);
    const comparison = compareAgainstLatch(baseline, [improvedRoute], {
      genome: 'dense-desktop',
      overallScore: improvedRoute.score
    });

    expect(comparison.passed).toBe(true);
    expect(comparison.regressions).toHaveLength(0);
    expect(comparison.improvements.length).toBeGreaterThan(0);
  });
});
