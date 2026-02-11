FROM node:20-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY ../shared/package.json ./shared/

# Install dependencies
RUN npm install

# Copy source code
COPY . .
COPY ../shared ./shared

# Build TypeScript
RUN npm run build

# Expose port
EXPOSE 5000

# Start server
CMD ["npm", "start"]
