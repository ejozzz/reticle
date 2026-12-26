import fs from 'node:fs/promises';
import path from 'node:path';
import type { AuditReport } from '../core/types.js';

/**
 * Generates a ready-to-feed Hostile Visual Critic prompt bundle pairing Reticle's
 * optical overlay captures, 2x DPR landmark slices, deterministic telemetry, and optional
 * local gold-standard reference screenshots for pairwise diffing.
 */
export function buildCriticPrompt(report: AuditReport, referenceDir?: string): string {
  const lines: string[] = [];

  lines.push('# Reticle Hostile Visual Critic Pack');
  lines.push('');
  lines.push('## Role & Hard Rules');
  lines.push('You are a **zero-context Adversarial Design Engineer** reviewing a live rendered UI.');
  lines.push('- **NO PRAISE.** Do not open with compliments or softeners.');
  lines.push('- **NO VAGUE ADJECTIVES.** Every critique must cite `[Route + Selector]`, `[Named Defect]`, and `[Exact CSS/Structural Fix]`.');
  lines.push('- **INSPECT OPTICAL GUIDES.** Use the teal alignment axes, 8px grid lines, and redline boxes rendered in the overlay capture.');
  if (referenceDir) {
    lines.push(`- **PAIRWISE GOLD DIFF:** Compare border opacity, contrast restraint, vertical rhythm, and visual noise directly against reference slices in \`${referenceDir}\`.`);
  }
  lines.push('');
  lines.push(`## Target Genome: \`${report.genome.id}\` (${report.genome.name})`);
  lines.push(`- **Overall Score:** ${report.overallScore}/100 (${report.grade})`);
  lines.push(`- **Grid Unit:** ${report.genome.spacing.baseUnitPx}px | **Max OKLCH Chroma:** ${report.genome.color.maxAccentChroma} | **Max Card Depth:** ${report.genome.structure.maxCardNestingDepth}`);
  lines.push('');
  lines.push('## Visual Artifacts to Inspect');

  for (const route of report.routes) {
    lines.push(`### Route \`${route.route}\` (${route.score}/100)`);
    if (route.artifacts?.overlayScreenshotPath) {
      lines.push(`- **Optical Overlay:** \`${route.artifacts.overlayScreenshotPath}\``);
    }
    if (route.artifacts?.rawScreenshotPath) {
      lines.push(`- **Raw Capture:** \`${route.artifacts.rawScreenshotPath}\``);
    }
    if (route.artifacts?.landmarkCropPaths && route.artifacts.landmarkCropPaths.length > 0) {
      lines.push('- **2x Landmark Crops:**');
      for (const crop of route.artifacts.landmarkCropPaths) {
        lines.push(`  - \`${crop.role}\`: \`${crop.path}\``);
      }
    }
    if (route.violations.length > 0) {
      lines.push('- **Deterministic Violations Already Flagged (Do Not Repeat — Look Beyond These):**');
      for (const v of route.violations) {
        lines.push(`  - \`${v.id}\` (${v.severity}): ${v.summary}`);
      }
    }
    lines.push('');
  }

  lines.push('## Required Output Format');
  lines.push('| Route & Selector | Named Visual Defect | Exact Remediation |');
  lines.push('| :--- | :--- | :--- |');
  lines.push('| `route :: selector` | Concrete visual gap observed in pixels/overlay | Exact token, spacing, border, or hierarchy change |');

  return lines.join('\n');
}

export async function writeCriticPack(
  report: AuditReport,
  outputPath: string,
  referenceDir?: string
): Promise<string> {
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  const content = buildCriticPrompt(report, referenceDir);
  await fs.writeFile(outputPath, content, 'utf8');
  return outputPath;
}
