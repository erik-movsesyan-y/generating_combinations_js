FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY src ./src
COPY sql ./sql
COPY .env.example .env

EXPOSE 3000

CMD ["node", "src/server.js"]
