import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { LanguageProvider } from "./i18n.jsx";
import "./index.css";

class RootErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMsg: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMsg: error?.message || "Unexpected UI error occurred",
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: "100vh",
            background: "#ffffff",
            color: "#0f172a",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px",
            fontFamily: "Inter, system-ui, sans-serif",
          }}
        >
          <div
            style={{
              maxWidth: "520px",
              width: "100%",
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: "20px",
              padding: "24px",
            }}
          >
            <h2 style={{ margin: "0 0 8px", color: "#059669" }}> StockGo UI Recovery
            </h2>
            <p style={{ margin: "0 0 16px", fontSize: "13px", color: "#475569" }}> {this.state.errorMsg}
            </p>
            <button
              type="button" onClick={() => {
                this.setState({ hasError: false, errorMsg: "" });
                window.location.href = "/";
              }}
              style={{
                background: "#10b981",
                color: "#022c22",
                border: "none",
                borderRadius: "10px",
                padding: "10px 18px",
                fontWeight: 800,
                cursor: "pointer",
              }}
            > Reload StockGo Marketplace
            </button>
          </div>
        </div> );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <RootErrorBoundary>
      <BrowserRouter>
        <LanguageProvider>
          <App />
        </LanguageProvider>
      </BrowserRouter>
    </RootErrorBoundary>
  </React.StrictMode>
);
