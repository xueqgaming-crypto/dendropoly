FROM node:22-bookworm-slim
WORKDIR /app
COPY . .
RUN node bundle.mjs
ENV PORT=8080
EXPOSE 8080
CMD ["node", "local.mjs"]
