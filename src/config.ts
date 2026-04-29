import dotenv from 'dotenv';
dotenv.config();

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

export const config = {
  port: parseInt(process.env['PORT'] ?? '3000', 10),
  hmacSecret: requireEnv('HMAC_SECRET'),
  signatureValiditySeconds: parseInt(
    process.env['SIGNATURE_VALIDITY_SECONDS'] ?? '86400',
    10,
  ),
  requestTimeoutMs: parseInt(process.env['REQUEST_TIMEOUT_MS'] ?? '10000', 10),
  dataDir: process.env['DATA_DIR'] ?? './data',
};
