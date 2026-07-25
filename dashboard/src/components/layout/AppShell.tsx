import { useState, useCallback, useRef, createContext, useContext } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar.js';
import { MobileHeader } from './MobileHeader.js';
import { getRouteTitle } from './routeTitles.js';
import './AppShell.css';

// Shared so the filter sheet and the nav drawer are never open at once (DESIGN.md 11).
const NavDrawerContext = createContext(false);

export function useNavDrawerOpen(): boolean {
  return useContext(NavDrawerContext);
}

export function AppShell() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    return localStorage.getItem('sidebar-collapsed') === 'true';
  });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerTriggerRef = useRef<HTMLButtonElement>(null);
  const location = useLocation();

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('sidebar-collapsed', String(next));
      return next;
    });
  }, []);

  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
    // Restore focus to trigger after drawer closes
    requestAnimationFrame(() => {
      drawerTriggerRef.current?.focus();
    });
  }, []);

  const routeTitle = getRouteTitle(location.pathname);

  return (
    <div className={`app-shell ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleSidebar}
        drawerOpen={drawerOpen}
        onCloseDrawer={closeDrawer}
      />

      <MobileHeader
        onOpenDrawer={openDrawer}
        triggerRef={drawerTriggerRef}
        routeTitle={routeTitle}
      />

      <main id="main-content" className="app-main">
        <div className="app-workspace">
          <NavDrawerContext.Provider value={drawerOpen}>
            <Outlet />
          </NavDrawerContext.Provider>
        </div>
      </main>
    </div>
  );
}
