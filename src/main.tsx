import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import '@aufe/card-animation-react/styles';
import './index.css';

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#090314] text-white flex flex-col items-center justify-center gap-4 p-6 text-center">
          <h1 className="text-xl font-bold tracking-wider uppercase text-amber-300">
            Channel Interrupted
          </h1>
          <p className="text-sm text-white/75 max-w-sm">
            The Star Stream connection was refreshed. Reload to restore your session.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 text-slate-950 font-bold text-sm uppercase tracking-wider cursor-pointer"
          >
            Reload App
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
