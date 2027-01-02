FROM node:24-alpine
WORKDIR /app
COPY package.json ./
COPY src ./src
ENV PORT=8787 DATA_FILE=/data/db.json
VOLUME ["/data"]
EXPOSE 8787
CMD ["node", "src/index.js"]
