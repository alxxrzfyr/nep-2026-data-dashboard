import { useEffect, useRef } from 'react';
import { X, Filter } from 'lucide-react';
import {
  formatPhpExact,
  formatPhpCompact,
  formatPercentage,
} from '../../data/labels/formatCurrency.js';
import './DetailDrawer.css';

interface DetailDrawerProps {
  open: boolean;
  onClose: () => void;
  code: string;
  label: string;
  amountPhp: number;
  sharePct: number;
  rowCount?: number;
  children?: React.ReactNode;
  onApplyFilter?: () => void;
}

export function DetailDrawer({
  open,
  onClose,
  code,
  label,
  amountPhp,
  sharePct,
  rowCount,
  children,
  onApplyFilter,
}: DetailDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const drawer = drawerRef.current;
    if (!drawer) return;

    const focusable = drawer.querySelectorAll<HTMLElement>(
      'button, a, [tabindex]:not([tabindex="-1"])',
    );
    focusable[0]?.focus();

    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === 'Tab' && focusable.length > 0) {
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    }

    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <>
      <div className="detail-drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <aside
        ref={drawerRef}
        className="detail-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={`Details for ${label}`}
      >
        <div className="detail-drawer-header">
          <h3 className="detail-drawer-title">{label}</h3>
          <button className="detail-drawer-close" onClick={onClose} aria-label="Close details">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="detail-drawer-body">
          <dl className="detail-drawer-facts">
            <div className="detail-fact">
              <dt>Code</dt>
              <dd className="detail-fact-code">{code}</dd>
            </div>
            <div className="detail-fact">
              <dt>Total Allocation</dt>
              <dd className="detail-fact-amount">
                <span className="detail-fact-compact">{formatPhpCompact(amountPhp)}</span>
                <span className="detail-fact-exact">{formatPhpExact(amountPhp)}</span>
              </dd>
            </div>
            <div className="detail-fact">
              <dt>Share of Filtered Total</dt>
              <dd>{formatPercentage(sharePct)}</dd>
            </div>
            {rowCount !== undefined && (
              <div className="detail-fact">
                <dt>Allocations</dt>
                <dd>{rowCount.toLocaleString()}</dd>
              </div>
            )}
          </dl>

          {children && <div className="detail-drawer-children">{children}</div>}

          {onApplyFilter && (
            <button className="detail-drawer-filter-btn" onClick={onApplyFilter}>
              <Filter size={14} aria-hidden="true" />
              Apply as global filter
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
