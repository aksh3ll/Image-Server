import { createHash } from 'crypto';

/**
 * Converts a URL to a deterministic MD5 hex slug.
 * Strips the scheme (http://, https://) and the anchor (#...) before hashing.
 * Example: "https://example.com/img.jpg#section" → MD5("example.com/img.jpg")
 */
export function slugify(url: string): string {
  let cleaned = url.replace(/^[a-z][a-z0-9+\-.]*:\/\//i, '');
  const anchorIndex = cleaned.indexOf('#');
  if (anchorIndex !== -1) {
    cleaned = cleaned.slice(0, anchorIndex);
  }
  return createHash('md5').update(cleaned).digest('hex');
}
