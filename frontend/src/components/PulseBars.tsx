import { cn } from '@/lib/utils'

export interface PulsePoint {
  label: string
  value: number
  detail?: string
}

interface PulseBarsProps {
  points: PulsePoint[]
  unit?: string
  className?: string
}

export function PulseBars({ points, unit = '', className }: PulseBarsProps) {
  const max = Math.max(1, ...points.map((point) => point.value))
  const lastIndex = points.length - 1

  return (
    <div
      className={cn('flex h-40 items-end gap-2', className)}
      role="img"
      aria-label={points.map((point) => `${point.label}: ${point.value} ${unit}`).join(', ')}
    >
      {points.map((point, index) => {
        const height = point.value > 0 ? Math.max(6, (point.value / max) * 100) : 2
        const isToday = index === lastIndex
        return (
          <div key={`${point.label}-${index}`} className="group flex h-full flex-1 flex-col justify-end gap-1.5">
            <div className="relative flex w-full flex-1 items-end">
              <div
                title={`${point.label}: ${point.value} ${unit}`}
                className={cn(
                  'w-full rounded-t-[4px] bg-gradient-to-t transition-all duration-500',
                  isToday
                    ? 'from-primary/25 to-primary'
                    : 'from-primary/5 to-primary/55 group-hover:to-primary/80',
                )}
                style={{ height: `${height}%` }}
              >
                <span className="sr-only">
                  {point.label}: {point.value} {unit}
                  {point.detail ? `, ${point.detail}` : ''}
                </span>
              </div>
            </div>
            <span
              className={cn(
                'text-center text-[10px] font-medium tracking-wide uppercase',
                isToday ? 'text-primary' : 'text-muted-foreground',
              )}
            >
              {point.label}
            </span>
          </div>
        )
      })}
    </div>
  )
}
