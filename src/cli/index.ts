#!/usr/bin/env node
import { watch as fsWatch } from 'node:fs';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Command } from 'commander';
import { runGoldenBenchmark } from '../benchmark/evaluator.js';
import { GENOME_IDS, generateGenomeStarterTokens, listGenomes, recommendGenomeForPrompt, resolveGenome } from '../core/genomes.js';
import { loadLatchState } from '../core/latch.js';
import type { GenomeId, JourneyStep, ReticleConfig } from '../core/types.js';
import { runLiveAudit } from '../engine/runner.js';
import { startMcpServer } from '../mcp/server.js';
import { formatMarkdownReport } from '../report/markdown.js';
import { formatTerminalReport } from '../report/terminal.js';

async function loadProjectConfig(): Promise<ReticleConfig> {
  try {
    const raw = await fs.readFile(path.join(process.cwd(), 'reticle.config.json'), 'utf8');
    return JSON.parse(raw) as ReticleConfig;
  } catch {
    return {};
  }
}

async function copyDirRecursive(src: string, dest: string): Promise<void> {
  await fs.mkdir(dest, { recursive: true });
  const entries = await fs.readdir(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      await copyDirRecursive(srcPath, destPath);
    } else {
      await fs.copyFile(srcPath, destPath);
    }
  }
}

function openInDefaultBrowser(filePath: string): void {
  const platform = process.platform;
  try {
    if (platform === 'win32') {
      spawn('cmd', ['/c', 'start', '', filePath], { detached: true, stdio: 'ignore' }).unref();
    } else if (platform === 'darwin') {
      spawn('open', [filePath], { detached: true, stdio: 'ignore' }).unref();
    } else {
      spawn('xdg-open', [filePath], { detached: true, stdio: 'ignore' }).unref();
    }
  } catch {
    // Non-fatal if headless environment has no browser opener
  }
}

const program = new Command();

program
  .name('reticle')
  .description('Zero-config optical DOM geometry, OKLCH craft linter, and Playwright visual taste auditor.')
  .version('0.3.1');

program
  .command('audit', { isDefault: true })
  .description('Audit a live app (auto-detects running local dev server & Design Genome when omitted).')
  .argument('[url]', 'Optional target URL (auto-detects localhost dev server if omitted)')
  .option('-g, --genome <id>', `Design Genome: auto | ${GENOME_IDS.join(' | ')}`)
  .option('-r, --routes <paths>', 'Comma-separated routes to crawl (e.g. /,/settings,/analytics)')
  .option('-o, --out <dir>', 'Output directory for screenshots, JSON, HTML report, and critic pack')
  .option('--overlay', 'Inject optical calibration overlay & capture 2x landmark crops (default: on)')
  .option('--no-overlay', 'Skip optical calibration overlay & 2x landmark crops')
  .option('--fuzz', 'Run hostile string & 900px split-screen fuzz pass (default: on)')
  .option('--no-fuzz', 'Skip hostile fuzz pass')
  .option('--latch', 'Compare against .reticle/latch.json and fail on regressions (default: on)')
  .option('--no-latch', 'Skip regression latch comparison')
  .option('--update-latch', 'Force update .reticle/latch.json baseline after audit', false)
  .option('--min-score <n>', 'Minimum passing score (0..100)')
  .option('--reference-dir <dir>', 'Optional gold-standard reference screenshot directory for pairwise diffing')
  .option('--journey <path>', 'Optional JSON file containing interactive click-journey steps to audit modals/states')
  .option('--probe-states', 'Automatically discover & audit safe modals/tabs and verify Escape closes dialogs', false)
  .option('--open', 'Open the generated HTML Optical Report in your default browser after auditing', false)
  .option('--format <type>', 'Output format: terminal | markdown | json', 'terminal')
  .action(async (urlArg, opts) => {
    const cfg = await loadProjectConfig();
    const baseUrl = urlArg ?? cfg.baseUrl;

    const routes = opts.routes
      ? String(opts.routes).split(',').map((s) => s.trim()).filter(Boolean)
      : cfg.routes && cfg.routes.length > 0
        ? cfg.routes
        : undefined;

    const genome = String(opts.genome ?? cfg.genome ?? 'auto');
    if (genome !== 'auto') {
      resolveGenome(genome, cfg.customGenomes); // validate explicit/custom genome early
    }

    let journeys: JourneyStep[] | undefined = cfg.journeys;
    if (opts.journey) {
      const rawJourney = await fs.readFile(path.resolve(process.cwd(), String(opts.journey)), 'utf8');
      journeys = JSON.parse(rawJourney) as JourneyStep[];
    }

    const parsedMinScore =
      opts.minScore !== undefined ? Number(opts.minScore) : (cfg.minScore ?? 80);

    try {
      const report = await runLiveAudit({
        baseUrl,
        routes,
        genome,
        customGenomes: cfg.customGenomes,
        journeys,
        autoProbe: Boolean(opts.probeStates || cfg.autoProbe),
        workspaceDir: process.cwd(),
        outDir: opts.out ?? cfg.outDir,
        overlay: opts.overlay ?? cfg.overlay ?? true,
        fuzz: opts.fuzz ?? cfg.fuzz ?? true,
        latch: opts.updateLatch ? true : (opts.latch ?? true),
        latchPath: cfg.latchPath,
        updateLatch: Boolean(opts.updateLatch),
        minScore: Number.isNaN(parsedMinScore) ? 80 : parsedMinScore,
        referenceDir: opts.referenceDir ?? cfg.referenceDir
      });

      if (opts.format === 'json') {
        console.log(JSON.stringify(report, null, 2));
      } else if (opts.format === 'markdown') {
        console.log(formatMarkdownReport(report));
      } else {
        console.log(formatTerminalReport(report));
      }

      if (opts.open && report.htmlReportPath) {
        openInDefaultBrowser(report.htmlReportPath);
      }

      if (!report.passed) {
        process.exitCode = 1;
      }
    } catch (err) {
      console.error(`Reticle Error: ${err instanceof Error ? err.message : String(err)}`);
      process.exitCode = 1;
    }
  });

program
  .command('genomes')
  .description('Display all locked Design Genomes and their exact mathematical thresholds.')
  .option('--json', 'Output raw JSON', false)
  .action((opts) => {
    const genomes = listGenomes();
    if (opts.json) {
      console.log(JSON.stringify(genomes, null, 2));
      return;
    }
    console.log(`\nRETICLE LOCKED DESIGN GENOMES (${genomes.length} human-taste presets — or use --genome auto)\n`);
    for (const g of genomes) {
      console.log(`  ${g.id} (${g.name})`);
      console.log(`    ${g.summary}`);
      if (g.taste) {
        console.log(`    Taste: ${g.taste.vibe} — ${g.taste.bestFor.join(', ')}`);
      }
      console.log(
        `    Polarity: ${g.polarity} | Grid: ${g.spacing.baseUnitPx}px (max ${g.spacing.maxUniqueValues} tokens) | H1/Body >= ${g.typography.minH1ToBodyRatio}x | OKLCH Chroma <= ${g.color.maxAccentChroma} | Max Shadows: ${g.structure.maxShadowLayers} (blur <= ${g.structure.maxShadowBlurPx}px) | Motion: ${g.motion.minDurationMs}-${g.motion.maxDurationMs}ms\n`
      );
    }
  });

program
  .command('tokens')
  .description('Print ready-to-paste OKLCH CSS starter tokens for building a brand-new app.')
  .option('-g, --genome <id>', `Design Genome: ${GENOME_IDS.join(' | ')}`, 'tactile-light')
  .action((opts) => {
    const { css } = generateGenomeStarterTokens(resolveGenome(opts.genome).id as GenomeId);
    console.log(css);
  });

program
  .command('init')
  .description('Initialize reticle.config.json and install the bundled Reticle agent skill into .reticle/skills/reticle.')
  .option('-g, --genome <id>', `Default Design Genome (auto | ${GENOME_IDS.join(' | ')})`, 'auto')
  .option('--url <url>', 'Optional local dev server URL (omit to auto-detect on every run)')
  .option('--no-skill', 'Skip copying the bundled cross-agent skill files')
  .action(async (opts) => {
    const genome: string =
      opts.genome === 'auto' ? 'auto' : resolveGenome(opts.genome).id;
    const config: ReticleConfig = {
      genome,
      ...(opts.url ? { baseUrl: opts.url } : {}),
      minScore: 85,
      outDir: '.reticle/reports',
      overlay: true,
      fuzz: true
    };
    const dest = path.join(process.cwd(), 'reticle.config.json');
    await fs.writeFile(dest, JSON.stringify(config, null, 2) + '\n', 'utf8');
    console.log(`Created ${dest} (genome: ${genome}).`);

    if (opts.skill !== false) {
      const cliDir = path.dirname(fileURLToPath(import.meta.url));
      const bundledSkillDir = path.resolve(cliDir, '..', '..', 'skills', 'reticle');
      const targetSkillDir = path.join(process.cwd(), '.reticle', 'skills', 'reticle');
      try {
        await fs.access(bundledSkillDir);
        await copyDirRecursive(bundledSkillDir, targetSkillDir);
        console.log(`Installed cross-agent skill to ${targetSkillDir}`);
      } catch {
        // Bundled skill directory not found in custom layout; skip cleanly
      }
    }
  });

program
  .command('latch')
  .description('Inspect the persisted regression latch baseline (.reticle/latch.json).')
  .option('--path <file>', 'Path to latch.json', path.join('.reticle', 'latch.json'))
  .action(async (opts) => {
    const state = await loadLatchState(opts.path);
    if (!state) {
      console.log(`No latch baseline found at ${opts.path}.`);
      return;
    }
    console.log(JSON.stringify(state, null, 2));
  });

program
  .command('bench')
  .description('Run the Golden Eval Benchmark to verify rule precision, recall, and false-positive rate.')
  .option('--json', 'Output raw JSON', false)
  .action((opts) => {
    const summary = runGoldenBenchmark();
    if (opts.json) {
      console.log(JSON.stringify(summary, null, 2));
    } else {
      console.log('\nRETICLE GOLDEN EVAL BENCHMARK');
      console.log('────────────────────────────────────────────────────────');
      console.log(`  Fixtures Evaluated:   ${summary.totalFixtures} (${summary.craftCount} high-craft, ${summary.slopCount} AI-slop)`);
      console.log(`  Precision:            ${(summary.precision * 100).toFixed(1)}%`);
      console.log(`  Recall:               ${(summary.recall * 100).toFixed(1)}%`);
      console.log(`  F1 Score:             ${(summary.f1 * 100).toFixed(1)}%`);
      console.log(`  False Positives:      ${summary.falsePositives}`);
      console.log(`  Avg High-Craft Score: ${summary.avgCraftScore}/100`);
      console.log(`  Avg AI-Slop Score:    ${summary.avgSlopScore}/100\n`);
      for (const c of summary.cases) {
        const mark = c.passed ? 'PASS' : 'FAIL';
        console.log(
          `  [${mark}] ${c.id.padEnd(28)} (${c.label.padEnd(5)}) score=${String(c.score).padStart(3)}/100  violations=[${c.triggeredRules.join(', ')}]`
        );
      }
      console.log('');
    }
    if (!summary.passed) {
      process.exitCode = 1;
    }
  });

program
  .command('pick')
  .description('Recommend the best Human-Taste Design Genome for a plain-English app description.')
  .argument('<description>', 'Plain-English description of your app')
  .option('--json', 'Output raw JSON', false)
  .action((description, opts) => {
    const rec = recommendGenomeForPrompt(String(description));
    if (opts.json) {
      console.log(JSON.stringify(rec, null, 2));
      return;
    }
    console.log(`\nRecommended Genome: ${rec.genome.id} (${rec.genome.name}) [${rec.confidence} confidence]`);
    console.log(`Reason:       ${rec.reason}`);
    if (rec.genome.taste) {
      console.log(`Taste:        ${rec.genome.taste.vibe} — ${rec.genome.taste.surfaceMaterial}`);
    }
    console.log(`Alternatives: ${rec.alternatives.join(', ')}`);
    console.log(`Scaffold CSS: reticle tokens --genome ${rec.genome.id}\n`);
  });

program
  .command('watch')
  .description('Watch workspace source files and re-run Reticle audit automatically on save.')
  .argument('[url]', 'Optional target URL (auto-detects localhost dev server if omitted)')
  .option('-g, --genome <id>', 'Design Genome or auto', 'auto')
  .option('--probe-states', 'Automatically probe safe modals/tabs on each rerun', false)
  .action(async (urlArg, opts) => {
    const cfg = await loadProjectConfig();
    const workspaceDir = process.cwd();
    const baseUrl = urlArg ?? cfg.baseUrl;
    const genome = String(opts.genome ?? cfg.genome ?? 'auto');
    let running = false;
    let pending = false;
    let timer: NodeJS.Timeout | undefined;

    const triggerAudit = async () => {
      if (running) {
        pending = true;
        return;
      }
      running = true;
      try {
        const report = await runLiveAudit({
          baseUrl,
          routes: cfg.routes,
          genome,
          customGenomes: cfg.customGenomes,
          autoProbe: Boolean(opts.probeStates || cfg.autoProbe),
          workspaceDir,
          outDir: cfg.outDir,
          overlay: true,
          fuzz: true,
          latch: true
        });
        console.log(formatTerminalReport(report));
      } catch (err) {
        console.error(`Reticle Watch Error: ${err instanceof Error ? err.message : String(err)}`);
      } finally {
        running = false;
        if (pending) {
          pending = false;
          void triggerAudit();
        }
      }
    };

    console.log(`Watching ${workspaceDir} for UI changes (Ctrl+C to stop)...`);
    await triggerAudit();

    fsWatch(workspaceDir, { recursive: true }, (_event, filename) => {
      if (!filename) return;
      if (/(node_modules|dist|\.git|\.reticle)[\\/]/i.test(filename)) return;
      if (!/\.(html|css|tsx|jsx|ts|js|vue|svelte)$/i.test(filename)) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        console.log(`\nChange detected in ${filename} — re-auditing...`);
        void triggerAudit();
      }, 600);
    });
  });

program
  .command('mcp')
  .description('Start the local stdio MCP server for Claude Code, Cursor, Antigravity, and Gemini CLI.')
  .action(() => {
    startMcpServer();
  });

program.parse();
