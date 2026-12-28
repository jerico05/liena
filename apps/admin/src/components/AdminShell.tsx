import { useEffect, useState, type ReactNode } from "react";
import { ApiError } from "../lib/api";
import { IconClipboard, IconLayout, IconLogout, IconMenu, IconUsers } from "./Icons";

export type ConsoleSection = "dashboard" | "validations" | "providers";

type AdminShellProps = {
  username: string;
  section: ConsoleSection;
  title: string;
  pendingCount: number;
  onLogout: () => Promise<void>;
  onOpenDashboard: () => void;
  onOpenValidations: () => void;
  onOpenProviders: () => void;
  children: ReactNode;
};

const sectionLabels: Record<ConsoleSection, string> = {
  dashboard: "Tableau de bord",
  validations: "Validations",
  providers: "Prestataires",
};

export function AdminShell({
  username,
  section,
  title,
  pendingCount,
  onLogout,
  onOpenDashboard,
  onOpenValidations,
  onOpenProviders,
  children,
}: AdminShellProps) {
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const displayName = username.length > 18 ? `${username.slice(0, 18)}…` : username;

  useEffect(() => {
    setMobileNavOpen(false);
  }, [section, title]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMobileNavOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileNavOpen]);

  async function handleLogout() {
    setError("");
    setIsSubmitting(true);
    try {
      await onLogout();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "La déconnexion a échoué.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function openSection(action: () => void) {
    setMobileNavOpen(false);
    action();
  }

  return (
    <div className={mobileNavOpen ? "console-layout console-layout--nav-open" : "console-layout"}>
      <button
        type="button"
        className="sidebar-backdrop"
        aria-label="Fermer le menu"
        onClick={() => setMobileNavOpen(false)}
      />
      <aside className="console-sidebar" aria-label="Navigation de la console admin">
        <div className="sidebar-brand">
          <img className="brand-logo" src="/assets/liena-logo.png" alt="" />
          <div className="sidebar-brand-copy">
            <span className="sidebar-brand-text">liena</span>
            <span className="console-tag">Console admin</span>
          </div>
        </div>

        <nav id="console-sidebar-nav" className="sidebar-nav" aria-label="Navigation principale">
          <button
            type="button"
            className={section === "dashboard" ? "sidebar-link active" : "sidebar-link"}
            aria-current={section === "dashboard" ? "page" : undefined}
            onClick={() => openSection(onOpenDashboard)}
          >
            <span className="sidebar-icon-wrap" aria-hidden="true">
              <IconLayout className="sidebar-icon" />
            </span>
            <span>Tableau de bord</span>
          </button>
          <button
            type="button"
            className={section === "validations" ? "sidebar-link active" : "sidebar-link"}
            aria-current={section === "validations" ? "page" : undefined}
            onClick={() => openSection(onOpenValidations)}
          >
            <span className="sidebar-icon-wrap" aria-hidden="true">
              <IconClipboard className="sidebar-icon" />
            </span>
            <span>Validations</span>
            {pendingCount > 0 && <span className="sidebar-badge">{pendingCount}</span>}
          </button>
          <button
            type="button"
            className={section === "providers" ? "sidebar-link active" : "sidebar-link"}
            aria-current={section === "providers" ? "page" : undefined}
            onClick={() => openSection(onOpenProviders)}
          >
            <span className="sidebar-icon-wrap" aria-hidden="true">
              <IconUsers className="sidebar-icon" />
            </span>
            <span>Prestataires</span>
          </button>
        </nav>

        <button
          type="button"
          className="sidebar-logout"
          onClick={handleLogout}
          disabled={isSubmitting}
        >
          <span className="sidebar-icon-wrap" aria-hidden="true">
            <IconLogout className="sidebar-icon" />
          </span>
          <span>{isSubmitting ? "Déconnexion…" : "Déconnexion"}</span>
        </button>
      </aside>

      <div className="console-main">
        <header className="console-topbar">
          <div className="topbar-start">
            <button
              type="button"
              className="topbar-menu-button"
              aria-expanded={mobileNavOpen}
              aria-controls="console-sidebar-nav"
              onClick={() => setMobileNavOpen((open) => !open)}
            >
              <IconMenu className="topbar-menu-icon" aria-hidden="true" />
              <span className="sr-only">Menu</span>
            </button>
            <nav className="topbar-breadcrumb" aria-label="Fil d’Ariane">
              <span className="topbar-breadcrumb-root">Liena</span>
              <span className="topbar-breadcrumb-sep" aria-hidden="true">
                /
              </span>
              <span className="topbar-breadcrumb-muted">{sectionLabels[section]}</span>
              {title !== sectionLabels[section] && (
                <>
                  <span className="topbar-breadcrumb-sep" aria-hidden="true">
                    /
                  </span>
                  <span className="topbar-breadcrumb-current">{title}</span>
                </>
              )}
            </nav>
          </div>

          <div className="topbar-user">
            <div className="topbar-user-copy">
              <strong>{displayName}</strong>
              <span>Administrateur</span>
            </div>
            <span className="topbar-avatar" aria-hidden="true">
              {displayName.charAt(0).toUpperCase()}
            </span>
          </div>
        </header>

        <main className="console-content">
          {error && (
            <p className="form-message form-error notice" role="alert">
              {error}
            </p>
          )}
          <div className="page-stack">{children}</div>
        </main>
      </div>
    </div>
  );
}