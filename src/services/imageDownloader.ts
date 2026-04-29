/**
 * Downloads an image from a remote URL and returns its content as a Buffer.
 * Uses the native Node.js fetch API with an AbortSignal timeout.
 */
export async function downloadImage(
  url: string,
  timeoutMs: number,
): Promise<Buffer> {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    throw new Error(`Download failed: HTTP ${response.status} for ${url}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}
