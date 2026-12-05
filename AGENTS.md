# AGENTS.md — Permanent Instructions for Coding Agents

This file defines mandatory rules, architectural boundaries, and engineering conventions for all AI coding agents working in this repository (`snh26` — **StateSync Web**).

---

## 1. Existing Architecture & Technologies

- **Monorepo Layout**:
  - `client/` — React 19 + Vite + ESLint frontend (`"type": "module"`, JavaScript + JSX).
    - Entrypoint: `client/src/main.jsx` -> `client/src/App.jsx`
    - HTTP client: `client/src/api/axios.js` (preconfigured Axios instance)
  - `server/` — Node.js + Express 5 backend (`"type": "module"`, JavaScript).
    - Entrypoint: `server/src/server.js` (currently exposes `GET /api/health`)
  - `docs/` — Project documentation, MVP scope, and daily development log (`docs/daily-log.md`).
- **Target Stack (MERN + Offline Web)**:
  - **Frontend**: React, Vite, JavaScript (ES Modules), Axios (`client/src/api/axios.js`), IndexedDB, Service Worker (application-shell caching).
  - **Backend**: Node.js, Express, Mongoose, MongoDB.
  - **Demo Domain**: Scholarship application workspace.

---

## 2. Non-Negotiable Architectural Decisions

1. **Preserve the Stack**: Keep React + Vite, JavaScript, Express, and MongoDB/Mongoose.
2. **Reuse Axios**: All client HTTP calls MUST use the shared `api` instance in `client/src/api/axios.js`. Do not create duplicate `axios.create()` instances or raw `fetch()` wrappers for API calls.
3. **Offline-First Local Persistence**: Use **IndexedDB** as the primary local store for workspace state so edits survive page refreshes and offline sessions.
4. **Service Worker App Shell**: Use a Service Worker to cache the application shell for offline loading.
5. **Pending Snapshot Sync Strategy**: Use a simple **pending snapshot** synchronization strategy (`localData`, `baseRevision`, `hasPendingChanges` / `syncStatus`) rather than an event-sourcing or operation-log queue.
6. **Atomic Revision-Checked Cloud Updates**: All cloud sync writes MUST use atomic MongoDB conditional updates (matching `workspaceId`, verified `ownerId`, and `revision === baseRevision`, incrementing `revision` atomically) to prevent lost updates and detect conflicts reliably.
7. **Conflict Preservation & Resolution**:
   - On `409 Conflict`, preserve **both** the local snapshot and the cloud snapshot in IndexedDB so neither is lost across refreshes.
   - Provide **Keep Local** and **Keep Cloud** as the primary user-controlled resolution actions. **Merge** is optional.

---

## 3. Security & Validation Requirements

- **Authenticated, Server-Verified Ownership**:
  - Every workspace read, create, restore, and sync endpoint MUST authenticate the user on the server and verify workspace ownership (`ownerId === req.user.id`) before returning or mutating data.
  - Never trust client-supplied `ownerId`, `userId`, or role/permission flags in request bodies.
- **No Auth or Permissions in Workspace Snapshots**:
  - Never store passwords, tokens, session secrets, or authorization/permission rules inside workspace snapshot payloads (neither in IndexedDB workspace data nor in MongoDB `data`).
- **Input Validation**:
  - Validate all API payloads (required fields, types, `baseRevision` as a non-negative integer, workspace payload size/structure) and return `400 Bad Request` on invalid input.
- **Environment Configuration**:
  - Keep secrets (`MONGODB_URI`, `JWT_SECRET` / session secrets), `PORT`, and `CLIENT_ORIGIN` in `.env` files (never committed). Provide `.env.example` templates when adding env vars.

---

## 4. Coding Conventions

- **JavaScript Only**: Do not introduce TypeScript (`.ts`/`.tsx` or `tsconfig.json`).
- **No Framework Replacements**: Do not introduce Next.js, Remix, or alternative build tools.
- **Modular Structure**:
  - Backend: separate concerns into `config/`, `models/`, `middleware/`, `controllers/`, and `routes/`.
  - Frontend: separate concerns into `api/`, `db/`, `hooks/`, and `components/`.
- **Clean & Concise Code**: Keep functions small and single-purpose, avoid duplicated logic, and handle errors explicitly (including centralized Express error middleware and normalized Axios error handling).
- **Documentation Integrity**: Preserve existing comments, docstrings, and `docs/daily-log.md` history unless explicitly asked to update them.

---

## 5. Dependency Restrictions

- Do **not** install dependencies without explicit user approval or task authorization.
- Keep dependencies minimal and aligned with the stack:
  - Approved planned additions when implementation begins: `mongoose` (and lightweight auth/validation helpers such as `bcryptjs` / `jsonwebtoken` if needed) on the server; optionally `idb` on the client if not using a small native IndexedDB wrapper.
  - Do **not** add heavy state-sync frameworks, CRDT engines, or event-queue libraries.

---

## 6. Testing & Verification Requirements

- Run `npm run lint` in `client/` after frontend edits and ensure zero ESLint errors.
- Verify backend health, authentication/ownership enforcement, offline persistence across browser refresh, cross-device MongoDB restoration, and `409 Conflict` detection + resolution flows before declaring any feature complete.
- **Truthfulness Rule**: Never claim functionality has been tested, built, or verified unless you actually ran the check/command/test after your final edit and observed the passing result. Clearly state any unverified or environment-blocked checks.

---

## 7. Git Safety Rules

- **Never** run `git commit`, `git push`, `git rebase`, `git reset --hard`, or any command that modifies or rewrites Git history automatically.
- Only inspect Git state (`git status`, `git diff`, `git log`) when needed, and leave all commits/pushes to the user unless explicitly instructed otherwise.
