import { Component } from 'react'

export default class RootErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error) {
    // Keep error visible in browser console for debugging.
    // eslint-disable-next-line no-console
    console.error('Root render error:', error)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'grid',
            placeItems: 'center',
            background: 'var(--color-bg)',
            padding: 20,
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 720,
              background: '#F0EBE0',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              padding: 20,
            }}
          >
            <h1
              style={{
                marginBottom: 10,
                fontFamily: 'var(--font-serif)',
                color: 'var(--color-dark)',
              }}
            >
              Ocurrio un error en el frontend
            </h1>
            <p style={{ color: 'var(--color-mid)', marginBottom: 12 }}>
              Recarga la pagina. Si persiste, comparte este mensaje para arreglarlo rapido.
            </p>
            <pre
              style={{
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                color: 'var(--color-danger)',
                margin: 0,
              }}
            >
              {String(this.state.error?.message ?? this.state.error ?? 'Unknown error')}
            </pre>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

