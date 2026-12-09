FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npx prisma generate
EXPOSE 4000
CMD ["sh","-c","npx prisma migrate deploy && npm run db:seed && npm run start:api"]
