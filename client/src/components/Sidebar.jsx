import BrandMark from "./BrandMark";

function Sidebar({
  activeView,
  onNavigate,
  user,
  pendingCount,
  conflictCount,
  onSignOut,
  isOpenMobile,
  onCloseMobile,
}) {
  const navItems = [
    { id: "dashboard", label: "Dashboard", badge: null },
    { id: "editor", label: "Application Editor", badge: null },
    {
      id: "recovery",
      label: "Resume Work",
      badge: pendingCount > 0 ? `${pendingCount}` : null,
      badgeTone: "warning",
    },
    {
      id: "sync",
      label: "Sync Status",
      badge: conflictCount > 0 ? `${conflictCount} to review` : null,
      badgeTone: "danger",
    },
  ];

  const handleNavClick = (id) => {
    onNavigate(id);
    onCloseMobile();
  };

  return (
    <>
      {isOpenMobile && (
        <div
          className="sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside className={`sidebar ${isOpenMobile ? "sidebar--open" : ""}`}>
        <div className="sidebar__brand">
          <BrandMark size="sm" />
          <div>
            <div className="brand-title">Repathly</div>
            <div className="brand-subtitle">Scholarship Workspace</div>
          </div>
        </div>

        <nav className="sidebar__nav" aria-label="Primary navigation">
          <div className="nav-group-label">Workspace</div>
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${activeView === item.id ? "nav-item--active" : ""}`}
              onClick={() => handleNavClick(item.id)}
            >
              <span>{item.label}</span>
              {item.badge && (
                <span className={`nav-badge nav-badge--${item.badgeTone}`}>
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar__footer">
          <div className="user-card">
            <div className="user-avatar" aria-hidden="true">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="user-meta">
              <div className="user-name">{user.name}</div>
              <div className="user-email">{user.email}</div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn--ghost btn--sm btn--full"
            onClick={() => {
              onCloseMobile();
              onSignOut();
            }}
          >
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
