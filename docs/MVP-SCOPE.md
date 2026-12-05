# Repathly — MVP Scope & Architecture Specification

## 1. Product Purpose & Target Users

**Repathly** is an offline-first, cross-device workspace recovery platform built for **SNH-WD-01 — StateSync Web: Websites That Resume Themselves**, using the MERN stack + IndexedDB to prevent work loss during unstable connectivity and resolve multi-device edit conflicts safely.

- **Demonstration Workflow**: A **Scholarship Application** workspace where applicants draft personal details, academic history, essays/statements of purpose, and document checklists.
- **Target Users**:
  - Students and scholarship applicants working across multiple devices (e.g., laptop at home, phone/library PC on the go) with intermittent or unreliable internet connections.
  - Evaluators/judges testing deterministic offline recovery, cloud restoration, and revision-based conflict resolution.

---

## 2. Three Non-Negotiable Core Features

1. **Offline-First State Preservation & Recovery After Refresh**
   - Every edit is written immediately to local **IndexedDB** (`pending snapshot` strategy).
   - A **Service Worker** caches the Vite application shell so the app loads and remains usable offline.
   - Refreshing or reopening the browser offline restores the exact latest local draft and sync status without data loss.
2. **Cross-Device Synchronization & Restoration Through MongoDB**
   - Authenticated users can sync their local snapshot to **MongoDB** (via Express + Mongoose).
   - Logging in on a second device/browser fetches the user's cloud workspace from MongoDB, hydrates local IndexedDB, and restores the exact application state and revision.
3. **Revision-Based Conflict Detection & User-Controlled Resolution**
   - Cloud updates use optimistic concurrency control (`baseRevision` checked atomically against MongoDB `revision`).
   - If another device advanced the cloud revision, the server rejects the stale push with `409 Conflict` and returns the current cloud snapshot.
   - The client preserves **both** local and cloud snapshots in IndexedDB and presents a resolution UI with **Keep my changes** (Keep Local) and **Use latest saved version** (Keep Cloud). Custom field-level merge is out of scope for the MVP.

---

## 3. Screen Requirements

1. **Authentication Screen (Sign In / Register)**
   - Email/username + password authentication to establish a server-verified user identity for workspace ownership.
   - Clear feedback on invalid credentials or offline auth limitations (cached session vs. new login).
2. **Workspace / Application Selector (or Auto-Loaded User Workspace)**
   - Lists or opens the authenticated user's scholarship application workspace(s), or allows creating a new scholarship application.
   - Supports triggering cloud restore/refresh on a new device.
3. **Scholarship Application Workspace Editor (Main Screen)**
   - Structured multi-section form representing a scholarship application:
     - **Applicant Profile** (full name, email, institution, major/program)
     - **Academic Details** (GPA, graduation year, achievements)
     - **Statement of Purpose / Essay** (long-form text area)
     - **Supporting Checklist** (transcript, recommendation letters, ID verification toggles)
   - **Persistent Sync & Connectivity Status Bar**:
     - Network state (`Online` / `Offline`)
     - User-friendly sync state (`Saved to cloud`, `Saved on this device · Waiting to sync`, `Syncing...`, `Changes found on another device`)
     - Last saved timestamp
     - Manual **Sync Now**, **Resume**, and **Review changes** controls
4. **Conflict Resolution Modal / View**
   - Triggered automatically when a sync returns `409 Conflict` (and reopenable on reload while unresolved).
   - Displays **Your changes** alongside **Latest saved version** with human-readable timestamps and highlighted differing fields (keeping internal revision numbers hidden from ordinary users).
   - Primary actions:
     - **Keep my changes** (pushes local data using the latest cloud revision as `baseRevision`)
     - **Use latest saved version** (replaces local IndexedDB snapshot with the cloud snapshot)

---

## 4. Proposed Architecture

### High-Level Flow
- **Client (`client/`, React 19 + Vite 8 + JavaScript)**:
  - `client/src/api/axios.js`: Reused Axios instance configured with `withCredentials: true`, using `"/api"` in production and `"http://localhost:5000/api"` in development unless `VITE_API_BASE_URL` is set.
  - `client/src/db/indexedDb.js`: IndexedDB wrapper managing `workspaces` (pending snapshot store) and `meta` (`deviceId`, `activeWorkspaceId`, `activeView`, display-only `lastKnownUser`).
  - **Service Worker (`client/public/sw.js`)**: Precaches static build assets via `client/vite.config.js` for offline reload support while keeping `/api/*` network-only.
  - **State & Sync Hook (`client/src/hooks/useWorkspaceApp.js`)**:
    - On edit: saves `localData`, sets `hasPendingChanges = true`, `syncStatus = 'dirty'` in IndexedDB.
    - On `online` event or manual sync: sends `{ baseRevision, data, deviceId }` via `PUT /api/workspaces/:workspaceId/sync`.
    - On `200 OK`: updates `baseRevision = serverRevision`, `hasPendingChanges = false`, `syncStatus = 'synced'` (unless newer local edits arrived while in flight).
    - On `409 Conflict`: stores `conflictCloudSnapshot`, sets `syncStatus = 'conflict'`, preserves `localData`.
- **Server (`server/`, Node.js + Express 5 + Mongoose 9 + MongoDB)**:
  - Serves `client/dist/` with SPA fallback in production while preserving `/api/*` routes.
  - Auth middleware verifies the HttpOnly `statesync_token` JWT cookie and attaches `req.user`.
  - Workspace controller enforces `ownerId === req.user.id` on every query and mutation.
  - Sync endpoint executes an **atomic** `Workspace.findOneAndUpdate({ workspaceId, ownerId, revision: baseRevision }, { $set: updateFields, $inc: { revision: 1 } }, { new: true })`.
  - If no document matched the filter, checks whether the workspace exists:
    - Does not exist -> `404 Not Found`.
    - Wrong owner -> `403 Forbidden`.
    - Exists with different `revision` -> `409 Conflict` with `{ status: "conflict", message, serverSnapshot }`.

---

## 5. Data Model

### MongoDB: `User` Collection (Auth & Identity)
- `_id`: ObjectId
- `email`: String (unique, required, lowercase)
- `passwordHash`: String (required, never returned in API responses)
- `name`: String
- `createdAt`: Date

### MongoDB: `Workspace` Collection (Synced Application State)
- `_id`: ObjectId
- `workspaceId`: String (unique, indexed)
- `ownerId`: ObjectId (ref `User`, indexed, required — verified server-side)
- `title`: String (e.g., `"2026 STEM Merit Scholarship"`)
- `data`: Object (Scholarship application payload **only** — no auth credentials or permissions):
  - `profile`: `{ fullName, contactEmail, university, program }`
  - `academics`: `{ gpa, graduationYear, honors }`
  - `essay`: `{ prompt, response }`
  - `checklist`: `{ transcriptReady, recommendationsCount, idVerified }`
- `revision`: Number (integer, default `1`, monotonically incremented on atomic sync)
- `lastSyncedBy`: String (client `deviceId`)
- `createdAt`, `updatedAt`: Date

### IndexedDB: `statesync_db` (Client Local-First Store)
- **`workspaces` object store** (keyPath: `workspaceId`):
  - `workspaceId`, `title`, `program`, `deadline`
  - `localData`: Object (latest local scholarship application state)
  - `baseRevision`: Number (last cloud revision this local state is based on)
  - `hasPendingChanges`: Boolean
  - `syncStatus`: `'synced' | 'dirty' | 'conflict'`
  - `localUpdatedAt`: String (ISO timestamp)
  - `lastSyncedAt`, `lastSyncedBy`
  - `conflictCloudSnapshot`: Object | `null`
  - `activeSection`, `lastFocusedField`, `lastFocusedLabel`, `checkpointNote`, `recoveryHistory`
- **`meta` object store** (keyPath: `key`):
  - `deviceId`: persistent per-browser identifier
  - `activeWorkspaceId`: last opened workspace ID
  - `activeView`: last active view (`dashboard` | `editor` | `recovery` | `sync`)
  - `lastKnownUser`: display-only `{ id, name, email }` for offline shell continuity (no passwords or tokens)

---

## 6. API Requirements

All `/api/workspaces/*` endpoints require a valid authenticated user and verify `ownerId === req.user.id`.

| Method | Endpoint | Purpose | Success | Error Cases |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Health check | `200` `{ status, message }` | — |
| `POST` | `/api/auth/register` | Create user account (sets HttpOnly cookie) | `201` `{ status, user }` | `400`, `409` |
| `POST` | `/api/auth/login` | Authenticate user (sets HttpOnly cookie) | `200` `{ status, user }` | `400`, `401` |
| `POST` | `/api/auth/logout` | Clear auth cookie | `200` `{ status, message }` | — |
| `GET` | `/api/auth/me` | Restore authenticated user | `200` `{ status, user }` | `401` |
| `GET` | `/api/workspaces` | List user's workspaces | `200` `{ workspaces }` | `401` |
| `POST` | `/api/workspaces` | Create scholarship workspace (`revision: 1`) | `201` `{ workspace }` | `400`, `401` |
| `GET` | `/api/workspaces/:workspaceId` | Fetch/restore workspace from MongoDB | `200` `{ workspace }` | `401`, `403/404` |
| `PUT` | `/api/workspaces/:workspaceId/sync` | Atomic revision-checked sync | `200` `{ workspace }` | `400`, `401`, `404`, **`409`** |

- **409 Conflict Response Shape**:
  ```json
  {
    "status": "conflict",
    "message": "Revision mismatch: cloud state has been updated.",
    "serverSnapshot": {
      "data": { "...": "..." },
      "revision": 3,
      "updatedAt": "2026-12-04T13:00:00.000Z",
      "lastSyncedBy": "device-xyz"
    }
  }
  ```

---

## 7. Acceptance Criteria

1. **Offline-First & Refresh Recovery**:
   - Editing scholarship fields while offline updates UI immediately, writes to IndexedDB (`hasPendingChanges: true`), and survives a full browser reload with the Service Worker serving the app shell.
   - Reconnecting triggers sync and transitions status to `Synced` with incremented `baseRevision`.
2. **Cross-Device Sync & Restoration**:
   - Syncing on Device A persists state and `revision` to MongoDB.
   - Signing in as the same user on Device B (clean IndexedDB) restores the exact scholarship application data and `revision` from MongoDB into Device B's IndexedDB.
   - Unauthenticated or non-owner requests to `GET` or `PUT` a workspace are rejected (`401`/`403`/`404`).
3. **Revision-Based Conflict Detection & Resolution**:
   - When Device A and Device B start at `revision: N`, Device B syncs (`revision: N+1`), and Device A syncs an offline edit with `baseRevision: N`:
     - Server atomically rejects Device A's write with `409 Conflict` and leaves MongoDB at `revision: N+1`.
     - Device A preserves both `localData` and `conflictCloudSnapshot` in IndexedDB across page reloads.
     - Selecting **Keep Cloud** replaces local state with `revision: N+1` (`Synced`).
     - Selecting **Keep Local** retries sync with `baseRevision: N+1`, advancing MongoDB and IndexedDB to `revision: N+2` (`Synced`).

---

## 8. Explicitly Excluded Features & Current Limitations

- Real-time multi-user collaboration, WebSockets, or CRDT/OT merging.
- Complex event-sourcing / append-only operation queues (replaced by pending snapshot sync).
- Field-level custom conflict merging UI (users choose **Keep my changes** or **Use latest saved version**).
- Cross-device UI position sync (`activeSection` and `lastFocusedField` are persisted locally in IndexedDB; MongoDB syncs workspace `data`, `revision`, and `lastSyncedBy`).
- File/PDF/image binary uploads or cloud object storage (checklist uses metadata/boolean toggles only).
- Multi-user workspace sharing, team roles, or permissions stored inside workspace snapshots.
- Email/password-reset flows, OAuth providers, or third-party notification services.
- Migration to TypeScript or Next.js.
