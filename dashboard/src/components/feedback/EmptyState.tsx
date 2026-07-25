import { SearchX } from 'lucide-react';
import './FeedbackStates.css';

interface EmptyStateProps {
  message?: string;
  onReset?: () => void;
}

export function EmptyState({
  message = 'No data matches the current filters.',
  onReset,
}: EmptyStateProps) {
  return (
    <div className="feedback-state feedback-empty">
      <SearchX className="feedback-icon" size={24} aria-hidden="true" />
      <p className="feedback-message">{message}</p>
      {onReset && (
        <button className="feedback-action" onClick={onReset}>
          Reset filters
        </button>
      )}
    </div>
  );
}
