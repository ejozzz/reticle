import type { Page } from 'playwright';
import type { FuzzDiagnostics } from '../core/types.js';

const HOSTILE_TOKEN = 'EnterpriseTelemetryClusterIdentifier_0000000099482_UNBROKEN';

/**
 * Runs live viewport sweeps (1440px, 1280px, cramped 900px split-screen), checks for dead/blank
 * empty data containers, and mutates ONLY leaf Text nodes with a hostile 48+ char unbroken string
 * so child SVG icons, badges, and framework listeners remain completely intact.
 */
export async function runHostileFuzzPass(page: Page): Promise<FuzzDiagnostics> {
  const originalViewport = page.viewportSize() ?? { width: 1440, height: 900 };
  const sweeps = [
    { width: 1440, height: 900 },
    { width: 1280, height: 720 },
    { width: 900, height: 720 },
    { width: 390, height: 844 }
  ];

  const viewportSweeps: FuzzDiagnostics['viewportSweeps'] = [];
  let splitScreenOverflowPx = 0;
  let mobileOverflowPx = 0;
  let mobileSmallTargets: NonNullable<FuzzDiagnostics['mobileSmallTargets']> = [];

  for (const vp of sweeps) {
    await page.setViewportSize(vp);
    await page.waitForTimeout(100);
    const overflow = await page.evaluate(() => {
      return Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
    });
    viewportSweeps.push({ width: vp.width, height: vp.height, horizontalOverflowPx: overflow });
    if (vp.width === 900) {
      splitScreenOverflowPx = overflow;
    }
    if (vp.width === 390) {
      mobileOverflowPx = overflow;
      mobileSmallTargets = await page.evaluate(() => {
        const list: Array<{ selector: string; tag: string; width: number; height: number }> = [];
        const controls = Array.from(document.querySelectorAll('button, input:not([type="hidden"]), select'));
        for (const el of controls) {
          if (el.hasAttribute('disabled')) continue;
          const style = window.getComputedStyle(el);
          if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) < 0.05) continue;
          const rect = el.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) continue;
          if (rect.height < 28 && list.length < 10) {
            const tag = el.tagName.toLowerCase();
            const sel = el.id ? `${tag}#${el.id}` : tag;
            list.push({ selector: sel, tag, width: Math.round(rect.width), height: Math.round(rect.height) });
          }
        }
        return list;
      });
    }
  }

  // Restore viewport before hostile string injection
  await page.setViewportSize(originalViewport);
  await page.waitForTimeout(80);

  const fuzzResult = await page.evaluate((hostile) => {
    function findFirstTextNode(root: Element): Text | null {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let current = walker.nextNode();
      while (current) {
        if ((current.nodeValue ?? '').trim().length > 0) {
          return current as Text;
        }
        current = walker.nextNode();
      }
      return null;
    }

    function buildSelector(el: Element): string {
      const tag = el.tagName.toLowerCase();
      if (el.id) return `${tag}#${el.id}`;
      const cls =
        typeof el.className === 'string'
          ? el.className
              .trim()
              .split(/\s+/)
              .filter((c) => c && !c.includes(':') && c.length < 32)
              .slice(0, 2)
          : [];
      return cls.length > 0 ? `${tag}.${cls.join('.')}` : tag;
    }

    // 1. Check whether visible data tables/lists render dead blank boxes without empty-state guidance
    const dataContainers = Array.from(document.querySelectorAll('tbody, [role="list"], [data-empty-state]'));
    let deadEmptyContainers = 0;
    for (const container of dataContainers) {
      const style = window.getComputedStyle(container);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      const rect = container.getBoundingClientRect();
      if (rect.width >= 120 && rect.height >= 40 && (container.textContent ?? '').trim().length === 0) {
        deadEmptyContainers++;
      }
    }

    // 2. Inject hostile unbroken string into leaf text nodes only (preserves SVG icons & nested DOM)
    const candidates = Array.from(document.querySelectorAll('h1, h2, h3, td, button, nav a'))
      .filter((el) => {
        const rect = el.getBoundingClientRect();
        return rect.width > 20 && rect.height > 12 && findFirstTextNode(el) !== null;
      })
      .slice(0, 12);

    const originals: Array<{ el: Element; node: Text; text: string }> = [];
    const seenNodes = new Set<Text>();
    for (const el of candidates) {
      const textNode = findFirstTextNode(el);
      if (!textNode || seenNodes.has(textNode)) continue;
      seenNodes.add(textNode);
      originals.push({ el, node: textNode, text: textNode.nodeValue ?? '' });
      textNode.nodeValue = hostile;
    }

    const overflowSelectors: string[] = [];
    for (const { el } of originals) {
      const style = window.getComputedStyle(el);
      const allowsClip =
        style.overflowX === 'hidden' ||
        style.overflowX === 'auto' ||
        style.overflowX === 'scroll' ||
        style.textOverflow === 'ellipsis' ||
        style.overflowWrap === 'anywhere' ||
        style.overflowWrap === 'break-word' ||
        style.wordBreak === 'break-all' ||
        style.wordBreak === 'break-word';
      const parent = el.parentElement;
      const parentStyle = parent ? window.getComputedStyle(parent) : null;
      const parentClips =
        parentStyle !== null &&
        (parentStyle.overflowX === 'hidden' ||
          parentStyle.overflowX === 'auto' ||
          parentStyle.overflowX === 'scroll');
      const parentRect = parent ? parent.getBoundingClientRect() : null;
      const rect = el.getBoundingClientRect();

      const spillsParent = !parentClips && parentRect ? rect.right > parentRect.right + 4 : false;
      const spillsSelf = !allowsClip && el.scrollWidth > el.clientWidth + 4;

      if (spillsParent || spillsSelf) {
        overflowSelectors.push(buildSelector(el));
      }
    }

    // Restore original leaf text nodes immediately
    for (const item of originals) {
      item.node.nodeValue = item.text;
    }

    return {
      overflowTriggeredCount: overflowSelectors.length,
      overflowSelectors: Array.from(new Set(overflowSelectors)),
      emptyStateHandled: deadEmptyContainers === 0
    };
  }, HOSTILE_TOKEN);

  return {
    overflowTriggeredCount: fuzzResult.overflowTriggeredCount,
    overflowSelectors: fuzzResult.overflowSelectors,
    emptyStateHandled: fuzzResult.emptyStateHandled,
    splitScreenOverflowPx,
    mobileOverflowPx,
    mobileSmallTargets,
    viewportSweeps
  };
}
