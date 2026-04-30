# =============================================================================
# Stage 1: Build TypeScript
# =============================================================================
FROM node:20-slim AS builder
WORKDIR /app

# Copy scripts/ first so postinstall (placeholder generation) can run
COPY scripts/ ./scripts/
COPY package*.json ./
RUN if [ -f package-lock.json ] || [ -f npm-shrinkwrap.json ]; then npm ci; else npm install; fi

COPY tsconfig.json ./
COPY src/ ./src/
RUN npm run build

# =============================================================================
# Stage 2: Collect ImageMagick binaries + all shared library dependencies
# =============================================================================
FROM debian:12-slim AS imagemagick-extract

RUN apt-get update && apt-get install -y --no-install-recommends \
    imagemagick \
    libmagickcore-6.q16-6-extra \
    && rm -rf /var/lib/apt/lists/*

# Collect all .so dependencies of convert and identify while preserving paths
RUN mkdir -p /deps && \
    (ldd /usr/bin/convert; ldd /usr/bin/identify) 2>/dev/null | \
    awk '/=> \// { print $3 }' | sort -u | \
    while IFS= read -r lib; do \
        dst="/deps$(dirname "$lib")"; \
        mkdir -p "$dst"; \
        cp -L "$lib" "$dst/" 2>/dev/null || true; \
    done

# Collect ImageMagick coders (format handlers: JPEG, PNG, WebP, GIF, …)
RUN find /usr/lib -name '*.so' 2>/dev/null | grep -i 'imagemagick\|IM_MOD' | \
    while IFS= read -r lib; do \
        dst="/deps$(dirname "$lib")"; \
        mkdir -p "$dst"; \
        cp -L "$lib" "$dst/" 2>/dev/null || true; \
    done

# Collect .so dependencies of the coders themselves
RUN find /usr/lib -name '*.so' 2>/dev/null | grep -i 'imagemagick\|IM_MOD' | \
    xargs ldd 2>/dev/null | \
    awk '/=> \// { print $3 }' | sort -u | \
    while IFS= read -r lib; do \
        dst="/deps$(dirname "$lib")"; \
        mkdir -p "$dst"; \
        cp -L "$lib" "$dst/" 2>/dev/null || true; \
    done

# =============================================================================
# Stage 3: Final distroless image
# =============================================================================
FROM gcr.io/distroless/nodejs20-debian12
WORKDIR /app

# ImageMagick binaries
COPY --from=imagemagick-extract /usr/bin/convert  /usr/bin/convert
COPY --from=imagemagick-extract /usr/bin/identify /usr/bin/identify

# ImageMagick configuration (policy, delegates, …)
COPY --from=imagemagick-extract /etc/ImageMagick-6 /etc/ImageMagick-6

# ImageMagick runtime modules/config trees (coders, delegates, etc.)
COPY --from=imagemagick-extract /usr/lib/x86_64-linux-gnu/ImageMagick-6.9.11 /usr/lib/x86_64-linux-gnu/ImageMagick-6.9.11
COPY --from=imagemagick-extract /usr/share/ImageMagick-6 /usr/share/ImageMagick-6

# All collected shared library dependencies
COPY --from=imagemagick-extract /deps/ /

# Application
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist         ./dist
COPY --from=builder /app/assets       ./assets

EXPOSE 3000
CMD ["dist/index.js"]
