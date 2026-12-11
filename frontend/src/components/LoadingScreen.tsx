import { PulseMark } from '@/components/Logo'

export function LoadingScreen({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5">
      <div className="relative">
        <span className="absolute -inset-5 -z-10 rounded-2xl bg-primary/15 blur-2xl" />
        <PulseMark className="size-12 animate-pulse" />
      </div>
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span className="size-1.5 animate-pulse rounded-full bg-primary" />
        {label}
      </div>
      <span className="font-mono text-[10px] tracking-[0.28em] text-muted-foreground uppercase">
        Sync in progress
      </span>
    </div>
  )
}
