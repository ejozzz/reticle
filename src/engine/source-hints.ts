import fs from 'node:fs/promises';
import path from 'node:path';
import type { SourceLocationHint, Violation } from '../core/types.js';

const SKIP_DIRS = new Set(['node_modules', 'dist', '.git', '.reticle', 'coverage', '.next', 'build']);
const SOURCE_EXTS = new Set(['.html', '.css', '.tsx', '.jsx', '.ts', '.js', '.vue', '.svelte']);
const MAX_FILES = 200;
const MAX_FILE_BYTES = 512 * 1024;

function extractSearchTokens(selector: string): string[] {
  const tokens: string[] = [];
  const idMatch = selector.match(/#([a-zA-Z0-9_-]+)/);
  if (idMatch?.[1]) tokens.push(idMatch[1]);
  const testIdMatch = selector.match(/data-testid="([^"]+)"/);
  if (testIdMatch?.[1]) tokens.push(testIdMatch[1]);
  const classMatches = selector.match(/\.([a-zA-Z0-9_-]{3,})/g);
  if (classMatches) {
    for (const cls of classMatches.slice(0, 2)) {
      tokens.push(cls.slice(1));
    }
  }
  return Array.from(new Set(tokens));
}

async function collectSourceFiles(dir: string, acc: string[]): Promise<void> {
  if (acc.length >= MAX_FILES) return;
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    if (acc.length >= MAX_FILES) return;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      await collectSourceFiles(full, acc);
    } else if (entry.isFile() && SOURCE_EXTS.has(path.extname(entry.name).toLowerCase())) {
      acc.push(full);
    }
  }
}

/**
 * Resolves offending DOM selectors back to workspace source file:line hints so coding
 * agents and developers jump straight to the right line without manual grepping.
 */
export async function attachSourceLocationHints(
  violations: Violation[],
  workspaceDir: string
): Promise<void> {
  if (violations.length === 0) return;

  const files: string[] = [];
  await collectSourceFiles(workspaceDir, files);
  if (files.length === 0) return;

  const fileLines = new Map<string, string[]>();
  for (const f of files) {
    try {
      const stat = await fs.stat(f);
      if (stat.size > MAX_FILE_BYTES) continue;
      const content = await fs.readFile(f, 'utf8');
      fileLines.set(path.relative(workspaceDir, f).replace(/\\/g, '/'), content.split(/\r?\n/));
    } catch {
      // Skip unreadable file
    }
  }

  for (const v of violations) {
    const hints: SourceLocationHint[] = [];
    const seenKeys = new Set<string>();

    for (const sel of v.selectors) {
      if (hints.length >= 3) break;
      const tokens = extractSearchTokens(sel);
      if (tokens.length === 0) continue;

      let matched = false;
      for (const [relFile, lines] of fileLines.entries()) {
        if (matched || hints.length >= 3) break;
        for (let idx = 0; idx < lines.length; idx++) {
          const line = lines[idx]!;
          if (tokens.some((tok) => line.includes(tok))) {
            const key = `${relFile}:${idx + 1}`;
            if (!seenKeys.has(key)) {
              seenKeys.add(key);
              hints.push({ file: relFile, line: idx + 1, selector: sel });
              matched = true;
              break;
            }
          }
        }
      }
    }

    if (hints.length > 0) {
      v.sourceLocations = hints;
    }
  }
}
