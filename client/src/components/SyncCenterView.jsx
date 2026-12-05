import { formatTimestamp } from "../utils/workspaceHelpers";

const SYNC_PILLS = {
  synced: { label: "Saved to cloud", className: "pill--success" },
  dirty: {
    label: "Saved on this device · Waiting to sync",
    className: "pill--warning",
  },
  pending: { label: "Waiting to sync", className: "pill--warning" },
  syncing: { label: "Syncing...", className: "pill--info" },
  conflict: {
    label: "Changes found on another device",
    className: "pill--danger",
  },
};

function SyncCenterView({
  workspaces,
  isOnline,
  backendHealth,
  onRefreshHealth,
  onRefreshWorkspaces,
  onSyncNow,
  onOpenConflict,
}) {
  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="eyebrow">Synchronization</span>
          <h1>Sync Status</h1>
          <p className="muted-text">
            Check your internet connection, cloud availability, and whether each
            application is up to date.
          </p>
        </div>

        <div className="page-header__controls">
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={onRefreshWorkspaces}
          >
            Refresh Applications
          </button>
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={onRefreshHealth}
          >
            Check Connection
          </button>
        </div>
      </div>

      <div className="sync-summary-grid">
        <div className="card stat-card">
          <span className="muted-text small-text">Internet Connection</span>
          <div className="stat-card__row">
            <strong>{isOnline ? "Online" : "Offline"}</strong>
            <span
              className={`pill ${isOnline ? "pill--success" : "pill--neutral"}`}
            >
              {isOnline ? "Connected" : "No Network"}
            </span>
          </div>
        </div>

        <div className="card stat-card">
          <span className="muted-text small-text">Cloud Service</span>
          <div className="stat-card__row">
            <strong>
              {backendHealth.status === "connected"
                ? "Cloud connected"
                : backendHealth.status === "checking"
                  ? "Checking..."
                  : "Offline"}
            </strong>
            <span
              className={`pill ${
                backendHealth.status === "connected"
                  ? "pill--success"
                  : "pill--warning"
              }`}
            >
              {backendHealth.status === "connected" ? "Ready" : "Unavailable"}
            </span>
          </div>
        </div>

        <div className="card stat-card">
          <span className="muted-text small-text">Local Storage</span>
          <div className="stat-card__row">
            <strong>Saved on this device</strong>
            <span className="pill pill--neutral">Active</span>
          </div>
        </div>
      </div>

      <section className="card sync-table-card">
        <div className="card__header">
          <h2>Applications</h2>
          <span className="muted-text small-text">
            {workspaces.length} total
          </span>
        </div>

        {workspaces.length === 0 ? (
          <p className="muted-text">No scholarship applications found yet.</p>
        ) : (
          <div className="sync-list">
            {workspaces.map((ws) => {
              const pill = SYNC_PILLS[ws.syncStatus] || SYNC_PILLS.synced;
              return (
                <div key={ws.workspaceId} className="sync-row">
                  <div className="sync-row__info">
                    <div className="sync-row__title">
                      <strong>{ws.title}</strong>
                      <span className={`pill ${pill.className}`}>
                        {pill.label}
                      </span>
                    </div>
                    <div className="muted-text small-text">
                      Last saved to cloud: {formatTimestamp(ws.lastSyncedAt)}
                    </div>
                  </div>

                  <div className="sync-row__actions">
                    {ws.syncStatus === "conflict" ? (
                      <button
                        type="button"
                        className="btn btn--danger btn--sm"
                        onClick={() => onOpenConflict(ws.workspaceId)}
                      >
                        Review changes
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn--primary btn--sm"
                        onClick={() => onSyncNow(ws.workspaceId)}
                        disabled={ws.syncStatus === "syncing"}
                      >
                        {ws.syncStatus === "syncing" ? "Syncing..." : "Sync Now"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default SyncCenterView;
