const DB_NAME = "statesync_db";
const DB_VERSION = 1;
const WORKSPACES_STORE = "workspaces";
const META_STORE = "meta";

let dbPromise = null;

function isIndexedDbAvailable() {
  return typeof window !== "undefined" && "indexedDB" in window;
}

function openDatabase() {
  if (!isIndexedDbAvailable()) {
    return Promise.resolve(null);
  }
  if (dbPromise) {
    return dbPromise;
  }

  dbPromise = new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(WORKSPACES_STORE)) {
          db.createObjectStore(WORKSPACES_STORE, { keyPath: "workspaceId" });
        }
        if (!db.objectStoreNames.contains(META_STORE)) {
          db.createObjectStore(META_STORE, { keyPath: "key" });
        }
      };

      request.onsuccess = (event) => {
        const db = event.target.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };

      request.onerror = () => {
        dbPromise = null;
        resolve(null);
      };

      request.onblocked = () => {
        resolve(null);
      };
    } catch {
      dbPromise = null;
      resolve(null);
    }
  });

  return dbPromise;
}

function runTransaction(storeName, mode, operation) {
  return openDatabase().then((db) => {
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = operation(store);
        let result = null;

        req.onsuccess = () => {
          result = req.result ?? null;
          if (mode === "readonly") {
            resolve(result);
          }
        };
        tx.oncomplete = () => {
          if (mode !== "readonly") {
            resolve(result);
          }
        };
        req.onerror = () => resolve(null);
        tx.onerror = () => resolve(null);
        tx.onabort = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  });
}

function generateDeviceId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `dev-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `dev-${Math.random().toString(36).slice(2, 10)}`;
}

export async function getMeta(key) {
  const record = await runTransaction(META_STORE, "readonly", (store) =>
    store.get(key),
  );
  return record ? record.value : null;
}

export async function setMeta(key, value) {
  await runTransaction(META_STORE, "readwrite", (store) =>
    store.put({ key, value }),
  );
}

export async function getOrCreateDeviceId() {
  const existing = await getMeta("deviceId");
  if (existing && typeof existing === "string") {
    return existing;
  }
  const nextId = generateDeviceId();
  await setMeta("deviceId", nextId);
  return nextId;
}

export async function getAllWorkspaceSnapshots() {
  const result = await runTransaction(WORKSPACES_STORE, "readonly", (store) =>
    store.getAll(),
  );
  return Array.isArray(result) ? result : [];
}

export async function getWorkspaceSnapshot(workspaceId) {
  if (!workspaceId) return null;
  return runTransaction(WORKSPACES_STORE, "readonly", (store) =>
    store.get(workspaceId),
  );
}

export async function putWorkspaceSnapshot(snapshot) {
  if (!snapshot?.workspaceId) return null;
  // Store only workspace & UI context fields; never credentials or permissions
  const safeRecord = {
    workspaceId: snapshot.workspaceId,
    title: snapshot.title,
    program: snapshot.program || "",
    deadline: snapshot.deadline || "",
    localData: snapshot.localData,
    baseRevision: snapshot.baseRevision,
    hasPendingChanges: Boolean(snapshot.hasPendingChanges),
    syncStatus: snapshot.syncStatus || "synced",
    localUpdatedAt: snapshot.localUpdatedAt || new Date().toISOString(),
    lastSyncedAt: snapshot.lastSyncedAt || null,
    lastSyncedBy: snapshot.lastSyncedBy || "",
    conflictCloudSnapshot: snapshot.conflictCloudSnapshot || null,
    activeSection: snapshot.activeSection || "profile",
    lastFocusedField: snapshot.lastFocusedField || "profile.fullName",
    lastFocusedLabel: snapshot.lastFocusedLabel || "Full Name",
    checkpointNote: snapshot.checkpointNote || "",
    recoveryHistory: Array.isArray(snapshot.recoveryHistory)
      ? snapshot.recoveryHistory.slice(0, 8)
      : [],
  };

  return runTransaction(WORKSPACES_STORE, "readwrite", (store) =>
    store.put(safeRecord),
  );
}

export async function deleteWorkspaceSnapshot(workspaceId) {
  if (!workspaceId) return null;
  return runTransaction(WORKSPACES_STORE, "readwrite", (store) =>
    store.delete(workspaceId),
  );
}

export async function clearAllWorkspaces() {
  return runTransaction(WORKSPACES_STORE, "readwrite", (store) =>
    store.clear(),
  );
}
