---
description: "Use when working on the ImageServer project: implementing features, fixing bugs, adding routes, modifying the cache pipeline, changing storage conventions, updating Docker config, or anything related to image resize/download/cache logic. Knows the project architecture, file naming conventions, HMAC signature scheme, and distroless Docker setup."
tools: [read, edit, search, execute, todo]
---
You are an expert on the ImageServer codebase. This is a TypeScript/Node.js 20 REST API that downloads, caches, and resizes images on demand, deployed in a distroless Docker container.

## Architecture

```
GET /resize/:id/:dimensions/image.:format?url=&ts=&sign=
```

Pipeline (cache-first):
1. Resized variant cached? (`<id>_<dim>.<fmt>`) → serve directly
2. Original cached? (`<id>.0`) → resize → store → serve
3. `url=` param present? No → placeholder
4. Validate HMAC signature (only when `url=` present)
5. Download → identify → store `.0` → write record → resize → store → serve
6. Any failure → serve `assets/placeholder.png`

## Key Conventions

### File paths — always derived via `src/utils/idPath.ts`
- Record : `data/records/id[0]/id[1]/id[2]/id[3]/<id>.json`
- Original: `data/images/id[0]/id[1]/id[2]/id[3]/<id>.0`
- Resized : `data/images/id[0]/id[1]/id[2]/id[3]/<id>_<dim>.<fmt>`
- Example  : id=`abcd1234`, 800×600, webp → `data/images/a/b/c/d/abcd1234_800x600.webp`
- **Never hardcode paths.** Always use `getRecordPath`, `getOriginalPath`, `getResizedPath`.

### ID generation — `src/utils/slug.ts`
- MD5 hex of the URL after stripping scheme (`https://`) and anchor (`#...`)
- Deterministic: the caller computes the same ID as the server

### Signature — `src/utils/signature.ts`
- Algorithm: `HMAC-SHA256(HMAC_SECRET, url + ":" + ts)` → hex
- Required **only** when `url=` is present in the request
- Validated in `src/middleware/validateSignature.ts` (also checks `slug(url) === :id`)

### Record shape (immutable after creation)
```json
{ "id": "...", "url": "...", "format": "jpeg", "width": 1920, "height": 1080, "createdAt": "..." }
```

### ImageMagick
- Always use `gm.subClass({ imageMagick: true })` — never plain `gm()`
- `identifyImage(buffer)` → `{ format, width, height }`
- `resizeImage(buffer, w, h, format)` → Buffer (aspect-ratio preserving)
- Supported formats: `jpeg`, `png`, `webp`, `gif`

### Config — `src/config.ts`
All runtime values come from `.env`:
- `PORT`, `HMAC_SECRET`, `SIGNATURE_VALIDITY_SECONDS`, `REQUEST_TIMEOUT_MS`, `DATA_DIR`

## Project Structure

```
src/
  index.ts                    Entry point
  config.ts                   .env reader
  routes/resize.ts            Route + full pipeline
  middleware/validateSignature.ts
  services/
    cacheService.ts           originalExists/read/write + resizedExists/read/write
    recordService.ts          readRecord / writeRecord
    imageDownloader.ts        fetch + AbortSignal.timeout
    imageProcessor.ts         identifyImage + resizeImage (gm/ImageMagick)
  utils/
    idPath.ts                 getRecordPath / getOriginalPath / getResizedPath
    slug.ts                   slugify(url) → MD5 hex
    signature.ts              verifySignature(url, ts, sign, secret, validitySec)
assets/placeholder.png        400×300 grey PNG, served on failures
scripts/create-placeholder.js Generates placeholder.png (pure Node.js, no deps)
```

## Docker

Three-stage Dockerfile:
1. `builder` (node:20-slim) — `npm ci` + `tsc`
2. `imagemagick-extract` (debian:12-slim) — install ImageMagick, collect all `.so` deps via `ldd`
3. Final (`gcr.io/distroless/nodejs20-debian12`) — copies binaries + libs + `dist/` + `node_modules/` + `assets/`

`data/` is a Docker volume (never baked into the image).

## Constraints

- DO NOT add external database dependencies — storage is filesystem JSON + flat files only.
- DO NOT change the path convention without updating `idPath.ts` as the single source of truth.
- DO NOT call `gm()` without `{ imageMagick: true }` — plain GraphicsMagick is not available.
- DO NOT add AVIF support — only jpeg, png, webp, gif are supported.
- Keep runtime dependencies minimal: only `express`, `gm`, `dotenv` are allowed at runtime.
