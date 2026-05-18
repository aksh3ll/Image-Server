# ImageServer

ImageServer is a TypeScript/Node.js API that downloads, caches, and resizes images on demand.
It is designed as a cache-first image proxy with HMAC-signed download requests and filesystem storage.

## Introduction

The project is based on real-life experience. Fifteen years ago, I was working for a small company. I was asked to do maintenance on an old but reliable web service: an image server used as a proxy between our website and our clients' websites. The web service was a classic LAMP (Linux, Apache, MySQL, and PHP) service. MySQL contained the IDs and URLs from our clients' website images, and on the fly, our web service was downloading them, making thumbnails, and displaying them on our website. All the magic behind it was done with ImageMagick.

A bit later, an external contractor was called in to create a new version using the latest trending fad: Node.js. And yes, the non-blocking, single-threaded architecture was highly parallelizable. It was a huge success.

Then came our new partner, Microsoft (M$), with a new technology: the cloud. They gave us resources and even free consulting to use their newly available technology, Azure, alongside their Windows nodes. And that is where I really entered the story.

I was tasked with porting this tiny web service from LMN (Linux / MySQL / Node) to Windows Node, Azure Tables, and Blobs. Let's just say it was a bit painful and took far too much time. This was also long before the nice async/await syntax and all those helpful modules.

At the time, there was a backend script to pull data from MySQL to the Azure table. For this tiny exercise, I didn't want to add a real database. I went back to the old website, which now only served as a resizing tool for other websites. That's where I got the idea for the dual system: either display already uploaded images or use a signature and a date to validate the URL parameter. This part was also inspired by the Chirpy project from boot.dev and its use of JWT tokens. I didn't keep the payload, only the signature.

I started a first draft of the code, but recently I took a course on Agentic coding, right around the time GitHub announced they would drastically reduce the token limits for their basic $10 subscription. That was the final push to restart, rewrite, and put everything into the analysis and the agent.md file, burn all those final tokens, and extract all the brain juice I can while I could, for finally vibe-code some tests and small adjustments.

It's a mix of my different experiences some very old, and some very recent ones from boot.dev.


## Features

- On-demand image resize and format conversion
- Cache-first pipeline (resized variant -> original -> download)
- HMAC-SHA256 signed URL validation for download requests
- Deterministic image IDs from URL slugs
- Filesystem-only storage (no database)
- Distroless Docker runtime image with ImageMagick
- Placeholder image fallback when download/identify/resize fails

## Tech Stack

- Node.js 20
- TypeScript
- Express
- gm + ImageMagick
- Docker (multi-stage, distroless final image)

## Request API

Route:

```http
GET /resize/:id/:dimensions/image.:format
```

Example:

```http
GET /resize/2f44f129dd9d4f7efec654219538f878/800x600/image.webp?url=https%3A%2F%2Fexample.com%2Fphoto.jpg&ts=1713984000&sign=<hex>
```

Path params:

- `id`: deterministic MD5 slug of the URL
- `dimensions`: `WxH` format, e.g. `800x600`
- `format`: one of `jpeg`, `png`, `webp`, `gif`

Query params:

- `url` optional unless image is not yet cached
- `ts` required when `url` is present
- `sign` required when `url` is present

When `url` is not provided, the server only attempts cache reads.

## Processing Pipeline

1. If resized variant exists, serve it.
2. Else if original exists, resize -> cache variant -> serve.
3. Else if `url` is missing, serve placeholder.
4. Else validate signature and `id` match.
5. Download source image.
6. Identify source metadata.
7. Store original as `<id>.0`.
8. Store JSON record.
9. Resize and convert.
10. Store resized variant.
11. Serve resized image.

Any failure in download/identify/resize paths returns `assets/placeholder.png`.

## Signature Scheme

The server verifies:

- Message: `url + ":" + ts`
- Algorithm: HMAC-SHA256
- Output: lowercase hex digest
- Validity window: controlled by `SIGNATURE_VALIDITY_SECONDS`

Signature is required only when `url` is present.

### Generate ID and Signature (Node.js example)

```js
const crypto = require('crypto');

function slugify(url) {
  let cleaned = url.replace(/^[a-z][a-z0-9+\-.]*:\/\//i, '');
  const hashIndex = cleaned.indexOf('#');
  if (hashIndex !== -1) cleaned = cleaned.slice(0, hashIndex);
  return crypto.createHash('md5').update(cleaned).digest('hex');
}

function sign(url, ts, secret) {
  return crypto.createHmac('sha256', secret).update(`${url}:${ts}`).digest('hex');
}

const url = 'https://example.com/photo.jpg';
const ts = Math.floor(Date.now() / 1000).toString();
const secret = process.env.HMAC_SECRET;

const id = slugify(url);
const signature = sign(url, ts, secret);

console.log({ id, ts, signature });
```

## Storage Layout

All files are rooted under `DATA_DIR` (default `./data`).

Derived paths by ID first four chars (`a/b/c/d` for `abcd1234...`):

- Record: `data/records/a/b/c/d/<id>.json`
- Original: `data/images/a/b/c/d/<id>.0`
- Resized: `data/images/a/b/c/d/<id>_<dimensions>.<format>`

Example record:

```json
{
  "id": "abcd1234...",
  "url": "https://example.com/photo.jpg",
  "format": "jpeg",
  "width": 1920,
  "height": 1080,
  "createdAt": "2026-04-29T12:34:56.000Z"
}
```

## Environment Variables

Copy `.env.example` to `.env` and set values:

- `PORT` default `3000`
- `HMAC_SECRET` required
- `SIGNATURE_VALIDITY_SECONDS` default `86400`
- `REQUEST_TIMEOUT_MS` default `10000`
- `DATA_DIR` default `./data`

## Local Development

Install dependencies:

```bash
npm install
```

Build:

```bash
npm run build
```

Run dev server:

```bash
npm run dev
```

Run production build:

```bash
npm run build && npm start
```

Run tests:

```bash
npm test
```

## NPM Scripts

- `npm run build` -> Compile TypeScript (`npx --yes -p typescript tsc`)
- `npm start` -> Run compiled server from `dist/index.js`
- `npm run dev` -> Run server in watch mode with `nodemon` + `ts-node`
- `npm run setup` -> Generate placeholder assets (`scripts/create-placeholder.js`)
- `npm run postinstall` -> Auto-generate placeholder assets after install
- `npm test` -> Run test suite with Vitest
- `npm run gen-url -- <image-url>` -> Generate a signed ImageServer URL using `src/test_urls.ts`

## Test URL Generator Script

`src/test_urls.ts` is a standalone CLI helper that takes one image URL and prints a valid signed ImageServer URL.

Usage:

```bash
npm run gen-url -- https://upload.wikimedia.org/wikipedia/commons/8/8d/Cthulhu_sketch_by_Lovecraft.jpg
```

Optional environment variables used by the script:

- `HMAC_SECRET` required (same secret as the server)
- `SERVER_URL` default `http://localhost:3000`
- `DIMENSIONS` default `800x600`
- `FORMAT` default `webp`

## Docker

Build image:

```bash
docker build -t imageserver .
```

Run with local volume:

```bash
docker run --rm -p 3000:3000 --env-file .env -v "$(pwd)/data:/app/data" imageserver
```

Or use Compose:

```bash
docker compose up --build
```

## Project Structure

```text
src/
  index.ts
  config.ts
  test_urls.ts
  middleware/
    validateSignature.ts
  routes/
    resize.ts
  services/
    cacheService.ts
    imageDownloader.ts
    imageProcessor.ts
    recordService.ts
  utils/
    idPath.ts
    signature.ts
    slug.ts
scripts/
  create-placeholder.js
assets/
  placeholder.png
data/
```

## Notes

- Supported output formats: `jpeg`, `png`, `webp`, `gif`
- ID must match `slug(url)` when `url` is present
- Runtime dependencies are intentionally minimal
