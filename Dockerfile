FROM node:24-alpine

RUN apk add --no-cache ffmpeg

WORKDIR /app

COPY package.json tsconfig.json tsconfig.build.json tsconfig.client.json ./
RUN npm install --omit=dev --no-audit --no-fund \
  && npm install --no-save --no-audit --no-fund typescript

COPY shortcut.json ./
COPY src ./src
COPY scripts ./scripts

RUN npm run build \
  && npm prune --omit=dev \
  && npm cache clean --force

ENV PORT=8787
ENV HOST=0.0.0.0

EXPOSE 8787

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 8787) + '/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "dist/scripts/serve-node.js"]
