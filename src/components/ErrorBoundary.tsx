import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Uncaught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-off-white flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-charcoal/15 p-8 text-center space-y-5">
            <div className="w-12 h-12 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto">
              <AlertTriangle size={22} />
            </div>
            <h1 className="font-serif text-2xl text-charcoal">Une erreur est survenue</h1>
            <p className="text-xs text-charcoal/60 break-words leading-relaxed">
              {this.state.message || 'Erreur inattendue lors du chargement de la boutique.'}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="bg-charcoal text-white px-6 py-3 text-xs font-bold uppercase tracking-widest hover:bg-gold transition-colors inline-flex items-center gap-2"
            >
              <RotateCcw size={14} />
              Recharger l’application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
