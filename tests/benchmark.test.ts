import { describe, expect, it } from 'vitest';
import { runGoldenBenchmark } from '../src/benchmark/evaluator.js';

describe('Golden Eval Benchmark (Precision / Recall Gate)', () => {
  it('achieves 100% precision (0 false positives on high-craft UIs) and 100% recall on AI-slop fixtures', () => {
    const summary = runGoldenBenchmark();

    expect(summary.falsePositives).toBe(0);
    expect(summary.falseNegatives).toBe(0);
    expect(summary.precision).toBe(1);
    expect(summary.recall).toBe(1);
    expect(summary.avgCraftScore).toBeGreaterThanOrEqual(95);
    expect(summary.avgSlopScore).toBeLessThanOrEqual(82);
    expect(summary.passed).toBe(true);
  });
});
