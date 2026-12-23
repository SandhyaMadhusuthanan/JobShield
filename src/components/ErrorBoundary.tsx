import React from "react";
import { ShieldAlert, RefreshCw } from "lucide-react";

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  declare state: State;
  declare props: Readonly<{ children: React.ReactNode }>;
  declare setState: (state: Partial<State>) => void;

  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || "Unexpected application error",
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("App ErrorBoundary caught:", error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendlyMsg = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.operationType && parsed?.error) {
          friendlyMsg = `Firestore ${parsed.operationType} failed on "${parsed.path || "resource"}": ${parsed.error}`;
        }
      } catch {}

      return (
        <div className="min-h-screen js-page flex items-center justify-center p-6">
          <div className="max-w-lg w-full rounded-2xl js-card border-2 border-[var(--danger-border)] p-6 space-y-4">
            <div className="flex items-center gap-3 js-text-danger">
              <ShieldAlert className="w-6 h-6 shrink-0" />
              <h2 className="text-lg font-bold js-text-primary">Security or Data Access Notice</h2>
            </div>
            <p className="text-xs sm:text-sm js-text-secondary leading-relaxed break-words">
              {friendlyMsg}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: "" });
                window.location.reload();
              }}
              className="px-4 py-2 rounded-xl js-btn-primary text-xs font-bold inline-flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Reload JobShield</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
