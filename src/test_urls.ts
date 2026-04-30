import { createHmac } from 'crypto';
import dotenv from 'dotenv';
import { slugify } from './utils/slug';

dotenv.config();

const url = process.argv[2];
if (!url) {
	console.error('Usage: ts-node src/test_urls.ts <image-url>');
	process.exit(1);
}

const secret = process.env['HMAC_SECRET'];
if (!secret) {
	console.error('Error: HMAC_SECRET environment variable is not set');
	process.exit(1);
}

const host = process.env['SERVER_URL'] ?? 'http://localhost:3000';
const dimensions = process.env['DIMENSIONS'] ?? '800x600';
const format = process.env['FORMAT'] ?? 'webp';

const ts = Math.floor(Date.now() / 1000).toString();
const id = slugify(url);
const sign = createHmac('sha256', secret).update(`${url}:${ts}`).digest('hex');
const full = `${host}/resize/${id}/${dimensions}/image.${format}?url=${encodeURIComponent(url)}&ts=${ts}&sign=${sign}`;

console.log(full);
