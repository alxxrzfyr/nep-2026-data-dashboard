import './FeedbackStates.css';

interface LoadingStateProps {
  message?: string;
}

export function LoadingState({ message = 'Loading data...' }: LoadingStateProps) {
  return (
    <div className="feedback-state feedback-loading" role="status" aria-live="polite">
      <div className="loading-spinner" aria-hidden="true" />
      <p className="feedback-message">{message}</p>
    </div>
  );
}
