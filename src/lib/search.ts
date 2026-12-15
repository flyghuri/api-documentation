import { endpoints } from '../data/endpoints'
import examples from '../data/examples.json'
import { pages } from '../nav'

export interface SearchEntry {
  title: string
  page: string
  path: string
  text: string
}

export const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
export const plain = (text: string) => text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[`*]/g, '')

const entries: SearchEntry[] = [
  { title: 'Base URLs', page: 'Introduction', path: '/get-started/introduction#base-urls', text: 'production sandbox environment' },
  { title: 'Common Headers', page: 'Introduction', path: '/get-started/introduction#common-headers', text: 'authorization bearer content-type' },
  { title: 'Response Format', page: 'Introduction', path: '/get-started/introduction#response-format', text: 'status message code data metaData envelope' },
  { title: 'HTTP Status Codes', page: 'Error Handling', path: '/reference/errors#http-status-codes', text: '400 401 404 422 429 500' },
  { title: 'Rate Limits', page: 'Error Handling', path: '/reference/errors#rate-limits', text: '429 too many requests throttle retry' },
  { title: 'Passenger Types', page: 'Codes & Statuses', path: '/reference/codes#passenger-types', text: 'ADT CHD KID INF adult child infant age' },
  { title: 'Booking Statuses', page: 'Codes & Statuses', path: '/reference/codes#booking-statuses', text: 'ON_HOLD TICKETED CANCELLED VOIDED REFUNDED' },
  { title: 'Payment Statuses', page: 'Codes & Statuses', path: '/reference/codes#payment-statuses', text: 'PAID UNPAID REFUNDED' },
]

for (const { title, path, endpoint: key, group } of pages) {
  const endpoint = key ? endpoints[key] : undefined
  entries.push({
    title,
    page: group,
    path,
    text: endpoint ? `${examples[endpoint.id as keyof typeof examples].path} ${plain(endpoint.overview.join(' '))}` : '',
  })
  if (!endpoint) continue
  const add = (fields: { name: string; description: string }[], hash: string) =>
    fields.forEach((f) => entries.push({ title: f.name, page: title, path: `${path}#${hash}`, text: plain(f.description) }))
  add(endpoint.pathParams ?? [], 'path-parameters')
  add(endpoint.body ?? [], 'request-parameters')
  endpoint.bodyTables?.forEach((table) => add(table.fields, slugify(table.title)))
  endpoint.responseFields.forEach((table) => add(table.fields, 'response-fields'))
  endpoint.errors.forEach((e) => entries.push({ title: e.message, page: title, path: `${path}#errors`, text: plain(e.meaning) }))
}

export function search(query: string): SearchEntry[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!terms.length) return pages.map((p) => ({ title: p.title, page: p.group, path: p.path, text: '' }))

  return entries
    .map((entry) => {
      const title = entry.title.toLowerCase()
      const all = `${title} ${entry.page} ${entry.text}`.toLowerCase()
      if (!terms.every((term) => all.includes(term))) return { entry, score: 0 }
      const score = terms.reduce((n, term) => n + (title.startsWith(term) ? 4 : title.includes(term) ? 3 : 1), 0)
      return { entry, score: score + (entry.path.includes('#') ? 0 : 1) }
    })
    .filter((result) => result.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 12)
    .map((result) => result.entry)
}
