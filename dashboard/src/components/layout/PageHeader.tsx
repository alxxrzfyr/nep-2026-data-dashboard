import type { ReactNode } from 'react';
import './PageHeader.css';

// Shared with MobileHeader so the same claim is never phrased two ways.
export const DATASET_STATUS_LABEL = 'Dataset validated';

interface PageHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
  /** Dataset status beside the heading. Pass `null` on pages that present no dataset. */
  status?: string | null;
}

export function PageHeader({
  title,
  description,
  action,
  status = DATASET_STATUS_LABEL,
}: PageHeaderProps) {
  return (
    <header className="page-header">
      <div className="page-header-text">
        <h1 className="page-header-title">{title}</h1>
        {description && <p className="page-header-description">{description}</p>}
      </div>
      {(status || action) && (
        <div className="page-header-meta">
          {status && <span className="status-chip page-header-status">{status}</span>}
          {action}
        </div>
      )}
    </header>
  );
}
