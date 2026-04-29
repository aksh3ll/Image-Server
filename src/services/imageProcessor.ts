import gm from 'gm';

const im = gm.subClass({ imageMagick: true });

export interface ImageInfo {
  format: string;
  width: number;
  height: number;
}

/**
 * Runs ImageMagick `identify` on a buffer to detect format and dimensions.
 * The format string is normalised to lowercase (e.g. "jpeg", "png", "webp").
 */
export function identifyImage(buffer: Buffer): Promise<ImageInfo> {
  return new Promise((resolve, reject) => {
    im(buffer, 'image.dat').identify((err, data) => {
      if (err) return reject(err);

      // ImageMagick returns the format as a capitalised string, sometimes with
      // a description in parentheses, e.g. "JPEG (Joint Photographic ...)".
      const raw = data as unknown as Record<string, unknown>;
      const rawFormat = String(raw['Format'] ?? raw['format'] ?? '');
      const format = rawFormat.toLowerCase().split(' ')[0] ?? '';

      const size = data.size ?? { width: 0, height: 0 };
      resolve({ format, width: size.width, height: size.height });
    });
  });
}

/**
 * Resizes a buffer to the given dimensions and converts it to the requested
 * format. The image is scaled to fit within the bounding box while preserving
 * aspect ratio (equivalent to ImageMagick's default `-resize WxH` behaviour).
 */
export function resizeImage(
  buffer: Buffer,
  width: number,
  height: number,
  format: string,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    im(buffer, 'image.dat')
      .resize(width, height)
      .toBuffer(format.toUpperCase(), (err, buf) => {
        if (err) return reject(err);
        resolve(buf);
      });
  });
}
