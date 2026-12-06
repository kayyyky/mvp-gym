import { FileDown, Trophy } from 'lucide-react'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import { formatNumber } from '../../utils/validation.js'

const baseUrl = import.meta.env.BASE_URL

export default function WorkoutSummaryCard({ title, summary, onExportPdf, exportingPdf = false }) {
  const metrics = [
    ['Exercícios realizados', summary.exerciseCount],
    ['Séries concluídas', summary.sets],
    ['Repetições', summary.reps],
    ['Carga média registrada', summary.averageLoadKg == null ? '—' : `${formatNumber(summary.averageLoadKg)} kg`],
    ['Volume de carga', `${formatNumber(summary.volumeKg)} kg`],
    ['Duração', `${formatNumber(Math.round(summary.minutes))} min`],
  ]
  return (
    <Card className="space-y-4">
      <div className="flex items-center gap-2.5">
        {summary.sets > 0 && (
          <span className="relative grid size-9 shrink-0 place-items-center" aria-hidden="true">
            <img
              src={`${baseUrl}assets/effects/achievement-glow.png`}
              alt=""
              width="48"
              height="48"
              decoding="async"
              className="royal-achievement-glow pointer-events-none absolute inset-0 m-auto size-12 max-w-none object-contain opacity-80"
            />
            <Trophy size={20} strokeWidth={1.85} className="relative text-primary" />
          </span>
        )}
        <h2 className="font-semibold">{title}</h2>
      </div>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-4">
        {metrics.map(([label, value]) => <div key={label}><dt className="text-xs text-muted">{label}</dt><dd className="font-semibold tabular-nums">{value}</dd></div>)}
      </dl>
      <div className="space-y-2 border-t border-border pt-3">
        <h3 className="font-semibold">Músculos treinados</h3>
        <p className="text-sm text-muted">{summary.primary.length ? summary.primary.join(', ') : 'Nenhum grupo identificado nas séries concluídas.'}</p>
        {summary.secondary.length > 0 && <p className="text-sm text-muted">Auxiliares: {summary.secondary.join(', ')}</p>}
      </div>
      {onExportPdf && (
        <div className="border-t border-border pt-3">
          <Button
            tone="secondary"
            className="w-full rounded-full"
            disabled={exportingPdf}
            aria-busy={exportingPdf || undefined}
            onClick={onExportPdf}
          >
            <FileDown className="h-4 w-4" aria-hidden="true" />
            {exportingPdf ? 'Gerando PDF...' : 'Exportar PDF'}
          </Button>
        </div>
      )}
    </Card>
  )
}
