import i18n from 'i18next'
import React, { Component, ErrorInfo, ReactNode } from 'react'

import { isDev, isProd } from '@/config/env'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  error?: Error
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  public componentDidCatch(error: Error, _errorInfo: ErrorInfo) {
    if (isDev) {
      const OverlayCtor = customElements.get('vite-error-overlay') as
        | (new (err: Error) => HTMLElement)
        | undefined
      if (OverlayCtor) {
        const overlay = new OverlayCtor(error)
        document.body.appendChild(overlay)
      }
    }
  }

  public render() {
    if (this.state.hasError && isDev) {
      return this.props.children
    }

    if (this.state.hasError && isProd) {
      return (
        <div
          style={{
            padding: '20px',
            textAlign: 'center',
            backgroundColor: '#fee',
            border: '1px solid #fcc',
            borderRadius: '4px',
            margin: '20px',
          }}
        >
          <h2>{i18n.t('errors.boundary.title')}</h2>
          <details
            style={{
              whiteSpace: 'pre-wrap',
              textAlign: 'left',
              marginTop: '10px',
            }}
          >
            <summary>{i18n.t('errors.boundary.detailsSummary')}</summary>
            {this.state.error?.toString()}
          </details>
        </div>
      )
    }

    return this.props.children
  }
}
