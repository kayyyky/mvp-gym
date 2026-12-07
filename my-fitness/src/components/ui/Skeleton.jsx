import Card from './Card.jsx'

export function Skeleton({ className = '' }) {
  return <div aria-hidden="true" className={`royal-skeleton rounded-control ${className}`} />
}

export function CardSkeleton({ rows = 3, label = 'Carregando conteúdo…' }) {
  return (
    <Card reveal={false} role="status" aria-label={label} className="grid gap-3">
      <Skeleton className="h-4 w-1/3" />
      {Array.from({ length: rows }, (_, idx) => (
        <Skeleton key={idx} className={idx === rows - 1 ? 'h-4 w-2/3' : 'h-10 w-full'} />
      ))}
    </Card>
  )
}
