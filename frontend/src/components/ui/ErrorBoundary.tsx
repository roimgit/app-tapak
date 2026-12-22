import React, { Component, ErrorInfo, ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("[Tapak ErrorBoundary] Terjadi error pada aplikasi:", error, errorInfo);
    this.setState({ error, errorInfo });
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
          backgroundColor: "#F3F6FB",
          color: "#111827",
          fontFamily: "Inter, sans-serif"
        }}>
          <div style={{
            maxWidth: "600px",
            width: "100%",
            backgroundColor: "#FFFFFF",
            border: "1px solid #E2E8F0",
            borderRadius: "12px",
            padding: "32px",
            boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "16px" }}>
              <div style={{
                width: "40px",
                height: "40px",
                borderRadius: "8px",
                backgroundColor: "#FEE2E2",
                color: "#DC2626",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: "bold",
                fontSize: "20px"
              }}>
                !
              </div>
              <div>
                <h1 style={{ fontSize: "18px", fontWeight: "bold", margin: 0 }}>Terjadi Kendala Tampilan</h1>
                <p style={{ fontSize: "13px", color: "#687280", margin: "4px 0 0 0" }}>Tapak. Web Application</p>
              </div>
            </div>

            <div style={{
              backgroundColor: "#F8FAFC",
              padding: "16px",
              borderRadius: "8px",
              border: "1px solid #E2E8F0",
              fontSize: "12px",
              color: "#DC2626",
              fontFamily: "monospace",
              whiteSpace: "pre-wrap",
              overflowX: "auto",
              marginBottom: "20px"
            }}>
              {this.state.error?.toString() || "Unknown error"}
            </div>

            <div style={{ display: "flex", gap: "12px" }}>
              <button
                onClick={() => window.location.reload()}
                style={{
                  padding: "10px 20px",
                  backgroundColor: "#3D77EE",
                  color: "#FFFFFF",
                  border: "none",
                  borderRadius: "6px",
                  fontSize: "13px",
                  fontWeight: "bold",
                  cursor: "pointer"
                }}
              >
                Muat Ulang Halaman
              </button>
              <button
                onClick={() => {
                  localStorage.clear();
                  sessionStorage.clear();
                  window.location.href = "/";
                }}
                style={{
                  padding: "10px 20px",
                  backgroundColor: "#FFFFFF",
                  color: "#111827",
                  border: "1px solid #E2E8F0",
                  borderRadius: "6px",
                  fontSize: "13px",
                  fontWeight: "bold",
                  cursor: "pointer"
                }}
              >
                Bersihkan Cache & Reset
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
