import { createHash } from 'crypto';

/**
 * Converts a URL to a deterministic MD5 hex slug.
 * Uses URL parsing and hashes host + pathname + search (without fragment).
 * Example: "https://example.com/img.jpg#section" → MD5("example.com/img.jpg")
 */
export function slugify(url: string): string {
  let cleaned = url;

  try {
    const parsed = new URL(url);
    cleaned = `${parsed.host}${parsed.pathname}${parsed.search}`;
  } catch {
    // Preserve previous behavior for non-URL inputs: remove anchor only.
    const anchorIndex = cleaned.indexOf('#');
    if (anchorIndex !== -1) {
      cleaned = cleaned.slice(0, anchorIndex);
    }
  }

  return createHash('md5').update(cleaned).digest('hex');
}
