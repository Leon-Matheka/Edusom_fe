import { Component } from "react";

// Shows the real error instead of a blank white page when a screen crashes.
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("Page crashed:", error, info?.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" className="mx-auto max-w-xl rounded-2xl border border-red-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-red-700">Something went wrong on this page</h2>
        <p className="mt-1 text-sm text-subtle">The rest of the dashboard still works. Send this message to the developer:</p>
        <pre className="mt-3 overflow-x-auto rounded-lg bg-panel p-3 text-xs">{String(this.state.error?.message || this.state.error)}</pre>
        <button onClick={() => this.setState({ error: null })} className="mt-4 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700">
          Try again
        </button>
      </div>
    );
  }
}
