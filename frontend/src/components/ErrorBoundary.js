import React from 'react';
import { toast } from 'react-toastify';
import useTranslation from '../hooks/useTranslation';

// ErrorBoundary cannot use hooks directly; we wrap messages inside static fallback.
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    // Optionally log to an external service
    console.error('React error boundary caught:', error, info);
    // show a toast if translation function available from props
    if (this.props.showToast) {
      this.props.showToast('An unexpected error occurred.');
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-red-50 p-8">
          <div className="max-w-lg text-center">
            <h1 className="text-3xl font-bold text-red-700 mb-4">Something went wrong.</h1>
            <p className="text-red-600 mb-6">We&apos;re working to fix the issue. Please try again later.</p>
            <button
              className="bg-red-600 text-white px-4 py-2 rounded"
              onClick={() => window.location.reload()}
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// helper to provide translation to boundary via render prop
export function ErrorBoundaryWithToast(props) {
  const { t } = useTranslation();
  const showToast = (msg) => toast.error(msg);
  return <ErrorBoundary {...props} showToast={showToast} t={t} />;
}

export default ErrorBoundary;
