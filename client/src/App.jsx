import { useCallback, useState } from "react";
import "./App.css";
import AuthView from "./components/AuthView";
import BrandMark from "./components/BrandMark";
import ConflictModal from "./components/ConflictModal";
import DashboardView from "./components/DashboardView";
import RecoveryView from "./components/RecoveryView";
import Sidebar from "./components/Sidebar";
import SyncCenterView from "./components/SyncCenterView";
import TopSyncBar from "./components/TopSyncBar";
import WorkspaceEditor from "./components/WorkspaceEditor";
import { useWorkspaceApp } from "./hooks/useWorkspaceApp";

function App() {
  const {
    user,
    authChecking,
    authSubmitting,
    authError,
    clearAuthError,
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
  } = useWorkspaceApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const clearFocusTarget = useCallback(() => {
    setFocusedFieldTarget(null);
  }, [setFocusedFieldTarget]);

  const pendingCount = workspaces.filter(
    (w) => w.hasPendingChanges || w.syncStatus === "dirty",
  ).length;
  const conflictCount = workspaces.filter(
    (w) => w.syncStatus === "conflict",
  ).length;

  if (authChecking) {
    return (
      <div className="auth-shell">
        <div className="auth-card">
          <div className="auth-card__header">
            <BrandMark size="lg" />
            <div>
              <h1>Repathly</h1>
              <p className="muted-text">Restoring your workspace...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthView
        onLogin={login}
        onRegister={register}
        submitting={authSubmitting}
        serverError={authError}
        onClearError={clearAuthError}
      />
    );
  }

  return (
    <div className="app-shell">
      <Sidebar
        activeView={activeView}
        onNavigate={setActiveView}
        user={user}
        pendingCount={pendingCount}
        conflictCount={conflictCount}
        onSignOut={logout}
        isOpenMobile={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="app-main">
        <TopSyncBar
          activeWorkspace={activeWorkspace}
          isOnline={isOnline}
          onSyncNow={syncWorkspaceNow}
          onOpenConflict={(id) => setConflictModalWorkspaceId(id)}
          onOpenRecovery={() => setActiveView("recovery")}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="app-content">
          {activeView === "dashboard" && (
            <DashboardView
              user={user}
              workspaces={workspaces}
              loading={workspacesLoading}
              error={workspacesError}
              activeWorkspaceId={activeWorkspace?.workspaceId || null}
              backendHealth={backendHealth}
              isOnline={isOnline}
              deviceId={deviceId}
              onResumeWorkspace={(id) => openWorkspace(id)}
              onCreateWorkspace={createWorkspace}
              onOpenConflict={(id) => setConflictModalWorkspaceId(id)}
              onRefreshHealth={checkBackendHealth}
              onRefreshWorkspaces={loadWorkspaces}
              onOpenSyncView={() => setActiveView("sync")}
            />
          )}

          {activeView === "editor" && (
            <WorkspaceEditor
              workspace={activeWorkspace}
              loading={editorLoading}
              error={editorError}
              activeSection={activeSection}
              onSelectSection={setActiveSection}
              focusedFieldTarget={focusedFieldTarget}
              onClearFocusTarget={clearFocusTarget}
              onUpdateField={updateField}
              onRecordFocus={recordFieldFocus}
              onSaveCheckpoint={saveSessionCheckpoint}
              onSyncNow={syncWorkspaceNow}
              onOpenRecovery={() => setActiveView("recovery")}
              onOpenConflict={(id) => setConflictModalWorkspaceId(id)}
              onBackToDashboard={() => setActiveView("dashboard")}
            />
          )}

          {activeView === "recovery" && (
            <RecoveryView
              workspaces={workspaces}
              activeWorkspace={activeWorkspace}
              onResumeAtField={(id, section, field) =>
                openWorkspace(id, section, field)
              }
            />
          )}

          {activeView === "sync" && (
            <SyncCenterView
              workspaces={workspaces}
              deviceId={deviceId}
              isOnline={isOnline}
              backendHealth={backendHealth}
              onRefreshHealth={checkBackendHealth}
              onRefreshWorkspaces={loadWorkspaces}
              onSyncNow={syncWorkspaceNow}
              onOpenConflict={(id) => setConflictModalWorkspaceId(id)}
            />
          )}
        </main>
      </div>

      <ConflictModal
        workspace={conflictWorkspace}
        resolving={resolvingConflict}
        onClose={() => setConflictModalWorkspaceId(null)}
        onResolve={resolveConflict}
      />

      {toastMessage && (
        <div
          className={`toast toast--${toastMessage.tone}`}
          role="status"
          aria-live="polite"
        >
          {toastMessage.text}
        </div>
      )}
    </div>
  );
}

export default App;
