import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

interface Props {
  children: ReactNode;
  sectorName?: string;
  fallbackTitle?: string;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
    };
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Arleigh OS Sector Error caught by ErrorBoundary:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      const title = this.props.fallbackTitle || (this.props.sectorName ? `${this.props.sectorName.toUpperCase()} Sector Error` : 'Sector Display Issue');
      return (
        <div className="p-6 max-w-lg mx-auto my-8 bg-white rounded-3xl border border-red-200 shadow-sm text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-700 mx-auto flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-base text-[#2D2424]">
              {title}
            </h3>
            <p className="text-xs text-[#8C8279] mt-1 leading-relaxed">
              {this.state.error?.message || 'A temporary error occurred while rendering this section.'}
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 pt-2">
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                this.props.onReset?.();
              }}
              className="px-4 py-2 bg-[#630D16] text-white rounded-xl text-xs font-semibold hover:bg-[#4D0A11] transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Section</span>
            </button>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-[#FAF9F6] border border-[#E5E1DA] text-[#2D2424] rounded-xl text-xs font-semibold hover:bg-[#E5E1DA]/50 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Reload OS</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
