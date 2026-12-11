export function RawResponse({ rawResponse }: { rawResponse?: string | null }) {
  if (!rawResponse) return null
  return (
    <details className="rounded-md border bg-muted/30 p-3">
      <summary className="cursor-pointer text-xs font-medium tracking-wide text-muted-foreground uppercase">
        Raw AI response
      </summary>
      <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap break-words font-mono text-xs">
        {rawResponse}
      </pre>
    </details>
  )
}
