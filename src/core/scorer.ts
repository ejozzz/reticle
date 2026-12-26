import type { PhaseScore, RepairPhase, Severity, Violation } from './types.js';

const PHASE_SEVERITY_PENALTY: Record<Severity, number> = {
  critical: 36,
  major: 20,
  minor: 9
};

const OVERALL_SEVERITY_PENALTY: Record<Severity, number> = {
  critical: 16,
  major: 9,
  minor: 4
};

const PHASES: RepairPhase[] = ['foundation', 'structure', 'resilience', 'craft'];

export function computePhaseScores(violations: Violation[]): Record<RepairPhase, PhaseScore> {
  const result = {} as Record<RepairPhase, PhaseScore>;

  for (const phase of PHASES) {
    const phaseViolations = violations.filter((v) => v.phase === phase);
    let penalty = 0;
    let criticalCount = 0;
    let majorCount = 0;
    let minorCount = 0;

    for (const v of phaseViolations) {
      penalty += PHASE_SEVERITY_PENALTY[v.severity];
      if (v.severity === 'critical') criticalCount++;
      else if (v.severity === 'major') majorCount++;
      else minorCount++;
    }

    result[phase] = {
      phase,
      score: Math.max(0, Math.round(100 - penalty)),
      violationCount: phaseViolations.length,
      criticalCount,
      majorCount,
      minorCount
    };
  }

  return result;
}

export function computeOverallScore(phaseScores: Record<RepairPhase, PhaseScore>): number {
  let criticalTotal = 0;
  let majorTotal = 0;
  let minorTotal = 0;

  for (const phase of PHASES) {
    criticalTotal += phaseScores[phase].criticalCount;
    majorTotal += phaseScores[phase].majorCount;
    minorTotal += phaseScores[phase].minorCount;
  }

  let score =
    100 -
    criticalTotal * OVERALL_SEVERITY_PENALTY.critical -
    majorTotal * OVERALL_SEVERITY_PENALTY.major -
    minorTotal * OVERALL_SEVERITY_PENALTY.minor;

  // Any critical structural/craft/resilience failure caps overall score below Grade A/B+ (max 79)
  if (criticalTotal > 0) {
    score = Math.min(score, 79);
  }

  return Math.max(0, Math.min(100, Math.round(score)));
}

export function scoreToGrade(score: number): 'A+' | 'A' | 'B' | 'C' | 'D' | 'F' {
  if (score >= 95) return 'A+';
  if (score >= 88) return 'A';
  if (score >= 78) return 'B';
  if (score >= 65) return 'C';
  if (score >= 50) return 'D';
  return 'F';
}
