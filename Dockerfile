FROM node:20-bookworm-slim

WORKDIR /app

RUN apt-get update && \
    apt-get install -y python3 python3-pip ffmpeg && \
    rm -rf /var/lib/apt/lists/*

COPY package*.json ./

RUN npm ci --omit=dev

# Install latest yt-dlp
RUN pip3 install --no-cache-dir --break-system-packages -U yt-dlp

COPY . .

ENV PORT=8080

EXPOSE 8080

CMD ["npm", "start"]