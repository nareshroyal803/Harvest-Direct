import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected application error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed && typeof parsed.error === 'string') {
          friendlyMessage = `${parsed.error} (${parsed.operationType} at ${parsed.path})`;
        }
      } catch {
        // Use plain message
      }

      return (
        <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center p-gutter-lg">
          <div className="max-w-lg w-full bg-surface-container-lowest border border-outline-variant rounded-xl p-gutter-xl shadow-sm flex flex-col gap-gutter-md">
            <div className="flex items-center gap-gutter-sm text-error">
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                error
              </span>
              <h1 className="font-headline text-headline-md">Something went wrong</h1>
            </div>
            <p className="font-body text-body-md text-on-surface-variant">{friendlyMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="self-start px-gutter-lg py-2.5 rounded-full bg-primary text-on-primary font-label text-label-md hover:bg-on-primary-container transition-colors cursor-pointer"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
