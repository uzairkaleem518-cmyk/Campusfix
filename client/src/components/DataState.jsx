// Shows "Loading" while data is being fetched, or the error message with a retry button.
// Renders nothing once the data has arrived.
import Button from './Button.jsx';

export default function DataState({ loading, error, onRetry }) {
  if (loading) {
    return (
      <div className="loading" role="status">
        Loading
      </div>
    );
  }
  if (error) {
    return (
      <div className="alert alert--row" role="alert">
        <span>{error.message}</span>
        {onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry}>
            Try again
          </Button>
        )}
      </div>
    );
  }
  return null;
}
