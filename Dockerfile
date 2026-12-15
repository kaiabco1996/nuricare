# Single-stage image: builds the web app + bundles the server, then runs the
# all-in-one Node service (serves the built web app + API + Socket.IO).
FROM node:22-bookworm-slim

# Build toolchain for better-sqlite3 native compile
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install deps first (better layer caching). Include dev deps for the build tools.
COPY package.json package-lock.json* ./
COPY apps/web/package.json apps/web/package.json
COPY apps/server/package.json apps/server/package.json
RUN npm install --include=dev

# Copy source and build (vite build + esbuild server bundle)
COPY . .
RUN npm run build

ENV NODE_ENV=production
ENV PORT=10000
EXPOSE 10000

# Reseeds the demo DB on each start, then serves everything on $PORT.
CMD ["npm", "run", "start"]
