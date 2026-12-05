# AGENTS.md — Permanent Instructions for Coding Agents

This file defines mandatory rules, architectural boundaries, and engineering conventions for all AI coding agents working in this repository (`snh26` — **Repathly**, built for **SNH-WD-01 — StateSync Web**).

---

## 1. Current Architecture & Technologies

- **Monorepo Layout**:
  - `client/` — React 19 + Vite 8 + ESLint frontend (`"type": "module"`, JavaScript + JSX).
    - Entrypoints: `client/src/main.jsx` (registers `/sw.js` in production) -> `client/src/App.jsx`.
    - HTTP client: `client/src/api/axios.js` (shared Axios instance with `withCredentials: true`; uses `"/api"` in production and `"http://localhost:5000/api"` in development unless `VITE_API_BASE_URL` is set), wrapped by `authApi.js` and `workspaceApi.js`.
    - Offline storage & sync: `client/src/db/indexedDb.js` (`statesync_db` with `workspaces` and `meta` stores), `client/src/hooks/useWorkspaceApp.js`, `client/public/sw.js`, and `precacheServiceWorkerPlugin` in `client/vite.config.js`.
    - UI & helpers: `client/src/components/`, `client/src/constants/workspaceConstants.js`, `client/src/utils/workspaceHelpers.js`.
  - `server/` — Node.js + Express 5 + Mongoose 9 backend (`"type": "module"`, JavaScript).
    - Entrypoint: `server/src/server.js` (connects to MongoDB via `config/db.js` before listening on `0.0.0.0` and `process.env.PORT || 5000`; exposes `/api/health`, `/api/auth`, `/api/workspaces`; serves `client/dist/` with SPA fallback when present).
    - Modules: `config/`, `models/` (`User.js`, `Workspace.js`), `middleware/` (`authMiddleware.js`, `errorHandler.js`, `validateRequest.js`), `controllers/` (`authController.js`, `workspaceController.js`), and `routes/` (`authRoutes.js`, `workspaceRoutes.js`).
  - `docs/` — Project documentation (`MVP-SCOPE.md`, `THIRD-PARTY-DISCLOSURES.md`, `daily-log.md`).
- **Demo Domain**: Scholarship application workspace (4 sections: Applicant Profile, Academic Details, Statement of Purpose, Supporting Checklist).

---

## 2. Non-Negotiable Architectural Decisions

1. **Preserve the Stack**: Keep React + Vite, JavaScript, Express, and MongoDB/Mongoose.
2. **Reuse Axios**: All client HTTP calls MUST use the shared `api` instance in `client/src/api/axios.js`. Do not create duplicate `axios.create()` instances or raw `fetch()` wrappers for API calls.
3. **Offline-First Local Persistence**: Use **IndexedDB** (`statesync_db`) as the primary local store for workspace state so edits survive page refreshes and offline sessions.
4. **Service Worker App Shell**: Use `client/public/sw.js` (precached via `client/vite.config.js`) to cache static app-shell assets while keeping `/api/*` requests network-only.
5. **Pending Snapshot Sync Strategy**: Use the **pending snapshot** synchronization strategy (`localData`, `baseRevision`, `hasPendingChanges`, `syncStatus`) rather than an event-sourcing or operation-log queue.
6. **Atomic Revision-Checked Cloud Updates**: All cloud sync writes MUST use atomic MongoDB conditional updates (`findOneAndUpdate` matching `workspaceId`, verified `ownerId`, and `revision === baseRevision`, incrementing `revision` atomically).
7. **Conflict Preservation & Resolution**:
   - On `409 Conflict`, preserve **both** `localData` and `conflictCloudSnapshot` in IndexedDB across reloads.
   - Provide **Keep Local** (`Keep my changes`) and **Keep Cloud** (`Use latest saved version`) as the primary user-controlled resolution actions.

---

## 3. Security & Validation Requirements

- **Authenticated, Server-Verified Ownership**:
  - Auth uses `bcryptjs` password hashing and `jsonwebtoken` stored in HttpOnly `statesync_token` cookies (`SameSite=Lax`, `Secure` when `NODE_ENV=production`). Never store JWTs in `localStorage`.
  - Every workspace endpoint MUST authenticate the user via `requireAuth` and verify `ownerId === req.user.id` before returning or mutating data.
  - Never trust client-supplied `ownerId`, `userId`, or role/permission flags in request bodies.
- **No Auth or Permissions in Workspace Snapshots**:
  - Never store passwords, tokens, session secrets, or authorization/permission rules inside workspace snapshot payloads (neither in IndexedDB nor in MongoDB `data`).
- **Input Validation**:
  - Validate all API payloads (required fields, types, `baseRevision` as an integer `>= 1`, plain-object `data`, forbidden-key checks) and return `400 Bad Request` on invalid input.
- **Environment Configuration**:
  - Keep secrets (`MONGODB_URI`, `JWT_SECRET`), `PORT`, and `CLIENT_ORIGIN` in `.env` files (never committed). Keep `server/.env.example` up to date.

---

## 4. Coding Conventions

- **JavaScript Only**: Do not introduce TypeScript (`.ts`/`.tsx` or `tsconfig.json`).
- **No Framework Replacements**: Do not introduce Next.js, Remix, or alternative build tools.
- **Modular Structure**:
  - Backend: `config/`, `models/`, `middleware/`, `controllers/`, `routes/`.
  - Frontend: `api/`, `components/`, `constants/`, `db/`, `hooks/`, `utils/`.
- **Clean & Concise Code**: Keep functions small and single-purpose, avoid duplicated logic, and handle errors explicitly via centralized Express error middleware and normalized Axios error handling.
- **Documentation Integrity**: Preserve existing comments, docstrings, and `docs/daily-log.md` history unless explicitly asked to update them.

---

## 5. Dependency Restrictions

- Do **not** install dependencies without explicit user approval.
- Current installed dependencies:
  - `client/`: `react`, `react-dom`, `axios` (native IndexedDB and Service Worker APIs are used directly).
  - `server/`: `express`, `mongoose`, `bcryptjs`, `jsonwebtoken`, `cookie-parser`, `cors`, `dotenv`.
- Do **not** add heavy state-sync frameworks, CRDT engines, or event-queue libraries.

---

## 6. Testing & Verification Requirements

- Run `npm run lint` and `npm run build` in `client/` after frontend edits and ensure zero ESLint errors.
- Run `node --check` on modified backend files and verify health, auth/ownership, offline refresh recovery, sync, and `409 Conflict` flows when runtime changes are made.
- **Truthfulness Rule**: Never claim functionality has been tested, built, or verified unless you actually ran the check/command/test after your final edit and observed the passing result. Clearly state any unverified or environment-blocked checks.

---

## 7. Git Safety Rules

- **Never** run `git commit`, `git push`, `git rebase`, `git reset --hard`, or any command that modifies or rewrites Git history automatically.
- Only inspect Git state (`git status`, `git diff`, `git log`) when needed, and leave all commits/pushes to the user unless explicitly instructed otherwise.
