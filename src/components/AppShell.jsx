import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  BookOpen,
  CircleHelp,
  Home,
  Layers,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { ShellContext } from "../context/shellContext";
import SettingsDrawer from "./SettingsDrawer";
import styles from "./AppShell.module.css";

const NAV_ITEMS = [
  { to: "/", label: "Accueil", icon: Home, end: true },
  { to: "/revision", label: "Réviser", icon: Layers, end: false },
  { to: "/practice", label: "Pratiquer", icon: Sparkles, end: false },
  { to: "/vocabulary", label: "Lexique", icon: BookOpen, end: false },
];

export default function AppShell({ user, children }) {
  const [hideNav, setHideNav] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsTriggerRef = useRef(null);
  const location = useLocation();

  useEffect(() => {
    setHideNav(false);
  }, [location.pathname]);

  const openSettings = useCallback(() => {
    setSettingsOpen(true);
  }, []);

  const closeSettings = useCallback(() => {
    setSettingsOpen(false);
  }, []);

  const shellValue = useMemo(
    () => ({ hideNav, setHideNav, openSettings }),
    [hideNav, openSettings]
  );

  return (
    <ShellContext.Provider value={shellValue}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <div className={styles.headerInner}>
            <Link to="/" className={styles.brand} aria-label="Vocab — Accueil">
              <img
                src="/voc-192.png"
                alt=""
                width={28}
                height={28}
                className={styles.brandIcon}
              />
              <span className={styles.brandName}>Vocab</span>
            </Link>

            <nav className={styles.desktopNav} aria-label="Navigation principale">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `${styles.desktopNavLink} ${
                        isActive ? styles.desktopNavLinkActive : ""
                      }`
                    }
                  >
                    <Icon size={17} aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            <div className={styles.headerActions}>
              <NavLink
                to="/guide"
                className={({ isActive }) =>
                  `${styles.helpLink} ${isActive ? styles.helpLinkActive : ""}`
                }
                aria-label="Mode d'emploi"
              >
                <CircleHelp size={19} aria-hidden="true" />
                <span className={styles.settingsLabel}>Mode d&apos;emploi</span>
              </NavLink>

              <button
                ref={settingsTriggerRef}
                type="button"
                className={styles.settingsButton}
                onClick={openSettings}
                aria-label="Ouvrir les paramètres"
                aria-haspopup="dialog"
                aria-expanded={settingsOpen}
              >
                <SlidersHorizontal size={19} aria-hidden="true" />
                <span className={styles.settingsLabel}>Paramètres</span>
              </button>
            </div>
          </div>
        </header>

        <main className={`${styles.main} ${hideNav ? styles.mainImmersive : ""}`}>
          <div className={styles.content}>{children ?? <Outlet />}</div>
        </main>

        <nav
          className={`${styles.bottomNav} ${hideNav ? styles.bottomNavHidden : ""}`}
          aria-label="Navigation mobile"
          aria-hidden={hideNav}
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                tabIndex={hideNav ? -1 : undefined}
                className={({ isActive }) =>
                  `${styles.bottomNavItem} ${
                    isActive ? styles.bottomNavItemActive : ""
                  }`
                }
              >
                <span className={styles.bottomIconWrap}>
                  <Icon size={20} strokeWidth={2} aria-hidden="true" />
                </span>
                <span className={styles.bottomLabel}>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <SettingsDrawer
          open={settingsOpen}
          onClose={closeSettings}
          user={user}
          returnFocusRef={settingsTriggerRef}
        />
      </div>
    </ShellContext.Provider>
  );
}
