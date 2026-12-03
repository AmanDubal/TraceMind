FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
COPY packages ./packages
COPY apps/api/package.json ./apps/api/package.json
RUN npm install
COPY apps/api ./apps/api
COPY prisma ./prisma
RUN npm --workspace=@flowpilot/api run prisma:generate
EXPOSE 4000
CMD ["npm", "--workspace=@flowpilot/api", "run", "dev"]
