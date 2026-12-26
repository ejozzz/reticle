import type { RouteTelemetry } from '../core/types.js';

export interface ProbePayload {
  route: string;
  url: string;
  viewport: { width: number; height: number };
  cls: number;
  firstMeaningfulMs: number;
}

/**
 * Executed inside the browser context via Playwright `page.evaluate`.
 * Extracts deterministic DOM geometry, typography scale, resolved colors (including CSS Color 4
 * oklch/oklab/hsl/color(srgb)), alignment axes, card nesting depth, primary CTAs, motion physics,
 * media health, and semantic landmarks.
 */
export function browserDomProbe(payload: ProbePayload): RouteTelemetry {
  const PLACEHOLDER_REGEX =
    /\b(lorem ipsum|dolor sit amet|acme corp|sample item|placeholder text|coming soon|tbd)\b/i;
  const DEFAULT_TITLE_REGEX = /^(vite \+ react|react app|next\.js|create next app|vue app|document)$/i;

  // Browser-native CSS Color 4 -> RGBA normalizer using a cached 1x1 canvas pixel readout.
  // Handles oklch(), oklab(), hsl(), color(srgb ...), color(display-p3 ...), color-mix(), etc.
  const colorCache = new Map<string, { r: number; g: number; b: number; a: number } | null>();
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = 1;
  colorCanvas.height = 1;
  const colorCtx = colorCanvas.getContext('2d', { willReadFrequently: true });

  function resolveRgba(cssColor: string): { r: number; g: number; b: number; a: number } | null {
    if (!cssColor) return null;
    const cached = colorCache.get(cssColor);
    if (cached !== undefined) return cached;

    if (cssColor === 'transparent' || cssColor === 'rgba(0, 0, 0, 0)') {
      const zero = { r: 0, g: 0, b: 0, a: 0 };
      colorCache.set(cssColor, zero);
      return zero;
    }

    const rgbMatch = cssColor.match(
      /^rgba?\(\s*([0-9.]+)\s*,\s*([0-9.]+)\s*,\s*([0-9.]+)(?:\s*,\s*([0-9.]+))?\s*\)$/i
    );
    if (rgbMatch) {
      const parsed = {
        r: parseFloat(rgbMatch[1]!),
        g: parseFloat(rgbMatch[2]!),
        b: parseFloat(rgbMatch[3]!),
        a: rgbMatch[4] !== undefined ? parseFloat(rgbMatch[4]) : 1
      };
      colorCache.set(cssColor, parsed);
      return parsed;
    }

    if (!colorCtx) {
      colorCache.set(cssColor, null);
      return null;
    }

    try {
      colorCtx.clearRect(0, 0, 1, 1);
      colorCtx.fillStyle = 'rgba(0, 0, 0, 0)';
      colorCtx.fillStyle = cssColor;
      colorCtx.fillRect(0, 0, 1, 1);
      const data = colorCtx.getImageData(0, 0, 1, 1).data;
      const parsed = {
        r: data[0] ?? 0,
        g: data[1] ?? 0,
        b: data[2] ?? 0,
        a: (data[3] ?? 0) / 255
      };
      colorCache.set(cssColor, parsed);
      return parsed;
    } catch {
      colorCache.set(cssColor, null);
      return null;
    }
  }

  function normalizeColorString(cssColor: string): string {
    // Keep standard rgb/rgba/oklch strings directly; convert exotic color-mix/lab/lch via canvas RGBA
    const lower = cssColor.trim().toLowerCase();
    if (
      lower.startsWith('rgb') ||
      lower.startsWith('oklch(') ||
      lower.startsWith('oklab(') ||
      lower.startsWith('hsl') ||
      lower.startsWith('color(srgb') ||
      lower.startsWith('color(display-p3')
    ) {
      return cssColor;
    }
    const rgba = resolveRgba(cssColor);
    if (!rgba) return cssColor;
    if (rgba.a >= 0.995) {
      return `rgb(${Math.round(rgba.r)}, ${Math.round(rgba.g)}, ${Math.round(rgba.b)})`;
    }
    return `rgba(${Math.round(rgba.r)}, ${Math.round(rgba.g)}, ${Math.round(rgba.b)}, ${rgba.a.toFixed(3)})`;
  }

  function buildSelector(el: Element): string {
    const tag = el.tagName.toLowerCase();
    if (el.id) return `${tag}#${el.id}`;
    const testId = el.getAttribute('data-testid');
    if (testId) return `${tag}[data-testid="${testId}"]`;
    const cls =
      typeof el.className === 'string'
        ? el.className
            .trim()
            .split(/\s+/)
            .filter((c) => c && !c.includes(':') && c.length < 32)
            .slice(0, 2)
        : [];
    if (cls.length > 0) return `${tag}.${cls.join('.')}`;
    return tag;
  }

  function isVisible(el: Element): boolean {
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) < 0.05) {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0.5 && rect.height > 0.5;
  }

  function isTransparentColor(bg: string): boolean {
    if (!bg || bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)') return true;
    const parsed = resolveRgba(bg);
    return parsed ? parsed.a < 0.08 : false;
  }

  function resolveEffectiveBackground(el: Element): string {
    let curr: Element | null = el;
    while (curr) {
      const bg = window.getComputedStyle(curr).backgroundColor;
      if (!isTransparentColor(bg)) return normalizeColorString(bg);
      curr = curr.parentElement;
    }
    const bodyBg = window.getComputedStyle(document.body).backgroundColor;
    if (!isTransparentColor(bodyBg)) return normalizeColorString(bodyBg);
    return 'rgb(255, 255, 255)';
  }

  function parseMaxShadowBlur(boxShadow: string): number {
    if (!boxShadow || boxShadow === 'none') return 0;
    let maxBlur = 0;
    const parts = boxShadow.split(/,(?![^(]*\))/);
    for (const part of parts) {
      const pxMatches = part.match(/-?\d+(?:\.\d+)?px/g);
      if (pxMatches && pxMatches.length >= 3) {
        const blur = Math.abs(parseFloat(pxMatches[2]!));
        if (blur > maxBlur) maxBlur = blur;
      }
    }
    return maxBlur;
  }

  function looksLikeCard(el: Element, style: CSSStyleDeclaration): boolean {
    const tag = el.tagName.toLowerCase();
    if (
      [
        'html',
        'body',
        'main',
        'header',
        'nav',
        'footer',
        'button',
        'a',
        'input',
        'select',
        'textarea',
        'table',
        'tr',
        'td',
        'th'
      ].includes(tag)
    ) {
      return false;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width < 120 || rect.height < 56) return false;
    if (rect.width > window.innerWidth * 0.96 && rect.height > window.innerHeight * 0.85) return false;

    const borderTop = parseFloat(style.borderTopWidth) || 0;
    const borderBottom = parseFloat(style.borderBottomWidth) || 0;
    const borderLeft = parseFloat(style.borderLeftWidth) || 0;
    const borderRight = parseFloat(style.borderRightWidth) || 0;
    const hasFullBorder =
      borderTop >= 1 &&
      borderBottom >= 1 &&
      borderLeft >= 1 &&
      borderRight >= 1 &&
      !isTransparentColor(style.borderTopColor);

    const hasShadow = style.boxShadow !== 'none' && parseMaxShadowBlur(style.boxShadow) >= 4;
    const hasRadius = (parseFloat(style.borderRadius) || 0) >= 4;
    const hasOwnBg = !isTransparentColor(style.backgroundColor);
    const parentBg = el.parentElement ? resolveEffectiveBackground(el.parentElement) : '';
    const contrastsParent = hasOwnBg && normalizeColorString(style.backgroundColor) !== parentBg;

    return (
      (hasFullBorder && hasRadius) ||
      (hasShadow && hasOwnBg) ||
      (contrastsParent && hasRadius && (hasFullBorder || hasShadow))
    );
  }

  function isSaturatedFill(bg: string): boolean {
    const parsed = resolveRgba(bg);
    if (!parsed || parsed.a < 0.25) return false;
    const spread = Math.max(parsed.r, parsed.g, parsed.b) - Math.min(parsed.r, parsed.g, parsed.b);
    return spread >= 48;
  }

  const openModalDialog =
    Array.from(document.querySelectorAll('dialog[open], [role="dialog"][aria-modal="true"]')).find((d) =>
      isVisible(d)
    ) ?? null;

  const allElements = Array.from(document.querySelectorAll('*')).filter(
    (el) => el.id !== 'reticle-optical-overlay' && !el.closest('#reticle-optical-overlay')
  );

  const spacingSamples: RouteTelemetry['spacingSamples'] = [];
  const typographySamples: RouteTelemetry['typographySamples'] = [];
  const contrastSamples: RouteTelemetry['contrastSamples'] = [];
  const accentSamples: RouteTelemetry['accentSamples'] = [];
  const alignmentBlocks: RouteTelemetry['alignmentBlocks'] = [];
  const cards: RouteTelemetry['cards'] = [];
  const primaryCtas: RouteTelemetry['primaryCtas'] = [];
  const gradients: RouteTelemetry['gradients'] = [];
  const transitions: RouteTelemetry['transitions'] = [];
  const focusSamples: RouteTelemetry['focusSamples'] = [];
  const mediaSamples: RouteTelemetry['mediaSamples'] = [];
  const borderRadiiPx: number[] = [];
  const shadowSignatures: string[] = [];
  const iconStrokeWidths: number[] = [];
  const placeholderHits: RouteTelemetry['placeholderHits'] = [];
  const landmarks: RouteTelemetry['landmarks'] = [];
  const clippedElements: NonNullable<RouteTelemetry['clippedElements']> = [];
  const overlapHits: NonNullable<RouteTelemetry['overlapHits']> = [];
  const smallTargets: NonNullable<RouteTelemetry['smallTargets']> = [];
  const missingAccessibleNames: string[] = [];
  const unlabelledInputs: string[] = [];
  const headingLevels: Array<{ level: number; selector: string }> = [];
  const surfaceSet = new Set<string>();
  const overlapCandidates: Array<{ el: Element; selector: string; rect: DOMRect }> = [];

  const cardElements = new Set<Element>();

  if (DEFAULT_TITLE_REGEX.test(document.title.trim())) {
    placeholderHits.push({ selector: 'title', matched: document.title.trim() });
  }

  // First pass: detect card nodes for nesting depth calculations
  for (const el of allElements) {
    if (!isVisible(el)) continue;
    const style = window.getComputedStyle(el);
    if (looksLikeCard(el, style)) {
      cardElements.add(el);
    }
  }

  // Grid sampling canvas (32x20) to estimate above-the-fold meaningful ink ratio
  const GRID_X = 32;
  const GRID_Y = 20;
  const occupiedCells = new Set<string>();
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  const SPACING_PROPS: Array<keyof CSSStyleDeclaration> = [
    'paddingTop',
    'paddingRight',
    'paddingBottom',
    'paddingLeft',
    'rowGap',
    'columnGap'
  ];

  const sampledLimit = 350;
  let inspected = 0;

  for (const el of allElements) {
    if (!isVisible(el)) continue;
    inspected++;
    const tag = el.tagName.toLowerCase();
    const style = window.getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    const selector = buildSelector(el);

    if (!isTransparentColor(style.backgroundColor)) {
      surfaceSet.add(normalizeColorString(style.backgroundColor));
    }

    // 1. Spacing samples
    if (inspected <= sampledLimit && !['svg', 'path', 'circle', 'line', 'rect', 'g'].includes(tag)) {
      for (const prop of SPACING_PROPS) {
        const val = parseFloat(String(style[prop]));
        if (!Number.isNaN(val) && val > 0 && val <= 160) {
          spacingSamples.push({ selector, property: String(prop), px: val });
        }
      }
    }

    // 2. Direct text checks (Typography, Contrast, Placeholders, Ink density)
    const directText = Array.from(el.childNodes)
      .filter((n) => n.nodeType === Node.TEXT_NODE)
      .map((n) => (n.textContent ?? '').trim())
      .join(' ')
      .trim();

    if (directText.length > 0 && !['script', 'style', 'noscript'].includes(tag)) {
      const fontSizePx = parseFloat(style.fontSize) || 14;
      const fontWeight = parseInt(style.fontWeight, 10) || 400;
      const lineHeightPx = parseFloat(style.lineHeight) || fontSizePx * 1.4;

      if (typographySamples.length < 180) {
        typographySamples.push({
          selector,
          tag,
          fontSizePx,
          fontWeight,
          fontFamily: style.fontFamily,
          lineHeightPx,
          textSample: directText.slice(0, 60)
        });
      }

      if (contrastSamples.length < 160) {
        const bg = resolveEffectiveBackground(el);
        const isLargeText = fontSizePx >= 24 || (fontSizePx >= 18.66 && fontWeight >= 700);
        contrastSamples.push({
          selector,
          textSample: directText.slice(0, 48),
          foreground: normalizeColorString(style.color),
          background: bg,
          fontSizePx,
          fontWeight,
          isLargeText
        });
      }

      const match = directText.match(PLACEHOLDER_REGEX);
      if (match && placeholderHits.length < 20) {
        placeholderHits.push({ selector, matched: match[0] });
      }

      // Mark viewport ink cells for meaningful text inside initial viewport
      if (rect.bottom > 0 && rect.top < vh && rect.right > 0 && rect.left < vw) {
        const x0 = Math.max(0, Math.floor((rect.left / vw) * GRID_X));
        const x1 = Math.min(GRID_X - 1, Math.floor((rect.right / vw) * GRID_X));
        const y0 = Math.max(0, Math.floor((rect.top / vh) * GRID_Y));
        const y1 = Math.min(GRID_Y - 1, Math.floor((rect.bottom / vh) * GRID_Y));
        for (let gx = x0; gx <= x1; gx++) {
          for (let gy = y0; gy <= y1; gy++) {
            occupiedCells.add(`${gx}:${gy}`);
          }
        }
      }
    }

    // 3. Accent colors (interactive controls, badges, colored fills)
    if (accentSamples.length < 150) {
      if (['button', 'a', 'input', 'span', 'div'].includes(tag)) {
        if (!isTransparentColor(style.backgroundColor) && isSaturatedFill(style.backgroundColor)) {
          accentSamples.push({
            selector,
            property: 'backgroundColor',
            color: normalizeColorString(style.backgroundColor)
          });
        }
        if (['a', 'button'].includes(tag) && isSaturatedFill(style.color)) {
          accentSamples.push({
            selector,
            property: 'color',
            color: normalizeColorString(style.color)
          });
        }
      }
    }

    // 4. Alignment blocks inside parent containers
    if (
      el.parentElement &&
      ['section', 'article', 'div', 'h1', 'h2', 'h3', 'p', 'table', 'form', 'header'].includes(tag) &&
      rect.width >= 100 &&
      rect.height >= 20 &&
      alignmentBlocks.length < 220
    ) {
      alignmentBlocks.push({
        selector,
        containerSelector: buildSelector(el.parentElement),
        x: rect.left,
        y: rect.top,
        width: rect.width,
        height: rect.height
      });
    }

    // 5. Cards & nesting depth
    if (cardElements.has(el)) {
      let depth = 1;
      let ancestor = el.parentElement;
      while (ancestor) {
        if (cardElements.has(ancestor)) depth++;
        ancestor = ancestor.parentElement;
      }
      cards.push({
        selector,
        nestingDepth: depth,
        borderRadiusPx: parseFloat(style.borderRadius) || 0,
        hasShadow: style.boxShadow !== 'none',
        maxShadowBlurPx: parseMaxShadowBlur(style.boxShadow),
        background: normalizeColorString(style.backgroundColor)
      });
    }

    // 6. Primary CTAs (when a modal dialog is open, only count CTAs inside the active dialog)
    if (
      (!openModalDialog || openModalDialog.contains(el)) &&
      (tag === 'button' ||
        (tag === 'a' &&
          (el.getAttribute('role') === 'button' || !isTransparentColor(style.backgroundColor)))) &&
      rect.width >= 68 &&
      rect.height >= 26 &&
      isSaturatedFill(style.backgroundColor)
    ) {
      primaryCtas.push({
        selector,
        text: (el.textContent ?? '').trim().slice(0, 40),
        background: normalizeColorString(style.backgroundColor),
        inInitialViewport: rect.top >= 0 && rect.bottom <= vh && rect.left >= 0 && rect.right <= vw,
        width: rect.width,
        height: rect.height
      });
    }

    // 7. Gradients
    if (style.backgroundImage && style.backgroundImage.includes('gradient(')) {
      const clip =
        (style as CSSStyleDeclaration & { webkitBackgroundClip?: string }).webkitBackgroundClip ||
        style.backgroundClip;
      gradients.push({
        selector,
        backgroundImage: style.backgroundImage,
        isTextGradient: clip === 'text'
      });
    }

    // 8. Border radii & shadows
    const rad = parseFloat(style.borderRadius);
    if (!Number.isNaN(rad) && rad > 0) {
      borderRadiiPx.push(rad);
    }
    if (style.boxShadow && style.boxShadow !== 'none') {
      shadowSignatures.push(style.boxShadow);
    }

    // 9. Transitions & animation physics
    if (style.transitionDuration && style.transitionDuration !== '0s' && transitions.length < 120) {
      const props = style.transitionProperty.split(',').map((s) => s.trim());
      const durations = style.transitionDuration.split(',').map((s) => s.trim());
      const timings = style.transitionTimingFunction.split(',').map((s) => s.trim());

      for (let i = 0; i < props.length; i++) {
        const rawDur = durations[i] ?? durations[0] ?? '0s';
        const durationMs = rawDur.endsWith('ms') ? parseFloat(rawDur) : parseFloat(rawDur) * 1000;
        if (durationMs > 0) {
          transitions.push({
            selector,
            property: props[i] ?? 'all',
            durationMs,
            timingFunction: timings[i] ?? timings[0] ?? 'ease'
          });
        }
      }
    }

    // 10. Media & SVG icon stroke widths
    if (tag === 'img') {
      const img = el as HTMLImageElement;
      mediaSamples.push({
        selector,
        tag,
        broken: !img.complete || img.naturalWidth === 0,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight
      });
    } else if (tag === 'svg' && rect.width <= 40 && rect.height <= 40) {
      const strokeAttr = el.getAttribute('stroke-width') || style.strokeWidth;
      const parsedStroke = parseFloat(strokeAttr || '0');
      if (parsedStroke > 0 && parsedStroke <= 4) {
        iconStrokeWidths.push(parsedStroke);
      }
    }

    // 11. Landmarks for 2x DPR region slicing
    if (
      ['header', 'nav', 'aside', 'main', 'table', 'form'].includes(tag) ||
      el.getAttribute('role') === 'dialog'
    ) {
      if (rect.width >= 160 && rect.height >= 40 && landmarks.length < 12) {
        landmarks.push({
          role: el.getAttribute('role') || tag,
          selector,
          x: Math.max(0, rect.left),
          y: Math.max(0, rect.top),
          width: Math.min(vw, rect.width),
          height: Math.min(vh, rect.height)
        });
      }
    }

    // 12. Resting-state clipping (buttons, action cells, truncated headings, clipped placeholders)
    if (clippedElements.length < 20) {
      if (tag === 'input') {
        const input = el as HTMLInputElement;
        const ph = input.getAttribute('placeholder')?.trim() ?? '';
        if (ph.length >= 6 && input.clientWidth > 0 && !['hidden', 'checkbox', 'radio'].includes(input.type)) {
          const padL = parseFloat(style.paddingLeft) || 0;
          const padR = parseFloat(style.paddingRight) || 0;
          const avail = Math.max(0, input.clientWidth - padL - padR);
          let estWidth = 0;
          if (colorCtx) {
            colorCtx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
            estWidth = colorCtx.measureText(ph).width;
          } else {
            const fontSize = parseFloat(style.fontSize) || 14;
            estWidth = ph.length * fontSize * 0.48;
          }
          if (estWidth > avail + 6) {
            clippedElements.push({
              selector,
              tag,
              kind: 'placeholder',
              overflowPx: Math.round(estWidth - avail),
              textSample: ph.slice(0, 40)
            });
          }
        }
      } else if (
        (tag === 'button' || (tag === 'td' && el.querySelector('button')) || tag === 'h1' || tag === 'h2') &&
        !el.hasAttribute('data-truncate-ok') &&
        !el.hasAttribute('title') &&
        el.clientWidth > 0 &&
        el.scrollWidth > el.clientWidth + 4
      ) {
        const isOverflowClipped =
          style.overflowX === 'hidden' ||
          style.overflowX === 'clip' ||
          style.textOverflow === 'ellipsis';
        if (isOverflowClipped) {
          clippedElements.push({
            selector,
            tag,
            kind: tag === 'td' ? 'controls' : 'text',
            overflowPx: Math.round(el.scrollWidth - el.clientWidth),
            textSample: (el.textContent ?? '').trim().slice(0, 40) || undefined
          });
        }
      }
    }

    // 13. Undersized interactive click/touch targets (< 24x24px)
    const isInteractiveControl =
      tag === 'button' ||
      (tag === 'a' && el.hasAttribute('href')) ||
      (tag === 'input' && !['hidden', 'checkbox', 'radio'].includes((el as HTMLInputElement).type)) ||
      tag === 'select';
    if (isInteractiveControl && !el.hasAttribute('disabled')) {
      const inProse = tag === 'a' && el.closest('p, li') !== null && rect.height >= 16;
      if (!inProse && (rect.width < 24 || rect.height < 24) && smallTargets.length < 15) {
        smallTargets.push({
          selector,
          tag,
          width: Math.round(rect.width),
          height: Math.round(rect.height)
        });
      }
    }

    // 14. Collect non-overlay interactive controls & headings for sibling overlap detection
    if (
      overlapCandidates.length < 72 &&
      (tag === 'button' || tag === 'h1' || tag === 'h2' || (tag === 'a' && el.hasAttribute('href'))) &&
      style.pointerEvents !== 'none' &&
      style.position !== 'fixed' &&
      style.position !== 'sticky' &&
      !el.closest('[role="dialog"], dialog, [style*="position: fixed"], .toast, .modal-backdrop')
    ) {
      overlapCandidates.push({ el, selector, rect });
    }

    // 15. Accessibility: accessible names on buttons/links, labels on inputs, heading outline
    if ((tag === 'button' || (tag === 'a' && el.hasAttribute('href'))) && missingAccessibleNames.length < 15) {
      const text = (el.textContent ?? '').trim();
      const aria = el.getAttribute('aria-label')?.trim() ?? '';
      const ariaBy = el.getAttribute('aria-labelledby')?.trim() ?? '';
      const titleAttr = el.getAttribute('title')?.trim() ?? '';
      const imgAlt = el.querySelector('img[alt]')?.getAttribute('alt')?.trim() ?? '';
      if (!text && !aria && !ariaBy && !titleAttr && !imgAlt) {
        missingAccessibleNames.push(selector);
      }
    }
    if (
      (tag === 'input' || tag === 'select' || tag === 'textarea') &&
      !['hidden', 'submit', 'button', 'reset'].includes((el as HTMLInputElement).type || '') &&
      unlabelledInputs.length < 15
    ) {
      const aria = el.getAttribute('aria-label')?.trim() ?? '';
      const ariaBy = el.getAttribute('aria-labelledby')?.trim() ?? '';
      const wrappedByLabel = el.closest('label') !== null;
      const id = el.getAttribute('id');
      const hasForLabel = id ? document.querySelector(`label[for="${CSS.escape(id)}"]`) !== null : false;
      if (!aria && !ariaBy && !wrappedByLabel && !hasForLabel) {
        unlabelledInputs.push(selector);
      }
    }
    if (/^h[1-6]$/.test(tag)) {
      headingLevels.push({ level: parseInt(tag[1]!, 10), selector });
    }
  }

  // Pairwise sibling overlap detection (ignoring ancestor/descendant relationships)
  for (let i = 0; i < overlapCandidates.length && overlapHits.length < 10; i++) {
    const a = overlapCandidates[i]!;
    for (let j = i + 1; j < overlapCandidates.length && overlapHits.length < 10; j++) {
      const b = overlapCandidates[j]!;
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const ow = Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left);
      const oh = Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top);
      if (ow >= 6 && oh >= 6) {
        overlapHits.push({
          selectorA: a.selector,
          selectorB: b.selector,
          overlapWidthPx: ow,
          overlapHeightPx: oh
        });
      }
    }
  }

  // Heading skips & duplicate H1 check
  const headingSkips: string[] = [];
  let prevLevel = 0;
  let h1Count = 0;
  for (const h of headingLevels) {
    if (h.level === 1) h1Count++;
    if (prevLevel > 0 && h.level > prevLevel + 1) {
      headingSkips.push(`h${prevLevel}->h${h.level} (${h.selector})`);
    }
    prevLevel = h.level;
  }

  return {
    route: payload.route,
    url: payload.url,
    title: document.title,
    viewport: payload.viewport,
    capturedAt: new Date().toISOString(),
    pageBackground: resolveEffectiveBackground(document.body),
    surfaceBackgrounds: Array.from(surfaceSet).slice(0, 16),
    documentScrollWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
    viewportWidth: window.innerWidth,
    cls: payload.cls,
    firstMeaningfulMs: payload.firstMeaningfulMs,
    contentInkRatio: occupiedCells.size / (GRID_X * GRID_Y),
    spacingSamples,
    typographySamples,
    contrastSamples,
    accentSamples,
    alignmentBlocks,
    cards,
    primaryCtas,
    gradients,
    transitions,
    focusSamples,
    mediaSamples,
    borderRadiiPx,
    shadowSignatures,
    iconStrokeWidths,
    placeholderHits,
    landmarks,
    clippedElements,
    overlapHits,
    smallTargets,
    a11y: {
      missingAccessibleNames,
      unlabelledInputs,
      headingSkips,
      duplicateH1Count: h1Count
    }
  };
}
