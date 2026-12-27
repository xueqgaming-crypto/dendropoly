FROM node:22-bookworm-slim
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY . .
RUN node scripts/fetch-wildlife-models.mjs && node bundle.mjs
ENV PORT=8080
EXPOSE 8080
CMD ["node", "local.mjs"]
