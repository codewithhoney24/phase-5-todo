# Stage 1: Install dependencies (Using SLIM for better binary compatibility)
FROM node:20-slim AS deps
WORKDIR /app

# System libraries for build tools
RUN apt-get update -o Acquire::Check-Valid-Until=false -o Acquire::Check-Date=false && \
    apt-get install -y python3 make g++ && \
    rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm install

# Stage 2: Build the application
FROM node:20-slim AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# IMPORTANT: Fix the build command mismatch
# Resetting the build environment
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

# API URLs replacement
RUN sed -i 's|http://localhost:8001|http://backend:8001|g' ./app/api/chat/route.ts || true

# Next Build (Standard build)
RUN npm run build

# Stage 3: Production runner (Back to Alpine for small size)
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# Standalone configuration (Make sure 'output: standalone' is in next.config.js)
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]