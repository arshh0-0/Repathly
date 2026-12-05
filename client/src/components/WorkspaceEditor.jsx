import { useEffect, useRef } from "react";
import {
  ESSAY_PROMPTS,
  WORKSPACE_SECTIONS,
} from "../constants/workspaceConstants";
import {
  computeSectionProgress,
  countWords,
  formatTimestamp,
} from "../utils/workspaceHelpers";

function WorkspaceEditor({
  workspace,
  loading,
  error,
  activeSection,
  onSelectSection,
  focusedFieldTarget,
  onClearFocusTarget,
  onUpdateField,
  onRecordFocus,
  onSaveCheckpoint,
  onSyncNow,
  onOpenRecovery,
  onOpenConflict,
  onBackToDashboard,
}) {
  const formContainerRef = useRef(null);

  useEffect(() => {
    if (!focusedFieldTarget || !formContainerRef.current) return;
    const targetEl = formContainerRef.current.querySelector(
      `[data-field-key="${focusedFieldTarget}"]`,
    );
    if (targetEl) {
      targetEl.focus();
      targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
      onClearFocusTarget();
    }
  }, [focusedFieldTarget, activeSection, onClearFocusTarget]);

  if (loading) {
    return (
      <div className="page-container">
        <div className="card">
          <p className="muted-text">Loading your application...</p>
        </div>
      </div>
    );
  }

  if (!workspace) {
    return (
      <div className="page-container">
        <div className="card empty-state">
          <h2>No workspace selected</h2>
          <p className="muted-text">
            Select or create a scholarship workspace from the dashboard.
          </p>
          <button
            type="button"
            className="btn btn--primary"
            onClick={onBackToDashboard}
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const progress = computeSectionProgress(workspace.data);
  const currentSectionIndex = WORKSPACE_SECTIONS.findIndex(
    (s) => s.id === activeSection,
  );
  const currentSectionMeta =
    WORKSPACE_SECTIONS[currentSectionIndex] || WORKSPACE_SECTIONS[0];

  const handleNext = () => {
    if (currentSectionIndex < WORKSPACE_SECTIONS.length - 1) {
      onSelectSection(WORKSPACE_SECTIONS[currentSectionIndex + 1].id);
    }
  };

  const handlePrev = () => {
    if (currentSectionIndex > 0) {
      onSelectSection(WORKSPACE_SECTIONS[currentSectionIndex - 1].id);
    }
  };

  return (
    <div className="page-container">
      <div className="editor-header">
        <div>
          <button
            type="button"
            className="text-link"
            onClick={onBackToDashboard}
          >
            &larr; Back to Dashboard
          </button>
          <h1>{workspace.title}</h1>
          <p className="muted-text">
            {workspace.program || "Scholarship Application"}
            {workspace.deadline ? ` · Deadline ${workspace.deadline}` : ""}
          </p>
        </div>

        <div className="editor-header__actions">
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={onSaveCheckpoint}
          >
            Save on this device
          </button>
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={() => onSyncNow(workspace.workspaceId)}
            disabled={workspace.syncStatus === "syncing"}
          >
            {workspace.syncStatus === "syncing" ? "Syncing..." : "Save & Sync"}
          </button>
        </div>
      </div>

      {error && (
        <div className="inline-banner inline-banner--danger" role="alert">
          {error}
        </div>
      )}

      {workspace.syncStatus === "conflict" && (
        <div className="inline-banner inline-banner--danger banner-with-action">
          <div>
            <strong>Changes found on another device:</strong> Your edits here
            differ from the latest saved version. Both versions are safely kept
            until you choose.
          </div>
          <button
            type="button"
            className="btn btn--danger btn--sm"
            onClick={() => onOpenConflict(workspace.workspaceId)}
          >
            Review changes
          </button>
        </div>
      )}

      <div className="editor-layout">
        <aside className="card editor-steps" aria-label="Application sections">
          <div className="editor-steps__title">Application Sections</div>
          <div className="step-list">
            {WORKSPACE_SECTIONS.map((sec, idx) => {
              const secProg = progress.sections[sec.id];
              const isActive = sec.id === activeSection;
              return (
                <button
                  key={sec.id}
                  type="button"
                  className={`step-item ${isActive ? "step-item--active" : ""}`}
                  onClick={() => onSelectSection(sec.id)}
                >
                  <span className="step-number">{idx + 1}</span>
                  <div className="step-info">
                    <span className="step-label">{sec.label}</span>
                    <span className="step-meta">
                      {secProg.completed}/{secProg.total} complete
                    </span>
                  </div>
                  <span className="step-percent">{secProg.percent}%</span>
                </button>
              );
            })}
          </div>
        </aside>

        <section className="card editor-form-card" ref={formContainerRef}>
          <div className="editor-form-card__header">
            <div>
              <h2>{currentSectionMeta.label}</h2>
              <p className="muted-text">{currentSectionMeta.description}</p>
            </div>
            <span className="mono-tag">
              Section {currentSectionIndex + 1} of {WORKSPACE_SECTIONS.length}
            </span>
          </div>

          {activeSection === "profile" && (
            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="profile-fullName">Full Name</label>
                <input
                  id="profile-fullName"
                  data-field-key="profile.fullName"
                  type="text"
                  value={workspace.data.profile.fullName}
                  onFocus={() =>
                    onRecordFocus("profile", "fullName", "Full Name")
                  }
                  onChange={(e) =>
                    onUpdateField(
                      "profile",
                      "fullName",
                      e.target.value,
                      "Full Name",
                    )
                  }
                  placeholder="Enter your legal full name"
                />
              </div>

              <div className="field">
                <label htmlFor="profile-contactEmail">Contact Email</label>
                <input
                  id="profile-contactEmail"
                  data-field-key="profile.contactEmail"
                  type="email"
                  value={workspace.data.profile.contactEmail}
                  onFocus={() =>
                    onRecordFocus("profile", "contactEmail", "Contact Email")
                  }
                  onChange={(e) =>
                    onUpdateField(
                      "profile",
                      "contactEmail",
                      e.target.value,
                      "Contact Email",
                    )
                  }
                  placeholder="student@university.edu"
                />
              </div>

              <div className="field">
                <label htmlFor="profile-phone">Phone Number</label>
                <input
                  id="profile-phone"
                  data-field-key="profile.phone"
                  type="tel"
                  value={workspace.data.profile.phone}
                  onFocus={() => onRecordFocus("profile", "phone", "Phone Number")}
                  onChange={(e) =>
                    onUpdateField(
                      "profile",
                      "phone",
                      e.target.value,
                      "Phone Number",
                    )
                  }
                  placeholder="+91 ..."
                />
              </div>

              <div className="field">
                <label htmlFor="profile-location">City &amp; Country</label>
                <input
                  id="profile-location"
                  data-field-key="profile.location"
                  type="text"
                  value={workspace.data.profile.location}
                  onFocus={() =>
                    onRecordFocus("profile", "location", "City & Country")
                  }
                  onChange={(e) =>
                    onUpdateField(
                      "profile",
                      "location",
                      e.target.value,
                      "City & Country",
                    )
                  }
                  placeholder="City, Country"
                />
              </div>

              <div className="field field--span-2">
                <label htmlFor="profile-university">
                  University / Institution
                </label>
                <input
                  id="profile-university"
                  data-field-key="profile.university"
                  type="text"
                  value={workspace.data.profile.university}
                  onFocus={() =>
                    onRecordFocus(
                      "profile",
                      "university",
                      "University / Institution",
                    )
                  }
                  onChange={(e) =>
                    onUpdateField(
                      "profile",
                      "university",
                      e.target.value,
                      "University / Institution",
                    )
                  }
                  placeholder="Current university or college"
                />
              </div>

              <div className="field field--span-2">
                <label htmlFor="profile-program">Major / Degree Program</label>
                <input
                  id="profile-program"
                  data-field-key="profile.program"
                  type="text"
                  value={workspace.data.profile.program}
                  onFocus={() =>
                    onRecordFocus("profile", "program", "Major / Program")
                  }
                  onChange={(e) =>
                    onUpdateField(
                      "profile",
                      "program",
                      e.target.value,
                      "Major / Program",
                    )
                  }
                  placeholder="e.g. B.Tech Computer Science & Engineering"
                />
              </div>
            </div>
          )}

          {activeSection === "academics" && (
            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="academics-gpa">Cumulative GPA</label>
                <input
                  id="academics-gpa"
                  data-field-key="academics.gpa"
                  type="text"
                  value={workspace.data.academics.gpa}
                  onFocus={() =>
                    onRecordFocus("academics", "gpa", "Cumulative GPA")
                  }
                  onChange={(e) =>
                    onUpdateField(
                      "academics",
                      "gpa",
                      e.target.value,
                      "Cumulative GPA",
                    )
                  }
                  placeholder="e.g. 9.18"
                />
              </div>

              <div className="field">
                <label htmlFor="academics-gpaScale">GPA Scale</label>
                <select
                  id="academics-gpaScale"
                  data-field-key="academics.gpaScale"
                  value={workspace.data.academics.gpaScale}
                  onFocus={() =>
                    onRecordFocus("academics", "gpaScale", "GPA Scale")
                  }
                  onChange={(e) =>
                    onUpdateField(
                      "academics",
                      "gpaScale",
                      e.target.value,
                      "GPA Scale",
                    )
                  }
                >
                  <option value="10.0">10.0 Scale</option>
                  <option value="4.0">4.0 Scale</option>
                  <option value="100%">Percentage (100%)</option>
                </select>
              </div>

              <div className="field">
                <label htmlFor="academics-degreeLevel">Degree Level</label>
                <select
                  id="academics-degreeLevel"
                  data-field-key="academics.degreeLevel"
                  value={workspace.data.academics.degreeLevel}
                  onFocus={() =>
                    onRecordFocus("academics", "degreeLevel", "Degree Level")
                  }
                  onChange={(e) =>
                    onUpdateField(
                      "academics",
                      "degreeLevel",
                      e.target.value,
                      "Degree Level",
                    )
                  }
                >
                  <option value="Undergraduate">Undergraduate</option>
                  <option value="Graduate">Graduate / Masters</option>
                  <option value="Doctoral">Doctoral / PhD</option>
                </select>
              </div>

              <div className="field">
                <label htmlFor="academics-graduationYear">
                  Expected Graduation Year
                </label>
                <input
                  id="academics-graduationYear"
                  data-field-key="academics.graduationYear"
                  type="text"
                  value={workspace.data.academics.graduationYear}
                  onFocus={() =>
                    onRecordFocus(
                      "academics",
                      "graduationYear",
                      "Expected Graduation Year",
                    )
                  }
                  onChange={(e) =>
                    onUpdateField(
                      "academics",
                      "graduationYear",
                      e.target.value,
                      "Expected Graduation Year",
                    )
                  }
                  placeholder="e.g. 2027"
                />
              </div>

              <div className="field field--span-2">
                <label htmlFor="academics-honors">
                  Academic Honors, Awards &amp; Research
                </label>
                <textarea
                  id="academics-honors"
                  data-field-key="academics.honors"
                  rows={4}
                  value={workspace.data.academics.honors}
                  onFocus={() =>
                    onRecordFocus(
                      "academics",
                      "honors",
                      "Academic Honors & Awards",
                    )
                  }
                  onChange={(e) =>
                    onUpdateField(
                      "academics",
                      "honors",
                      e.target.value,
                      "Academic Honors & Awards",
                    )
                  }
                  placeholder="List scholarships, dean's list recognitions, publications, or competition results"
                />
              </div>
            </div>
          )}

          {activeSection === "essay" && (
            <div className="form-stack">
              <div className="field">
                <label htmlFor="essay-prompt">Selected Essay Prompt</label>
                <select
                  id="essay-prompt"
                  data-field-key="essay.prompt"
                  value={workspace.data.essay.prompt}
                  onFocus={() =>
                    onRecordFocus("essay", "prompt", "Selected Essay Prompt")
                  }
                  onChange={(e) =>
                    onUpdateField(
                      "essay",
                      "prompt",
                      e.target.value,
                      "Selected Essay Prompt",
                    )
                  }
                >
                  {ESSAY_PROMPTS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="essay-title">Statement Title</label>
                <input
                  id="essay-title"
                  data-field-key="essay.essayTitle"
                  type="text"
                  value={workspace.data.essay.essayTitle}
                  onFocus={() =>
                    onRecordFocus("essay", "essayTitle", "Statement Title")
                  }
                  onChange={(e) =>
                    onUpdateField(
                      "essay",
                      "essayTitle",
                      e.target.value,
                      "Statement Title",
                    )
                  }
                  placeholder="Give your statement a concise title"
                />
              </div>

              <div className="field">
                <div className="field-label-row">
                  <label htmlFor="essay-response">Statement Body</label>
                  <span className="muted-text small-text">
                    {countWords(workspace.data.essay.response)} words
                  </span>
                </div>
                <textarea
                  id="essay-response"
                  data-field-key="essay.response"
                  rows={9}
                  value={workspace.data.essay.response}
                  onFocus={() =>
                    onRecordFocus("essay", "response", "Statement Body")
                  }
                  onChange={(e) =>
                    onUpdateField(
                      "essay",
                      "response",
                      e.target.value,
                      "Statement Body",
                    )
                  }
                  placeholder="Write your Statement of Purpose here..."
                />
              </div>
            </div>
          )}

          {activeSection === "checklist" && (
            <div className="form-stack">
              <label className="check-card">
                <input
                  data-field-key="checklist.transcriptReady"
                  type="checkbox"
                  checked={workspace.data.checklist.transcriptReady}
                  onFocus={() =>
                    onRecordFocus(
                      "checklist",
                      "transcriptReady",
                      "Official Transcript Ready",
                    )
                  }
                  onChange={(e) =>
                    onUpdateField(
                      "checklist",
                      "transcriptReady",
                      e.target.checked,
                      "Official Transcript Ready",
                    )
                  }
                />
                <div>
                  <strong>Official Academic Transcript Ready</strong>
                  <p className="muted-text small-text">
                    Verified PDF copy from registrar office prepared for
                    submission.
                  </p>
                </div>
              </label>

              <div className="field">
                <label htmlFor="checklist-recs">
                  Letters of Recommendation Secured
                </label>
                <select
                  id="checklist-recs"
                  data-field-key="checklist.recommendationsCount"
                  value={workspace.data.checklist.recommendationsCount}
                  onFocus={() =>
                    onRecordFocus(
                      "checklist",
                      "recommendationsCount",
                      "Letters of Recommendation",
                    )
                  }
                  onChange={(e) =>
                    onUpdateField(
                      "checklist",
                      "recommendationsCount",
                      e.target.value,
                      "Letters of Recommendation",
                    )
                  }
                >
                  <option value="0">0 of 2 secured</option>
                  <option value="1">1 of 2 secured</option>
                  <option value="2">2 of 2 secured (Complete)</option>
                </select>
              </div>

              <label className="check-card">
                <input
                  data-field-key="checklist.idVerified"
                  type="checkbox"
                  checked={workspace.data.checklist.idVerified}
                  onFocus={() =>
                    onRecordFocus(
                      "checklist",
                      "idVerified",
                      "Student & Government ID Verified",
                    )
                  }
                  onChange={(e) =>
                    onUpdateField(
                      "checklist",
                      "idVerified",
                      e.target.checked,
                      "Student & Government ID Verified",
                    )
                  }
                />
                <div>
                  <strong>Student &amp; Government ID Verified</strong>
                  <p className="muted-text small-text">
                    Identity details match university enrollment records.
                  </p>
                </div>
              </label>

              <label className="check-card">
                <input
                  data-field-key="checklist.financialAidStatement"
                  type="checkbox"
                  checked={workspace.data.checklist.financialAidStatement}
                  onFocus={() =>
                    onRecordFocus(
                      "checklist",
                      "financialAidStatement",
                      "Financial Aid Statement",
                    )
                  }
                  onChange={(e) =>
                    onUpdateField(
                      "checklist",
                      "financialAidStatement",
                      e.target.checked,
                      "Financial Aid Statement",
                    )
                  }
                />
                <div>
                  <strong>Financial Need / Aid Statement Prepared</strong>
                  <p className="muted-text small-text">
                    Optional supporting summary for need-based consideration.
                  </p>
                </div>
              </label>

              <label className="check-card">
                <input
                  data-field-key="checklist.portfolioAttached"
                  type="checkbox"
                  checked={workspace.data.checklist.portfolioAttached}
                  onFocus={() =>
                    onRecordFocus(
                      "checklist",
                      "portfolioAttached",
                      "Portfolio / CV Attached",
                    )
                  }
                  onChange={(e) =>
                    onUpdateField(
                      "checklist",
                      "portfolioAttached",
                      e.target.checked,
                      "Portfolio / CV Attached",
                    )
                  }
                />
                <div>
                  <strong>Academic CV / Project Portfolio Attached</strong>
                  <p className="muted-text small-text">
                    Updated curriculum vitae including recent projects.
                  </p>
                </div>
              </label>

              <label className="check-card">
                <input
                  data-field-key="checklist.finalAttestation"
                  type="checkbox"
                  checked={workspace.data.checklist.finalAttestation}
                  onFocus={() =>
                    onRecordFocus(
                      "checklist",
                      "finalAttestation",
                      "Final Applicant Attestation",
                    )
                  }
                  onChange={(e) =>
                    onUpdateField(
                      "checklist",
                      "finalAttestation",
                      e.target.checked,
                      "Final Applicant Attestation",
                    )
                  }
                />
                <div>
                  <strong>Final Applicant Attestation</strong>
                  <p className="muted-text small-text">
                    I confirm that all information provided in this draft is
                    accurate.
                  </p>
                </div>
              </label>
            </div>
          )}

          <div className="editor-form-card__footer">
            <button
              type="button"
              className="btn btn--secondary"
              onClick={handlePrev}
              disabled={currentSectionIndex === 0}
            >
              Previous Section
            </button>

            <div className="editor-form-card__footer-right">
              <button
                type="button"
                className="btn btn--primary"
                onClick={handleNext}
                disabled={currentSectionIndex === WORKSPACE_SECTIONS.length - 1}
              >
                Next Section
              </button>
            </div>
          </div>
        </section>

        <aside className="card editor-context">
          <div className="context-block">
            <div className="progress-block__meta">
              <span>Overall Progress</span>
              <strong>{progress.overallPercent}%</strong>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{ width: `${progress.overallPercent}%` }}
              />
            </div>
            <p className="muted-text small-text">
              {progress.totalCompleted} of {progress.totalFields} required
              elements completed
            </p>
          </div>

          <div className="divider" />

          <div className="context-block">
            <div className="context-title">Where You Left Off</div>
            <dl className="context-dl">
              <div>
                <dt>Last Activity</dt>
                <dd>{formatTimestamp(workspace.lastActivityAt)}</dd>
              </div>
              <div>
                <dt>Last Focused Field</dt>
                <dd>{workspace.lastFocusedLabel || "—"}</dd>
              </div>
            </dl>
          </div>

          <div className="divider" />

          <div className="context-block">
            <div className="context-title">Quick Actions</div>
            <div className="context-actions">
              <button
                type="button"
                className="btn btn--secondary btn--sm btn--full"
                onClick={onOpenRecovery}
              >
                View Where I Left Off
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default WorkspaceEditor;
