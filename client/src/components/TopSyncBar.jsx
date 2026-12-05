import { formatTimestamp } from "../utils/workspaceHelpers";

const STATUS_CONFIG = {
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

function TopSyncBar({
  activeWorkspace,
  isOnline,
  onSyncNow,
  onOpenConflict,
  onOpenRecovery,
  onOpenMobileMenu,
}) {
  const statusInfo = activeWorkspace
    ? STATUS_CONFIG[activeWorkspace.syncStatus] || STATUS_CONFIG.synced
    : null;

  return (
    <header className="topbar">
      <div className="topbar__left">
        <button
          type="button"
          className="btn btn--ghost btn--sm mobile-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          Menu
        </button>
        {activeWorkspace ? (
          <div className="topbar__workspace">
            <span className="topbar__title">{activeWorkspace.title}</span>
          </div>
        ) : (
          <div className="topbar__workspace">
            <span className="topbar__title">No active application</span>
          </div>
        )}
      </div>

      <div className="topbar__right">
        <span className={`pill ${isOnline ? "pill--success" : "pill--neutral"}`}>
          <span
            className={`status-dot ${isOnline ? "status-dot--online" : "status-dot--offline"}`}
          />
          {isOnline ? "Online" : "Offline"}
        </span>

        {activeWorkspace && statusInfo && (
          <>
            <span className={`pill ${statusInfo.className}`}>
              {statusInfo.label}
            </span>

            <span className="topbar__timestamp">
              Last saved: {formatTimestamp(activeWorkspace.lastSyncedAt)}
            </span>

            {activeWorkspace.syncStatus === "conflict" ? (
              <button
                type="button"
                className="btn btn--danger btn--sm"
                onClick={() => onOpenConflict(activeWorkspace.workspaceId)}
              >
                Review changes
              </button>
            ) : (
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={() => onSyncNow(activeWorkspace.workspaceId)}
                disabled={activeWorkspace.syncStatus === "syncing"}
              >
                {activeWorkspace.syncStatus === "syncing"
                  ? "Syncing..."
                  : "Sync Now"}
              </button>
            )}

            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={onOpenRecovery}
            >
              Resume
            </button>
          </>
        )}
      </div>
    </header>
  );
}

export default TopSyncBar;
