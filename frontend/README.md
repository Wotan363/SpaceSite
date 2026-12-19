# SpaceSite - Frontend

Frontend für das Praktikum *Web-Anwendungen* (WS 2026/2027), umgesetzt mit HTML5, CSS3, JavaScript, jQuery und Bootstrap 4.6.2.

## Voraussetzungen

- [Node.js](https://nodejs.org/) (Version 20 oder neuer, siehe Backend-README)
- Laufender Backend-Server auf `http://localhost:8000`

## Installation

Einmalig die Abhängigkeiten im Verzeichnis `frontend` installieren:

```bash
cd frontend
npm install
```

## Server starten

Den Express-Webserver starten:

```bash
npm start
```
*(Alternativ: `node server.js`)*

Der Server läuft standardmäßig auf Port 3000: `http://localhost:3000`

## Verfügbare Seiten

Nach dem Starten des Servers können folgende Ansichten im Browser aufgerufen werden:

- **Landing Page (Katalog)**: `http://localhost:3000/index.html`
- **Buch-Einzelansicht**: `http://localhost:3000/book-detail.html?id=<BUCH_ID>`
- **Leseliste**: `http://localhost:3000/reading-list.html`
- **Login & Registrierung**: `http://localhost:3000/login-register.html`
- **Impressum**: `http://localhost:3000/impressum.html`
