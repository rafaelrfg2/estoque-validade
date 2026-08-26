FROM node:20-alpine AS base
WORKDIR /app
RUN apk add --no-cache openssl

COPY package*.json ./
RUN npm install

COPY . .
RUN npx prisma generate
RUN npm run build

FROM node:20-alpine
WORKDIR /app
# openssl: exigido pelo Prisma / postgresql16-client: fornece o pg_dump usado pela funcionalidade de backup
RUN apk add --no-cache openssl postgresql16-client
ENV NODE_ENV=production

COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/dist ./dist
COPY --from=base /app/prisma ./prisma
COPY package*.json ./

RUN mkdir -p /app/backups

EXPOSE 3333
CMD ["node", "dist/server.js"]
