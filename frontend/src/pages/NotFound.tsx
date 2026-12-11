import { Link } from 'react-router-dom'
import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui/button'

export function NotFoundPage() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center gap-6 overflow-hidden px-6 text-center">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 font-mono text-[18rem] leading-none font-bold tracking-tighter text-foreground/[0.03] select-none"
      >
        404
      </span>

      <Logo />

      <div className="relative space-y-2">
        <p className="eyebrow">Signal lost</p>
        <h1 className="text-3xl font-semibold tracking-[-0.02em] text-balance">
          This page slipped off the grid.
        </h1>
        <p className="mx-auto max-w-md text-sm text-muted-foreground text-pretty">
          The route you requested is not part of the current training block. Head back to the
          dashboard or open your log.
        </p>
      </div>

      <div className="relative flex flex-wrap items-center justify-center gap-2">
        <Button render={<Link to="/" />}>Back to dashboard</Button>
        <Button variant="outline" render={<Link to="/activities" />}>
          Open training log
        </Button>
      </div>

      <p className="relative font-mono text-[10px] tracking-[0.24em] text-muted-foreground uppercase">
        PulseGrid / error 404
      </p>
    </div>
  )
}
