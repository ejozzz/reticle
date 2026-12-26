import type { GenomeId, PatchPlan, PatchStep, RepairPhase, Violation } from './types.js';

const PHASE_METADATA: Array<{
  phase: RepairPhase;
  order: number;
  blockedBy: RepairPhase[];
  title: string;
  objective: string;
}> = [
  {
    phase: 'foundation',
    order: 1,
    blockedBy: [],
    title: 'Phase 1 — Foundation Tokens & Perceptual Contrast',
    objective: 'Lock spacing grid, typography hierarchy, OKLCH chroma restraint, and WCAG contrast before touching layout geometry.'
  },
  {
    phase: 'structure',
    order: 2,
    blockedBy: ['foundation'],
    title: 'Phase 2 — Macro Geometry & Anti-Slop Structure',
    objective: 'Snap left-edge alignment axes, eliminate card-in-card nesting, enforce a single primary CTA, and unify cross-route tokens.'
  },
  {
    phase: 'resilience',
    order: 3,
    blockedBy: ['foundation', 'structure'],
    title: 'Phase 3 — Runtime Speed, Overflow & Hostile Data Resilience',
    objective: 'Eliminate horizontal overflow, CLS, slow meaningful paint, broken assets, placeholder leaks, and split-screen breakage.'
  },
  {
    phase: 'craft',
    order: 4,
    blockedBy: ['foundation', 'structure', 'resilience'],
    title: 'Phase 4 — Motion Physics, Focus & Surface Polish',
    objective: 'Refine GPU-composited easing curves, restore crisp :focus-visible rings, and remove AI gradients or shadow mud.'
  }
];

const SEVERITY_RANK = { critical: 0, major: 1, minor: 2 } as const;

/**
 * Generates a strict 4-phase dependency-ordered Repair DAG so coding agents never thrash
 * by polishing animations before fixing grid tokens and structural alignment.
 */
export function buildPatchPlan(
  violations: Violation[],
  genome: GenomeId,
  targetUrl = 'http://localhost:5190'
): PatchPlan {
  const steps: PatchStep[] = [];
  let blockingPhase: RepairPhase | null = null;

  for (const meta of PHASE_METADATA) {
    const phaseViolations = violations
      .filter((v) => v.phase === meta.phase)
      .sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);

    if (phaseViolations.length > 0 && blockingPhase === null) {
      blockingPhase = meta.phase;
    }

    steps.push({
      phase: meta.phase,
      order: meta.order,
      blockedBy: meta.blockedBy,
      title: meta.title,
      objective: meta.objective,
      violations: phaseViolations,
      verificationCommand: `npx reticle audit ${targetUrl} --genome ${genome} --latch`
    });
  }

  return {
    genome,
    totalViolations: violations.length,
    blockingPhase,
    steps
  };
}
