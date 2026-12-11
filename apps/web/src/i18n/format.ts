/** Tiny interpolation helper: fmt('Hello {name}', { name: 'Ali' }). Safe for both server and client. */
export function fmt(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? `{${k}}`));
}
