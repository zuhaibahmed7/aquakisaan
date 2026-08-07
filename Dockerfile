# AquaKisaan — production image (Node 22.5+ required for node:sqlite)
FROM node:24-slim

WORKDIR /app

# Install workspace dependencies first (better layer caching).
COPY package.json package-lock.json ./
COPY server/package.json server/package.json
COPY client/package.json client/package.json
RUN npm ci

# Copy source and build the React client (outputs client/dist).
COPY . .
RUN npm run build

EXPOSE 8080

# Root "start" runs the server workspace, which serves both the API and
# client/dist (the server picks up process.env.PORT, set by Render).
CMD ["npm", "start"]
