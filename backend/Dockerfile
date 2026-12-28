# Development target includes nodemon; production target excludes dev dependencies.
FROM node:22-alpine AS development

WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY --chown=node:node src ./src

ENV NODE_ENV=development
ENV API_PORT=3000
USER node
EXPOSE 3000
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]


FROM node:22-alpine AS production

ENV NODE_ENV=production
ENV API_PORT=3000
WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --chown=node:node src ./src

USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["npm", "start"]
