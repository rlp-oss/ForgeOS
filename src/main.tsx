import React, { Component, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { FirebaseProvider } from './context/FirebaseContext.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class RootErrorBoundary extends Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected client mount error',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0A0A0B] text-slate-200 flex items-center justify-center p-6 font-sans">
          <div className="max-w-lg w-full bg-[#111114] border border-teal-500/30 rounded-2xl p-6 space-y-4">
            <div className="text-xs font-mono uppercase tracking-widest text-teal-400">
              ForgeOS · FT-ETHIC-FORGEOS-APPBUILDER-2026
            </div>
            <h1 className="text-xl font-bold text-white">
              Client Recovery Mode
            </h1>
            <p className="text-xs font-mono text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-lg p-3 break-words">
              {this.state.errorMessage}
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-lg bg-teal-500 hover:bg-teal-400 text-black text-xs font-mono font-bold cursor-pointer"
              >
                Reload ForgeOS
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    window.localStorage?.clear();
                    window.sessionStorage?.clear();
                  } catch {
                    // ignore
                  }
                  window.location.reload();
                }}
                className="px-4 py-2 rounded-lg border border-white/15 text-slate-300 hover:text-white text-xs font-mono cursor-pointer"
              >
                Reset Local State
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <RootErrorBoundary>
        <FirebaseProvider>
          <App />
        </FirebaseProvider>
      </RootErrorBoundary>
    </StrictMode>,
  );
}
