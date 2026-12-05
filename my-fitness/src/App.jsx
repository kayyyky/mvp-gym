function App() {
  return (
    <div className="min-h-dvh bg-bg text-text">
      <main className="safe-pt mx-auto flex w-full max-w-md flex-col gap-4 px-4 pb-8">
        <header className="flex items-center justify-between border-b border-border pb-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              MVP v1.0
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-text">
              My Fitness
            </h1>
          </div>
          <span className="inline-flex items-center rounded-full bg-primary-soft px-3 py-1 text-xs font-medium text-primary">
            Fase 0
          </span>
        </header>

        <section className="rounded-card border border-border bg-surface p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Base visual pronta
          </p>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Tokens visuais, tema escuro e estrutura mobile-first configurados.
            Pronto para iniciar a fundação das abas e persistência local na Fase
            1.
          </p>
        </section>
      </main>
    </div>
  )
}

export default App
