import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
  fallback?: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ErrorBoundary] Uncaught error:', error, info.componentStack)
  }

  handleReload = () => {
    window.location.reload()
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback

      return (
        <div className="min-h-screen bg-brand-bg flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-brand-card border border-red-500/20 rounded-2xl p-8 text-center">
            <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto mb-5">
              <span className="text-2xl">⚠</span>
            </div>
            <h2 className="text-white font-semibold text-lg mb-2">Something went wrong</h2>
            <p className="text-brand-muted text-sm mb-6">
              An unexpected error occurred. Please reload the page.
            </p>
            {this.state.error && (
              <details className="text-start mb-5">
                <summary className="text-xs text-brand-muted/60 cursor-pointer hover:text-brand-muted">
                  Error details
                </summary>
                <pre className="mt-2 text-xs text-red-400/80 bg-brand-sidebar rounded-lg p-3 overflow-auto">
                  {this.state.error.message}
                </pre>
              </details>
            )}
            <button
              onClick={this.handleReload}
              className="px-5 py-2 bg-gradient-to-r from-brand-purple to-brand-cyan text-white text-sm font-semibold rounded-lg hover:opacity-90 transition-opacity"
            >
              Reload page
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
