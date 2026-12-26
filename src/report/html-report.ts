import fs from 'node:fs/promises';
import path from 'node:path';
import type { AuditReport } from '../core/types.js';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Generates a standalone, zero-dependency HTML Optical Audit Report built in Reticle's own
 * Telemetry Dark Design Genome (1px hairlines, 4px grid, OKLCH restrained palette, tabular numerals,
 * >=1.5x H1/body hierarchy, zero nested cards, crisp :focus-visible rings).
 */
export function renderHtmlReport(report: AuditReport): string {
  const relFile = (absPath?: string): string | null => {
    if (!absPath) return null;
    return path.basename(absPath);
  };

  const routesHtml = report.routes
    .map((r, idx) => {
      const overlayImg = relFile(r.artifacts?.overlayScreenshotPath);
      const rawImg = relFile(r.artifacts?.rawScreenshotPath);
      const phases = (['foundation', 'structure', 'resilience', 'craft'] as const)
        .map((p) => {
          const ps = r.phaseScores[p];
          const tone = ps.score >= 88 ? 'ok' : ps.score >= 70 ? 'warn' : 'bad';
          return `<div class="metric-cell"><span class="label">${p}</span><span class="val ${tone}">${ps.score}</span></div>`;
        })
        .join('');

      const visualHtml =
        overlayImg || rawImg
          ? `<div class="capture-frame">
              <div class="capture-bar">
                <span>${escapeHtml(r.route)} · ${r.telemetry.viewport.width}×${r.telemetry.viewport.height}</span>
                ${
                  overlayImg && rawImg
                    ? `<div class="toggle-group">
                        <button type="button" class="toggle-btn active" onclick="toggleImg(${idx}, '${escapeHtml(overlayImg)}', this)">Optical Overlay</button>
                        <button type="button" class="toggle-btn" onclick="toggleImg(${idx}, '${escapeHtml(rawImg)}', this)">Raw Pixels</button>
                      </div>`
                    : ''
                }
              </div>
              <img id="route-img-${idx}" src="${escapeHtml(overlayImg ?? rawImg ?? '')}" alt="Audit capture for ${escapeHtml(r.route)}" />
            </div>`
          : '';

      const timelineFiles = (r.artifacts?.timelinePaths ?? [])
        .map((p) => relFile(p))
        .filter((f): f is string => Boolean(f));
      const timelineHtml =
        timelineFiles.length > 0
          ? `<div class="sub-strip">
              <div class="sub-label">PAINT TIMELINE</div>
              <div class="thumb-grid">
                ${timelineFiles
                  .map((file) => {
                    const labelMatch = file.match(/-(t\d+ms)\.png$/);
                    const cap = labelMatch ? labelMatch[1]! : file;
                    return `<figure class="thumb-item"><img src="${escapeHtml(file)}" alt="${escapeHtml(cap)}" /><figcaption class="mono muted">${escapeHtml(cap)}</figcaption></figure>`;
                  })
                  .join('')}
              </div>
            </div>`
          : '';

      const crops = (r.artifacts?.landmarkCropPaths ?? [])
        .map((c) => ({ role: c.role, file: relFile(c.path) }))
        .filter((c): c is { role: string; file: string } => Boolean(c.file));
      const cropsHtml =
        crops.length > 0
          ? `<div class="sub-strip">
              <div class="sub-label">2X LANDMARK REGION CROPS</div>
              <div class="thumb-grid">
                ${crops
                  .map(
                    (c) =>
                      `<figure class="thumb-item"><img src="${escapeHtml(c.file)}" alt="${escapeHtml(c.role)} crop" /><figcaption class="mono muted">${escapeHtml(c.role)}</figcaption></figure>`
                  )
                  .join('')}
              </div>
            </div>`
          : '';

      const fuzzHtml = r.telemetry.fuzz
        ? `<div class="sub-strip fuzz-bar mono muted">
            <span>FUZZ PASS:</span>
            <span>Hostile String Overflows: <strong class="${r.telemetry.fuzz.overflowTriggeredCount === 0 ? 'ok' : 'bad'}">${r.telemetry.fuzz.overflowTriggeredCount}</strong></span>
            <span>900px Split-Screen: <strong class="${r.telemetry.fuzz.splitScreenOverflowPx <= 2 ? 'ok' : 'bad'}">${Math.round(r.telemetry.fuzz.splitScreenOverflowPx)}px</strong></span>
            ${typeof r.telemetry.fuzz.mobileOverflowPx === 'number' ? `<span>390px Mobile: <strong class="${r.telemetry.fuzz.mobileOverflowPx <= 2 ? 'ok' : 'bad'}">${Math.round(r.telemetry.fuzz.mobileOverflowPx)}px</strong></span>` : ''}
            <span>Empty States: <strong class="${r.telemetry.fuzz.emptyStateHandled ? 'ok' : 'bad'}">${r.telemetry.fuzz.emptyStateHandled ? 'OK' : 'BLANK'}</strong></span>
          </div>`
        : '';

      const diffHtml = r.artifacts?.referenceDiff
        ? `<div class="sub-strip">
            <div class="sub-label">PAIRWISE REFERENCE DIFF (${(r.artifacts.referenceDiff.mismatchRatio * 100).toFixed(2)}% MISMATCH)</div>
            <div class="capture-frame">
              <img src="${escapeHtml(relFile(r.artifacts.referenceDiff.diffImagePath) ?? '')}" alt="Reference pixel diff for ${escapeHtml(r.route)}" />
            </div>
          </div>`
        : '';

      const journeysHtml =
        r.journeys && r.journeys.length > 0
          ? `<div class="sub-strip">
              <div class="sub-label">INTERACTIVE CLICK JOURNEY (${r.journeys.length} STEP${r.journeys.length === 1 ? '' : 'S'})</div>
              <div class="thumb-grid">
                ${r.journeys
                  .map((j) => {
                    const file = relFile(j.screenshotPath);
                    const tone = j.score >= 88 ? 'ok' : j.score >= 70 ? 'warn' : 'bad';
                    return `<figure class="thumb-item">${file ? `<img src="${escapeHtml(file)}" alt="${escapeHtml(j.name)}" />` : ''}<figcaption class="mono muted">${escapeHtml(j.name)} · <strong class="${tone}">${j.score}</strong>${j.dialogOpen ? ' · dialog' : ''}${typeof j.escapeCloses === 'boolean' ? (j.escapeCloses ? ' · esc:ok' : ' · esc:stuck') : ''} · ${j.durationMs}ms</figcaption></figure>`;
                  })
                  .join('')}
              </div>
            </div>`
          : '';

      return `<section class="panel route-panel">
        <div class="route-head">
          <div>
            <h2>${escapeHtml(r.route)}</h2>
            <div class="mono muted">${escapeHtml(r.url)}</div>
          </div>
          <div class="score-badge ${r.score >= 80 ? 'ok' : 'bad'}">${r.score}<span>/100 · ${r.grade}</span></div>
        </div>
        <div class="metric-strip">
          ${phases}
          <div class="metric-cell"><span class="label">CLS</span><span class="val">${r.telemetry.cls.toFixed(3)}</span></div>
          <div class="metric-cell"><span class="label">TTMD</span><span class="val">${Math.round(r.telemetry.firstMeaningfulMs)}ms</span></div>
          <div class="metric-cell"><span class="label">INK RATIO</span><span class="val">${Math.round(r.telemetry.contentInkRatio * 100)}%</span></div>
        </div>
        ${visualHtml}
        ${diffHtml}
        ${journeysHtml}
        ${timelineHtml}
        ${cropsHtml}
        ${fuzzHtml}
      </section>`;
    })
    .join('\n');

  const latchHtml = report.latch
    ? `<section class="panel">
        <div class="route-head" style="margin-bottom:8px">
          <h2>Regression Latch</h2>
          <span class="phase-pill ${report.latch.passed ? 'ok' : 'bad'}">${report.latch.passed ? 'PASSED' : `REJECTED (${report.latch.regressions.length})`}</span>
        </div>
        ${
          report.latch.regressions.length > 0
            ? report.latch.regressions
                .map(
                  (reg) =>
                    `<div class="violation-row"><span class="v-id critical">${escapeHtml(reg.kind.toUpperCase())}</span> <span class="mono muted">${escapeHtml(reg.route)}</span> ${escapeHtml(reg.detail)}</div>`
                )
                .join('')
            : '<div class="empty-clean">0 regressions against baseline.</div>'
        }
        ${
          report.latch.improvements.length > 0
            ? `<div class="sub-strip mono muted">${report.latch.improvements.map((i) => `+ ${escapeHtml(i)}`).join('<br/>')}</div>`
            : ''
        }
      </section>`
    : '';

  const dagHtml = report.patchPlan.steps
    .map((step) => {
      const active = report.patchPlan.blockingPhase === step.phase;
      const items =
        step.violations.length === 0
          ? `<div class="empty-clean">Clean — 0 violations in ${step.phase} phase.</div>`
          : step.violations
              .map(
                (v) => `<div class="violation-row">
                  <div class="v-head">
                    <span class="v-id ${v.severity}">${escapeHtml(v.id)}</span>
                    <span class="v-sev">${escapeHtml(v.severity.toUpperCase())}</span>
                    <span class="v-route mono">${escapeHtml(v.route)}</span>
                    <span class="v-summary">${escapeHtml(v.summary)}</span>
                  </div>
                  <div class="v-detail"><span class="muted">Evidence:</span> ${escapeHtml(v.evidence)}</div>
                  ${v.sourceLocations && v.sourceLocations.length > 0 ? `<div class="v-detail mono"><span class="muted">Source:</span> ${v.sourceLocations.map((s) => escapeHtml(`${s.file}:${s.line}`)).join(', ')}</div>` : ''}
                  <div class="v-fix"><span class="teal">Remediation:</span> ${escapeHtml(v.remediation)}</div>
                </div>`
              )
              .join('');

      return `<div class="phase-block ${active ? 'blocking' : ''}">
        <div class="phase-head">
          <div>
            <span class="phase-num">0${step.order}</span>
            <strong>${escapeHtml(step.title)}</strong>
          </div>
          <span class="phase-pill ${step.violations.length === 0 ? 'ok' : active ? 'bad' : 'warn'}">
            ${step.violations.length === 0 ? 'CLEAN' : active ? `BLOCKING (${step.violations.length})` : `QUEUED (${step.violations.length})`}
          </span>
        </div>
        <p class="phase-obj">${escapeHtml(step.objective)}</p>
        ${items}
      </div>`;
    })
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Reticle Optical Audit · ${report.overallScore}/100 (${report.grade})</title>
  <style>
    :root {
      --bg: #0B0D10;
      --surface: #11151B;
      --surface-2: #161C24;
      --border: #1E242C;
      --text: #E8EDF4;
      --muted: #8C97A8;
      --teal: #2DD4BF;
      --amber: #F59E0B;
      --red: #F43F5E;
      --radius: 6px;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--text);
      font: 400 14px/1.5 ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
      font-variant-numeric: tabular-nums;
      -webkit-font-smoothing: antialiased;
    }
    .mono { font-family: ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace; font-size: 13px; }
    .muted { color: var(--muted); }
    .teal { color: var(--teal); }
    .wrap { max-width: 1200px; margin: 0 auto; padding: 24px 24px 48px; }
    header.topbar {
      display: flex; justify-content: space-between; align-items: center; gap: 16px;
      padding-bottom: 20px; border-bottom: 1px solid var(--border); margin-bottom: 24px;
    }
    .brand { display: flex; align-items: center; gap: 12px; }
    .brand h1 { margin: 0; font-size: 24px; letter-spacing: 0.08em; font-weight: 650; }
    .section-title { font-size: 18px; font-weight: 600; color: var(--text); margin: 24px 0 12px; }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-bottom: 24px; }
    .kpi { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 16px; }
    .kpi .k { font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); }
    .kpi .v { font-size: 24px; font-weight: 650; margin-top: 4px; }
    .ok { color: var(--teal); }
    .warn { color: var(--amber); }
    .bad { color: var(--red); }
    .panel { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 16px; margin-bottom: 16px; }
    .route-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
    .route-head h2 { margin: 0 0 2px; font-size: 18px; font-weight: 600; }
    .score-badge { font-size: 22px; font-weight: 700; }
    .score-badge span { font-size: 13px; color: var(--muted); font-weight: 500; margin-left: 4px; }
    .metric-strip { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 8px; padding: 12px 0; border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); margin-bottom: 16px; }
    .metric-cell { display: flex; flex-direction: column; gap: 4px; }
    .metric-cell .label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); }
    .metric-cell .val { font-size: 15px; font-weight: 600; }
    .capture-frame { border-top: 1px solid var(--border); background: #07090C; margin-top: 12px; }
    .capture-bar { display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; border-bottom: 1px solid var(--border); font-size: 12px; color: var(--muted); }
    .capture-frame img { display: block; width: 100%; height: auto; }
    .sub-strip { border-top: 1px solid var(--border); margin-top: 12px; padding-top: 12px; }
    .sub-label { font-size: 11px; letter-spacing: 0.08em; color: var(--muted); margin-bottom: 8px; }
    .thumb-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
    .thumb-item { margin: 0; }
    .thumb-item img { display: block; width: 100%; height: auto; border: 1px solid var(--border); }
    .thumb-item figcaption { margin-top: 4px; }
    .fuzz-bar { display: flex; flex-wrap: wrap; gap: 16px; align-items: center; }
    .toggle-group { display: flex; gap: 8px; }
    .toggle-btn { background: transparent; border: 1px solid var(--border); color: var(--muted); padding: 4px 12px; border-radius: 4px; font-size: 12px; cursor: pointer; transition: color 140ms ease-out, border-color 140ms ease-out; }
    .toggle-btn.active { border-color: var(--teal); color: var(--teal); }
    .toggle-btn:focus { outline: none; }
    .toggle-btn:focus-visible { outline: 2px solid var(--teal); outline-offset: 2px; }
    .phase-block { border: 1px solid var(--border); border-radius: var(--radius); padding: 16px; margin-bottom: 12px; background: var(--surface); }
    .phase-block.blocking { border-color: rgba(244, 63, 94, 0.55); }
    .phase-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
    .phase-num { color: var(--teal); font-family: ui-monospace, monospace; margin-right: 8px; font-size: 13px; }
    .phase-obj { margin: 8px 0 12px; color: var(--muted); font-size: 14px; }
    .phase-pill { font: 600 12px/1 ui-monospace, monospace; padding: 4px 8px; border-radius: 4px; border: 1px solid currentColor; }
    .violation-row { padding: 8px 0; border-top: 1px solid var(--border); }
    .v-head { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 4px; }
    .v-id { font: 600 11px/1 ui-monospace, monospace; padding: 2px 6px; border-radius: 4px; color: #0B0D10; }
    .v-id.critical { background: var(--red); }
    .v-id.major { background: var(--amber); }
    .v-id.minor { background: #38BDF8; }
    .v-sev { font-size: 11px; letter-spacing: 0.06em; color: var(--muted); }
    .v-route { color: var(--muted); }
    .v-summary { font-weight: 500; }
    .v-detail, .v-fix { font-size: 14px; margin-top: 4px; }
    .empty-clean { font-size: 14px; color: var(--teal); padding-top: 8px; border-top: 1px solid var(--border); }
    @media (max-width: 900px) {
      .kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .metric-strip { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      .thumb-grid { grid-template-columns: 1fr; }
    }
    @media (max-width: 640px) {
      .wrap { padding: 16px 16px 32px; }
      header.topbar { flex-direction: column; align-items: flex-start; }
      .kpi-grid { grid-template-columns: minmax(0, 1fr); }
      .metric-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .route-head { flex-direction: column; align-items: flex-start; gap: 8px; }
      .capture-bar { flex-direction: column; align-items: flex-start; gap: 8px; }
      .phase-head { flex-direction: column; align-items: flex-start; }
    }
  </style>
</head>
<body>
  <div class="wrap">
    <header class="topbar">
      <div class="brand">
        <svg viewBox="0 0 64 64" width="32" height="32" fill="none" aria-hidden="true">
          <rect x="4" y="4" width="56" height="56" rx="12" fill="#0B0D10" stroke="#232830" stroke-width="2"/>
          <circle cx="32" cy="32" r="13" stroke="#E8EDF4" stroke-width="2"/>
          <line x1="32" y1="11" x2="32" y2="23" stroke="#E8EDF4" stroke-width="2"/>
          <line x1="32" y1="41" x2="32" y2="53" stroke="#E8EDF4" stroke-width="2"/>
          <line x1="11" y1="32" x2="23" y2="32" stroke="#E8EDF4" stroke-width="2"/>
          <line x1="41" y1="32" x2="53" y2="32" stroke="#E8EDF4" stroke-width="2"/>
          <circle cx="32" cy="32" r="2.5" fill="#2DD4BF"/>
        </svg>
        <div>
          <h1>RETICLE</h1>
          <div class="mono muted">OPTICAL DOM &amp; VISUAL TASTE REPORT</div>
        </div>
      </div>
      <div class="mono muted">${escapeHtml(report.generatedAt)}</div>
    </header>

    <main>
      <section class="kpi-grid">
        <div class="kpi"><div class="k">Overall Score</div><div class="v ${report.passed ? 'ok' : 'bad'}">${report.overallScore}/100 (${report.grade})</div></div>
        <div class="kpi"><div class="k">Design Genome</div><div class="v" style="font-size:18px;margin-top:8px">${escapeHtml(report.genome.id)}</div></div>
        <div class="kpi"><div class="k">Total Violations</div><div class="v ${report.patchPlan.totalViolations === 0 ? 'ok' : 'warn'}">${report.patchPlan.totalViolations}</div></div>
        <div class="kpi"><div class="k">Regression Latch</div><div class="v ${!report.latch || report.latch.passed ? 'ok' : 'bad'}">${!report.latch ? 'OFF' : report.latch.passed ? 'PASS' : 'REJECTED'}</div></div>
      </section>

      <h2 class="section-title">Route Telemetry &amp; Optical Captures</h2>
      ${routesHtml}

      ${latchHtml}

      <h2 class="section-title">4-Phase Dependency-Ordered Repair DAG</h2>
      ${dagHtml}
    </main>
  </div>

  <script>
    function toggleImg(idx, src, btn) {
      const img = document.getElementById('route-img-' + idx);
      if (img) img.src = src;
      const buttons = btn.parentElement.querySelectorAll('.toggle-btn');
      buttons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
    }
  </script>
</body>
</html>`;
}

export async function writeHtmlReport(report: AuditReport, outputPath: string): Promise<string> {
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, renderHtmlReport(report), 'utf8');
  return outputPath;
}
