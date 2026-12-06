import { cn } from '@/lib/utils'

export function PulseMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-lg bg-primary text-primary-foreground shadow-[0_0_0_1px_var(--border),0_12px_30px_-14px_var(--primary)]',
        className,
      )}
    >
      <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
        <path
          d="M2.5 12h3.2l1.6-4.2 2.8 8.4 2-5.6 1.3 1.4h4.1"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  )
}

export function Logo({
  compact = false,
  className,
}: {
  compact?: boolean
  className?: string
}) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <PulseMark />
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="text-[15px] font-extrabold tracking-[-0.02em]">
            PULSE<span className="text-primary">GRID</span>
          </span>
          <span className="mt-1 text-[9px] font-semibold tracking-[0.3em] text-muted-foreground uppercase">
            Performance OS
          </span>
        </span>
      )}
    </span>
  )
}
