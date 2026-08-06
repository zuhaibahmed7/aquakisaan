import React from 'react';
import { I18nContext } from '../i18n/index.jsx';

// Global error boundary: if any component throws while rendering, show a
// friendly bilingual fallback instead of a white-screen crash. This keeps the
// live demo alive even if an unexpected error slips through.
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary]', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <I18nContext.Consumer>
          {({ t }) => (
            <div className="mx-auto max-w-md px-4 py-16 text-center">
              <p className="mb-4 text-sm font-semibold">{t('error_boundary_title')}</p>
              <button
                type="button"
                className="btn-primary w-full"
                onClick={() => this.setState({ hasError: false })}
              >
                {t('error_boundary_reload')}
              </button>
            </div>
          )}
        </I18nContext.Consumer>
      );
    }
    return this.props.children;
  }
}
