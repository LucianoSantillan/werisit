// components/ErrorBoundary.tsx
import React, { Component, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error caught by ErrorBoundary:', error, errorInfo);
  }

  // Custom method to manually set an error
  setError(error: Error) {
    this.setState({ hasError: true, error });
  }

  render() {
    const { hasError, error } = this.state;

    if (hasError) {
      return this.props.fallback || (
        <div style={{ padding: 20, color: 'red' }}>
          <h2>Something went wrong with this section.</h2>
          {error && <p>{error.message}</p>}
        </div>
      );
    }

    return this.props.children;
  }
}
