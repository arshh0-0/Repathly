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
   - The client preserves **both** local and cloud snapshots in IndexedDB and presents a resolution UI with **Keep Local** and **Keep Cloud** as primary options (with **Merge** optional).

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
     - Sync state (`Synced`, `Unsaved / Pending Sync`, `Syncing...`, `Conflict Detected`)
     - Current `baseRevision` and `lastSyncedAt` timestamp
     - Manual **Sync Now** and **Pull from Cloud** controls
4. **Conflict Resolution Modal / View**
   - Triggered automatically when a sync returns `409 Conflict` (and reopenable on reload while unresolved).
   - Displays **Local Snapshot** (with local timestamp & `baseRevision`) alongside **Cloud Snapshot** (with cloud `serverRevision`, timestamp, and `lastSyncedBy`).
   - Primary actions:
     - **Keep Local** (overwrites cloud using `serverRevision` as new `baseRevision`)
     - **Keep Cloud** (replaces local IndexedDB snapshot with cloud snapshot)
   - Optional action: **Merge** (allows combining sections/fields before syncing).

---

## 4. Proposed Architecture

### High-Level Flow
- **Client (`client/`, React + Vite + JavaScript)**:
  - `client/src/api/axios.js`: Reused Axios instance configured with `VITE_API_BASE_URL` (default `http://localhost:5000/api`), auth header/credentials, and request timeout.
  - `client/src/db/indexedDb.js`: IndexedDB wrapper managing `workspaces` (pending snapshot store) and `meta` (device ID, active workspace).
  - **Service Worker**: Caches static build assets / app shell for offline reload support.
  - **Sync Engine (`useWorkspaceSync`)**:
    - On edit: saves `localData`, sets `hasPendingChanges = true`, `syncStatus = 'dirty'` in IndexedDB.
    - On `online` event or manual sync: sends `{ baseRevision, data, deviceId }` via `PUT /api/workspaces/:workspaceId/sync`.
    - On `200 OK`: updates `baseRevision = serverRevision`, `hasPendingChanges = false`, `syncStatus = 'synced'`.
    - On `409 Conflict`: stores `conflictCloudSnapshot`, sets `syncStatus = 'conflict'`, preserves `localData`.
- **Server (`server/`, Node.js + Express 5 + Mongoose + MongoDB)**:
  - Auth middleware verifies JWT/session and attaches `req.user.id`.
  - Workspace controller enforces `ownerId === req.user.id` on every query and mutation.
  - Sync endpoint executes an **atomic** `Workspace.findOneAndUpdate({ workspaceId, ownerId, revision: baseRevision }, { $set: { data, lastSyncedBy, updatedAt }, $inc: { revision: 1 } }, { new: true })`.
  - If no document matched the filter, checks whether the workspace exists for that owner:
    - Exists with different `revision` -> `409 Conflict` with `{ serverData, serverRevision, updatedAt, lastSyncedBy }`.
    - Does not exist -> `404 Not Found`.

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
  - `workspaceId`: String
  - `title`: String
  - `localData`: Object (latest local scholarship application state)
  - `baseRevision`: Number (last cloud revision this local state is based on)
  - `hasPendingChanges`: Boolean
  - `syncStatus`: `'synced' | 'dirty' | 'conflict'`
  - `localUpdatedAt`: String (ISO timestamp)
  - `conflictCloudSnapshot`: Object | `null` (`{ data, revision, updatedAt, lastSyncedBy }`)
- **`meta` object store** (keyPath: `key`):
  - `deviceId`: persistent per-browser identifier
  - `activeWorkspaceId`: last opened workspace ID

---

## 6. API Requirements

All `/api/workspaces/*` endpoints require a valid authenticated user and verify `ownerId === req.user.id`.

| Method | Endpoint | Purpose | Success | Error Cases |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Health check | `200` `{ status, message }` | — |
| `POST` | `/api/auth/register` | Create user account | `201` `{ user, token }` | `400`, `409` |
| `POST` | `/api/auth/login` | Authenticate user | `200` `{ user, token }` | `400`, `401` |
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

## 8. Explicitly Excluded Features (Out of Scope for MVP)

- Real-time multi-user collaboration, WebSockets, or CRDT/OT merging.
- Complex event-sourcing / append-only operation queues (replaced by pending snapshot sync).
- File/PDF/image binary uploads or cloud object storage (checklist uses metadata/boolean toggles only).
- Multi-user workspace sharing, team roles, or permissions stored inside workspace snapshots.
- Email/password-reset flows, OAuth providers, or third-party notification services.
- Migration to TypeScript or Next.js.
