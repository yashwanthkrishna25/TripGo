import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || "Unexpected rendering error",
    };
  }

  componentDidCatch(error) {
    console.error("TripGo ErrorBoundary caught:", error?.message || error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center text-foreground">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/15 text-primary">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-extrabold">
            TripGo Recovered Gracefully
          </h1>
          <p className="mt-2 max-w-md text-xs text-muted-foreground">
            {this.state.message}
          </p>
          <Button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, message: "" });
              window.location.href = "/";
            }}
            className="mt-5 gap-2 rounded-full px-6"
          >
            <RefreshCw className="h-4 w-4" /> Reload TripGo Cleanly
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}
