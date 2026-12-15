import { CodeBlock, JsonBlock } from '../components/CodeBlock'
import { Callout, Heading, Table, Text } from '../components/Text'
import { endpoints } from '../data/endpoints'
import examplesJson from '../data/examples.json'
import type { Field, Json } from '../data/types'
import { errorExamples } from '../lib/errors'
import { buildSnippets } from '../lib/snippets'

interface Example { method: string; path: string; request: Json; response: Json }
const examples = examplesJson as unknown as Record<string, Example>

const inputRows = (fields: Field[]) => fields.map((f) => [`\`${f.name}\``, f.type, f.required ?? 'No', f.description])
const outputRows = (fields: Field[]) => fields.map((f) => [`\`${f.name}\``, f.type, f.description])
const INPUT = ['Parameter', 'Type', 'Required', 'Description']
const OUTPUT = ['Field', 'Type', 'Description']

export function EndpointPage({ id }: { id: string }) {
  const endpoint = endpoints[id]
  const { method, path, request, response } = examples[endpoint.id]
  const snippets = (body: Json) => buildSnippets({ method, path, body, auth: !endpoint.public })

  return (
    <article>
      <h1>{endpoint.title}</h1>
      <div className="endpoint">
        <span className={`method method-${method.toLowerCase()}`}>{method}</span>
        <code><span className="muted">[BaseUrl]</span>{path}</code>
      </div>

      <Heading>Overview</Heading>
      {endpoint.overview.map((text) => <p key={text}><Text>{text}</Text></p>)}
      {endpoint.notes?.map((note) => <Callout key={note.title} kind={note.kind} title={note.title}>{note.text}</Callout>)}

      {endpoint.pathParams && (
        <>
          <Heading>Path Parameters</Heading>
          <Table head={INPUT} rows={inputRows(endpoint.pathParams)} />
        </>
      )}

      {(endpoint.body || endpoint.noBody) && <Heading>Request Parameters</Heading>}
      {endpoint.body && <Table head={INPUT} rows={inputRows(endpoint.body)} />}
      {endpoint.noBody && <p>{endpoint.noBody}</p>}
      {endpoint.bodyTables?.map((table) => (
        <section key={table.title}>
          <Heading level={3}>{table.title}</Heading>
          <Table head={INPUT} rows={inputRows(table.fields)} />
        </section>
      ))}

      <Heading>Example</Heading>
      <CodeBlock title="Request" tabs={snippets(request)} />
      <JsonBlock title="Response" value={response} />

      {endpoint.variants?.map((variant) => (
        <section key={variant.title}>
          <Heading level={3}>{variant.title}</Heading>
          <p><Text>{variant.text}</Text></p>
          <CodeBlock title="Request" tabs={snippets(variant.request)} />
          <JsonBlock title="Response" value={variant.response} />
        </section>
      ))}

      <Heading>Response Fields</Heading>
      <p>These fields are inside <code>data</code>. See <Text>{'[Response Format](/get-started/introduction#response-format)'}</Text> for the fields around it.</p>
      {endpoint.responseFields.map((table, i) => (
        <section key={i}>
          {table.title && <Heading level={3}>{table.title}</Heading>}
          <Table head={OUTPUT} rows={outputRows(table.fields)} />
        </section>
      ))}

      <Heading>Errors</Heading>
      <Table head={['Status', 'Message', 'What it means']} rows={endpoint.errors.map((e) => [String(e.status), e.message, e.meaning])} />
      {endpoint.errors.some((e) => e.status === 422) && (
        <p>For status 422, <code>message</code> is always <code>Validation Error</code> and the text above appears in <code>errors</code>, under the field it applies to.</p>
      )}
      <CodeBlock title="Error Response" tabs={errorExamples(endpoint)} />
      <p><strong>Rate limit:</strong> {endpoint.rateLimit}. See <Text>{'[Error Handling](/reference/errors)'}</Text> for errors common to all endpoints.</p>
    </article>
  )
}
