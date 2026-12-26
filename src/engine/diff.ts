import fs from 'node:fs/promises';
import path from 'node:path';
import type { Page } from 'playwright';
import type { ReferenceDiffResult } from '../core/types.js';

/**
 * Computes a zero-dependency pairwise visual diff between the live raw capture and a
 * gold-standard reference PNG using Chromium's native Canvas 2D API.
 */
export async function computeReferenceDiff(
  page: Page,
  rawPath: string,
  referencePath: string,
  diffOutPath: string
): Promise<ReferenceDiffResult | null> {
  try {
    await fs.access(referencePath);
  } catch {
    return null;
  }

  const [rawBuf, refBuf] = await Promise.all([fs.readFile(rawPath), fs.readFile(referencePath)]);
  const rawB64 = rawBuf.toString('base64');
  const refB64 = refBuf.toString('base64');

  const diff = await page.evaluate(
    async ({ aB64, bB64 }) => {
      const loadImg = (b64: string) =>
        new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = `data:image/png;base64,${b64}`;
        });

      const [imgA, imgB] = await Promise.all([loadImg(aB64), loadImg(bB64)]);
      const width = Math.max(imgA.naturalWidth, imgB.naturalWidth);
      const height = Math.max(imgA.naturalHeight, imgB.naturalHeight);
      if (width === 0 || height === 0) return { mismatchRatio: 0, pngBase64: '' };

      // Downscale large 2x captures slightly for fast, deterministic comparison
      const maxDim = 960;
      const scale = Math.min(1, maxDim / Math.max(width, height));
      const w = Math.max(1, Math.round(width * scale));
      const h = Math.max(1, Math.round(height * scale));

      const makeCtx = () => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        return { c, ctx: c.getContext('2d', { willReadFrequently: true })! };
      };

      const a = makeCtx();
      const b = makeCtx();
      const out = makeCtx();
      a.ctx.drawImage(imgA, 0, 0, w, h);
      b.ctx.drawImage(imgB, 0, 0, w, h);

      const da = a.ctx.getImageData(0, 0, w, h).data;
      const db = b.ctx.getImageData(0, 0, w, h).data;
      const dout = out.ctx.createImageData(w, h);

      let mismatched = 0;
      const total = w * h;
      const tolerance = 18;

      for (let i = 0; i < da.length; i += 4) {
        const dr = Math.abs(da[i]! - db[i]!);
        const dg = Math.abs(da[i + 1]! - db[i + 1]!);
        const dbVal = Math.abs(da[i + 2]! - db[i + 2]!);
        if (dr > tolerance || dg > tolerance || dbVal > tolerance) {
          mismatched++;
          dout.data[i] = 244;
          dout.data[i + 1] = 63;
          dout.data[i + 2] = 94;
          dout.data[i + 3] = 255;
        } else {
          // Desaturated dimmed baseline for clear diff reading
          const lum = Math.round(0.299 * da[i]! + 0.587 * da[i + 1]! + 0.114 * da[i + 2]!);
          const dimmed = Math.round(lum * 0.45);
          dout.data[i] = dimmed;
          dout.data[i + 1] = dimmed;
          dout.data[i + 2] = dimmed;
          dout.data[i + 3] = 255;
        }
      }

      out.ctx.putImageData(dout, 0, 0);
      const dataUrl = out.c.toDataURL('image/png');
      return {
        mismatchRatio: total > 0 ? mismatched / total : 0,
        pngBase64: dataUrl.replace(/^data:image\/png;base64,/, '')
      };
    },
    { aB64: rawB64, bB64: refB64 }
  );

  if (!diff.pngBase64) return null;

  await fs.mkdir(path.dirname(diffOutPath), { recursive: true });
  await fs.writeFile(diffOutPath, Buffer.from(diff.pngBase64, 'base64'));

  return {
    referencePath,
    diffImagePath: diffOutPath,
    mismatchRatio: Number(diff.mismatchRatio.toFixed(4))
  };
}
