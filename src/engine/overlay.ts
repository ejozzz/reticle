import type { Page } from 'playwright';
import type { DesignGenome, RouteTelemetry, Violation } from '../core/types.js';

export interface OverlayOptions {
  genome: DesignGenome;
  score: number;
  grade: string;
  telemetry: RouteTelemetry;
  violations: Violation[];
}

/**
 * Injects Reticle's optical calibration overlay onto the live Playwright page before screenshot capture:
 * - Subtle genome grid (4px/8px)
 * - Dominant vertical alignment axes (teal) with collision-free staggered tags
 * - Violation redline boxes + crisp monospace rule ID badges
 * - Bottom-right optical HUD calibration strip (keeps top header bars unobstructed)
 */
export async function injectOpticalOverlay(page: Page, opts: OverlayOptions): Promise<void> {
  const violationTargets = opts.violations.flatMap((v) =>
    v.selectors.slice(0, 3).map((sel) => ({
      id: v.id,
      severity: v.severity,
      selector: sel
    }))
  );

  // Determine dominant vertical alignment axes to draw across viewport
  const xFreq = new Map<number, number>();
  for (const b of opts.telemetry.alignmentBlocks) {
    const rx = Math.round(b.x);
    if (rx > 4 && rx < opts.telemetry.viewport.width - 20) {
      xFreq.set(rx, (xFreq.get(rx) ?? 0) + 1);
    }
  }
  const axes = Array.from(xFreq.entries())
    .filter(([, count]) => count >= 3)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([x]) => x)
    .sort((a, b) => a - b);

  await page.evaluate(
    ({ gridPx, genomeName, score, grade, axesList, targets }) => {
      const existing = document.getElementById('reticle-optical-overlay');
      if (existing) existing.remove();

      const overlay = document.createElement('div');
      overlay.id = 'reticle-optical-overlay';
      overlay.style.cssText = [
        'position: fixed',
        'inset: 0',
        'pointer-events: none',
        'z-index: 2147483647',
        'overflow: hidden',
        `background-image: linear-gradient(to right, rgba(45, 212, 191, 0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(45, 212, 191, 0.045) 1px, transparent 1px)`,
        `background-size: ${gridPx * 2}px ${gridPx * 2}px`
      ].join(';');

      // Alignment guide axes with vertical staggering so close x-coordinates never collide
      const rowLastRight = [-100, -100, -100];
      for (const x of axesList) {
        const line = document.createElement('div');
        line.style.cssText = `position:fixed;top:0;bottom:0;left:${x}px;width:1px;border-left:1px dashed rgba(45,212,191,0.55);`;
        overlay.appendChild(line);

        const tagWidth = 44;
        let chosenRow = 0;
        for (let r = 0; r < rowLastRight.length; r++) {
          if (x + 3 > rowLastRight[r]! + 4) {
            chosenRow = r;
            break;
          }
          chosenRow = (r + 1) % rowLastRight.length;
        }
        rowLastRight[chosenRow] = x + 3 + tagWidth;

        const topOffset = 4 + chosenRow * 18;
        const tag = document.createElement('div');
        tag.textContent = `x=${x}`;
        tag.style.cssText =
          `position:fixed;top:${topOffset}px;left:${x + 3}px;` +
          'font:600 9px/1 ui-monospace,monospace;color:#2DD4BF;background:rgba(11,13,16,0.88);border:1px solid rgba(45,212,191,0.35);padding:2px 4px;border-radius:3px;white-space:nowrap;';
        overlay.appendChild(tag);
      }

      // Redline bounding boxes for violating selectors
      const seenBoxes = new Set<string>();
      for (const item of targets) {
        if (item.selector === 'body' || item.selector === 'html' || item.selector === '*') continue;
        let el: Element | null = null;
        try {
          el = document.querySelector(item.selector);
        } catch {
          continue;
        }
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0 || rect.bottom < 0 || rect.top > window.innerHeight) continue;
        const key = `${Math.round(rect.left)}:${Math.round(rect.top)}:${item.id}`;
        if (seenBoxes.has(key)) continue;
        seenBoxes.add(key);

        const color =
          item.severity === 'critical' ? '#F43F5E' : item.severity === 'major' ? '#F59E0B' : '#38BDF8';

        const box = document.createElement('div');
        box.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px;border:1.5px solid ${color};background:${color}14;box-sizing:border-box;`;

        const badge = document.createElement('div');
        badge.textContent = `${item.id} · ${Math.round(rect.width)}×${Math.round(rect.height)}`;
        const badgeTop = rect.top < 20 ? 2 : -16;
        badge.style.cssText = `position:absolute;top:${badgeTop}px;left:0;font:600 9px/1 ui-monospace,monospace;color:#0B0D10;background:${color};padding:2px 5px;border-radius:2px;white-space:nowrap;`;
        box.appendChild(badge);
        overlay.appendChild(box);
      }

      // Precision HUD pill pinned bottom-right to avoid colliding with top app headers/timestamps
      const hud = document.createElement('div');
      hud.style.cssText =
        'position:fixed;bottom:12px;right:12px;background:rgba(11,13,16,0.92);color:#E8EDF4;border:1px solid #2DD4BF;border-radius:6px;padding:6px 10px;font:600 11px/1.3 ui-monospace,monospace;display:flex;gap:10px;align-items:center;box-shadow:0 4px 16px rgba(0,0,0,0.45);';
      hud.innerHTML = `<span style="color:#2DD4BF">RETICLE</span><span>${genomeName}</span><span>GRID ${gridPx}px</span><span>SCORE ${score}/100 (${grade})</span>`;
      overlay.appendChild(hud);

      document.body.appendChild(overlay);
    },
    {
      gridPx: opts.genome.spacing.baseUnitPx,
      genomeName: opts.genome.id,
      score: opts.score,
      grade: opts.grade,
      axesList: axes,
      targets: violationTargets
    }
  );
}

export async function removeOpticalOverlay(page: Page): Promise<void> {
  await page.evaluate(() => {
    const existing = document.getElementById('reticle-optical-overlay');
    if (existing) existing.remove();
  });
}
