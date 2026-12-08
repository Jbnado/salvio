FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY tsconfig.json ./
COPY src ./src
COPY site ./site
USER node
EXPOSE 8787
CMD ["node_modules/.bin/tsx", "src/node.ts"]
