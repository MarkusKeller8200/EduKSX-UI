# EduKSX-UI für das DEV-System (#82, #135): App (Testseite, GUI-Tester, Prüfseiten) und Server mit SQLite für die
# GUI-Prototypen. Nie für PROD oder TEST. Gebaut vom Workflow «DEV-Abbild» (ghcr.io/markuskeller8200/eduksx-ui-dev).
# Bauen im Repo-Ordner:  docker build -f gui-tester/Dockerfile -t eduksx-gui-tester:dev .
# Lokal im Docker testen (Container «eduksx-ui», Umgebung local): docker/lokal.sh (#269, #367).
# Ausrollen: Komodo holt das Abbild von main selbst (gui-tester/README.md › DEV-Server).
FROM mcr.microsoft.com/playwright:v1.65.2-noble

ARG COMMIT=
WORKDIR /app
COPY package.json package-lock.json ./
# --ignore-scripts: «prepare» baut sonst schon vor dem Kopieren der Quellen
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY . .
RUN EDUKSX_UI_COMMIT="$COMMIT" npm run build && EDUKSX_UI_COMMIT="$COMMIT" npm run site:build

WORKDIR /app/gui-tester
RUN npm ci --omit=dev --no-audit --no-fund

# Nur DEV: der Server verweigert den Start mit anderer Umgebung oder einem Host ohne «dev» im Namen.
ENV GUI_TESTER_ENV=dev \
    EDUKSX_UI_COMMIT=${COMMIT} \
    GUI_TESTER_PORT=4180 \
    GUI_TESTER_BIND=0.0.0.0 \
    GUI_TESTER_BERICHTE=/data/berichte \
    GUI_PROTOTYP_DB=/data/prototypen.sqlite \
    DEV_PASSWORT_DATEI=/data/passwort-hash
RUN mkdir -p /data/berichte && chown -R pwuser /data
USER pwuser
EXPOSE 4180
CMD ["node", "--disable-warning=ExperimentalWarning", "server.mjs"]
