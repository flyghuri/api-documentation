// Turns a Postman collection export into src/data/examples.json.
//
//   npm run import -- "/path/to/API HUB.postman_collection.json"
//
// Exports carry live credentials and passenger details, so every sample is
// sanitized here, and the script refuses to write if a known secret survives.
import { readFileSync, writeFileSync } from 'node:fs'

const source = process.argv[2]
if (!source) {
  console.error('Usage: npm run import -- <collection.json>')
  process.exit(1)
}

const collection = JSON.parse(readFileSync(source, 'utf8'))
const output = new URL('../src/data/examples.json', import.meta.url)

const SECRET_KEYS = new Set(['password', 'api_key', 'accessToken', 'passportNumber', 'ticketNumber', 'pnr', 'motherPnr'])
const secrets = new Set()

/** Returns a stable placeholder for each distinct real value. */
function sequence(format) {
  const seen = new Map()
  return (value) => {
    if (!seen.has(value)) seen.set(value, format(seen.size + 1))
    return seen.get(value)
  }
}

const pad = (n, width) => String(n).padStart(width, '0')
const bookingId = sequence((n) => `FGB-${pad(n, 10)}`)
const pnr = sequence((n) => `ABC${pad(n, 3)}`)

const replacers = {
  password: () => 'your-password',
  api_key: () => 'fgk_your_api_key',
  accessToken: () => 'fgt_your_access_token',
  email: (value, path) => (path.includes('contact') ? 'john.doe@example.com' : 'you@example.com'),
  passportNumber: sequence((n) => `A${pad(n, 8)}`),
  ticketNumber: sequence((n) => `999${pad(n, 10)}`),
  pnr,
  motherPnr: pnr,
  bookingId,
  motherBookingId: bookingId,
  documentation: () => 'https://documentation.flyghuri.com',
  requestId: (value) => `${value.split('-')[0]}-0000000001`,
}

const SAMPLE_PASSENGERS = new Set(['MR JOHN DOE', 'MR ALEX MORGAN', 'MR OLIVER SMITH', 'MR LIAM ANDERSON'])

function sanitize(value, path = []) {
  const key = path.at(-1)
  if (Array.isArray(value)) {
    if (key === 'passengers') return value.map((name) => (SAMPLE_PASSENGERS.has(name) ? name : 'MR JOHN DOE'))
    return value.map((item) => sanitize(item, path))
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, sanitize(v, [...path, k])]))
  }
  if (typeof value === 'string' && replacers[key]) {
    if (SECRET_KEYS.has(key) || key === 'email') secrets.add(value)
    return replacers[key](value, path)
  }
  return value
}

const parse = (text) => {
  try {
    return text?.trim() ? JSON.parse(text) : null
  } catch {
    return null
  }
}

const flatten = (items) => items.flatMap((item) => (item.item ? flatten(item.item) : [item]))
const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-')

const examples = {}
for (const { name, request, response } of flatten(collection.item)) {
  for (const header of request.header ?? []) {
    if (/key|auth|token/i.test(header.key) && !header.value.includes('{{')) secrets.add(header.value)
  }
  const sample = response?.find((r) => parse(r.body))
  // Prefer the request saved with the response, so that the pair always matches.
  const body = parse(sample?.originalRequest?.body?.raw) ?? parse(request.body?.raw)

  examples[slug(name)] = {
    method: request.method,
    path: request.url.raw
      .replace('{{BASE_URL}}', '')
      .replace('{{searchId}}', '{offerId}')
      .replace('{{sequenceCode}}', '{offerItemId}')
      .replace(/\{\{(\w+)\}\}/g, '{$1}'),
    request: sanitize(body),
    response: sanitize(parse(sample?.body)),
  }
}

// Register secrets that appear only in the live requests, not in the saved samples.
for (const { request } of flatten(collection.item)) sanitize(parse(request.body?.raw))

// The collection may be saved without a Search response. Search returns the
// same offer object as Price plus `brandedFares`, so build the sample from it.
if (examples.search && !examples.search.response && examples.price?.response) {
  const price = examples.price.response
  examples.search.response = {
    ...price,
    message: 'Flight search completed successfully.',
    data: { count: 1, flights: [{ ...price.data, brandedFares: [] }] },
  }
  console.warn('! Search has no saved response: built one from the Price sample.')
}

const json = JSON.stringify(examples, null, 2) + '\n'
const leaked = [...secrets].filter((secret) => secret && json.includes(secret))
if (leaked.length || /fg[kt]_(?!your_)/.test(json)) {
  console.error(`Refusing to write: ${leaked.length || 'some'} sensitive value(s) survived sanitizing.`)
  process.exit(1)
}

writeFileSync(output, json)
console.log(`Imported ${Object.keys(examples).length} endpoints: ${Object.keys(examples).join(', ')}`)
