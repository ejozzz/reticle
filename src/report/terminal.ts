import type { AuditReport, RepairPhase } from '../core/types.js';

const ANSI = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  teal: '\x1b[38;2;45;212;191m',
  red: '\x1b[38;2;244;63;94m',
  amber: '\x1b[38;2;245;158;11m',
  blue: '\x1b[38;2;56;189;248m',
  green: '\x1b[38;2;52;211;153m',
  white: '\x1b[38;2;241;245;249m',
  muted: '\x1b[38;2;140;151;168m'
};

function bar(score: number, width = 16): string {
  const filled = Math.round((score / 100) * width);
  const color = score >= 88 ? ANSI.teal : score >= 70 ? ANSI.amber : ANSI.red;
  return `${color}${'█'.repeat(filled)}${ANSI.dim}${'░'.repeat(width - filled)}${ANSI.reset}`;
}

export function formatTerminalReport(report: AuditReport): string {
  const lines: string[] = [];
  const statusColor = report.passed ? ANSI.teal : ANSI.red;
  const statusLabel = report.passed ? 'PASS' : 'FAIL';

  lines.push('');
  lines.push(
    `${ANSI.teal}${ANSI.bold}RETICLE${ANSI.reset} ${ANSI.muted}v${report.version} · OPTICAL DOM & VISUAL TASTE AUDITOR${ANSI.reset}`
  );
  lines.push(`${ANSI.dim}${'─'.repeat(72)}${ANSI.reset}`);
  lines.push(
    `  Genome:  ${ANSI.white}${report.genome.id}${ANSI.reset} ${ANSI.muted}(${report.genome.name})${ANSI.reset}`
  );
  if (report.genomeSelectionReason) {
    lines.push(`           ${ANSI.muted}${report.genomeSelectionReason}${ANSI.reset}`);
  }
  lines.push(
    `  Score:   ${statusColor}${ANSI.bold}${report.overallScore}/100 (${report.grade}) [${statusLabel}]${ANSI.reset}  ${bar(report.overallScore, 22)}`
  );
  lines.push('');

  // Per-route breakdown
  const phases: RepairPhase[] = ['foundation', 'structure', 'resilience', 'craft'];
  for (const r of report.routes) {
    lines.push(
      `  ${ANSI.bold}${ANSI.white}${r.route}${ANSI.reset} ${ANSI.muted}${r.url}${ANSI.reset}  ${ANSI.bold}${r.score}/100 (${r.grade})${ANSI.reset}`
    );
    const phaseSummary = phases
      .map((p) => {
        const ps = r.phaseScores[p];
        const col = ps.score >= 88 ? ANSI.green : ps.score >= 70 ? ANSI.amber : ANSI.red;
        return `${ANSI.muted}${p.slice(0, 5)}:${ANSI.reset}${col}${ps.score}${ANSI.reset}`;
      })
      .join('  ');
    lines.push(`    ${phaseSummary}  ${ANSI.muted}CLS:${r.telemetry.cls.toFixed(3)}  TTMD:${Math.round(r.telemetry.firstMeaningfulMs)}ms${typeof r.telemetry.fuzz?.mobileOverflowPx === 'number' ? `  M390:${Math.round(r.telemetry.fuzz.mobileOverflowPx)}px` : ''}${ANSI.reset}`);
    if (r.journeys && r.journeys.length > 0) {
      for (const j of r.journeys) {
        const jCol = j.score >= 88 ? ANSI.green : j.score >= 70 ? ANSI.amber : ANSI.red;
        const escNote = typeof j.escapeCloses === 'boolean' ? (j.escapeCloses ? ', esc:ok' : ', esc:stuck') : '';
        lines.push(`      ${ANSI.muted}↳ step:${ANSI.reset} ${j.name} ${jCol}${j.score}/100${ANSI.reset} ${ANSI.muted}(${j.durationMs}ms${j.dialogOpen ? ', dialog' : ''}${escNote})${ANSI.reset}`);
      }
    }
    if (r.artifacts?.referenceDiff) {
      lines.push(`      ${ANSI.muted}↳ ref-diff: ${(r.artifacts.referenceDiff.mismatchRatio * 100).toFixed(2)}% mismatch${ANSI.reset}`);
    }
  }

  // 4-Phase Repair DAG
  lines.push('');
  lines.push(`${ANSI.white}${ANSI.bold}  4-PHASE REPAIR DAG${ANSI.reset}`);
  lines.push(`${ANSI.dim}${'─'.repeat(72)}${ANSI.reset}`);

  for (const step of report.patchPlan.steps) {
    const isBlocking = report.patchPlan.blockingPhase === step.phase;
    const count = step.violations.length;
    const headerTag =
      count === 0
        ? `${ANSI.green}[CLEAN]${ANSI.reset}`
        : isBlocking
          ? `${ANSI.red}[ACTIVE BLOCKER: ${count}]${ANSI.reset}`
          : `${ANSI.amber}[QUEUED: ${count}]${ANSI.reset}`;

    lines.push(`  ${step.order}. ${ANSI.bold}${step.phase.toUpperCase().padEnd(11)}${ANSI.reset} ${headerTag}`);
    for (const v of step.violations) {
      const sevColor = v.severity === 'critical' ? ANSI.red : v.severity === 'major' ? ANSI.amber : ANSI.blue;
      lines.push(`     ${sevColor}${v.id.padEnd(9)}${ANSI.reset} ${ANSI.white}${v.summary}${ANSI.reset}`);
      if (v.sourceLocations && v.sourceLocations.length > 0) {
        lines.push(`               ${ANSI.muted}At:  ${v.sourceLocations.map((s) => `${s.file}:${s.line}`).join(', ')}${ANSI.reset}`);
      }
      lines.push(`               ${ANSI.muted}Fix: ${v.remediation}${ANSI.reset}`);
    }
  }

  // Regression Latch section
  if (report.latch) {
    lines.push('');
    lines.push(`${ANSI.white}${ANSI.bold}  REGRESSION LATCH${ANSI.reset}`);
    lines.push(`${ANSI.dim}${'─'.repeat(72)}${ANSI.reset}`);
    if (report.latch.passed) {
      lines.push(`  ${ANSI.teal}LATCH OK${ANSI.reset} — 0 regressions against baseline.`);
    } else {
      lines.push(`  ${ANSI.red}LATCH REJECTED${ANSI.reset} — ${report.latch.regressions.length} regression(s) detected:`);
      for (const reg of report.latch.regressions) {
        lines.push(`    ${ANSI.red}•${ANSI.reset} [${reg.route}] ${reg.detail}`);
      }
    }
    for (const imp of report.latch.improvements.slice(0, 4)) {
      lines.push(`    ${ANSI.green}+${ANSI.reset} ${ANSI.muted}${imp}${ANSI.reset}`);
    }
  }

  if (report.htmlReportPath || report.criticPackPath) {
    lines.push('');
    lines.push(`${ANSI.dim}${'─'.repeat(72)}${ANSI.reset}`);
    if (report.htmlReportPath) {
      lines.push(`  ${ANSI.muted}HTML Report:${ANSI.reset}  ${report.htmlReportPath}`);
    }
    if (report.criticPackPath) {
      lines.push(`  ${ANSI.muted}Critic Pack:${ANSI.reset}  ${report.criticPackPath}`);
    }
  }

  lines.push('');
  return lines.join('\n');
}
