import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GOLDEN_BENCHMARK_FIXTURES } from '../src/benchmark/fixtures.js';
import { inferDesignGenome, resolveGenome } from '../src/core/genomes.js';
import { buildPatchPlan } from '../src/core/patch-planner.js';
import { computePhaseScores } from '../src/core/scorer.js';
import type { AuditReport } from '../src/core/types.js';
import { discoverLocalDevServer } from '../src/engine/discovery.js';
import { resolveTargetRoute, runLiveAudit } from '../src/engine/runner.js';
import { renderHtmlReport } from '../src/report/html-report.js';
import { formatMarkdownReport } from '../src/report/markdown.js';

const CLEAN_OKLCH_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Databridge — Cluster Ops</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: oklch(0.16 0.01 250);
      color: oklch(0.93 0.01 250);
      font: 400 14px/1.5 ui-sans-serif, system-ui, sans-serif;
    }
    .shell { max-width: 1200px; margin: 0 auto; padding: 24px; }
    header {
      display: flex; justify-content: space-between; align-items: center;
      padding-bottom: 16px; margin-bottom: 24px; border-bottom: 1px solid oklch(0.28 0.01 250);
    }
    h1 { margin: 0; font-size: 24px; font-weight: 650; }
    h2 { margin: 0 0 12px; font-size: 18px; font-weight: 600; }
    .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; margin-bottom: 24px; }
    .card {
      background: oklch(0.21 0.01 250);
      border: 1px solid oklch(0.30 0.01 250);
      border-radius: 6px;
      padding: 16px;
      min-width: 0;
    }
    .kpi { font-size: 24px; font-weight: 650; margin-top: 8px; }
    .panel {
      background: oklch(0.21 0.01 250);
      border: 1px solid oklch(0.30 0.01 250);
      border-radius: 6px;
      padding: 16px;
      overflow: hidden;
    }
    p { margin: 0 0 12px; color: oklch(0.80 0.01 250); }
    table { width: 100%; border-collapse: collapse; table-layout: fixed; }
    th, td {
      text-align: left; padding: 8px 12px; border-top: 1px solid oklch(0.28 0.01 250);
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    button.primary {
      background: oklch(0.65 0.14 175);
      color: oklch(0.14 0.01 250);
      border: 0;
      border-radius: 6px;
      padding: 8px 16px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      max-width: 240px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      transition: opacity 140ms cubic-bezier(0.2, 0, 0, 1);
    }
    button.primary:focus { outline: none; }
    button.primary:focus-visible { outline: 2px solid oklch(0.82 0.14 175); outline-offset: 2px; }
    h1, h2 { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    header { flex-wrap: wrap; gap: 12px; }
    .table-wrap { width: 100%; overflow-x: auto; }
    @media (max-width: 640px) {
      .shell { padding: 16px; }
      .grid { grid-template-columns: minmax(0, 1fr); }
    }
  </style>
</head>
<body>
  <div class="shell">
    <header>
      <h1>Cluster Telemetry</h1>
      <button type="button" class="primary" aria-haspopup="dialog">
        <svg id="deploy-icon" width="16" height="16" stroke="currentColor" stroke-width="1.5" fill="none"><circle cx="8" cy="8" r="6"/></svg>
        <span>Deploy Release</span>
      </button>
    </header>
    <main>
      <section class="grid">
        <div class="card"><h2>Active Workers</h2><p>All worker pools operating within SLA targets across primary availability zones.</p><div class="kpi">128 / 128</div></div>
        <div class="card"><h2>Median Latency</h2><p>Measured end-to-end across ingestion pipelines and stream aggregators.</p><div class="kpi">14.2 ms</div></div>
        <div class="card"><h2>Error Budget</h2><p>Rolling 30-day availability margin across edge collectors and API nodes.</p><div class="kpi">99.98%</div></div>
      </section>
      <section class="panel">
        <h2>Regional Ingestion Nodes</h2>
        <p>Live node telemetry sampled every two seconds across production clusters with deterministic heartbeat checks.</p>
        <div class="table-wrap">
        <table>
          <thead><tr><th>Node ID</th><th>Region</th><th>Latency</th><th>Status</th></tr></thead>
          <tbody>
            <tr><td>worker-us-east-01</td><td>us-east-1</td><td>12.4 ms</td><td>Healthy</td></tr>
            <tr><td>worker-eu-west-04</td><td>eu-west-1</td><td>16.1 ms</td><td>Healthy</td></tr>
            <tr><td>worker-ap-south-02</td><td>ap-southeast-1</td><td>18.9 ms</td><td>Healthy</td></tr>
          </tbody>
        </table>
        </div>
      </section>
    </main>
  </div>
  <dialog id="deploy-dialog" style="padding:20px;border:1px solid oklch(0.30 0.01 250);border-radius:6px;background:oklch(0.21 0.01 250);color:oklch(0.93 0.01 250);">
    <h2 style="margin:0 0 12px;">Confirm Release</h2>
    <p style="margin:0 0 16px;">Promote cluster build v2.4 to production edge nodes.</p>
    <button type="button" id="close-dialog" class="primary">Close Modal</button>
  </dialog>
  <script>
    const openBtn = document.querySelector('button.primary');
    const dlg = document.getElementById('deploy-dialog');
    const closeBtn = document.getElementById('close-dialog');
    openBtn?.addEventListener('click', () => dlg?.showModal());
    closeBtn?.addEventListener('click', () => dlg?.close());
  </script>
</body>
</html>`;

const AI_SLOP_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Vite + React</title>
  <style>
    body {
      margin: 0;
      background: #0d0f17;
      color: #cbd5e1;
      font: 400 14px/1.4 Inter, sans-serif;
      padding: 13px 19px 27px 17px;
    }
    h1 {
      font-size: 16px;
      font-weight: 500;
      background: linear-gradient(90deg, oklch(0.62 0.25 295) 0%, oklch(0.72 0.20 200) 100%);
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
      padding: 11px;
    }
    .outer {
      border: 1px solid #334155;
      border-radius: 12px;
      background: #141926;
      box-shadow: 0 12px 32px rgba(0,0,0,0.6);
      padding: 21px;
      width: 1700px;
    }
    .inner {
      border: 1px solid #475569;
      border-radius: 10px;
      background: #1b2234;
      box-shadow: 0 14px 36px rgba(139,92,246,0.45);
      padding: 15px;
    }
    .deep {
      border: 1px solid #64748b;
      border-radius: 8px;
      background: #232c42;
      box-shadow: 0 8px 28px rgba(6,182,212,0.4);
      padding: 13px;
    }
    .muted-unreadable { color: #2b3344; background: #232c42; }
    .ctas { display: flex; gap: 11px; margin-top: 13px; }
    .cta {
      padding: 9px 15px;
      border: 0;
      border-radius: 7px;
      color: #fff;
      transition: width 600ms linear;
      outline: none;
    }
    .cta:focus, .cta:focus-visible { outline: none; box-shadow: none; }
    .cta-1 { background: #ff00e6; }
    .cta-2 { background: #00e5ff; color: #000; }
    .cta-3 { background: #ff7a00; }
  </style>
</head>
<body>
  <main>
    <h1>AI Dashboard Overview</h1>
    <div class="outer">
      <div class="inner">
        <div class="deep">
          <p class="muted-unreadable">Lorem ipsum dolor sit amet placeholder copy.</p>
          <img src="/does-not-exist.png" alt="broken" width="48" height="48" />
          <div class="ctas">
            <button type="button" class="cta cta-1">Generate AI</button>
            <button type="button" class="cta cta-2">Upgrade Pro</button>
            <button type="button" class="cta cta-3">Export Now</button>
          </div>
        </div>
      </div>
    </div>
  </main>
</body>
</html>`;

describe('Live Playwright E2E Audit, Self-Dogfooding & MCP', () => {
  let server: http.Server;
  let baseUrl: string;
  let tempDir: string;

  beforeAll(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'reticle-e2e-'));

    const sampleReport: AuditReport = {
      version: '0.1.0',
      generatedAt: '2026-12-26T12:00:00.000Z',
      genome: resolveGenome('telemetry-dark'),
      overallScore: 100,
      grade: 'A+',
      passed: true,
      routes: [
        {
          route: '/',
          url: 'http://127.0.0.1/',
          score: 100,
          grade: 'A+',
          phaseScores: computePhaseScores([]),
          violations: [],
          telemetry: GOLDEN_BENCHMARK_FIXTURES[0]!.telemetry
        }
      ],
      crossRouteViolations: [],
      patchPlan: buildPatchPlan([], 'telemetry-dark')
    };
    const selfReportHtml = renderHtmlReport(sampleReport);

    server = http.createServer((req, res) => {
      if (req.url === '/does-not-exist.png') {
        res.statusCode = 404;
        res.end('Not found');
        return;
      }
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      if (req.url?.startsWith('/clean')) {
        res.end(CLEAN_OKLCH_HTML);
      } else if (req.url?.startsWith('/slop')) {
        res.end(AI_SLOP_HTML);
      } else {
        res.end(selfReportHtml);
      }
    });

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw new Error('Failed to bind local test server');
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  it('preserves full path & query string in resolveTargetRoute when routes are omitted', () => {
    expect(resolveTargetRoute('http://localhost:5190/dashboard?tab=2')).toEqual({
      routeLabel: '/dashboard?tab=2',
      targetUrl: 'http://localhost:5190/dashboard?tab=2'
    });
    expect(resolveTargetRoute('http://localhost:5190/app/index.html')).toEqual({
      routeLabel: '/app/index.html',
      targetUrl: 'http://localhost:5190/app/index.html'
    });
    expect(resolveTargetRoute('http://localhost:5190', '/settings')).toEqual({
      routeLabel: '/settings',
      targetUrl: 'http://localhost:5190/settings'
    });
  });

  it('passes a high-craft Tailwind v4 OKLCH page with authentic paint timing, focus-visible, and 3-frame timeline', async () => {
    const outDir = path.join(tempDir, 'clean-run');
    const latchPath = path.join(tempDir, 'clean-latch.json');

    const report = await runLiveAudit({
      baseUrl: `${baseUrl}/clean?env=prod`,
      genome: 'telemetry-dark',
      overlay: true,
      fuzz: true,
      latch: true,
      latchPath,
      outDir
    });

    const route = report.routes[0]!;
    expect(route.route).toBe('/clean?env=prod');
    // Authentic browser FCP/LCP (not polluted by Reticle's 1500ms timeline captures)
    expect(route.telemetry.firstMeaningfulMs).toBeLessThan(600);
    // CSS Color 4 oklch() detection works live
    expect(route.telemetry.accentSamples.length).toBeGreaterThan(0);
    expect(route.telemetry.primaryCtas.length).toBe(1);
    // Real keyboard Tab focus check catches :focus-visible accurately
    expect(route.telemetry.focusSamples.length).toBeGreaterThan(0);
    expect(route.telemetry.focusSamples.every((f) => f.hasVisibleFocusIndicator)).toBe(true);
    // 3 paint timeline captures (100ms, 500ms, 1500ms) + overlay + raw
    expect(route.artifacts?.timelinePaths?.length).toBe(3);
    expect(route.artifacts?.overlayScreenshotPath).toBeTruthy();
    expect(route.artifacts?.rawScreenshotPath).toBeTruthy();

    expect(route.violations).toEqual([]);
    expect(report.overallScore).toBe(100);
    expect(report.passed).toBe(true);
  }, 30000);

  it('catches real AI-slop defects end-to-end through Chromium DOM telemetry', async () => {
    const outDir = path.join(tempDir, 'slop-run');
    const report = await runLiveAudit({
      baseUrl: `${baseUrl}/slop`,
      genome: 'telemetry-dark',
      overlay: false,
      fuzz: true,
      outDir
    });

    const ids = report.routes[0]!.violations.map((v) => v.id);
    expect(ids).toContain('FOUND-01'); // off-grid padding
    expect(ids).toContain('FOUND-02'); // flat h1/body
    expect(ids).toContain('FOUND-03'); // unreadable contrast
    expect(ids).toContain('SLOP-01'); // nested cards depth 3
    expect(ids).toContain('SLOP-02'); // oklch purple-to-cyan gradient
    expect(ids).toContain('SLOP-03'); // 3 competing CTAs
    expect(ids).toContain('SLOP-04'); // heavy drop-shadow mud
    expect(ids).toContain('SLOP-05'); // Vite + React & Lorem ipsum
    expect(ids).toContain('RESIL-01'); // horizontal overflow
    expect(ids).toContain('RESIL-03'); // broken img
    expect(ids).toContain('CRAFT-01'); // 600ms linear width transition
    expect(ids).toContain('CRAFT-02'); // suppressed focus outlines
    expect(report.overallScore).toBeLessThanOrEqual(50);
    expect(report.passed).toBe(false);
  }, 30000);

  it('self-dogfoods Reticle HTML report cleanly against its own telemetry-dark genome', async () => {
    const outDir = path.join(tempDir, 'self-dogfood');
    const report = await runLiveAudit({
      baseUrl: `${baseUrl}/`,
      genome: 'telemetry-dark',
      overlay: false,
      fuzz: true,
      outDir
    });

    expect(report.routes[0]!.violations).toEqual([]);
    expect(report.overallScore).toBe(100);
    expect(report.passed).toBe(true);
  }, 30000);

  it('speaks valid MCP stdio JSON-RPC and returns isError on tool failures', async () => {
    const serverPath = path.resolve(process.cwd(), 'dist', 'mcp', 'server.js');
    const child = spawn(process.execPath, [serverPath], { stdio: ['pipe', 'pipe', 'pipe'] });

    const requests = [
      { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} },
      { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} },
      {
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: { name: 'reticle_inspect_genome', arguments: { genome: 'telemetry-dark' } }
      },
      {
        jsonrpc: '2.0',
        id: 4,
        method: 'tools/call',
        params: { name: 'reticle_get_patch_plan', arguments: { reportPath: path.join(tempDir, 'missing.json') } }
      },
      {
        jsonrpc: '2.0',
        id: 5,
        method: 'tools/call',
        params: { name: 'reticle_recommend_genome', arguments: { description: 'Fast-casual restaurant counter POS' } }
      }
    ];

    const output = await new Promise<string>((resolve, reject) => {
      let stdout = '';
      child.stdout.on('data', (chunk) => {
        stdout += String(chunk);
        if (stdout.trim().split('\n').length >= 5) {
          child.kill();
          resolve(stdout);
        }
      });
      child.on('error', reject);
      for (const req of requests) {
        child.stdin.write(`${JSON.stringify(req)}\n`);
      }
      child.stdin.end();
    });

    const responses = output
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line) as { id: number; result?: Record<string, unknown> });

    const byId = new Map(responses.map((r) => [r.id, r]));
    expect(responses).toHaveLength(5);
    expect((byId.get(1)!.result as { protocolVersion: string }).protocolVersion).toBe('2024-11-05');
    const tools = (byId.get(2)!.result as { tools: Array<{ name: string; inputSchema?: { required?: string[] } }> }).tools;
    expect(tools.length).toBe(7);
    expect(tools.some((t) => t.name === 'reticle_scaffold_tokens')).toBe(true);
    expect(tools.some((t) => t.name === 'reticle_recommend_genome')).toBe(true);
    const auditTool = tools.find((t) => t.name === 'reticle_audit');
    expect(auditTool?.inputSchema?.required).toBeUndefined();
    expect(JSON.stringify(byId.get(3)!.result)).toContain('telemetry-dark');
    expect((byId.get(4)!.result as { isError?: boolean }).isError).toBe(true);
    expect(JSON.stringify(byId.get(5)!.result)).toContain('warm-hospitality');
  }, 15000);

  it('auto-discovers local HTML dev servers (skipping JSON APIs) and infers matching Design Genomes', async () => {
    // Spin up a JSON-only API server on port A and prefer our HTML server on port B
    const jsonApi = http.createServer((_req, res) => {
      res.setHeader('Content-Type', 'application/json');
      res.end('{"status":"ok"}');
    });
    await new Promise<void>((resolve) => jsonApi.listen(0, '127.0.0.1', resolve));
    const jsonPort = (jsonApi.address() as { port: number }).port;
    const htmlPort = (server.address() as { port: number }).port;

    try {
      const emptyWorkspace = path.join(tempDir, 'no-config-workspace');
      await fs.mkdir(emptyWorkspace, { recursive: true });
      const discovered = await discoverLocalDevServer(emptyWorkspace, [jsonPort, htmlPort]);
      expect(discovered.source).toBe('auto-detected');
      expect(discovered.port).toBe(htmlPort);
    } finally {
      await new Promise<void>((resolve) => jsonApi.close(() => resolve()));
    }

    // Verify genome inference across dark dashboard, editorial light, and tactile light
    expect(inferDesignGenome(GOLDEN_BENCHMARK_FIXTURES[0]!.telemetry).genome.id).toBe('telemetry-dark');
    expect(inferDesignGenome(GOLDEN_BENCHMARK_FIXTURES[2]!.telemetry).genome.id).toBe('swiss-editorial');
    expect(inferDesignGenome(GOLDEN_BENCHMARK_FIXTURES[3]!.telemetry).genome.id).toBe('tactile-light');

    // Run zero-config live audit with genome='auto' and confirm Next Action guidance is emitted
    const autoWorkspace = path.join(tempDir, 'auto-workspace');
    await fs.mkdir(autoWorkspace, { recursive: true });
    await fs.writeFile(
      path.join(autoWorkspace, 'reticle.config.json'),
      JSON.stringify({ baseUrl: `${baseUrl}/clean` }),
      'utf8'
    );

    const autoReport = await runLiveAudit({
      workspaceDir: autoWorkspace,
      overlay: false,
      fuzz: true,
      latch: true
    });

    expect(autoReport.genome.id).toBe('telemetry-dark');
    expect(autoReport.genomeSelectionReason).toContain('Auto-selected');
    expect(autoReport.overallScore).toBe(100);
    expect(formatMarkdownReport(autoReport)).toContain('## Next Action for Agent');
  }, 30000);

  it('audits interactive click journeys, 390px mobile sweep, reference pixel diffing, and per-route genome latch', async () => {
    const outDir = path.join(tempDir, 'v02-run');
    const refDir = path.join(tempDir, 'refs');
    const latchPath = path.join(tempDir, 'multi-route-latch.json');
    await fs.mkdir(refDir, { recursive: true });

    // First run establishes baseline for /clean?env=prod under telemetry-dark
    const first = await runLiveAudit({
      baseUrl: `${baseUrl}/clean?env=prod`,
      genome: 'telemetry-dark',
      overlay: false,
      fuzz: true,
      latch: true,
      latchPath,
      outDir,
      journeys: [
        { name: 'Open Deploy Modal', action: 'click', selector: 'button.primary', waitMs: 120 }
      ]
    });

    expect(first.overallScore).toBe(100);
    expect(first.routes[0]?.telemetry.fuzz?.mobileOverflowPx).toBe(0);
    expect(first.routes[0]?.journeys?.length).toBe(1);
    expect(first.routes[0]?.journeys?.[0]?.dialogOpen).toBe(true);
    expect(first.routes[0]?.journeys?.[0]?.score).toBe(100);

    // Copy raw capture as gold reference and confirm 0% mismatch diff
    const slug = 'clean_env_prod';
    await fs.copyFile(first.routes[0]!.artifacts!.rawScreenshotPath!, path.join(refDir, `${slug}.png`));

    const diffed = await runLiveAudit({
      baseUrl: `${baseUrl}/clean?env=prod`,
      genome: 'telemetry-dark',
      overlay: false,
      fuzz: true,
      latch: true,
      latchPath,
      outDir,
      referenceDir: refDir
    });
    expect(diffed.routes[0]?.artifacts?.referenceDiff?.mismatchRatio).toBe(0);

    // Second distinct route can latch under a different genome without triggering global genome_mismatch
    const otherRoute = await runLiveAudit({
      baseUrl: `${baseUrl}/`,
      genome: 'dense-desktop',
      overlay: false,
      fuzz: true,
      latch: true,
      latchPath,
      outDir: path.join(tempDir, 'v02-route2')
    });
    expect(otherRoute.latch?.passed).toBe(true);
  }, 30000);

  it('auto-probes safe modal dialogs, verifies Escape close, and captures uncaught runtime errors', async () => {
    const probeReport = await runLiveAudit({
      baseUrl: `${baseUrl}/clean?env=probe`,
      genome: 'telemetry-dark',
      overlay: false,
      fuzz: false,
      autoProbe: true,
      outDir: path.join(tempDir, 'v03-probe')
    });

    const probeStep = probeReport.routes[0]?.journeys?.[0];
    expect(probeStep).toBeDefined();
    expect(probeStep?.dialogOpen).toBe(true);
    expect(probeStep?.escapeCloses).toBe(true);
    expect(probeStep?.score).toBe(100);

    // Check RESIL-06 catches uncaught JS pageerrors live
    const crashServer = http.createServer((_req, res) => {
      res.setHeader('Content-Type', 'text/html');
      res.end('<!doctype html><html><head><title>Crash Test</title></head><body><h1>Crash</h1><script>throw new Error("BoomRuntimeFail");</script></body></html>');
    });
    await new Promise<void>((resolve) => crashServer.listen(0, '127.0.0.1', resolve));
    const crashPort = (crashServer.address() as { port: number }).port;
    try {
      const crashReport = await runLiveAudit({
        baseUrl: `http://127.0.0.1:${crashPort}/`,
        genome: 'tactile-light',
        overlay: false,
        fuzz: false,
        outDir: path.join(tempDir, 'v03-crash')
      });
      expect(crashReport.routes[0]?.violations.some((v) => v.id === 'RESIL-06')).toBe(true);
    } finally {
      await new Promise<void>((resolve) => crashServer.close(() => resolve()));
    }
  }, 30000);
});
