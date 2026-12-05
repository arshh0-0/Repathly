import {
  computeSnapshotDiffs,
  formatTimestamp,
} from "../utils/workspaceHelpers";

function ConflictModal({ workspace, resolving, onClose, onResolve }) {
  if (!workspace || !workspace.conflictCloudSnapshot) return null;

  const cloud = workspace.conflictCloudSnapshot;
  const diffs = computeSnapshotDiffs(workspace.data, cloud.data);

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="conflict-modal-title"
    >
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <span className="eyebrow eyebrow--danger">
              Changes found on another device
            </span>
            <h2 id="conflict-modal-title">{workspace.title}</h2>
            <p className="muted-text">
              Both versions are safely preserved. Review the differences below
              and choose which version to keep.
            </p>
          </div>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={onClose}
            disabled={resolving}
          >
            Close
          </button>
        </div>

        <div className="snapshot-compare">
          <div className="snapshot-pane snapshot-pane--local">
            <div className="snapshot-pane__head">
              <div>
                <span className="pill pill--warning">Your changes</span>
                <h3>Edited on this device</h3>
              </div>
            </div>
            <p className="muted-text small-text">
              Edited {formatTimestamp(workspace.lastActivityAt)}
            </p>
            <div className="snapshot-preview">
              <div>
                <span className="preview-label">Full Name</span>
                <p>{workspace.data.profile.fullName || "—"}</p>
              </div>
              <div>
                <span className="preview-label">GPA</span>
                <p>{workspace.data.academics.gpa || "—"}</p>
              </div>
              <div>
                <span className="preview-label">Statement of Purpose</span>
                <p className="excerpt-box">
                  {workspace.data.essay.response || "No essay text yet."}
                </p>
              </div>
            </div>
          </div>

          <div className="snapshot-pane snapshot-pane--cloud">
            <div className="snapshot-pane__head">
              <div>
                <span className="pill pill--info">Latest saved version</span>
                <h3>Saved from another device</h3>
              </div>
            </div>
            <p className="muted-text small-text">
              Saved {formatTimestamp(cloud.updatedAt)}
            </p>
            <div className="snapshot-preview">
              <div>
                <span className="preview-label">Full Name</span>
                <p>{cloud.data.profile.fullName || "—"}</p>
              </div>
              <div>
                <span className="preview-label">GPA</span>
                <p>{cloud.data.academics.gpa || "—"}</p>
              </div>
              <div>
                <span className="preview-label">Statement of Purpose</span>
                <p className="excerpt-box">
                  {cloud.data.essay.response || "No essay text yet."}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="diff-section">
          <div className="diff-section__title">
            Fields that differ ({diffs.length})
          </div>
          {diffs.length === 0 ? (
            <p className="muted-text small-text">
              No field text differences detected; choose either version to
              finish syncing.
            </p>
          ) : (
            <div className="diff-list">
              {diffs.map((diff) => (
                <div key={`${diff.section}-${diff.label}`} className="diff-row">
                  <div className="diff-row__field">
                    <strong>{diff.label}</strong>
                    <span className="muted-text small-text">{diff.section}</span>
                  </div>
                  <div className="diff-row__values">
                    <div className="diff-val diff-val--local">
                      <span className="diff-tag">Your changes</span>
                      <span>{diff.localText}</span>
                    </div>
                    <div className="diff-val diff-val--cloud">
                      <span className="diff-tag">Latest saved version</span>
                      <span>{diff.cloudText}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="consequence-box">
          <p className="muted-text small-text">
            <strong>Use latest saved version:</strong> Discards your unsaved
            edits on this device and loads the version saved from your other
            device.
          </p>
          <p className="muted-text small-text">
            <strong>Keep my changes:</strong> Replaces the cloud version with
            your edits from this device.
          </p>
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => onResolve(workspace.workspaceId, "keep-cloud")}
            disabled={resolving}
          >
            {resolving ? "Applying..." : "Use latest saved version"}
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => onResolve(workspace.workspaceId, "keep-local")}
            disabled={resolving}
          >
            {resolving ? "Saving..." : "Keep my changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConflictModal;
