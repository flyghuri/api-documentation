export type Json = string | number | boolean | null | Json[] | { [key: string]: Json }

export interface Field {
  name: string
  type: string
  required?: 'Yes' | 'No' | 'Conditional'
  /** Supports `inline code` and **bold**. */
  description: string
}

export interface Note {
  kind: 'info' | 'warning'
  title: string
  text: string
}

export interface ErrorRow {
  status: number
  message: string
  meaning: string
  /** Value of `errors` in the sample response. Set it on every 422 row. */
  fields?: Json
}

export interface Endpoint {
  /** Key in examples.json. */
  id: string
  title: string
  overview: string[]
  notes?: Note[]
  pathParams?: Field[]
  body?: Field[]
  bodyTables?: { title: string; fields: Field[] }[]
  noBody?: string
  responseFields: { title?: string; fields: Field[] }[]
  /** Additional request/response pairs shown after the main sample. */
  variants?: { title: string; text: string; request: Json; response: Json }[]
  errors: ErrorRow[]
  rateLimit: string
  public?: boolean
}
