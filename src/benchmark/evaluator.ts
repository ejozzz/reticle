import { resolveGenome } from '../core/genomes.js';
import { evaluateRouteRules } from '../core/rules.js';
import { computeOverallScore, computePhaseScores } from '../core/scorer.js';
import { GOLDEN_BENCHMARK_FIXTURES, type BenchmarkFixture } from './fixtures.js';

export interface BenchmarkCaseResult {
  id: string;
  label: 'craft' | 'slop';
  genome: string;
  score: number;
  triggeredRules: string[];
  passed: boolean;
  reason?: string;
}

export interface BenchmarkSummary {
  totalFixtures: number;
  craftCount: number;
  slopCount: number;
  truePositives: number;
  falsePositives: number;
  falseNegatives: number;
  trueNegatives: number;
  precision: number;
  recall: number;
  f1: number;
  avgCraftScore: number;
  avgSlopScore: number;
  passed: boolean;
  cases: BenchmarkCaseResult[];
}

/**
 * Evaluates Reticle's deterministic ruleset against the Golden Eval Benchmark to enforce
 * high slop recall with zero noisy false positives on high-craft layouts.
 */
export function runGoldenBenchmark(
  fixtures: BenchmarkFixture[] = GOLDEN_BENCHMARK_FIXTURES
): BenchmarkSummary {
  let truePositives = 0;
  let falsePositives = 0;
  let falseNegatives = 0;
  let trueNegatives = 0;

  let craftScoreSum = 0;
  let craftCount = 0;
  let slopScoreSum = 0;
  let slopCount = 0;

  const cases: BenchmarkCaseResult[] = [];

  for (const fx of fixtures) {
    const genome = resolveGenome(fx.genome);
    const violations = evaluateRouteRules(fx.telemetry, genome);
    const phaseScores = computePhaseScores(violations);
    const score = computeOverallScore(phaseScores);
    const triggeredRules = violations.map((v) => v.id);

    let passed = true;
    let reason: string | undefined;

    if (fx.label === 'craft') {
      craftCount++;
      craftScoreSum += score;
      const minExpected = fx.expectedMinScore ?? 90;
      const flaggedAsSlop = violations.length > 0 || score < minExpected;
      if (flaggedAsSlop) {
        falsePositives++;
        passed = false;
        reason = `False positive on craft fixture: score=${score} (<${minExpected}) or rules=[${triggeredRules.join(', ')}]`;
      } else {
        trueNegatives++;
      }
    } else {
      slopCount++;
      slopScoreSum += score;
      const missingExpected = (fx.expectedRules ?? []).filter((r) => !triggeredRules.includes(r));
      const maxExpected = fx.expectedMaxScore ?? 86;
      const caught = missingExpected.length === 0 && score <= maxExpected && violations.length > 0;
      if (caught) {
        truePositives++;
      } else {
        falseNegatives++;
        passed = false;
        reason =
          missingExpected.length > 0
            ? `Missed expected rules: ${missingExpected.join(', ')}`
            : `Score ${score} exceeded max expected ${maxExpected}`;
      }
    }

    cases.push({
      id: fx.id,
      label: fx.label,
      genome: fx.genome,
      score,
      triggeredRules,
      passed,
      reason
    });
  }

  const precision =
    truePositives + falsePositives === 0 ? 1 : truePositives / (truePositives + falsePositives);
  const recall =
    truePositives + falseNegatives === 0 ? 1 : truePositives / (truePositives + falseNegatives);
  const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);

  return {
    totalFixtures: fixtures.length,
    craftCount,
    slopCount,
    truePositives,
    falsePositives,
    falseNegatives,
    trueNegatives,
    precision,
    recall,
    f1,
    avgCraftScore: craftCount > 0 ? Math.round(craftScoreSum / craftCount) : 0,
    avgSlopScore: slopCount > 0 ? Math.round(slopScoreSum / slopCount) : 0,
    passed: falsePositives === 0 && falseNegatives === 0,
    cases
  };
}
