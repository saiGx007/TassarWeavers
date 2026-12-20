import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-tassar-cream text-tassar-earth flex items-center justify-center px-6">
          <div className="max-w-lg w-full bg-white border border-tassar-raw/50 p-8 text-left space-y-4">
            <h1 className="font-display text-2xl font-semibold text-tassar-earth">
              Something interrupted this view
            </h1>
            <p className="text-sm text-neutral-700 leading-relaxed">
              We hit an unexpected issue while loading data. You can reload the page or return to the storefront.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.location.assign('/')}
                className="px-5 py-2.5 bg-tassar-earth text-tassar-cream text-xs font-semibold uppercase tracking-wider hover:bg-tassar-madderRed transition-colors"
              >
                Return Home
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-5 py-2.5 border border-tassar-raw text-tassar-earth text-xs font-semibold uppercase tracking-wider hover:bg-tassar-cream transition-colors"
              >
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
