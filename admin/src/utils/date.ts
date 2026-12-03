export function formatLocalDateTime(value?: string | null): string {
  return value?.replace('T', ' ') ?? ''
}
