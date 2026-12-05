import { useState } from "react";
import {
  computeSectionProgress,
  formatTimestamp,
} from "../utils/workspaceHelpers";

const SYNC_PILLS = {
  synced: { label: "Saved to cloud", className: "pill--success" },
  dirty: { label: "Waiting to sync", className: "pill--warning" },
  pending: { label: "Waiting to sync", className: "pill--warning" },
  syncing: { label: "Syncing...", className: "pill--info" },
  conflict: {
    label: "Changes found on another device",
    className: "pill--danger",
  },
};

function DashboardView({
  user,
  workspaces,
  loading,
  error,
  activeWorkspaceId,
  backendHealth,
  isOnline,
  onResumeWorkspace,
  onCreateWorkspace,
  onOpenConflict,
  onRefreshHealth,
  onRefreshWorkspaces,
  onOpenSyncView,
}) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newProgram, setNewProgram] = useState("");
  const [newDeadline, setNewDeadline] = useState("2027-03-15");
  const [formError, setFormError] = useState("");
  const [creating, setCreating] = useState(false);

  const pendingWorkspaces = workspaces.filter(
    (w) => w.hasPendingChanges || w.syncStatus === "dirty",
  ).length;
  const conflictWorkspaces = workspaces.filter(
    (w) => w.syncStatus === "conflict",
  ).length;

  const handleCreateSubmit = async (event) => {
    event.preventDefault();
    if (newTitle.trim().length < 2) {
      setFormError("Please enter a scholarship title (at least 2 characters).");
      return;
    }
    setFormError("");
    setCreating(true);
    try {
      await onCreateWorkspace({
        title: newTitle,
        program: newProgram,
        deadline: newDeadline,
      });
      setNewTitle("");
      setNewProgram("");
      setShowCreateForm(false);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="page-container">
      <section className="welcome-banner card">
        <div className="welcome-banner__copy">
          <span className="eyebrow">Applications</span>
          <h1>Welcome back, {user.name.split(" ")[0]}</h1>
          <p className="muted-text">
            Draft your scholarship applications on this device even offline, and
            keep your progress up to date across your devices.
          </p>
        </div>
        <div className="welcome-banner__actions">
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => setShowCreateForm((prev) => !prev)}
          >
            {showCreateForm ? "Cancel" : "+ Create New Workspace"}
          </button>
        </div>
      </section>

      {showCreateForm && (
        <section className="card create-panel" aria-label="Create new workspace">
          <div className="card__header">
            <h2>New Scholarship Application</h2>
            <span className="muted-text">Saved to your account</span>
          </div>
          <form className="create-form" onSubmit={handleCreateSubmit}>
            <div className="form-grid-3">
              <div className="field">
                <label htmlFor="ws-title">Scholarship Title</label>
                <input
                  id="ws-title"
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. 2027 Graduate Research Fellowship"
                  disabled={creating}
                />
              </div>
              <div className="field">
                <label htmlFor="ws-program">Program / Category</label>
                <input
                  id="ws-program"
                  type="text"
                  value={newProgram}
                  onChange={(e) => setNewProgram(e.target.value)}
                  placeholder="e.g. STEM Merit Award"
                  disabled={creating}
                />
              </div>
              <div className="field">
                <label htmlFor="ws-deadline">Target Deadline</label>
                <input
                  id="ws-deadline"
                  type="date"
                  value={newDeadline}
                  onChange={(e) => setNewDeadline(e.target.value)}
                  disabled={creating}
                />
              </div>
            </div>
            {formError && <div className="field-error">{formError}</div>}
            <div className="create-form__actions">
              <button
                type="submit"
                className="btn btn--primary"
                disabled={creating}
              >
                {creating ? "Creating..." : "Create & Open Editor"}
              </button>
            </div>
          </form>
        </section>
      )}

      {error && (
        <div className="inline-banner inline-banner--danger banner-with-action">
          <span>{error}</span>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={onRefreshWorkspaces}
          >
            Retry
          </button>
        </div>
      )}

      <div className="dashboard-grid">
        <section className="dashboard-main">
          <div className="section-heading">
            <h2>Your Applications</h2>
            <span className="muted-text">
              {loading ? "Loading..." : `${workspaces.length} applications`}
            </span>
          </div>

          {loading ? (
            <div className="card">
              <p className="muted-text">Loading your applications...</p>
            </div>
          ) : workspaces.length === 0 ? (
            <div className="card empty-state">
              <h3>No scholarship applications yet</h3>
              <p className="muted-text">
                Create your first scholarship application to start drafting and
                saving your progress.
              </p>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => setShowCreateForm(true)}
              >
                + Create First Application
              </button>
            </div>
          ) : (
            <div className="workspace-list">
              {workspaces.map((ws) => {
                const progress = computeSectionProgress(ws.data);
                const pill = SYNC_PILLS[ws.syncStatus] || SYNC_PILLS.synced;
                const isCurrent = ws.workspaceId === activeWorkspaceId;

                return (
                  <article
                    key={ws.workspaceId}
                    className={`card workspace-card ${isCurrent ? "workspace-card--active" : ""}`}
                  >
                    <div className="workspace-card__top">
                      <div>
                        <div className="workspace-card__title-row">
                          <h3>{ws.title}</h3>
                          <span className={`pill ${pill.className}`}>
                            {pill.label}
                          </span>
                        </div>
                        <p className="muted-text">
                          {ws.program || "Scholarship Application"}
                          {ws.deadline ? ` · Deadline ${ws.deadline}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="progress-block">
                      <div className="progress-block__meta">
                        <span>Application Completion</span>
                        <strong>{progress.overallPercent}%</strong>
                      </div>
                      <div
                        className="progress-track"
                        role="progressbar"
                        aria-valuenow={progress.overallPercent}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <div
                          className="progress-fill"
                          style={{ width: `${progress.overallPercent}%` }}
                        />
                      </div>
                    </div>

                    <div className="workspace-card__footer">
                      <div className="workspace-card__activity">
                        <span>
                          Last edited: {formatTimestamp(ws.lastActivityAt)}
                        </span>
                      </div>

                      <div className="workspace-card__actions">
                        {ws.syncStatus === "conflict" && (
                          <button
                            type="button"
                            className="btn btn--danger btn--sm"
                            onClick={() => onOpenConflict(ws.workspaceId)}
                          >
                            Review changes
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn--secondary btn--sm"
                          onClick={() => onResumeWorkspace(ws.workspaceId)}
                        >
                          Resume
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <aside className="dashboard-aside">
          <div className="section-heading">
            <h2>Sync Overview</h2>
          </div>

          <div className="card overview-card">
            <div className="overview-row">
              <span className="muted-text">Connection</span>
              <span
                className={`pill ${isOnline ? "pill--success" : "pill--neutral"}`}
              >
                {isOnline ? "Online" : "Offline"}
              </span>
            </div>

            <div className="overview-row">
              <span className="muted-text">Cloud status</span>
              <span
                className={`pill ${
                  backendHealth.status === "connected"
                    ? "pill--success"
                    : backendHealth.status === "checking"
                      ? "pill--info"
                      : "pill--warning"
                }`}
              >
                {backendHealth.status === "connected"
                  ? "Cloud connected"
                  : backendHealth.status === "checking"
                    ? "Checking..."
                    : "Offline"}
              </span>
            </div>
            <p className="overview-caption">{backendHealth.message}</p>

            <div className="divider" />

            <div className="stats-pair">
              <div className="stat-box">
                <span className="stat-box__value">{pendingWorkspaces}</span>
                <span className="stat-box__label">Waiting to sync</span>
              </div>
              <div className="stat-box">
                <span className="stat-box__value">{conflictWorkspaces}</span>
                <span className="stat-box__label">Need review</span>
              </div>
            </div>

            <div className="divider" />

            <div className="device-mini-list">
              <div className="device-mini-list__title">Signed-In Account</div>
              <div className="device-mini-item">
                <div>
                  <div className="device-mini-name">{user.name}</div>
                  <div className="muted-text small-text">{user.email}</div>
                </div>
                <span className="pill pill--neutral">This device</span>
              </div>
            </div>

            <div className="overview-card__actions">
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={onRefreshHealth}
              >
                Refresh Status
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={onOpenSyncView}
              >
                View Sync Details
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default DashboardView;
