# Teclado Vivo: Node 24 sem dependências (node:sqlite embutido)
FROM node:24-slim
WORKDIR /app
COPY --chmod=644 server.mjs ./
COPY --chmod=755 public ./public
ENV NODE_ENV=production PORT=3000 DATA_DIR=/data
USER node
HEALTHCHECK --interval=30s --timeout=3s CMD node -e "fetch('http://127.0.0.1:3000/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "--no-warnings", "server.mjs"]
