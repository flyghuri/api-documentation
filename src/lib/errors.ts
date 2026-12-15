import type { Endpoint, Json } from '../data/types'

const PLACEHOLDERS: Record<string, string> = {
  bookingId: 'FGB-0000000001',
  name: 'JOHN DOE',
  status: 'CANCELLED',
  date: '2026-12-18',
}

const fill = (text: string) => text.replace(/\{(\w+)\}/g, (match, key) => PLACEHOLDERS[key] ?? match)

const envelope = (code: number, message: string, errors?: Json): Json => ({
  status: 'error',
  message,
  code,
  ...(errors ? { errors } : {}),
  data: [],
  metaData: { info: { timestamp: '2026-12-15T13:05:49.324712', apiVersion: 'v1', responseTime: '83.12ms' } },
  links: { documentation: 'https://documentation.flyghuri.com' },
})

/** One sample response per status code, built from the endpoint's error table. */
export function errorExamples(endpoint: Endpoint) {
  const samples = new Map<number, Json>()
  for (const { status, message, fields } of endpoint.errors) {
    if (samples.has(status)) continue
    samples.set(status, fields ? envelope(status, 'Validation Error', fields) : envelope(status, fill(message)))
  }
  // Token errors on flight endpoints are returned without the usual envelope.
  if (!endpoint.public) samples.set(401, { detail: 'Access token has expired.' })
  samples.set(429, envelope(429, 'Too many requests. Please try again later.', {
    detail: 'Too many requests. Please try again later.',
    retry_after_seconds: 'Retry after 24 seconds',
  }))

  return [...samples]
    .sort(([a], [b]) => a - b)
    .map(([status, body]) => ({ label: String(status), code: JSON.stringify(body, null, 2) }))
}
