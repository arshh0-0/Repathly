import { useState } from "react";
import { WORKSPACE_SECTIONS } from "../constants/workspaceConstants";
import {
  computeSectionProgress,
  formatTimestamp,
} from "../utils/workspaceHelpers";

function formatFriendlyNote(text) {
  if (!text) return "Draft saved on this device";
  return String(text)
    .replace(/\s*\((?:Rev|published Rev|Base Rev|Cloud Rev)\s*\d+\)/gi, "")
    .replace(/Synced (?:to|with) MongoDB/gi, "Saved to cloud")
    .replace(/Cloud synced/gi, "Saved to cloud")
    .replace(/Kept Cloud snapshot/gi, "Used latest saved version")
    .replace(/Kept Local snapshot/gi, "Kept your changes")
    .trim();
}
const FRIENDLY_STATUS = {
  synced: "Saved to cloud",
  dirty: "Saved on this device · Waiting to sync",
  pending: "Waiting to sync",
  syncing: "Syncing...",
  conflict: "Changes found on another device",
};

function RecoveryView({ workspaces, activeWorkspace, onResumeAtField }) {
  const [selectedId, setSelectedId] = useState(
    activeWorkspace?.workspaceId || "",
  );
  const [showHistory, setShowHistory] = useState(true);

  if (!workspaces.length) {
    return (
      <div className="page-container">
        <div className="card empty-state">
          <h2>No applications yet</h2>
          <p className="muted-text">
            Create a scholarship application on the Dashboard to start drafting.
          </p>
        </div>
      </div>
    );
  }

  const target =
    workspaces.find((w) => w.workspaceId === selectedId) ||
    activeWorkspace ||
    workspaces[0];

  const sectionLabel =
    WORKSPACE_SECTIONS.find((s) => s.id === target.lastActiveSection)?.label ||
    target.lastActiveSection;

  const progress = computeSectionProgress(target.data);
  const latestCheckpoint = target.recoveryHistory?.[0] || null;
  const friendlyStatus =
    FRIENDLY_STATUS[target.syncStatus] || "Saved on this device";

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="eyebrow">Pick Up Where You Left Off</span>
          <h1>Resume Your Application</h1>
          <p className="muted-text">
            See the section and field you worked on last, check what is still
            unfinished, and jump straight back in.
          </p>
        </div>

        <div className="page-header__controls">
          <label htmlFor="recovery-ws-select" className="sr-only">
            Select application
          </label>
          <select
            id="recovery-ws-select"
            className="select-compact"
            value={target.workspaceId}
            onChange={(e) => setSelectedId(e.target.value)}
          >
            {workspaces.map((ws) => (
              <option key={ws.workspaceId} value={ws.workspaceId}>
                {ws.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="recovery-grid">
        <section className="card recovery-summary-card">
          <div className="card__header">
            <div>
              <h2>Where You Left Off</h2>
              <p className="muted-text">{target.title}</p>
            </div>
            <span className="pill pill--neutral">
              {progress.overallPercent}% complete
            </span>
          </div>

          <div className="recovery-facts">
            <div className="fact-tile">
              <span className="fact-tile__label">Last Active Section</span>
              <strong className="fact-tile__value">{sectionLabel}</strong>
            </div>
            <div className="fact-tile">
              <span className="fact-tile__label">Last Field Edited</span>
              <strong className="fact-tile__value">
                {target.lastFocusedLabel || "Full Name"}
              </strong>
            </div>
            <div className="fact-tile">
              <span className="fact-tile__label">Last Worked On</span>
              <strong className="fact-tile__value">
                {formatTimestamp(target.lastActivityAt)}
              </strong>
            </div>
            <div className="fact-tile">
              <span className="fact-tile__label">Save Status</span>
              <strong className="fact-tile__value">{friendlyStatus}</strong>
            </div>
          </div>

          <div className="checkpoint-callout">
            <div className="checkpoint-callout__title">Unfinished Work</div>
            <p>
              {progress.totalFields - progress.totalCompleted === 0
                ? "All sections are complete."
                : `${progress.totalFields - progress.totalCompleted} of ${progress.totalFields} application items still need attention.`}
            </p>
            <div className="muted-text small-text">
              Latest note:{" "}
              {formatFriendlyNote(
                latestCheckpoint
                  ? latestCheckpoint.summary
                  : target.checkpointNote,
              )}
            </div>
          </div>

          <div className="recovery-actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={() =>
                onResumeAtField(
                  target.workspaceId,
                  target.lastActiveSection,
                  target.lastFocusedField,
                )
              }
            >
              Resume Where I Left Off
            </button>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => setShowHistory((prev) => !prev)}
            >
              {showHistory ? "Hide Recent Activity" : "View Recent Activity"}
            </button>
          </div>
        </section>

        {showHistory && (
          <section className="card recovery-history-card">
            <div className="card__header">
              <h2>Recent Activity</h2>
              <span className="muted-text small-text">
                {target.recoveryHistory?.length || 0} saved points
              </span>
            </div>

            <div className="timeline-list">
              {(target.recoveryHistory || []).map((entry) => (
                <div key={entry.id} className="timeline-item">
                  <div className="timeline-dot" aria-hidden="true" />
                  <div className="timeline-content">
                    <div className="timeline-top">
                      <strong>{formatFriendlyNote(entry.summary)}</strong>
                    </div>
                    <div className="muted-text small-text">
                      {formatTimestamp(entry.timestamp)} · Section:{" "}
                      {WORKSPACE_SECTIONS.find((s) => s.id === entry.section)
                        ?.label || entry.section}{" "}
                      · Field: {entry.field}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export default RecoveryView;
