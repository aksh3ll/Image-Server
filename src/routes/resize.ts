import { Router, Request, Response } from 'express';
import path from 'path';
import { validateSignature } from '../middleware/validateSignature';
import {
  originalExists,
  readOriginal,
  writeOriginal,
  resizedExists,
  readResized,
  writeResized,
} from '../services/cacheService';
import { downloadImage } from '../services/imageDownloader';
import { identifyImage, resizeImage } from '../services/imageProcessor';
import { writeRecord } from '../services/recordService';
import { config } from '../config';

const router = Router();

const SUPPORTED_FORMATS = new Set(['jpeg', 'png', 'webp', 'gif']);
const DIMENSIONS_RE = /^\d+x\d+$/;
const PLACEHOLDER_PATH = path.join(__dirname, '../../assets/placeholder.png');
const MIME: Record<string, string> = {
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
};

function sendPlaceholder(res: Response): void {
  res.setHeader('Content-Type', 'image/png');
  res.sendFile(PLACEHOLDER_PATH);
}

/**
 * GET /resize/:id/:dimensions/image.:format
 *
 * Pipeline:
 *  1. Resized cache hit          → stream directly
 *  2. Original (image.0) exists  → resize → store → stream
 *  3. No url= param              → placeholder
 *  4. Signature invalid          → 401  (handled by middleware)
 *  5. Download fails             → placeholder
 *  6. identify                   → {format, width, height}
 *  7. Store original as image.0
 *  8. Write JSON record
 *  9. Resize to requested format
 * 10. Store resized variant
 * 11. Stream resized image
 */
router.get(
  '/resize/:id/:dimensions/image.:format',
  validateSignature,
  async (req: Request, res: Response) => {
    const { id, dimensions, format } = req.params as {
      id: string;
      dimensions: string;
      format: string;
    };

    if (!DIMENSIONS_RE.test(dimensions)) {
      res.status(400).json({ error: 'Invalid dimensions, expected WxH (e.g. 800x600)' });
      return;
    }

    if (!SUPPORTED_FORMATS.has(format)) {
      res.status(400).json({
        error: `Unsupported format "${format}". Supported: jpeg, png, webp, gif`,
      });
      return;
    }

    const [widthStr, heightStr] = dimensions.split('x');
    const width = parseInt(widthStr!, 10);
    const height = parseInt(heightStr!, 10);

    try {
      // Step 1: resized variant already cached?
      if (await resizedExists(id, dimensions, format)) {
        const buf = await readResized(id, dimensions, format);
        res.setHeader('Content-Type', MIME[format]!);
        res.send(buf);
        return;
      }

      // Step 2: original downloaded image exists?
      if (await originalExists(id)) {
        const original = await readOriginal(id);
        let resized: Buffer;
        try {
          resized = await resizeImage(original, width, height, format);
        } catch (err) {
          console.error('[imageserver] Resize from original failed:', err);
          sendPlaceholder(res);
          return;
        }
        await writeResized(id, dimensions, format, resized);
        res.setHeader('Content-Type', MIME[format]!);
        res.send(resized);
        return;
      }

      // Step 3: url param required for download
      const url = req.query['url'] as string | undefined;
      if (!url) {
        sendPlaceholder(res);
        return;
      }

      // Step 4: signature already validated by middleware — proceed to download

      // Step 5: download
      let originalBuf: Buffer;
      try {
        originalBuf = await downloadImage(url, config.requestTimeoutMs);
      } catch (err) {
        console.error('[imageserver] Download failed:', err instanceof Error ? err.message : err);
        sendPlaceholder(res);
        return;
      }

      // Step 6: identify
      let imageInfo: { format: string; width: number; height: number };
      try {
        imageInfo = await identifyImage(originalBuf);
      } catch (err) {
        console.error('[imageserver] Identify failed:', err instanceof Error ? err.message : err);
        sendPlaceholder(res);
        return;
      }

      // Step 7: store original
      await writeOriginal(id, originalBuf);

      // Step 8: write record
      await writeRecord({
        id,
        url,
        format: imageInfo.format,
        width: imageInfo.width,
        height: imageInfo.height,
        createdAt: new Date().toISOString(),
      });

      // Step 9: resize
      let resizedBuf: Buffer;
      try {
        resizedBuf = await resizeImage(originalBuf, width, height, format);
      } catch (err) {
        console.error('[imageserver] Resize failed:', err instanceof Error ? err.message : err);
        sendPlaceholder(res);
        return;
      }

      // Step 10: store resized
      await writeResized(id, dimensions, format, resizedBuf);

      // Step 11: return
      res.setHeader('Content-Type', MIME[format]!);
      res.send(resizedBuf);
    } catch (err) {
      console.error('[imageserver] Unexpected error:', err instanceof Error ? err.message : err);
      sendPlaceholder(res);
    }
  },
);

export default router;
