FROM node:22-alpine
WORKDIR /app
COPY --chown=node:node server.mjs ./
COPY --chown=node:node public ./public
COPY --chown=node:node clients ./clients
USER node
ENV PORT=8080
EXPOSE 8080
CMD ["node", "server.mjs"]
