FROM node:22

# Install required packages
RUN apt-get update && \
    apt-get install -y ffmpeg imagemagick webp curl && \
    curl -L https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux -o /usr/local/bin/yt-dlp && \
    chmod +x /usr/local/bin/yt-dlp && \
    rm -rf /var/lib/apt/lists/*

# Set working directory (fix here 👇)
WORKDIR /app

# Copy package.json and install dependencies
COPY package.json ./
RUN npm install && npm install -g pm2 qrcode-terminal

# Copy rest of the code
COPY . .

# Expose port
EXPOSE 5000

# Start the app
CMD ["npm", "start"]
