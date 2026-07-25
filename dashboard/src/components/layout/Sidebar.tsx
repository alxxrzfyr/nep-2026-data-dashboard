import { useRef, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  MapPin,
  Receipt,
  Wallet,
  ShieldCheck,
  Info,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import './Sidebar.css';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  drawerOpen: boolean;
  onCloseDrawer: () => void;
}

const NAV_ITEMS = [
  { path: '/', label: 'Overview', icon: LayoutDashboard },
  { path: '/organizations', label: 'Organizations', icon: Building2 },
  { path: '/regions', label: 'Regions', icon: MapPin },
  { path: '/expenditures', label: 'Expenditures', icon: Receipt },
  { path: '/funding', label: 'Funding Sources', icon: Wallet },
  { path: '/data-quality', label: 'Data Quality', icon: ShieldCheck },
  { path: '/about', label: 'About the Data', icon: Info },
] as const;

export function Sidebar({ collapsed, onToggleCollapse, drawerOpen, onCloseDrawer }: SidebarProps) {
  const sidebarRef = useRef<HTMLElement>(null);
  const location = useLocation();

  // Focus trap and keyboard handling for mobile drawer
  useEffect(() => {
    if (!drawerOpen) return;

    const sidebar = sidebarRef.current;
    if (!sidebar) return;

    const focusableSelector = 'a, button, [tabindex]:not([tabindex="-1"])';
    const focusableElements = sidebar.querySelectorAll<HTMLElement>(focusableSelector);
    const firstFocusable = focusableElements[0];
    const lastFocusable = focusableElements[focusableElements.length - 1];

    firstFocusable?.focus();

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onCloseDrawer();
        return;
      }
      if (e.key === 'Tab') {
        if (e.shiftKey && document.activeElement === firstFocusable) {
          e.preventDefault();
          lastFocusable?.focus();
        } else if (!e.shiftKey && document.activeElement === lastFocusable) {
          e.preventDefault();
          firstFocusable?.focus();
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen, onCloseDrawer]);

  // Close drawer on route change
  useEffect(() => {
    if (drawerOpen) {
      onCloseDrawer();
    }
    // Only react to pathname changes, not to drawerOpen/onCloseDrawer identity
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  const sidebarClasses = ['sidebar', collapsed ? 'collapsed' : '', drawerOpen ? 'drawer-open' : '']
    .filter(Boolean)
    .join(' ');

  // When drawer is open on mobile, use dialog semantics
  const dialogProps = drawerOpen
    ? { role: 'dialog' as const, 'aria-modal': true as const, 'aria-label': 'Navigation menu' }
    : { 'aria-label': 'Main navigation' };

  return (
    <>
      <div
        className={`sidebar-backdrop ${drawerOpen ? 'visible' : ''}`}
        onClick={onCloseDrawer}
        aria-hidden="true"
      />
      <nav ref={sidebarRef} className={sidebarClasses} {...dialogProps}>
        <div className="sidebar-header">
          <div className="sidebar-brand">NEP Budget</div>
          <div className="sidebar-year">FY 2026</div>
        </div>

        <div className="sidebar-nav">
          <ul className="sidebar-nav-list" role="list">
            {NAV_ITEMS.map(({ path, label, icon: Icon }) => (
              <li key={path}>
                <NavLink
                  to={path}
                  end={path === '/'}
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  aria-current={location.pathname === path ? 'page' : undefined}
                  title={collapsed ? label : undefined}
                >
                  <Icon className="nav-link-icon" aria-hidden="true" />
                  <span className="nav-link-label">{label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </div>

        <div className="sidebar-footer">
          <button
            className="sidebar-toggle"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <PanelLeftOpen className="nav-link-icon" aria-hidden="true" />
            ) : (
              <>
                <PanelLeftClose className="nav-link-icon" aria-hidden="true" />
                <span className="nav-link-label">Collapse</span>
              </>
            )}
          </button>
        </div>
      </nav>
    </>
  );
}
