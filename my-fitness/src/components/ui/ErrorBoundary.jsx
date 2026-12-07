import { Component } from 'react'
import Button from './Button.jsx'
import Card from './Card.jsx'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (!this.state.hasError) return this.props.children

    return (
      <main className="safe-pt mx-auto w-full max-w-md space-y-4 px-4">
        <Card reveal={false} className="space-y-3">
          <h1 className="text-xl font-semibold text-text">Ops, algo travou nesta tela</h1>
          <p className="text-sm text-muted">
            Seus dados continuam salvos no aparelho. Recarregue para aplicar a versão mais recente do app.
          </p>
          <Button
            onClick={() => {
              this.setState({ hasError: false })
              window.location.reload()
            }}
          >
            Recarregar aplicativo
          </Button>
        </Card>
      </main>
    )
  }
}
