FROM node:22-alpine

WORKDIR /app

# Install build tools for better-sqlite3 native compilation
RUN apk add --no-cache python3 make g++

COPY package.json ./
RUN npm install --production

COPY server.js ./

# Database will be mounted via volume
ENV PORT=3000
ENV DB_PATH=/data/database/nauka-niemieckiego.db
ENV SCHEMA_PATH=/data/database/schema.sql
ENV SEED_PATH=/data/database/seed-data.sql
ENV USER_PATH=/data/database/setup-user.sql

EXPOSE 3000

CMD ["node", "server.js"]
