import { Request, Response, NextFunction } from 'express';
import { verifySignature } from '../utils/signature';
import { slugify } from '../utils/slug';
import { config } from '../config';

/**
 * Express middleware that validates the HMAC-SHA256 URL signature.
 *
 * The signature is only required when the `url` query parameter is present
 * (i.e. when a download is needed). Cached images are accessible by id alone.
 *
 * Expected query parameters when url is present:
 *   - url=<encoded source URL>
 *   - ts=<unix timestamp seconds>
 *   - sign=<HMAC-SHA256(secret, url + ":" + ts) as hex>
 *
 * Also verifies that slug(url) matches :id in the route params.
 */
export function validateSignature(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const url = req.query['url'] as string | undefined;

  // No url parameter → no download intended → skip signature check
  if (!url) {
    next();
    return;
  }

  const ts = req.query['ts'] as string | undefined;
  const sign = req.query['sign'] as string | undefined;

  if (!ts || !sign) {
    res.status(401).json({ error: 'Missing ts or sign parameters' });
    return;
  }

  const result = verifySignature(
    url,
    ts,
    sign,
    config.hmacSecret,
    config.signatureValiditySeconds,
  );

  if (!result.valid) {
    res.status(401).json({ error: 'Invalid or expired signature', reason: result.reason });
    return;
  }

  // The id in the URL path must match the slug of the provided url
  const expectedId = slugify(url);
  if (req.params['id'] !== expectedId) {
    res.status(400).json({ error: 'ID does not match URL slug' });
    return;
  }

  next();
}
