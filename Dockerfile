FROM node:22-alpine
WORKDIR /app
COPY package.json server.js db.js seed.json ./
COPY public ./public
ENV NODE_ENV=production PORT=3000 DATA_DIR=/data COOKIE_SECURE=1 TRUST_PROXY=1
VOLUME /data
EXPOSE 3000
USER node
CMD ["node", "--disable-warning=ExperimentalWarning", "server.js"]
