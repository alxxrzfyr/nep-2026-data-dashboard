import type { ReactNode } from 'react';
import { Info, AlertTriangle } from 'lucide-react';
import './Callout.css';

type CalloutTone = 'info' | 'warning';

interface CalloutProps {
  tone?: CalloutTone;
  /** Short lead-in rendered in full weight before the body text. */
  title?: string;
  children: ReactNode;
}

/** Inline note for coverage caveats, unattributed amounts, and denominator warnings. */
export function Callout({ tone = 'info', title, children }: CalloutProps) {
  const Icon = tone === 'warning' ? AlertTriangle : Info;

  return (
    <div className={`callout callout-${tone}`}>
      <Icon className="callout-icon" size={16} aria-hidden="true" />
      <p className="callout-body">
        {title && <strong className="callout-title">{title}</strong>}
        {children}
      </p>
    </div>
  );
}
