FROM node:20-bookworm-slim

WORKDIR /app

# Install Python, pip and ffmpeg
RUN apt-get update && \
    apt-get install -y python3 python3-pip ffmpeg && \
    rm -rf /var/lib/apt/lists/*

# Copy package files
COPY package*.json ./

# Install Node dependencies
RUN npm ci --omit=dev

# Install yt-dlp
RUN pip3 install --no-cache-dir --break-system-packages yt-dlp

# Copy backend files
COPY . .

# Cloud Run provides PORT automatically
ENV PORT=8080

EXPOSE 8080

CMD ["npm", "start"]