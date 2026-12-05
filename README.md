# Repathly

**Repathly** — An offline-first, cross-device workspace recovery platform built for **SNH-WD-01 — StateSync Web: Websites That Resume Themselves**.

> *Pick up right where you left off.*

---

## Overview

Repathly prevents work loss when users switch devices, lose internet connectivity, or refresh their browser mid-workflow. Demonstrated through a multi-section **Scholarship Application** workspace, Repathly persists edits locally in IndexedDB, caches the application shell via a Service Worker, synchronizes revisions to MongoDB, and resolves multi-device edit conflicts safely without silent overwrites.

---

## Implemented Capabilities

- **Offline-First Persistence (`client/src/db/indexedDb.js`)**: Saves workspace drafts (`localData`, `baseRevision`, `hasPendingChanges`, `syncStatus`, `activeSection`, `lastFocusedField`) in IndexedDB (`statesync_db`).
- **Offline App Shell (`client/public/sw.js` + `client/vite.config.js`)**: Precaches built HTML, CSS, JS, and SVG assets during production builds while keeping `/api/*` requests network-only.
- **Authenticated Cloud Sync (`server/`)**: Express 5 + Mongoose REST API with `bcryptjs` password hashing, HttpOnly JWT cookie sessions, server-verified `ownerId` checks, and atomic `findOneAndUpdate` revision validation.
- **Conflict Detection & Resolution (`client/src/components/ConflictModal.jsx`)**: Handles HTTP `409 Conflict` by preserving both local and cloud snapshots across reloads and letting users choose **Keep my changes** or **Use latest saved version**.
- **Session Recovery (`client/src/components/RecoveryView.jsx`)**: Summarizes where the user left off (last active section, last edited field, unfinished items) with one-click **Resume Where I Left Off**.

---

## Tech Stack

- **Frontend**: React 19, Vite 8, Axios (`withCredentials: true`), IndexedDB, Service Worker
- **Backend**: Node.js, Express 5, Mongoose 9, MongoDB Atlas, `bcryptjs`, `jsonwebtoken`, `cookie-parser`

---

## Local Setup

1. **Backend (`server/`)**:
   - Copy `server/.env.example` to `server/.env` and set `MONGODB_URI`, `JWT_SECRET`, `PORT=5000`, and `CLIENT_ORIGIN=http://localhost:5173`.
   - Install & start:
     ```bash
     cd server
     npm install
     npm run dev
     ```
2. **Frontend (`client/`)**:
   - Install, build, and preview (recommended for Service Worker offline testing):
     ```bash
     cd client
     npm install
     npm run build
     npx vite preview --port 5173
     ```

---

## Documentation

- [MVP Scope & Architecture](docs/MVP-SCOPE.md)
- [Third-Party Disclosures](docs/THIRD-PARTY-DISCLOSURES.md)
- [Final Submission Checklist](docs/FINAL-SUBMISSION-CHECKLIST.md)
- [Development Log](docs/daily-log.md)
