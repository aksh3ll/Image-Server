import { createHmac, timingSafeEqual } from 'crypto';

export interface SignatureResult {
  valid: boolean;
  reason?: string;
}

/**
 * Verifies a HMAC-SHA256 URL signature.
 * The message is: `${url}:${ts}` where ts is a Unix timestamp (seconds).
 * Uses timing-safe comparison to prevent timing attacks.
 */
export function verifySignature(
  url: string,
  ts: string,
  sign: string,
  secret: string,
  validitySeconds: number,
): SignatureResult {
  const tsNum = parseInt(ts, 10);
  if (isNaN(tsNum)) {
    return { valid: false, reason: 'invalid_timestamp' };
  }

  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - tsNum) > validitySeconds) {
    return { valid: false, reason: 'expired' };
  }

  const expected = createHmac('sha256', secret)
    .update(`${url}:${ts}`)
    .digest('hex');

  try {
    const expectedBuf = Buffer.from(expected, 'hex');
    const receivedBuf = Buffer.from(sign, 'hex');
    if (expectedBuf.length !== receivedBuf.length) {
      return { valid: false, reason: 'invalid_signature' };
    }
    if (!timingSafeEqual(expectedBuf, receivedBuf)) {
      return { valid: false, reason: 'invalid_signature' };
    }
  } catch {
    return { valid: false, reason: 'invalid_signature' };
  }

  return { valid: true };
}
