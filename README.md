# Pushkar Sahayak — Open-Source Pilgrim & Authority Safety Platform

Full-stack **React + TypeScript + Vite + Express + SSE + Firebase (Authentication & Cloud Firestore)** web application for Godavari Pushkaralu & Maha Kumbh crowd management, pilgrim guidance, and emergency command operations.

## Features

- **Pilgrim Portal**: Live Ghat capacity & crowd density monitor, Holy Dip QR Pass booking, offline scriptural affirmations, Lost & Found reporting, multilingual Text-to-Speech, SOS distress beacon, and persistent Offline Mode detection.
- **Authority Command Portal**: Role-based access control (`super_admin`, `commander`, `gate_volunteer`, `medical_officer`) backed by Firebase Authentication & Firestore rules, QRT dispatch, gate QR scanner, AI crowd anomaly & dispersal planners, and officer roster management.
- **Real-Time Sync**: Server-Sent Events (`/api/live/stream`) paired with Cloud Firestore hydration.

---

## Local Setup (After Extracting the ZIP)

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` and set your keys:
   ```env
   GEMINI_API_KEY="your_gemini_api_key_here"
   APP_URL="http://localhost:3000"
   PORT=3000
   ```

3. **Run in development mode** (Express API + SSE + Vite on `http://localhost:3000`)
   ```bash
   npm run dev
   ```

4. **Type-check & build for production**
   ```bash
   npm run lint
   npm run build
   NODE_ENV=production npm start
   ```

---

## Host on GitHub

After extracting the ZIP archive into a folder:

```bash
cd pushkar-sahayak-opensource
git init
git add .
git commit -m "Initial commit: Pushkar Sahayak full-stack platform"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
git push -u origin main
```

GitHub Actions (`.github/workflows/ci.yml`) will automatically run `npm run lint` and `npm run build` on every push to `main`.

---

## Open-Source Hosting & Deployment Options

- **Render (Blueprint)**: Connect your GitHub repo on Render; `render.yaml` is preconfigured. Add `GEMINI_API_KEY` in the Render environment dashboard.
- **Docker / Fly.io / Railway / Cloud Run**:
  ```bash
  docker build -t pushkar-sahayak .
  docker run -p 3000:3000 -e GEMINI_API_KEY="your_key" pushkar-sahayak
  ```
- **Firebase Forking Note**: Replace `firebase-applet-config.json` with your own Firebase Web App config and deploy `firestore.rules` via `firebase deploy --only firestore:rules` if hosting an independent fork.

---

## Export Clean Open-Source ZIP Locally

To generate a fresh, GitHub-ready `.zip` package (automatically excluding `.env`, `node_modules/`, `dist/`, `.data/`, and internal caches):

```bash
npm run export:zip
```
