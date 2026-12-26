FROM node:22-alpine
WORKDIR /app
COPY package.json server.js db.js seed.json ./
COPY public ./public
ENV NODE_ENV=production PORT=3000 DATA_DIR=/data COOKIE_SECURE=1 TRUST_PROXY=1 FEE_AMOUNT=50 FEE_CURRENCY=USD MEMBERSHIP_DAYS=365
EXPOSE 3000
CMD ["node", "--disable-warning=ExperimentalWarning", "server.js"]
