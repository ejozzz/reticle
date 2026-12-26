import type { AuditReport } from '../core/types.js';

export function formatAgentNextAction(report: AuditReport): string {
  const lines: string[] = [];
  lines.push('## Next Action for Agent');

  if (report.latch && !report.latch.passed) {
    lines.push(
      `1. **STOP — REGRESSION DETECTED:** Your recent edit regressed ${report.latch.regressions.length} baseline check(s). Revert or fix these regressions first:`
    );
    for (const reg of report.latch.regressions) {
      lines.push(`   - \`${reg.route}\`: ${reg.detail}`);
    }
    lines.push('2. Re-run `reticle_audit` to verify 0 regressions before continuing.');
    return lines.join('\n');
  }

  if (report.patchPlan.blockingPhase) {
    const activeStep = report.patchPlan.steps.find((s) => s.phase === report.patchPlan.blockingPhase);
    const count = activeStep?.violations.length ?? 0;
    lines.push(
      `1. **Fix ONLY ${activeStep?.title ?? report.patchPlan.blockingPhase}** (${count} issue${count === 1 ? '' : 's'}). Do NOT edit later phases until this phase is clean.`
    );
    if (activeStep) {
      for (const v of activeStep.violations) {
        lines.push(`   - \`${v.id}\` (${v.selectors.slice(0, 3).join(', ')}): ${v.remediation}`);
      }
    }
    lines.push(
      '2. After applying those edits, call `reticle_audit` again to verify this phase is clean and unlock the next phase.'
    );
    return lines.join('\n');
  }

  lines.push(
    `1. **ALL DETERMINISTIC CHECKS PASSED** (${report.overallScore}/100, Grade ${report.grade}, 0 regressions).`
  );
  const firstOverlay = report.routes[0]?.artifacts?.overlayScreenshotPath;
  if (firstOverlay) {
    lines.push(
      `2. Visually inspect the optical overlay (\`${firstOverlay}\`) for any subtle visual polish gaps, then present the verified UI and HTML report (\`${report.htmlReportPath ?? 'n/a'}\`) to the user.`
    );
  } else {
    lines.push('2. Present the verified UI result to the user.');
  }
  return lines.join('\n');
}

export function formatMarkdownReport(report: AuditReport): string {
  const lines: string[] = [];
  lines.push(`# Reticle Optical UI Audit — ${report.overallScore}/100 (${report.grade})`);
  lines.push('');
  lines.push(`- **Genome:** \`${report.genome.id}\` (${report.genome.name})`);
  if (report.genomeSelectionReason) {
    lines.push(`- **Auto-Selection:** ${report.genomeSelectionReason}`);
  }
  lines.push(`- **Status:** ${report.passed ? 'PASS' : 'FAIL'}`);
  lines.push(`- **Blocking Phase:** ${report.patchPlan.blockingPhase ? `\`${report.patchPlan.blockingPhase}\`` : 'None (Clean)'}`);
  lines.push('');

  lines.push('## Route Scores');
  lines.push('| Route | Score | Grade | Foundation | Structure | Resilience | Craft | CLS | TTMD |');
  lines.push('| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |');
  for (const r of report.routes) {
    lines.push(
      `| \`${r.route}\` | **${r.score}** | ${r.grade} | ${r.phaseScores.foundation.score} | ${r.phaseScores.structure.score} | ${r.phaseScores.resilience.score} | ${r.phaseScores.craft.score} | ${r.telemetry.cls.toFixed(3)} | ${Math.round(r.telemetry.firstMeaningfulMs)}ms |`
    );
  }
  lines.push('');

  const journeys = report.routes.flatMap((r) => (r.journeys ?? []).map((j) => ({ route: r.route, j })));
  if (journeys.length > 0) {
    lines.push('## Interactive Click Journeys');
    lines.push('| Route | Step | Action | Dialog Open | Score | Violations | Duration |');
    lines.push('| :--- | :--- | :---: | :---: | :---: | :---: | :---: |');
    for (const { route, j } of journeys) {
      const esc = typeof j.escapeCloses === 'boolean' ? (j.escapeCloses ? 'Yes (Esc OK)' : 'Yes (Esc Stuck)') : j.dialogOpen ? 'Yes' : 'No';
      lines.push(
        `| \`${route}\` | ${j.name} | \`${j.action}\` | ${esc} | **${j.score}** (${j.grade}) | ${j.violations.length} | ${j.durationMs}ms |`
      );
    }
    lines.push('');
  }

  lines.push('## 4-Phase Repair DAG');
  for (const step of report.patchPlan.steps) {
    lines.push(`### ${step.title}`);
    if (step.violations.length === 0) {
      lines.push('_Clean — no violations in this phase._');
      lines.push('');
      continue;
    }
    for (const v of step.violations) {
      lines.push(`- **\`${v.id}\` [${v.severity.toUpperCase()}]** (${v.route}): ${v.summary}`);
      lines.push(`  - *Evidence:* ${v.evidence}`);
      if (v.sourceLocations && v.sourceLocations.length > 0) {
        lines.push(`  - *Source:* ${v.sourceLocations.map((s) => `\`${s.file}:${s.line}\``).join(', ')}`);
      }
      lines.push(`  - *Fix:* ${v.remediation}`);
    }
    lines.push('');
  }

  if (report.latch) {
    lines.push('## Regression Latch');
    if (report.latch.passed) {
      lines.push('Latch status: **PASSED** (0 regressions).');
    } else {
      lines.push('Latch status: **REJECTED**');
      for (const reg of report.latch.regressions) {
        lines.push(`- \`${reg.route}\` — ${reg.detail}`);
      }
    }
    lines.push('');
  }

  lines.push(formatAgentNextAction(report));

  return lines.join('\n');
}
