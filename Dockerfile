FROM node:22-bookworm-slim
WORKDIR /app
COPY package.json ./
# Optional build-only CA bundle for managed HTTPS proxies.
RUN --mount=type=secret,id=build_ca \
    if [ -f /run/secrets/build_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/build_ca; fi && \
    npm install --omit=dev --no-audit --no-fund
COPY . .
RUN mkdir -p worker
ENV PORT=8080 NODE_ENV=production
EXPOSE 8080
CMD ["node", "local.mjs"]
