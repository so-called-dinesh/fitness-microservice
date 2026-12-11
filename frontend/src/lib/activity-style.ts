const CHART_TOKENS = ['--chart-1', '--chart-2', '--chart-3', '--chart-4', '--chart-5']

export function activityColor(type: string): string {
  let hash = 0
  for (let index = 0; index < type.length; index += 1) {
    hash = (hash * 31 + type.charCodeAt(index)) >>> 0
  }
  return `var(${CHART_TOKENS[hash % CHART_TOKENS.length]})`
}
