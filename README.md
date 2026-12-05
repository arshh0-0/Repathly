# Repathly

**Repathly** — *Pick up right where you left off.*

An offline-first, cross-device workspace recovery platform built for **SNH-WD-01 — StateSync Web: Websites That Resume Themselves** (SpectoV National Hackathon '26, Web Development Track).

- **Repository**: `https://github.com/arshh0-0/snh26` (`main` branch)
- **Live Demo**: `https://repathly.onrender.com/`

---

## Problem & Solution

Web applications often lose unfinished work when users lose internet connectivity, refresh the browser, or switch devices mid-task. **Repathly** solves this using a scholarship application demonstration workflow (4 sections: Applicant Profile, Academic Details, Statement of Purpose, Supporting Checklist) backed by:

1. **Offline-First Local Persistence**: Every edit, active section, and last focused field is persisted immediately in **IndexedDB** (`statesync_db`), surviving offline sessions and browser refreshes.
2. **Offline App-Shell Caching**: A production **Service Worker** (`client/public/sw.js`) precaches built HTML, CSS, JS, and logo assets via `client/vite.config.js` while keeping `/api/*` requests network-only.
3. **Authenticated Cloud Sync**: **Express 5** + **Mongoose 9** (**MongoDB Atlas**) stores user accounts (`bcryptjs` + HttpOnly `SameSite=Lax` JWT cookies) and enforces server-verified workspace ownership (`ownerId`).
4. **Revision-Based Conflict Detection & Resolution**: Atomic `findOneAndUpdate` checks (`workspaceId + ownerId + revision === baseRevision`) detect stale writes with HTTP `409 Conflict`, preserve both snapshots across reloads, and let users choose **Keep my changes** or **Use latest saved version**.
5. **Session Recovery**: **Resume Work** (`RecoveryView.jsx`) summarizes the user's last active section, last edited field, and unfinished items with one-click **Resume Where I Left Off**.

---

## Architecture & Tech Stack

- **Frontend (`client/`)**: React 19, Vite 8, Axios (`client/src/api/axios.js` with `withCredentials: true`, using `http://localhost:5000/api` in development and same-origin `/api` in production), native IndexedDB (`client/src/db/indexedDb.js`), and Service Worker (`client/public/sw.js`).
- **Backend (`server/`)**: Node.js, Express 5, Mongoose 9, MongoDB Atlas, `bcryptjs`, `jsonwebtoken`, `cookie-parser`, `cors`, `dotenv`.
- **Single-Origin Production Serving**: `server/src/server.js` serves `client/dist/` with an SPA fallback (excluding `/api/*`, which returns JSON `404` for unknown routes) and binds `0.0.0.0` on `process.env.PORT`.

---

## Local Setup & Running

### 1. Environment Variables
Copy `server/.env.example` to `server/.env` and configure:

```env
MONGODB_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_random_jwt_secret
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
```

*(Optional for split frontend dev/preview: `VITE_API_BASE_URL` in `client/.env` overrides the default Axios `baseURL`.)*

### 2. Run Backend (`server/`)
```bash
cd server
npm install
npm run dev
```

### 3. Run Frontend (`client/`)
For development:
```bash
cd client
npm install
npm run dev
```

For production build & Service Worker offline preview:
```bash
cd client
npm run build
npx vite preview --port 5173
```

---

## Known Limitations

- **Cross-Device UI Context**: Workspace `data`, `revision`, and `lastSyncedBy` synchronize across devices via MongoDB, whereas `activeSection`, `lastFocusedField`, and `activeView` are persisted locally in IndexedDB (not synced to the cloud).
- **Conflict Merging**: Conflict resolution provides **Keep my changes** and **Use latest saved version**; field-by-field custom merging is not implemented.
- **Deployment**: Configured for single-origin Render deployment (`NODE_ENV=production`), which is pending live HTTPS verification.

---

## Documentation

- [MVP Scope & Architecture](docs/MVP-SCOPE.md)
- [Third-Party Disclosures](docs/THIRD-PARTY-DISCLOSURES.md)
- [Development Log](docs/daily-log.md)
- [Coding Agent Instructions](AGENTS.md)
