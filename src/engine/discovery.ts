import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import type { ReticleConfig } from '../core/types.js';

export const COMMON_DEV_PORTS = [5173, 3000, 4200, 5174, 4173, 4321, 3001, 5175, 5190];

export interface DiscoveredServer {
  url: string;
  source: 'config' | 'auto-detected';
  port?: number;
}

function probeHttpHtml(url: string, timeoutMs = 600): Promise<{ ok: boolean; isHtml: boolean }> {
  return new Promise((resolve) => {
    const req = http.get(url, { timeout: timeoutMs }, (res) => {
      const status = res.statusCode ?? 500;
      const contentType = String(res.headers['content-type'] ?? '').toLowerCase();
      res.resume();
      resolve({
        ok: status >= 200 && status < 400,
        isHtml: contentType.includes('text/html') || contentType.includes('application/xhtml')
      });
    });

    req.on('timeout', () => {
      req.destroy();
      resolve({ ok: false, isHtml: false });
    });
    req.on('error', () => {
      resolve({ ok: false, isHtml: false });
    });
  });
}

/**
 * Automatically finds a target web app URL without requiring the user to type localhost ports:
 * 1. Checks reticle.config.json in workspaceDir (if baseUrl is configured).
 * 2. Probes common local dev server ports in parallel, preferring HTML apps over raw JSON APIs.
 */
export async function discoverLocalDevServer(
  workspaceDir = process.cwd(),
  ports: number[] = COMMON_DEV_PORTS
): Promise<DiscoveredServer> {
  // 1. Check reticle.config.json first
  try {
    const raw = await fs.readFile(path.join(workspaceDir, 'reticle.config.json'), 'utf8');
    const cfg = JSON.parse(raw) as ReticleConfig;
    if (cfg.baseUrl && cfg.baseUrl.trim()) {
      return { url: cfg.baseUrl.trim(), source: 'config' };
    }
  } catch {
    // No config file; fall through to port probing
  }

  // 2. Probe common local dev server ports in parallel
  const checks = await Promise.all(
    ports.map(async (port) => {
      const url = `http://127.0.0.1:${port}`;
      const result = await probeHttpHtml(url);
      return { port, url: `http://localhost:${port}`, ...result };
    })
  );

  // Prefer servers explicitly serving HTML (avoid picking up a JSON backend API on port 3000/8000)
  const htmlHit = checks.find((c) => c.ok && c.isHtml);
  if (htmlHit) {
    return { url: htmlHit.url, source: 'auto-detected', port: htmlHit.port };
  }

  const anyHit = checks.find((c) => c.ok);
  if (anyHit) {
    return { url: anyHit.url, source: 'auto-detected', port: anyHit.port };
  }

  throw new Error(
    `No running local frontend detected (checked ports ${ports.join(', ')}). Start your frontend dev server first or pass a URL directly (e.g. "reticle http://localhost:5173" or "reticle http://localhost:8080").`
  );
}
