# GUI-Tester von EduKSX-UI – Abbild für das DEV-System (#82). Nie für PROD oder TEST.
# Bauen im Repo-Ordner:  docker build -f gui-tester/Dockerfile -t eduksx-gui-tester:dev .
# Gleiches Abbild für «eigener Server» (deploy/server) und «Cloudflare Containers» (deploy/cloudflare).
FROM mcr.microsoft.com/playwright:v1.65.2-noble

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build && npm run site:build

WORKDIR /app/gui-tester
RUN npm ci --omit=dev --no-audit --no-fund

# Nur DEV: der Server verweigert den Start mit anderer Umgebung oder einem Host ohne «dev» im Namen.
ENV GUI_TESTER_ENV=dev \
    GUI_TESTER_PORT=4180 \
    GUI_TESTER_BIND=0.0.0.0 \
    GUI_TESTER_BERICHTE=/data/berichte \
    GUI_PROTOTYP_DB=/data/prototypen.sqlite
RUN mkdir -p /data/berichte && chown -R pwuser /data
USER pwuser
EXPOSE 4180
CMD ["node", "--disable-warning=ExperimentalWarning", "server.mjs"]
