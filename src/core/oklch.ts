import type { OklchColor, RgbaColor } from './types.js';

/**
 * Parses common CSS Color 3 & Color 4 strings:
 * #rgb, #rrggbb, #rgba, #rrggbbaa, rgb(), rgba(), hsl(), hsla(),
 * color(srgb ...), oklab(), and oklch() into normalized 0..255 sRGB + 0..1 alpha.
 */
export function parseCssColor(input: string): RgbaColor | null {
  const raw = input.trim().toLowerCase();
  if (!raw || raw === 'transparent') {
    return { r: 0, g: 0, b: 0, a: 0 };
  }

  // Hex notation
  if (raw.startsWith('#')) {
    const hex = raw.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      const r = parseInt(hex[0]! + hex[0]!, 16);
      const g = parseInt(hex[1]! + hex[1]!, 16);
      const b = parseInt(hex[2]! + hex[2]!, 16);
      const a = hex.length === 4 ? parseInt(hex[3]! + hex[3]!, 16) / 255 : 1;
      if ([r, g, b, a].some((v) => Number.isNaN(v))) return null;
      return { r, g, b, a };
    }
    if (hex.length === 6 || hex.length === 8) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
      if ([r, g, b, a].some((v) => Number.isNaN(v))) return null;
      return { r, g, b, a };
    }
    return null;
  }

  // rgb() / rgba() comma or space syntax
  const rgbMatch = raw.match(/^rgba?\(([^)]+)\)$/);
  if (rgbMatch) {
    const parts = splitColorArgs(rgbMatch[1]!);
    if (parts.length < 3) return null;

    const parseChannel = (token: string): number => {
      if (token.endsWith('%')) {
        return (parseFloat(token) / 100) * 255;
      }
      return parseFloat(token);
    };

    const r = parseChannel(parts[0]!);
    const g = parseChannel(parts[1]!);
    const b = parseChannel(parts[2]!);
    const a = parts[3] !== undefined ? parseAlpha(parts[3]) : 1;
    if ([r, g, b, a].some((v) => Number.isNaN(v))) return null;
    return {
      r: clamp(r, 0, 255),
      g: clamp(g, 0, 255),
      b: clamp(b, 0, 255),
      a: clamp(a, 0, 1)
    };
  }

  // hsl() / hsla() comma or space syntax
  const hslMatch = raw.match(/^hsla?\(([^)]+)\)$/);
  if (hslMatch) {
    const parts = splitColorArgs(hslMatch[1]!);
    if (parts.length < 3) return null;
    const h = parseAngleDegrees(parts[0]!);
    const s = parseFloat(parts[1]!) / 100;
    const l = parseFloat(parts[2]!) / 100;
    const a = parts[3] !== undefined ? parseAlpha(parts[3]) : 1;
    if ([h, s, l, a].some((v) => Number.isNaN(v))) return null;
    return hslToRgba(h, clamp(s, 0, 1), clamp(l, 0, 1), clamp(a, 0, 1));
  }

  // color(srgb r g b / a) and color(srgb-linear r g b / a)
  const colorFnMatch = raw.match(/^color\(\s*(srgb|srgb-linear|display-p3)\s+([^)]+)\)$/);
  if (colorFnMatch) {
    const space = colorFnMatch[1]!;
    const parts = splitColorArgs(colorFnMatch[2]!);
    if (parts.length < 3) return null;
    const c1 = parseUnitOrPercent(parts[0]!);
    const c2 = parseUnitOrPercent(parts[1]!);
    const c3 = parseUnitOrPercent(parts[2]!);
    const a = parts[3] !== undefined ? parseAlpha(parts[3]) : 1;
    if ([c1, c2, c3, a].some((v) => Number.isNaN(v))) return null;

    if (space === 'srgb-linear') {
      return {
        r: clamp(linearToSrgb(c1) * 255, 0, 255),
        g: clamp(linearToSrgb(c2) * 255, 0, 255),
        b: clamp(linearToSrgb(c3) * 255, 0, 255),
        a: clamp(a, 0, 1)
      };
    }
    if (space === 'display-p3') {
      // Convert display-p3 -> linear P3 -> linear sRGB -> sRGB
      const pr = srgbToLinearUnit(c1);
      const pg = srgbToLinearUnit(c2);
      const pb = srgbToLinearUnit(c3);
      const sr = 1.2249401 * pr - 0.2249404 * pg;
      const sg = -0.0420569 * pr + 1.0420571 * pg;
      const sb = -0.0196376 * pr - 0.0786361 * pg + 1.0982735 * pb;
      return {
        r: clamp(linearToSrgb(sr) * 255, 0, 255),
        g: clamp(linearToSrgb(sg) * 255, 0, 255),
        b: clamp(linearToSrgb(sb) * 255, 0, 255),
        a: clamp(a, 0, 1)
      };
    }
    return {
      r: clamp(c1 * 255, 0, 255),
      g: clamp(c2 * 255, 0, 255),
      b: clamp(c3 * 255, 0, 255),
      a: clamp(a, 0, 1)
    };
  }

  // oklch(L C H / a)
  const oklch = parseOklchDirect(raw);
  if (oklch) {
    return oklchToRgba(oklch);
  }

  // oklab(L a b / a)
  const oklabMatch = raw.match(/^oklab\(([^)]+)\)$/);
  if (oklabMatch) {
    const parts = splitColorArgs(oklabMatch[1]!);
    if (parts.length < 3) return null;
    const L = parseUnitOrPercent(parts[0]!);
    const aLab = parts[1]!.endsWith('%') ? (parseFloat(parts[1]!) / 100) * 0.4 : parseFloat(parts[1]!);
    const bLab = parts[2]!.endsWith('%') ? (parseFloat(parts[2]!) / 100) * 0.4 : parseFloat(parts[2]!);
    const alpha = parts[3] !== undefined ? parseAlpha(parts[3]) : 1;
    if ([L, aLab, bLab, alpha].some((v) => Number.isNaN(v))) return null;
    return oklabToRgba(L, aLab, bLab, clamp(alpha, 0, 1));
  }

  return null;
}

function parseOklchDirect(raw: string): OklchColor | null {
  const m = raw.match(/^oklch\(([^)]+)\)$/);
  if (!m) return null;
  const parts = splitColorArgs(m[1]!);
  if (parts.length < 3) return null;

  const l = parseUnitOrPercent(parts[0]!);
  const c = parts[1]!.endsWith('%') ? (parseFloat(parts[1]!) / 100) * 0.4 : parseFloat(parts[1]!);
  const h = parts[2] === 'none' ? 0 : parseAngleDegrees(parts[2]!);
  const a = parts[3] !== undefined ? parseAlpha(parts[3]) : 1;
  if ([l, c, h, a].some((v) => Number.isNaN(v))) return null;

  return {
    l: clamp(l, 0, 1),
    c: Math.max(0, c),
    h: ((h % 360) + 360) % 360,
    a: clamp(a, 0, 1)
  };
}

function splitColorArgs(inner: string): string[] {
  const normalized = inner.replace(/\s*\/\s*/, ' , ').trim();
  if (normalized.includes(',')) {
    return normalized
      .split(',')
      .flatMap((seg) => seg.trim().split(/\s+/))
      .filter(Boolean);
  }
  return normalized.split(/\s+/).filter(Boolean);
}

function parseAlpha(token: string): number {
  return token.endsWith('%') ? parseFloat(token) / 100 : parseFloat(token);
}

function parseUnitOrPercent(token: string): number {
  return token.endsWith('%') ? parseFloat(token) / 100 : parseFloat(token);
}

function parseAngleDegrees(token: string): number {
  if (token.endsWith('rad')) return (parseFloat(token) * 180) / Math.PI;
  if (token.endsWith('turn')) return parseFloat(token) * 360;
  if (token.endsWith('grad')) return parseFloat(token) * 0.9;
  return parseFloat(token);
}

function hslToRgba(hDeg: number, s: number, l: number, a: number): RgbaColor {
  const h = (((hDeg % 360) + 360) % 360) / 360;
  if (s === 0) {
    const v = l * 255;
    return { r: v, g: v, b: v, a };
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue2rgb = (t: number): number => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return {
    r: hue2rgb(h + 1 / 3) * 255,
    g: hue2rgb(h) * 255,
    b: hue2rgb(h - 1 / 3) * 255,
    a
  };
}

/**
 * Alpha-composites a foreground RGBA over an opaque background RGBA.
 */
export function compositeOver(fg: RgbaColor, bg: RgbaColor): RgbaColor {
  const alpha = clamp(fg.a, 0, 1);
  return {
    r: fg.r * alpha + bg.r * (1 - alpha),
    g: fg.g * alpha + bg.g * (1 - alpha),
    b: fg.b * alpha + bg.b * (1 - alpha),
    a: 1
  };
}

function srgbToLinearUnit(v: number): number {
  const c = clamp(v, 0, 1);
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function srgbToLinear(channel255: number): number {
  return srgbToLinearUnit(channel255 / 255);
}

function linearToSrgb(linear: number): number {
  const c = clamp(linear, 0, 1);
  return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}

/**
 * Exact Björn Ottosson OKLab -> Linear sRGB -> sRGB conversion.
 */
export function oklabToRgba(L: number, a: number, b: number, alpha = 1): RgbaColor {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  const rLin = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const gLin = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bLin = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;

  return {
    r: clamp(linearToSrgb(rLin) * 255, 0, 255),
    g: clamp(linearToSrgb(gLin) * 255, 0, 255),
    b: clamp(linearToSrgb(bLin) * 255, 0, 255),
    a: clamp(alpha, 0, 1)
  };
}

/**
 * Converts an OKLCH color into clamped 0..255 sRGB RGBA.
 */
export function oklchToRgba(color: OklchColor): RgbaColor {
  const hRad = (color.h * Math.PI) / 180;
  const a = color.c * Math.cos(hRad);
  const b = color.c * Math.sin(hRad);
  return oklabToRgba(color.l, a, b, color.a);
}

/**
 * WCAG 2.1 relative luminance (0..1).
 */
export function relativeLuminance(color: RgbaColor): number {
  const r = srgbToLinear(color.r);
  const g = srgbToLinear(color.g);
  const b = srgbToLinear(color.b);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * WCAG 2.1 contrast ratio (1..21).
 */
export function contrastRatio(fg: RgbaColor, bg: RgbaColor): number {
  const effectiveFg = fg.a < 1 ? compositeOver(fg, bg) : fg;
  const l1 = relativeLuminance(effectiveFg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Exact Björn Ottosson sRGB -> Linear RGB -> OKLab -> OKLCH conversion.
 */
export function rgbaToOklch(color: RgbaColor): OklchColor {
  const r = srgbToLinear(color.r);
  const g = srgbToLinear(color.g);
  const b = srgbToLinear(color.b);

  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const bLab = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;

  const C = Math.sqrt(a * a + bLab * bLab);
  let H = (Math.atan2(bLab, a) * 180) / Math.PI;
  if (H < 0) H += 360;

  return {
    l: clamp(L, 0, 1),
    c: Math.max(0, C),
    h: C < 1e-4 ? 0 : H,
    a: color.a
  };
}

export function cssToOklch(input: string): OklchColor | null {
  const direct = parseOklchDirect(input.trim().toLowerCase());
  if (direct) return direct;
  const rgba = parseCssColor(input);
  if (!rgba) return null;
  return rgbaToOklch(rgba);
}

/**
 * Buckets saturated hues into 30-degree sectors to count distinct accent hues.
 */
export function hueBucket(hueDegrees: number): number {
  const normalized = ((hueDegrees % 360) + 360) % 360;
  return Math.floor(normalized / 30);
}

/**
 * Checks whether a CSS gradient uses the notorious AI-slop violet/purple/magenta-to-cyan band
 * or wide multi-hue saturated neon jumps (supports hex, rgb/rgba, hsl/hsla, oklch/oklab, color()).
 */
export function isAiSlopGradientColors(gradientCss: string): boolean {
  const lower = gradientCss.toLowerCase();
  if (!lower.includes('gradient(')) return false;

  const tokens =
    gradientCss.match(
      /#[0-9a-fA-F]{3,8}|(?:rgba?|hsla?|oklch|oklab|color)\([^)]+\)/gi
    ) ?? [];
  const colors = tokens.map(cssToOklch).filter((c): c is OklchColor => c !== null && c.a > 0.2);

  if (colors.length < 2) {
    const hasNamedPurple = /(purple|violet|indigo|fuchsia|magenta|blueviolet|mediumpurple)/.test(lower);
    const hasNamedCyanPink = /(cyan|aqua|pink|hotpink|deeppink|blue|turquoise)/.test(lower);
    return hasNamedPurple && hasNamedCyanPink;
  }

  const saturated = colors.filter((c) => c.c >= 0.14);
  if (saturated.length < 2) return false;

  // Purple/indigo/violet band in OKLCH sits roughly at 265..335 deg
  const hasSaturatedPurple = saturated.some((c) => c.h >= 265 && c.h <= 335);
  let maxHueDelta = 0;
  for (let i = 0; i < saturated.length; i++) {
    for (let j = i + 1; j < saturated.length; j++) {
      const diff = Math.abs(saturated[i]!.h - saturated[j]!.h);
      const angular = Math.min(diff, 360 - diff);
      if (angular > maxHueDelta) maxHueDelta = angular;
    }
  }

  return (hasSaturatedPurple && maxHueDelta >= 35) || maxHueDelta >= 95;
}

export function formatOklch(color: OklchColor): string {
  return `oklch(${color.l.toFixed(3)} ${color.c.toFixed(3)} ${color.h.toFixed(1)}deg)`;
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}
