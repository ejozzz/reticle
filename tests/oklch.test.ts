import { describe, expect, it } from 'vitest';
import {
  compositeOver,
  contrastRatio,
  cssToOklch,
  isAiSlopGradientColors,
  oklchToRgba,
  parseCssColor
} from '../src/core/oklch.js';

describe('OKLCH & perceptual contrast math', () => {
  it('parses hex, rgb(), rgba(), hsl(), color(srgb), oklab(), and oklch() CSS colors accurately', () => {
    expect(parseCssColor('#0B0D10')).toEqual({ r: 11, g: 13, b: 16, a: 1 });
    expect(parseCssColor('#fff')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(parseCssColor('rgba(45, 212, 191, 0.5)')).toEqual({ r: 45, g: 212, b: 191, a: 0.5 });

    // CSS Color 4 space-separated rgb/hsl/color(srgb)
    const spaceRgb = parseCssColor('rgb(45 212 191 / 50%)')!;
    expect(spaceRgb.r).toBeCloseTo(45, 0);
    expect(spaceRgb.a).toBeCloseTo(0.5, 2);

    const hslRed = parseCssColor('hsl(0 100% 50%)')!;
    expect(hslRed.r).toBeCloseTo(255, 0);
    expect(hslRed.g).toBeCloseTo(0, 0);
    expect(hslRed.b).toBeCloseTo(0, 0);

    const srgbColor = parseCssColor('color(srgb 0.5 1 0 / 0.8)')!;
    expect(srgbColor.r).toBeCloseTo(127.5, 1);
    expect(srgbColor.g).toBeCloseTo(255, 1);
    expect(srgbColor.a).toBeCloseTo(0.8, 2);

    // Direct OKLCH parsing (Tailwind v4 format)
    const parsedOklch = cssToOklch('oklch(0.65 0.14 175)')!;
    expect(parsedOklch.l).toBeCloseTo(0.65, 3);
    expect(parsedOklch.c).toBeCloseTo(0.14, 3);
    expect(parsedOklch.h).toBeCloseTo(175, 1);

    // OKLCH -> sRGB -> OKLCH round-trip preserves lightness and chroma
    const rgba = oklchToRgba(parsedOklch);
    expect(rgba.g).toBeGreaterThan(rgba.r);
    const back = cssToOklch(`rgb(${Math.round(rgba.r)}, ${Math.round(rgba.g)}, ${Math.round(rgba.b)})`)!;
    expect(back.l).toBeCloseTo(0.65, 1);
    expect(back.c).toBeCloseTo(0.14, 1);

    // OKLab parsing
    const parsedOklab = parseCssColor('oklab(0.7 -0.1 0.05)')!;
    expect(parsedOklab.g).toBeGreaterThan(parsedOklab.r);
  });

  it('computes exact WCAG 2.1 contrast ratios across hex and oklch() inputs', () => {
    const black = parseCssColor('#000000')!;
    const white = parseCssColor('#ffffff')!;
    expect(contrastRatio(white, black)).toBeCloseTo(21, 1);

    // Tailwind v4 OKLCH light-on-dark contrast
    const lightText = parseCssColor('oklch(0.93 0.01 250)')!;
    const darkBg = parseCssColor('oklch(0.16 0.01 250)')!;
    expect(contrastRatio(lightText, darkBg)).toBeGreaterThan(12);

    // Alpha compositing reduces effective contrast
    const translucentWhite = { r: 255, g: 255, b: 255, a: 0.4 };
    const composited = compositeOver(translucentWhite, black);
    expect(composited.r).toBeCloseTo(102, 0);
    expect(contrastRatio(translucentWhite, black)).toBeLessThan(6);
  });

  it('converts sRGB to OKLCH with accurate lightness and chroma', () => {
    const white = cssToOklch('#ffffff')!;
    const black = cssToOklch('#000000')!;
    const neonMagenta = cssToOklch('#ff00e6')!;
    const neutralSlate = cssToOklch('#1e242c')!;

    expect(white.l).toBeCloseTo(1, 2);
    expect(white.c).toBeLessThan(0.001);
    expect(black.l).toBeCloseTo(0, 2);
    expect(neutralSlate.c).toBeLessThan(0.02);
    expect(neonMagenta.c).toBeGreaterThan(0.25);
  });

  it('flags neon purple-to-cyan AI slop gradients in hex and oklch() while allowing subtle neutral gradients', () => {
    expect(
      isAiSlopGradientColors('linear-gradient(90deg, #8b5cf6 0%, #ec4899 50%, #06b6d4 100%)')
    ).toBe(true);
    expect(
      isAiSlopGradientColors('linear-gradient(90deg, oklch(0.62 0.24 295) 0%, oklch(0.72 0.16 205) 100%)')
    ).toBe(true);
    expect(
      isAiSlopGradientColors('linear-gradient(180deg, #0b0d10 0%, #11151b 100%)')
    ).toBe(false);
  });
});
