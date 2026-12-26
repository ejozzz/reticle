#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import {
  GENOME_IDS,
  generateGenomeStarterTokens,
  listGenomes,
  recommendGenomeForPrompt,
  resolveGenome
} from '../core/genomes.js';
import { loadLatchState } from '../core/latch.js';
import type { AuditReport, GenomeId, GenomeSelection, JourneyStep } from '../core/types.js';
import { buildCriticPrompt } from '../engine/critic-pack.js';
import { runLiveAudit } from '../engine/runner.js';
import { formatMarkdownReport } from '../report/markdown.js';

interface JsonRpcRequest {
  jsonrpc: '2.0';
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

const SERVER_INFO = {
  name: 'reticle-mcp',
  version: '0.3.0'
};

const TOOLS = [
  {
    name: 'reticle_audit',
    description:
      'Zero-config visual & UI craft auditor. Call with no arguments (or just workspaceDir) to auto-detect the running local app and best Design Genome, capture optical overlays, fuzz overflow/empty states, enforce regression latching, and return the exact next phase to fix.',
    inputSchema: {
      type: 'object',
      properties: {
        baseUrl: {
          type: 'string',
          description: 'Optional URL (e.g. http://localhost:5190). Omit to auto-detect running local dev server or read reticle.config.json.'
        },
        routes: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional routes to audit relative to baseUrl (omit to audit baseUrl directly)'
        },
        genome: {
          type: 'string',
          enum: ['auto', ...GENOME_IDS],
          description: 'Design Genome (default: "auto" — infers the best genome from the live page automatically)'
        },
        overlay: { type: 'boolean', description: 'Capture optical telemetry overlay + 2x landmark crops (default: true)' },
        fuzz: { type: 'boolean', description: 'Run hostile data & 900px split-screen fuzz pass (default: true)' },
        latch: { type: 'boolean', description: 'Enforce monotonic regression latching against .reticle/latch.json (default: true)' },
        workspaceDir: { type: 'string', description: 'Project root directory for resolving reticle.config.json, .reticle/reports, and .reticle/latch.json' },
        outDir: { type: 'string', description: 'Optional output directory for screenshots & HTML report' },
        referenceDir: { type: 'string', description: 'Optional directory of gold-standard reference PNGs for pairwise pixel diffing' },
        autoProbe: { type: 'boolean', description: 'Automatically discover & audit safe modal/tab states (default: false)' },
        journeys: {
          type: 'array',
          description: 'Optional interactive click-journey steps (click/fill/press/wait) to audit modals, drawers, and states',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              action: { type: 'string', enum: ['click', 'fill', 'press', 'wait'] },
              selector: { type: 'string' },
              value: { type: 'string' },
              key: { type: 'string' },
              waitMs: { type: 'number' }
            }
          }
        }
      }
    }
  },
  {
    name: 'reticle_inspect_genome',
    description:
      'Inspect exact mathematical token bounds (spacing grid, typography scale, OKLCH chroma budget, motion physics) for a Reticle Design Genome or list all genomes.',
    inputSchema: {
      type: 'object',
      properties: {
        genome: {
          type: 'string',
          enum: [...GENOME_IDS],
          description: 'Optional genome ID; omit to return all genomes.'
        }
      }
    }
  },
  {
    name: 'reticle_scaffold_tokens',
    description:
      'Generate ready-to-paste OKLCH CSS custom properties, typography scale, spacing tokens, motion timings, and :focus-visible rules calibrated for a brand-new app so it passes Reticle craft rules from Commit 1.',
    inputSchema: {
      type: 'object',
      properties: {
        genome: {
          type: 'string',
          enum: [...GENOME_IDS],
          description: 'Target Design Genome for the new app (default: tactile-light)'
        }
      }
    }
  },
  {
    name: 'reticle_check_latch',
    description: 'Read the persisted regression latch baseline (.reticle/latch.json) for a workspace.',
    inputSchema: {
      type: 'object',
      properties: {
        workspaceDir: { type: 'string', description: 'Optional project root directory (default: process.cwd())' },
        latchPath: { type: 'string', description: 'Optional explicit path to latch.json' }
      }
    }
  },
  {
    name: 'reticle_get_patch_plan',
    description: 'Retrieve the dependency-ordered 4-phase Repair DAG from the latest audit-report.json.',
    inputSchema: {
      type: 'object',
      properties: {
        workspaceDir: { type: 'string', description: 'Optional project root directory (default: process.cwd())' },
        reportPath: { type: 'string', description: 'Optional explicit path to audit-report.json' }
      }
    }
  },
  {
    name: 'reticle_recommend_genome',
    description:
      'Recommend the best Human-Taste Design Genome (out of 12) for a plain-English app description so brand-new apps get tailored aesthetics instead of generic defaults.',
    inputSchema: {
      type: 'object',
      properties: {
        description: {
          type: 'string',
          description: 'Plain-English description of the app (e.g. "restaurant counter POS", "expense tracker ledger", "audio synthesizer")'
        }
      },
      required: ['description']
    }
  },
  {
    name: 'reticle_get_critic_prompt',
    description: 'Generate the zero-context Hostile Visual Critic prompt bundle referencing the latest optical overlay and 2x landmark crops.',
    inputSchema: {
      type: 'object',
      properties: {
        workspaceDir: { type: 'string', description: 'Optional project root directory (default: process.cwd())' },
        reportPath: { type: 'string', description: 'Optional explicit path to audit-report.json' },
        referenceDir: { type: 'string', description: 'Optional directory of gold-standard reference slices for pairwise diffing' }
      }
    }
  }
];

function send(msg: Record<string, unknown>): void {
  process.stdout.write(`${JSON.stringify(msg)}\n`);
}

function resolveWorkspaceDir(args: Record<string, unknown>): string {
  return typeof args.workspaceDir === 'string' && args.workspaceDir.trim()
    ? path.resolve(args.workspaceDir)
    : process.cwd();
}

async function handleToolCall(name: string, args: Record<string, unknown>) {
  const workspaceDir = resolveWorkspaceDir(args);

  if (name === 'reticle_inspect_genome') {
    const data = args.genome ? resolveGenome(String(args.genome)) : listGenomes();
    return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
  }

  if (name === 'reticle_scaffold_tokens') {
    const id = (typeof args.genome === 'string' ? args.genome : 'tactile-light') as GenomeId;
    const { genome, css } = generateGenomeStarterTokens(id);
    return {
      content: [
        {
          type: 'text',
          text: `# Reticle Starter Tokens — \`${genome.id}\` (${genome.name})\n\nDrop into your global stylesheet (\`index.css\` / \`globals.css\`) before building components:\n\n\`\`\`css\n${css}\n\`\`\``
        }
      ]
    };
  }

  if (name === 'reticle_check_latch') {
    const latchPath =
      typeof args.latchPath === 'string'
        ? path.resolve(workspaceDir, args.latchPath)
        : path.join(workspaceDir, '.reticle', 'latch.json');
    const state = await loadLatchState(latchPath);
    return {
      content: [
        {
          type: 'text',
          text: state
            ? JSON.stringify(state, null, 2)
            : `No latch baseline found at ${latchPath}. Run reticle_audit with latch=true to establish one.`
        }
      ]
    };
  }

  if (name === 'reticle_get_patch_plan') {
    const reportPath =
      typeof args.reportPath === 'string'
        ? path.resolve(workspaceDir, args.reportPath)
        : path.join(workspaceDir, '.reticle', 'reports', 'audit-report.json');
    const raw = await fs.readFile(reportPath, 'utf8');
    const report = JSON.parse(raw) as AuditReport;
    return { content: [{ type: 'text', text: JSON.stringify(report.patchPlan, null, 2) }] };
  }

  if (name === 'reticle_get_critic_prompt') {
    const reportPath =
      typeof args.reportPath === 'string'
        ? path.resolve(workspaceDir, args.reportPath)
        : path.join(workspaceDir, '.reticle', 'reports', 'audit-report.json');
    const raw = await fs.readFile(reportPath, 'utf8');
    const report = JSON.parse(raw) as AuditReport;
    const prompt = buildCriticPrompt(
      report,
      typeof args.referenceDir === 'string' ? args.referenceDir : undefined
    );
    return { content: [{ type: 'text', text: prompt }] };
  }

  if (name === 'reticle_recommend_genome') {
    const desc = typeof args.description === 'string' ? args.description : '';
    const rec = recommendGenomeForPrompt(desc);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              recommended: rec.genome.id,
              name: rec.genome.name,
              confidence: rec.confidence,
              reason: rec.reason,
              alternatives: rec.alternatives,
              taste: rec.genome.taste
            },
            null,
            2
          )
        }
      ]
    };
  }

  if (name === 'reticle_audit') {
    const baseUrl =
      typeof args.baseUrl === 'string' && args.baseUrl.trim() ? args.baseUrl.trim() : undefined;
    const outDir =
      typeof args.outDir === 'string'
        ? path.resolve(workspaceDir, args.outDir)
        : path.join(workspaceDir, '.reticle', 'reports');
    const latchPath = path.join(workspaceDir, '.reticle', 'latch.json');
    const routes =
      Array.isArray(args.routes) && args.routes.length > 0 ? args.routes.map(String) : undefined;
    const genome: GenomeSelection =
      typeof args.genome === 'string' ? (args.genome as GenomeSelection) : 'auto';

    const journeys = Array.isArray(args.journeys) ? (args.journeys as JourneyStep[]) : undefined;
    const referenceDir = typeof args.referenceDir === 'string' ? args.referenceDir : undefined;

    const report = await runLiveAudit({
      baseUrl,
      routes,
      genome,
      journeys,
      autoProbe: Boolean(args.autoProbe),
      referenceDir,
      workspaceDir,
      overlay: args.overlay !== false,
      fuzz: args.fuzz !== false,
      latch: args.latch !== false,
      latchPath,
      outDir
    });
    return {
      content: [
        {
          type: 'text',
          text: `${formatMarkdownReport(report)}\n\nArtifacts:\n- HTML Report: ${report.htmlReportPath ?? 'n/a'}\n- Critic Pack: ${report.criticPackPath ?? 'n/a'}`
        }
      ]
    };
  }

  throw new Error(`Unknown tool: ${name}`);
}

export function startMcpServer(): void {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });

  rl.on('line', async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;

    let req: JsonRpcRequest;
    try {
      req = JSON.parse(trimmed) as JsonRpcRequest;
    } catch {
      send({
        jsonrpc: '2.0',
        id: null,
        error: { code: -32700, message: 'Parse error' }
      });
      return;
    }

    // Notifications without id receive no response
    if (req.id === undefined || req.id === null) {
      return;
    }

    try {
      if (req.method === 'initialize') {
        send({
          jsonrpc: '2.0',
          id: req.id,
          result: {
            protocolVersion: '2024-11-05',
            capabilities: { tools: {} },
            serverInfo: SERVER_INFO
          }
        });
        return;
      }

      if (req.method === 'ping') {
        send({ jsonrpc: '2.0', id: req.id, result: {} });
        return;
      }

      if (req.method === 'tools/list') {
        send({ jsonrpc: '2.0', id: req.id, result: { tools: TOOLS } });
        return;
      }

      if (req.method === 'tools/call') {
        const params = req.params ?? {};
        const name = String(params.name ?? '');
        const args = (params.arguments as Record<string, unknown> | undefined) ?? {};
        try {
          const result = await handleToolCall(name, args);
          send({ jsonrpc: '2.0', id: req.id, result });
        } catch (toolErr) {
          send({
            jsonrpc: '2.0',
            id: req.id,
            result: {
              content: [
                {
                  type: 'text',
                  text: `Error executing ${name}: ${toolErr instanceof Error ? toolErr.message : String(toolErr)}`
                }
              ],
              isError: true
            }
          });
        }
        return;
      }

      send({
        jsonrpc: '2.0',
        id: req.id,
        error: { code: -32601, message: `Method not found: ${req.method}` }
      });
    } catch (err) {
      send({
        jsonrpc: '2.0',
        id: req.id,
        error: {
          code: -32000,
          message: err instanceof Error ? err.message : String(err)
        }
      });
    }
  });
}

// Run directly when invoked as CLI entrypoint
const currentFile = fileURLToPath(import.meta.url);
const entryArg = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (entryArg === currentFile || process.argv[1]?.endsWith('reticle-mcp')) {
  startMcpServer();
}
