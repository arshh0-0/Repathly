import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from "../api/authApi";
import api from "../api/axios";
import {
  createWorkspaceApi,
  fetchWorkspaceById,
  fetchWorkspaces,
  syncWorkspaceApi,
} from "../api/workspaceApi";
import {
  createDefaultScholarshipData,
  normalizeScholarshipData,
} from "../constants/workspaceConstants";
import {
  clearAllWorkspaces,
  getAllWorkspaceSnapshots,
  getMeta,
  getOrCreateDeviceId,
  getWorkspaceSnapshot,
  putWorkspaceSnapshot,
  setMeta,
} from "../db/indexedDb";

function toIdbSnapshot(ws) {
  return {
    workspaceId: ws.workspaceId,
    title: ws.title,
    program: ws.program || "",
    deadline: ws.deadline || "",
    localData: ws.data,
    baseRevision: ws.revision,
    hasPendingChanges: Boolean(ws.hasPendingChanges),
    syncStatus: ws.syncStatus || "synced",
    localUpdatedAt: ws.localUpdatedAt || ws.lastActivityAt || new Date().toISOString(),
    lastSyncedAt: ws.lastSyncedAt || null,
    lastSyncedBy: ws.lastSyncedBy || "",
    conflictCloudSnapshot: ws.conflictCloudSnapshot || null,
    activeSection: ws.lastActiveSection || "profile",
    lastFocusedField: ws.lastFocusedField || "profile.fullName",
    lastFocusedLabel: ws.lastFocusedLabel || "Full Name",
    checkpointNote: ws.checkpointNote || "",
    recoveryHistory: ws.recoveryHistory || [],
  };
}

function fromIdbSnapshot(record) {
  const localUpdatedAt = record.localUpdatedAt || new Date().toISOString();
  return {
    workspaceId: record.workspaceId,
    title: record.title,
    program: record.program || "",
    deadline: record.deadline || "",
    data: normalizeScholarshipData(record.localData),
    revision: record.baseRevision || 1,
    hasPendingChanges: Boolean(record.hasPendingChanges),
    syncStatus: record.syncStatus || "synced",
    localUpdatedAt,
    lastActivityAt: localUpdatedAt,
    lastSyncedAt: record.lastSyncedAt || null,
    lastSyncedBy: record.lastSyncedBy || "",
    conflictCloudSnapshot: record.conflictCloudSnapshot
      ? {
          ...record.conflictCloudSnapshot,
          data: normalizeScholarshipData(record.conflictCloudSnapshot.data),
        }
      : null,
    lastActiveSection: record.activeSection || "profile",
    lastFocusedField: record.lastFocusedField || "profile.fullName",
    lastFocusedLabel: record.lastFocusedLabel || "Full Name",
    checkpointNote: record.checkpointNote || "",
    recoveryHistory: Array.isArray(record.recoveryHistory)
      ? record.recoveryHistory
      : [],
  };
}

function hydrateFromServer(serverWs, existingLocal = null) {
  const normalizedData = normalizeScholarshipData(serverWs.data);
  const timestamp = serverWs.updatedAt || new Date().toISOString();
  return {
    workspaceId: serverWs.workspaceId,
    title: serverWs.title,
    program: serverWs.program || "",
    deadline: serverWs.deadline || "",
    data: normalizedData,
    revision: serverWs.revision,
    hasPendingChanges: false,
    syncStatus: "synced",
    localUpdatedAt: timestamp,
    lastActivityAt: timestamp,
    lastSyncedAt: serverWs.updatedAt || timestamp,
    lastSyncedBy: serverWs.lastSyncedBy || "",
    conflictCloudSnapshot: null,
    lastActiveSection: existingLocal?.lastActiveSection || "profile",
    lastFocusedField: existingLocal?.lastFocusedField || "profile.fullName",
    lastFocusedLabel: existingLocal?.lastFocusedLabel || "Full Name",
    checkpointNote: "Saved to cloud",
    recoveryHistory: existingLocal?.recoveryHistory || [
      {
        id: `chk-${Date.now().toString().slice(-4)}`,
        timestamp,
        section: existingLocal?.lastActiveSection || "profile",
        field: "Cloud Sync",
        revision: serverWs.revision,
        summary: "Saved to cloud",
      },
    ],
  };
}

function extractApiError(error, fallback) {
  return error?.response?.data?.message || error?.message || fallback;
}

export function useWorkspaceApp() {
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState("");

  const [activeView, setActiveViewState] = useState("dashboard");
  const [workspaces, setWorkspaces] = useState([]);
  const [workspacesLoading, setWorkspacesLoading] = useState(false);
  const [workspacesError, setWorkspacesError] = useState("");
  const [activeWorkspaceId, setActiveWorkspaceIdState] = useState(null);
  const [editorLoading, setEditorLoading] = useState(false);
  const [editorError, setEditorError] = useState("");

  const [activeSection, setActiveSectionState] = useState("profile");
  const [focusedFieldTarget, setFocusedFieldTarget] = useState(null);
  const [deviceId, setDeviceId] = useState("dev-pending");
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );
  const [backendHealth, setBackendHealth] = useState({
    status: "checking",
    message: "Checking backend...",
    checkedAt: null,
  });
  const [conflictModalWorkspaceId, setConflictModalWorkspaceId] = useState(null);
  const [resolvingConflict, setResolvingConflict] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  const workspacesRef = useRef(workspaces);
  const deviceIdRef = useRef(deviceId);

  useEffect(() => {
    workspacesRef.current = workspaces;
  }, [workspaces]);

  useEffect(() => {
    deviceIdRef.current = deviceId;
  }, [deviceId]);

  const syncInFlightRef = useRef(new Set());
  const persistTimersRef = useRef(new Map());
  const pendingPersistSnapshotsRef = useRef(new Map());
  const syncWorkspaceRef = useRef(null);
  const resolutionEpochRef = useRef(new Map());

  const activeWorkspace =
    workspaces.find((w) => w.workspaceId === activeWorkspaceId) ||
    workspaces[0] ||
    null;

  const conflictWorkspace =
    workspaces.find((w) => w.workspaceId === conflictModalWorkspaceId) || null;

  const showToast = useCallback((text, tone = "info") => {
    setToastMessage({ id: Date.now(), text, tone });
  }, []);

  useEffect(() => {
    if (!toastMessage) return undefined;
    const timer = setTimeout(() => setToastMessage(null), 3800);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const persistImmediate = useCallback(async (ws) => {
    if (!ws?.workspaceId) return;
    const existingTimer = persistTimersRef.current.get(ws.workspaceId);
    if (existingTimer) {
      clearTimeout(existingTimer);
      persistTimersRef.current.delete(ws.workspaceId);
    }
    pendingPersistSnapshotsRef.current.delete(ws.workspaceId);
    await putWorkspaceSnapshot(toIdbSnapshot(ws));
  }, []);

  const schedulePersist = useCallback((ws) => {
    if (!ws?.workspaceId) return;
    pendingPersistSnapshotsRef.current.set(ws.workspaceId, ws);
    const existingTimer = persistTimersRef.current.get(ws.workspaceId);
    if (existingTimer) {
      clearTimeout(existingTimer);
    }
    const timer = setTimeout(() => {
      persistTimersRef.current.delete(ws.workspaceId);
      const snap = pendingPersistSnapshotsRef.current.get(ws.workspaceId);
      if (snap) {
        pendingPersistSnapshotsRef.current.delete(ws.workspaceId);
        putWorkspaceSnapshot(toIdbSnapshot(snap));
      }
    }, 120);
    persistTimersRef.current.set(ws.workspaceId, timer);
  }, []);

  // Flush any pending coalesced IndexedDB writes before page hide/unload
  useEffect(() => {
    const flushPendingWrites = () => {
      for (const [id, timer] of persistTimersRef.current.entries()) {
        clearTimeout(timer);
        persistTimersRef.current.delete(id);
      }
      for (const [id, snap] of pendingPersistSnapshotsRef.current.entries()) {
        pendingPersistSnapshotsRef.current.delete(id);
        putWorkspaceSnapshot(toIdbSnapshot(snap));
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        flushPendingWrites();
      }
    };

    window.addEventListener("pagehide", flushPendingWrites);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("pagehide", flushPendingWrites);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  const setActiveView = useCallback((view) => {
    setActiveViewState(view);
    setMeta("activeView", view);
  }, []);

  const setActiveWorkspaceId = useCallback((id) => {
    setActiveWorkspaceIdState(id);
    setMeta("activeWorkspaceId", id);
  }, []);

  const checkBackendHealth = useCallback(async () => {
    setBackendHealth((prev) => ({
      ...prev,
      status: "checking",
      message: "Checking /api/health...",
    }));
    try {
      await api.get("/health");
      setBackendHealth({
        status: "connected",
        message: "Cloud connected",
        checkedAt: new Date().toISOString(),
      });
    } catch {
      setBackendHealth({
        status: "unreachable",
        message: "Working offline on this device",
        checkedAt: new Date().toISOString(),
      });
    }
  }, []);

  const mergeCloudWorkspacesWithLocal = useCallback(
    async (serverList, localListOverride = null) => {
      const currentLocal = localListOverride || workspacesRef.current;
      const localMap = new Map(currentLocal.map((w) => [w.workspaceId, w]));
      const merged = [];

      for (const serverWs of serverList) {
        const local = localMap.get(serverWs.workspaceId);
        if (
          local &&
          (local.hasPendingChanges ||
            local.syncStatus === "dirty" ||
            local.syncStatus === "conflict")
        ) {
          // Preserve unsynchronized local edits or unresolved conflicts
          merged.push(local);
        } else {
          const hydrated = hydrateFromServer(serverWs, local);
          merged.push(hydrated);
          await persistImmediate(hydrated);
        }
        localMap.delete(serverWs.workspaceId);
      }

      // Preserve any local-only dirty/conflicted workspaces not yet in server list
      for (const remainingLocal of localMap.values()) {
        if (remainingLocal.hasPendingChanges || remainingLocal.syncStatus === "conflict") {
          merged.push(remainingLocal);
        }
      }

      setWorkspaces(merged);
      return merged;
    },
    [persistImmediate],
  );

  const loadWorkspaces = useCallback(async () => {
    setWorkspacesLoading(true);
    setWorkspacesError("");
    try {
      const serverList = await fetchWorkspaces();
      const merged = await mergeCloudWorkspacesWithLocal(serverList);
      setActiveWorkspaceIdState((prev) => {
        const nextId =
          prev && merged.some((w) => w.workspaceId === prev)
            ? prev
            : merged[0]?.workspaceId || null;
        setMeta("activeWorkspaceId", nextId);
        return nextId;
      });
    } catch (error) {
      if (!error?.response) {
        // Offline: keep existing IndexedDB workspaces without erroring out
        setWorkspacesError("");
      } else {
        setWorkspacesError(extractApiError(error, "Failed to load workspaces."));
      }
    } finally {
      setWorkspacesLoading(false);
    }
  }, [mergeCloudWorkspacesWithLocal]);

  const syncWorkspaceNow = useCallback(
    async (targetId = activeWorkspaceId) => {
      if (!targetId) return;
      if (syncInFlightRef.current.has(targetId)) return;

      const target = workspacesRef.current.find(
        (w) => w.workspaceId === targetId,
      );
      if (!target) return;

      if (target.syncStatus === "conflict" && target.conflictCloudSnapshot) {
        setConflictModalWorkspaceId(target.workspaceId);
        return;
      }

      if (typeof navigator !== "undefined" && !navigator.onLine) {
        showToast("Offline — changes saved locally in IndexedDB.", "info");
        return;
      }

      syncInFlightRef.current.add(targetId);
      const startEpoch = resolutionEpochRef.current.get(targetId) || 0;
      const syncSnapshotUpdatedAt = target.localUpdatedAt;
      const syncData = target.data;
      const syncBaseRevision = target.revision;

      setEditorError("");
      setWorkspaces((prev) =>
        prev.map((ws) =>
          ws.workspaceId === targetId ? { ...ws, syncStatus: "syncing" } : ws,
        ),
      );

      let shouldFollowUpSync = false;

      try {
        const updated = await syncWorkspaceApi(targetId, {
          baseRevision: syncBaseRevision,
          data: syncData,
          deviceId: deviceIdRef.current,
          title: target.title,
          program: target.program,
          deadline: target.deadline,
        });

        // If conflict resolution ran while this sync was in flight, do not overwrite it
        if ((resolutionEpochRef.current.get(targetId) || 0) !== startEpoch) {
          return;
        }

        const latestBeforeUpdate = workspacesRef.current.find(
          (w) => w.workspaceId === targetId,
        );
        const hasNewerLocalEdits = Boolean(
          latestBeforeUpdate &&
            latestBeforeUpdate.localUpdatedAt !== syncSnapshotUpdatedAt,
        );
        shouldFollowUpSync = hasNewerLocalEdits;

        let updatedRecordToPersist = null;
        if (latestBeforeUpdate) {
          updatedRecordToPersist = hasNewerLocalEdits
            ? {
                ...latestBeforeUpdate,
                revision: updated.revision,
                lastSyncedAt: updated.updatedAt,
                lastSyncedBy: updated.lastSyncedBy || deviceIdRef.current,
                hasPendingChanges: true,
                syncStatus: "dirty",
                conflictCloudSnapshot: null,
              }
            : {
                ...latestBeforeUpdate,
                revision: updated.revision,
                hasPendingChanges: false,
                syncStatus: "synced",
                lastSyncedAt: updated.updatedAt,
                lastActivityAt: updated.updatedAt,
                localUpdatedAt: updated.updatedAt,
                lastSyncedBy: updated.lastSyncedBy || deviceIdRef.current,
                data: normalizeScholarshipData(updated.data),
                conflictCloudSnapshot: null,
                checkpointNote: "Saved to cloud",
                recoveryHistory: [
                  {
                    id: `chk-${Date.now().toString().slice(-4)}`,
                    timestamp: updated.updatedAt,
                    section: latestBeforeUpdate.lastActiveSection,
                    field: latestBeforeUpdate.lastFocusedLabel || "Sync",
                    revision: updated.revision,
                    summary: "Saved to cloud",
                  },
                  ...(latestBeforeUpdate.recoveryHistory || []),
                ].slice(0, 8),
              };
        }

        setWorkspaces((prev) =>
          prev.map((ws) => {
            if (ws.workspaceId !== targetId) return ws;
            return updatedRecordToPersist || ws;
          }),
        );

        if (updatedRecordToPersist) {
          await persistImmediate(updatedRecordToPersist);
        }

        if (!shouldFollowUpSync) {
          showToast("Saved to cloud.", "success");
        }
      } catch (error) {
        if ((resolutionEpochRef.current.get(targetId) || 0) !== startEpoch) {
          return;
        }
        if (
          error?.response?.status === 409 &&
          error.response.data?.serverSnapshot
        ) {
          const snapshot = error.response.data.serverSnapshot;
          const normalizedCloud = {
            ...snapshot,
            data: normalizeScholarshipData(snapshot.data),
          };
          const currentWs = workspacesRef.current.find(
            (w) => w.workspaceId === targetId,
          );
          const conflictRecord = currentWs
            ? {
                ...currentWs,
                hasPendingChanges: true,
                syncStatus: "conflict",
                conflictCloudSnapshot: normalizedCloud,
                checkpointNote: `Conflict detected against Cloud Rev ${normalizedCloud.revision}`,
              }
            : null;
          setWorkspaces((prev) =>
            prev.map((ws) => {
              if (ws.workspaceId !== targetId) return ws;
              return conflictRecord || ws;
            }),
          );
          if (conflictRecord) {
            await persistImmediate(conflictRecord);
          }
          setConflictModalWorkspaceId(targetId);
          showToast(
            "Changes found on another device. Please review both versions.",
            "warning",
          );
          return;
        }

        // Network failure or server unavailable: keep local dirty snapshot safely
        const currentWs = workspacesRef.current.find(
          (w) => w.workspaceId === targetId,
        );
        const dirtyRecord = currentWs
          ? {
              ...currentWs,
              hasPendingChanges: true,
              syncStatus: "dirty",
            }
          : null;
        setWorkspaces((prev) =>
          prev.map((ws) => {
            if (ws.workspaceId !== targetId) return ws;
            return dirtyRecord || ws;
          }),
        );
        if (dirtyRecord) {
          await persistImmediate(dirtyRecord);
        }

        if (error?.response) {
          const msg = extractApiError(error, "Sync failed.");
          setEditorError(msg);
          showToast(msg, "warning");
        } else {
          showToast("Server unreachable — edits preserved locally.", "info");
        }
      } finally {
        syncInFlightRef.current.delete(targetId);
        if (shouldFollowUpSync) {
          setTimeout(() => {
            syncWorkspaceRef.current?.(targetId);
          }, 50);
        }
      }
    },
    [activeWorkspaceId, persistImmediate, showToast],
  );

  useEffect(() => {
    syncWorkspaceRef.current = syncWorkspaceNow;
  }, [syncWorkspaceNow]);

  const syncAllPending = useCallback(
    async (listOverride = null) => {
      if (typeof navigator !== "undefined" && !navigator.onLine) return;
      const list = listOverride || workspacesRef.current;
      const pending = list.filter(
        (w) => w.hasPendingChanges && w.syncStatus === "dirty",
      );
      for (const ws of pending) {
        await syncWorkspaceNow(ws.workspaceId);
      }
    },
    [syncWorkspaceNow],
  );

  // Online / Offline listener + auto-sync when connectivity returns
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      checkBackendHealth();
      syncAllPending();
    };
    const handleOffline = () => {
      setIsOnline(false);
      setBackendHealth({
        status: "unreachable",
        message: "Browser is offline (local IndexedDB active)",
        checkedAt: new Date().toISOString(),
      });
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [checkBackendHealth, syncAllPending]);

  // Initial boot: restore IndexedDB snapshots + UI context first, then verify session & merge cloud
  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      const [idbDeviceId, rawSnapshots, savedActiveId, savedView, lastKnownUser] =
        await Promise.all([
          getOrCreateDeviceId(),
          getAllWorkspaceSnapshots(),
          getMeta("activeWorkspaceId"),
          getMeta("activeView"),
          getMeta("lastKnownUser"),
        ]);

      if (cancelled) return;
      setDeviceId(idbDeviceId);

      const restoredWorkspaces = rawSnapshots.map(fromIdbSnapshot);
      if (restoredWorkspaces.length > 0) {
        setWorkspaces(restoredWorkspaces);
        const targetWs =
          restoredWorkspaces.find((w) => w.workspaceId === savedActiveId) ||
          restoredWorkspaces[0];
        setActiveWorkspaceIdState(targetWs.workspaceId);
        setActiveSectionState(targetWs.lastActiveSection || "profile");
        if (targetWs.lastFocusedField) {
          setFocusedFieldTarget(targetWs.lastFocusedField);
        }
        if (savedView && ["dashboard", "editor", "recovery", "sync"].includes(savedView)) {
          setActiveViewState(savedView);
        }
      }

      checkBackendHealth();

      try {
        const currentUser = await fetchCurrentUser();
        if (cancelled) return;
        setUser(currentUser);
        await setMeta("lastKnownUser", {
          id: currentUser.id,
          name: currentUser.name,
          email: currentUser.email,
        });

        const serverList = await fetchWorkspaces();
        if (cancelled) return;
        const merged = await mergeCloudWorkspacesWithLocal(
          serverList,
          restoredWorkspaces,
        );
        if (!savedActiveId && merged.length > 0) {
          setActiveWorkspaceIdState(merged[0].workspaceId);
          setMeta("activeWorkspaceId", merged[0].workspaceId);
        }
        if (typeof navigator === "undefined" || navigator.onLine) {
          syncAllPending(merged);
        }
      } catch (error) {
        if (cancelled) return;
        const status = error?.response?.status;
        if (status === 401 || status === 403) {
          setUser(null);
          await setMeta("lastKnownUser", null);
          await clearAllWorkspaces();
          setWorkspaces([]);
          setActiveWorkspaceIdState(null);
        } else if (lastKnownUser) {
          // Offline / network error: preserve offline access to local IndexedDB drafts
          setUser(lastKnownUser);
        } else {
          setUser(null);
        }
      } finally {
        if (!cancelled) setAuthChecking(false);
      }
    }

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, [checkBackendHealth, mergeCloudWorkspacesWithLocal, syncAllPending]);

  const login = useCallback(
    async ({ email, password }) => {
      setAuthSubmitting(true);
      setAuthError("");
      try {
        const loggedInUser = await loginUser({ email, password });
        setUser(loggedInUser);
        await setMeta("lastKnownUser", {
          id: loggedInUser.id,
          name: loggedInUser.name,
          email: loggedInUser.email,
        });
        setActiveView("dashboard");
        await loadWorkspaces();
        showToast("Signed in successfully.", "success");
      } catch (error) {
        setAuthError(extractApiError(error, "Sign in failed."));
      } finally {
        setAuthSubmitting(false);
      }
    },
    [loadWorkspaces, setActiveView, showToast],
  );

  const register = useCallback(
    async ({ name, email, password }) => {
      setAuthSubmitting(true);
      setAuthError("");
      try {
        const createdUser = await registerUser({ name, email, password });
        setUser(createdUser);
        await setMeta("lastKnownUser", {
          id: createdUser.id,
          name: createdUser.name,
          email: createdUser.email,
        });
        setActiveView("dashboard");
        await loadWorkspaces();
        showToast("Account created and signed in.", "success");
      } catch (error) {
        setAuthError(extractApiError(error, "Registration failed."));
      } finally {
        setAuthSubmitting(false);
      }
    },
    [loadWorkspaces, setActiveView, showToast],
  );

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } catch {
      // Clear local session state regardless
    }
    await Promise.all([
      setMeta("lastKnownUser", null),
      setMeta("activeWorkspaceId", null),
      setMeta("activeView", "dashboard"),
      clearAllWorkspaces(),
    ]);
    setUser(null);
    setWorkspaces([]);
    setActiveWorkspaceIdState(null);
    setConflictModalWorkspaceId(null);
    setActiveViewState("dashboard");
  }, []);

  const createWorkspace = useCallback(
    async ({ title, program, deadline }) => {
      setWorkspacesError("");
      try {
        const created = await createWorkspaceApi({
          title,
          program,
          deadline,
          data: createDefaultScholarshipData(),
          deviceId: deviceIdRef.current,
        });
        const record = hydrateFromServer(created);
        await persistImmediate(record);
        setWorkspaces((prev) => [record, ...prev]);
        setActiveWorkspaceId(record.workspaceId);
        setActiveSectionState("profile");
        setFocusedFieldTarget("profile.fullName");
        setActiveView("editor");
        showToast(`Created "${record.title}".`, "success");
      } catch (error) {
        const msg = extractApiError(error, "Could not create workspace.");
        setWorkspacesError(msg);
        showToast(msg, "warning");
      }
    },
    [persistImmediate, setActiveView, setActiveWorkspaceId, showToast],
  );

  const openWorkspace = useCallback(
    async (workspaceId, sectionOverride = null, fieldTarget = null) => {
      setActiveWorkspaceId(workspaceId);
      setEditorError("");
      setActiveView("editor");

      // 1. Read IndexedDB snapshot first
      const idbSnap = await getWorkspaceSnapshot(workspaceId);
      const localRecord = idbSnap
        ? fromIdbSnapshot(idbSnap)
        : workspacesRef.current.find((w) => w.workspaceId === workspaceId);

      if (localRecord) {
        setActiveSectionState(
          sectionOverride || localRecord.lastActiveSection || "profile",
        );
        setFocusedFieldTarget(
          fieldTarget || localRecord.lastFocusedField || null,
        );

        // Preserve dirty or conflicted local data instead of overwriting from cloud
        if (
          localRecord.hasPendingChanges ||
          localRecord.syncStatus === "dirty" ||
          localRecord.syncStatus === "conflict"
        ) {
          return;
        }
      }

      if (typeof navigator !== "undefined" && !navigator.onLine) {
        return;
      }

      // 2. If already synced and online, fetch latest cloud revision
      setEditorLoading(true);
      try {
        const serverWs = await fetchWorkspaceById(workspaceId);
        const updated = hydrateFromServer(serverWs, localRecord);
        await persistImmediate(updated);
        setWorkspaces((prev) => {
          const exists = prev.some((w) => w.workspaceId === workspaceId);
          return exists
            ? prev.map((w) => (w.workspaceId === workspaceId ? updated : w))
            : [updated, ...prev];
        });
        if (!localRecord) {
          setActiveSectionState(sectionOverride || "profile");
          setFocusedFieldTarget(fieldTarget);
        }
      } catch (error) {
        if (error?.response) {
          const msg = extractApiError(error, "Failed to load workspace.");
          setEditorError(msg);
          showToast(msg, "warning");
        }
      } finally {
        setEditorLoading(false);
      }
    },
    [persistImmediate, setActiveView, setActiveWorkspaceId, showToast],
  );

  const setActiveSection = useCallback(
    (section) => {
      setActiveSectionState(section);
      setWorkspaces((prev) =>
        prev.map((ws) => {
          if (ws.workspaceId !== activeWorkspaceId) return ws;
          const updated = { ...ws, lastActiveSection: section };
          schedulePersist(updated);
          return updated;
        }),
      );
    },
    [activeWorkspaceId, schedulePersist],
  );

  const updateField = useCallback(
    (section, field, value, fieldLabel) => {
      const now = new Date().toISOString();
      setWorkspaces((prev) =>
        prev.map((ws) => {
          if (ws.workspaceId !== activeWorkspaceId) return ws;
          const updated = {
            ...ws,
            hasPendingChanges: true,
            syncStatus: ws.syncStatus === "conflict" ? "conflict" : "dirty",
            localUpdatedAt: now,
            lastActivityAt: now,
            lastActiveSection: section,
            lastFocusedField: `${section}.${field}`,
            lastFocusedLabel: fieldLabel || field,
            data: {
              ...ws.data,
              [section]: {
                ...ws.data[section],
                [field]: value,
              },
            },
          };
          schedulePersist(updated);
          return updated;
        }),
      );
    },
    [activeWorkspaceId, schedulePersist],
  );

  const recordFieldFocus = useCallback(
    (section, field, fieldLabel) => {
      setWorkspaces((prev) =>
        prev.map((ws) => {
          if (ws.workspaceId !== activeWorkspaceId) return ws;
          const updated = {
            ...ws,
            lastActiveSection: section,
            lastFocusedField: `${section}.${field}`,
            lastFocusedLabel: fieldLabel || field,
          };
          schedulePersist(updated);
          return updated;
        }),
      );
    },
    [activeWorkspaceId, schedulePersist],
  );

  const saveSessionCheckpoint = useCallback(async () => {
    const target = workspacesRef.current.find(
      (w) => w.workspaceId === activeWorkspaceId,
    );
    if (!target) return;

      const now = new Date().toISOString();
      const checkpoint = {
        id: `chk-${Date.now().toString().slice(-4)}`,
        timestamp: now,
        section: activeSection,
        field: target.lastFocusedLabel || "Form Field",
        revision: target.revision,
        summary: `Saved on this device (${activeSection})`,
      };
    const updatedRecord = {
      ...target,
      localUpdatedAt: now,
      lastActivityAt: now,
      checkpointNote: checkpoint.summary,
      recoveryHistory: [checkpoint, ...(target.recoveryHistory || [])].slice(
        0,
        8,
      ),
    };

    await persistImmediate(updatedRecord);
    setWorkspaces((prev) =>
      prev.map((ws) =>
        ws.workspaceId === activeWorkspaceId ? updatedRecord : ws,
      ),
    );
    showToast("Saved on this device.", "success");
  }, [activeWorkspaceId, activeSection, persistImmediate, showToast]);

  const resolveConflict = useCallback(
    async (workspaceId, resolution) => {
      const target = workspacesRef.current.find(
        (w) => w.workspaceId === workspaceId,
      );
      const cloud = target?.conflictCloudSnapshot;
      if (!target || !cloud) return;

      setResolvingConflict(true);

      // Invalidate any in-flight syncs and cancel pending debounced writes
      const nextEpoch = (resolutionEpochRef.current.get(workspaceId) || 0) + 1;
      resolutionEpochRef.current.set(workspaceId, nextEpoch);

      const pendingTimer = persistTimersRef.current.get(workspaceId);
      if (pendingTimer) {
        clearTimeout(pendingTimer);
        persistTimersRef.current.delete(workspaceId);
      }
      pendingPersistSnapshotsRef.current.delete(workspaceId);

      try {
        if (resolution === "keep-cloud") {
          let latestCloud = cloud;
          if (typeof navigator === "undefined" || navigator.onLine) {
            try {
              const freshCloud = await fetchWorkspaceById(workspaceId);
              if (freshCloud && freshCloud.revision >= cloud.revision) {
                latestCloud = freshCloud;
              }
            } catch {
              // Fall back to preserved conflictCloudSnapshot if offline or request fails
            }
          }

          const now = new Date().toISOString();
          const resolvedRecord = {
            ...target,
            data: normalizeScholarshipData(latestCloud.data),
            revision: latestCloud.revision,
            hasPendingChanges: false,
            syncStatus: "synced",
            localUpdatedAt: latestCloud.updatedAt || now,
            lastSyncedAt: latestCloud.updatedAt || now,
            lastActivityAt: latestCloud.updatedAt || now,
            lastSyncedBy: latestCloud.lastSyncedBy || "",
            conflictCloudSnapshot: null,
            checkpointNote: "Updated to latest saved version",
            recoveryHistory: [
              {
                id: `chk-${Date.now().toString().slice(-4)}`,
                timestamp: now,
                section: target.lastActiveSection,
                field: "Conflict Resolution",
                revision: latestCloud.revision,
                summary: "Used latest saved version",
              },
              ...(target.recoveryHistory || []),
            ].slice(0, 8),
          };

          // Persist to IndexedDB first, then update React state
          await persistImmediate(resolvedRecord);
          setWorkspaces((prev) =>
            prev.map((ws) =>
              ws.workspaceId === workspaceId ? resolvedRecord : ws,
            ),
          );
          setConflictModalWorkspaceId(null);
          showToast("Updated to the latest saved version.", "success");
          return;
        }

        // keep-local: push local data using cloud.revision as the new baseRevision
        setWorkspaces((prev) =>
          prev.map((ws) =>
            ws.workspaceId === workspaceId
              ? { ...ws, syncStatus: "syncing" }
              : ws,
          ),
        );

        try {
          const updated = await syncWorkspaceApi(workspaceId, {
            baseRevision: cloud.revision,
            data: target.data,
            deviceId: deviceIdRef.current,
            title: target.title,
            program: target.program,
            deadline: target.deadline,
          });

          const resolvedRecord = {
            ...target,
            data: normalizeScholarshipData(updated.data),
            revision: updated.revision,
            hasPendingChanges: false,
            syncStatus: "synced",
            localUpdatedAt: updated.updatedAt,
            lastSyncedAt: updated.updatedAt,
            lastActivityAt: updated.updatedAt,
            lastSyncedBy: updated.lastSyncedBy || deviceIdRef.current,
            conflictCloudSnapshot: null,
            checkpointNote: "Kept your changes and saved to cloud",
            recoveryHistory: [
              {
                id: `chk-${Date.now().toString().slice(-4)}`,
                timestamp: updated.updatedAt,
                section: target.lastActiveSection,
                field: "Conflict Resolution",
                revision: updated.revision,
                summary: "Kept your changes and saved to cloud",
              },
              ...(target.recoveryHistory || []),
            ].slice(0, 8),
          };

          await persistImmediate(resolvedRecord);
          setWorkspaces((prev) =>
            prev.map((ws) =>
              ws.workspaceId === workspaceId ? resolvedRecord : ws,
            ),
          );
          setConflictModalWorkspaceId(null);
          showToast("Your changes were saved to cloud.", "success");
        } catch (error) {
          if (
            error?.response?.status === 409 &&
            error.response.data?.serverSnapshot
          ) {
            const newerCloud = error.response.data.serverSnapshot;
            const conflictRecord = {
              ...target,
              hasPendingChanges: true,
              syncStatus: "conflict",
              conflictCloudSnapshot: {
                ...newerCloud,
                data: normalizeScholarshipData(newerCloud.data),
              },
            };
            await persistImmediate(conflictRecord);
            setWorkspaces((prev) =>
              prev.map((ws) =>
                ws.workspaceId === workspaceId ? conflictRecord : ws,
              ),
            );
            showToast(
              "Another newer version was saved. Please review the updated comparison.",
              "warning",
            );
            return;
          }
          const conflictRecord = {
            ...target,
            hasPendingChanges: true,
            syncStatus: "conflict",
          };
          await persistImmediate(conflictRecord);
          setWorkspaces((prev) =>
            prev.map((ws) =>
              ws.workspaceId === workspaceId ? conflictRecord : ws,
            ),
          );
          showToast(
            extractApiError(error, "Could not save your changes. Please try again."),
            "warning",
          );
        }
      } finally {
        setResolvingConflict(false);
      }
    },
    [persistImmediate, showToast],
  );

  return {
    user,
    authChecking,
    authSubmitting,
    authError,
    clearAuthError: () => setAuthError(""),
    activeView,
    setActiveView,
    workspaces,
    workspacesLoading,
    workspacesError,
    loadWorkspaces,
    activeWorkspace,
    editorLoading,
    editorError,
    activeSection,
    setActiveSection,
    focusedFieldTarget,
    setFocusedFieldTarget,
    isOnline,
    backendHealth,
    checkBackendHealth,
    deviceId,
    conflictWorkspace,
    resolvingConflict,
    setConflictModalWorkspaceId,
    toastMessage,
    login,
    register,
    logout,
    openWorkspace,
    createWorkspace,
    updateField,
    recordFieldFocus,
    saveSessionCheckpoint,
    syncWorkspaceNow,
    resolveConflict,
  };
}
