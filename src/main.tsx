import { Component, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
}

class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Cloister of Steel runtime error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-screen h-screen bg-[#1C1814] text-[#F5EFE6] flex items-center justify-center p-6 text-center">
          <div className="max-w-md border border-[#D4A24C]/35 rounded-xl bg-[#231D17] p-6 shadow-2xl">
            <h1 className="font-[var(--font-display)] text-2xl font-semibold text-[#F5EFE6]">
              Cloister of Steel
            </h1>
            <p className="mt-2 text-sm text-[#C8BCAA]">
              The courtyard encountered an unexpected rendering error. Reload to restore the lists.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 px-5 py-2.5 rounded-lg bg-[#D4A24C] hover:bg-[#E2B25F] text-[#1C1814] font-semibold text-sm cursor-pointer"
            >
              Reload Courtyard
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);
