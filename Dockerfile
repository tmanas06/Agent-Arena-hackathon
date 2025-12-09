FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy source files
COPY . .

# Build the application
RUN npm run build

# Expose ports
EXPOSE 3000 8080

# Create data directory
RUN mkdir -p /app/data/reports

# Start the server
CMD ["npm", "start"]

