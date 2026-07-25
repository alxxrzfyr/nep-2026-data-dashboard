import { AlertTriangle } from 'lucide-react';
import type { AnalyticsError } from '../../types/analytics.js';
import './FeedbackStates.css';

interface ErrorStateProps {
  error: AnalyticsError;
  onRetry?: () => void;
}

export function ErrorState({ error, onRetry }: ErrorStateProps) {
  const isIntegrity = error.type === 'integrity';

  return (
    <div
      className={`feedback-state feedback-error ${isIntegrity ? 'feedback-integrity' : ''}`}
      role="alert"
    >
      <AlertTriangle className="feedback-icon" size={24} aria-hidden="true" />
      <p className="feedback-message">{error.message}</p>
      {error.details && (
        <dl className="feedback-details">
          {Object.entries(error.details).map(([key, value]) => (
            <div key={key}>
              <dt>{key}</dt>
              <dd>{String(value)}</dd>
            </div>
          ))}
        </dl>
      )}
      {onRetry && !isIntegrity && (
        <button className="feedback-action" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}
