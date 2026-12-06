import React from 'react';
import { OFFICIAL_LOGO_URL } from '../data/verifiedBurgerizzData';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0B0B0C] text-white flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#141416] border border-white/10 p-8 text-center">
            <img
              src={OFFICIAL_LOGO_URL}
              alt="BURGERIZZ"
              className="w-16 h-16 rounded-full object-cover mx-auto mb-5 border border-white/15"
            />
            <h1 className="font-display text-3xl tracking-wide mb-3">
              SOMETHING WENT WRONG
            </h1>
            <p className="text-sm text-[#A1A1AA] mb-6 break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-3 bg-[#B51E24] hover:bg-[#99181D] text-white text-xs font-semibold uppercase tracking-widest transition-colors"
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
