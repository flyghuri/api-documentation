import type { Json } from '../data/types'
import { sampleBaseUrl } from '../config'

interface Request {
  method: string
  path: string
  body: Json
  auth: boolean
}

export type Language = 'json' | 'bash' | 'javascript' | 'python' | 'php'

/** Renders JSON as a Python or PHP literal. */
function literal(value: Json, lang: 'python' | 'php', depth = 0): string {
  const inner = '    '.repeat(depth + 1)
  const outer = '    '.repeat(depth)
  if (value === null) return lang === 'python' ? 'None' : 'null'
  if (typeof value === 'boolean') return lang === 'python' ? (value ? 'True' : 'False') : String(value)
  if (typeof value !== 'object') return JSON.stringify(value)

  const [open, close] = Array.isArray(value) || lang === 'php' ? ['[', ']'] : ['{', '}']
  const separator = lang === 'python' ? ': ' : ' => '
  const entries = Array.isArray(value)
    ? value.map((item) => literal(item, lang, depth + 1))
    : Object.entries(value).map(([k, v]) => `${JSON.stringify(k)}${separator}${literal(v, lang, depth + 1)}`)
  if (!entries.length) return open + close
  return `${open}\n${entries.map((entry) => inner + entry).join(',\n')}\n${outer}${close}`
}

const indent = (text: string, spaces: number) => text.replace(/\n/g, '\n' + ' '.repeat(spaces))

export function buildSnippets({ method, path, body, auth }: Request) {
  const url = sampleBaseUrl + path
  const json = body === null ? '' : JSON.stringify(body, null, 2)

  const curl = [
    `curl -X ${method} "${url}"`,
    auth && '-H "Authorization: Bearer YOUR_ACCESS_TOKEN"',
    json && '-H "Content-Type: application/json"',
    json && `-d '${json}'`,
  ].filter(Boolean).join(' \\\n  ')

  const jsHeaders = [
    auth && "    Authorization: 'Bearer YOUR_ACCESS_TOKEN',",
    json && "    'Content-Type': 'application/json',",
  ].filter(Boolean).join('\n')
  const javascript = `const response = await fetch('${url}', {
  method: '${method}',
  headers: {
${jsHeaders}
  },${json ? `\n  body: JSON.stringify(${indent(json, 2)}),` : ''}
})

const result = await response.json()`

  const python = `import requests

response = requests.${method.toLowerCase()}(
    "${url}",${auth ? '\n    headers={"Authorization": "Bearer YOUR_ACCESS_TOKEN"},' : ''}${json ? `\n    json=${literal(body, 'python', 1)},` : ''}
    timeout=60,
)

result = response.json()`

  const phpHeaders = [
    auth && "        'Authorization: Bearer YOUR_ACCESS_TOKEN',",
    json && "        'Content-Type: application/json',",
  ].filter(Boolean).join('\n')
  const php = `$ch = curl_init('${url}');

curl_setopt_array($ch, [
    CURLOPT_CUSTOMREQUEST => '${method}',
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => [
${phpHeaders}
    ],${json ? `\n    CURLOPT_POSTFIELDS => json_encode(${literal(body, 'php', 1)}),` : ''}
]);

$result = json_decode(curl_exec($ch), true);`

  const tabs: { label: string; language: Language; code: string }[] = [
    { label: 'cURL', language: 'bash', code: curl },
    { label: 'JavaScript', language: 'javascript', code: javascript },
    { label: 'Python', language: 'python', code: python },
    { label: 'PHP', language: 'php', code: php },
  ]
  if (json) tabs.unshift({ label: 'JSON', language: 'json', code: json })
  return tabs
}
