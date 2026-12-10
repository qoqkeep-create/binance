import { Component, type ErrorInfo, type ReactNode } from "react";

interface ErrorBoundaryProps {
  label?: string;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[ErrorBoundary:${this.props.label ?? "app"}]`, error, info.componentStack);
  }

  private reset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div
        role="alert"
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "10px",
          padding: "24px",
          minHeight: "120px",
          color: "var(--text, #e6edf3)",
          textAlign: "center",
        }}
      >
        <div style={{ fontSize: "14px", fontWeight: 600 }}>
          {this.props.label ? `${this.props.label}暂时出现异常` : "页面暂时出现异常"}
        </div>
        <button
          type="button"
          onClick={this.reset}
          style={{
            padding: "6px 14px",
            borderRadius: "6px",
            border: "1px solid var(--border, #2b3139)",
            background: "var(--panel, #181a20)",
            color: "inherit",
            cursor: "pointer",
            fontSize: "13px",
          }}
        >
          重试恢复
        </button>
      </div>
    );
  }
}
