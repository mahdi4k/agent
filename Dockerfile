# Stage 1: Build Next.js standalone app on Node 24 (Debian 13 Trixie)
FROM node:24-trixie-slim AS builder
WORKDIR /app
COPY package*.json ./
RUN npm install --no-audit --no-fund
COPY . .
RUN npm run build

# Stage 2: Official Hermes image + Next.js Hub supervised by s6-overlay
FROM nousresearch/hermes-agent:latest
USER root

# Copy Node 24 binary so node:sqlite works without touching Hermes's bundled Node
COPY --from=builder /usr/local/bin/node /opt/hub/node

# Copy Next.js standalone output
COPY --from=builder /app/public /opt/hub/public
COPY --from=builder /app/.next/standalone /opt/hub/
COPY --from=builder /app/.next/static /opt/hub/.next/static

# Register my-hub as a supervised s6-overlay service
RUN chown -R hermes:hermes /opt/hub \
    && mkdir -p /etc/s6-overlay/s6-rc.d/my-hub/dependencies.d \
    && printf 'longrun\n' > /etc/s6-overlay/s6-rc.d/my-hub/type \
    && touch /etc/s6-overlay/s6-rc.d/my-hub/dependencies.d/legacy-cont-init \
    && touch /etc/s6-overlay/s6-rc.d/user/contents.d/my-hub \
    && printf '%s\n' \
      '#!/command/with-contenv sh' \
      'export NODE_ENV=production' \
      'export PORT=8000' \
      'export HOSTNAME=0.0.0.0' \
      'export DATA_DIR=/opt/data/hub' \
      'mkdir -p /opt/data/hub/books' \
      'chown -R hermes:hermes /opt/data/hub 2>/dev/null || true' \
      'cd /opt/hub' \
      'exec s6-setuidgid hermes /opt/hub/node server.js' \
      > /etc/s6-overlay/s6-rc.d/my-hub/run \
    && chmod +x /etc/s6-overlay/s6-rc.d/my-hub/run

EXPOSE 8000
CMD ["gateway", "run"]