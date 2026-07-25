import type { RefObject } from 'react';
import { Menu } from 'lucide-react';
import { DATASET_STATUS_LABEL } from './PageHeader.js';
import './MobileHeader.css';

interface MobileHeaderProps {
  onOpenDrawer: () => void;
  triggerRef: RefObject<HTMLButtonElement | null>;
  routeTitle: string;
}

export function MobileHeader({ onOpenDrawer, triggerRef, routeTitle }: MobileHeaderProps) {
  return (
    <header className="mobile-header">
      <button
        ref={triggerRef}
        className="mobile-header-trigger"
        onClick={onOpenDrawer}
        aria-label="Open navigation menu"
        aria-haspopup="dialog"
      >
        <Menu size={20} aria-hidden="true" />
      </button>
      <span className="mobile-header-title">{routeTitle}</span>
      <span className="status-chip">{DATASET_STATUS_LABEL}</span>
    </header>
  );
}
