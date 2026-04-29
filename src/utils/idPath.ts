import { join } from 'path';

/**
 * Returns the intermediate path segments derived from the first 4 characters of the id.
 * Example: "abcd1234" → "a/b/c/d"
 */
function idSegments(id: string): string {
  if (id.length < 4) throw new Error(`ID too short (min 4 chars): "${id}"`);
  return join(id[0]!, id[1]!, id[2]!, id[3]!);
}

/**
 * Path to the JSON record for a given id.
 * Example: (abcd1234, ./data) → ./data/records/a/b/c/d/abcd1234.json
 */
export function getRecordPath(id: string, dataDir: string): string {
  return join(dataDir, 'records', idSegments(id), `${id}.json`);
}

/**
 * Path to the original downloaded image (raw, no extension).
 * Example: (abcd1234, ./data) → ./data/images/a/b/c/d/abcd1234.0
 */
export function getOriginalPath(id: string, dataDir: string): string {
  return join(dataDir, 'images', idSegments(id), `${id}.0`);
}

/**
 * Path to a resized/converted variant.
 * Example: (abcd1234, 800x600, webp, ./data) → ./data/images/a/b/c/d/abcd1234_800x600.webp
 */
export function getResizedPath(
  id: string,
  dimensions: string,
  format: string,
  dataDir: string,
): string {
  return join(dataDir, 'images', idSegments(id), `${id}_${dimensions}.${format}`);
}
