import nunjucks from "nunjucks"

import { formatValue } from "./formatters"
import type { InferQueryParams, QuerySchema, TypedQuery } from "./types"

// ---------------------------------------------------------------------------
// Nunjucks environment (singleton)
// ---------------------------------------------------------------------------

/**
 * A sandboxed Nunjucks environment with auto-escaping disabled (SPARQL is not
 * HTML) and no file-system access – templates are always provided as strings.
 */
const env = new nunjucks.Environment(null, {
  autoescape: false,
  throwOnUndefined: true,
  trimBlocks: true,
  lstripBlocks: true,
})

// ---------------------------------------------------------------------------
// Template cache
// ---------------------------------------------------------------------------

const templateCache = new Map<string, nunjucks.Template>()

function getTemplate(source: string): nunjucks.Template {
  let tpl = templateCache.get(source)
  if (!tpl) {
    tpl = new nunjucks.Template(source, env, undefined, true)
    templateCache.set(source, tpl)
  }
  return tpl
}

/**
 * Clears the internal compiled-template cache.  Useful in tests or when
 * templates are reloaded at runtime.
 */
export function clearTemplateCache(): void {
  templateCache.clear()
}

// ---------------------------------------------------------------------------
// Core render function
// ---------------------------------------------------------------------------

/**
 * Renders a SPARQL template with typed, validated and serialized parameters.
 *
 * Every value in `data` is validated against its declared type in `schema` and
 * converted to the correct SPARQL lexical form **before** it reaches the
 * Nunjucks template.  This prevents SPARQL injection by design.
 *
 * @typeParam S - The query parameter schema.
 * @param template - A Nunjucks-flavored SPARQL template string.
 * @param schema   - Maps each parameter name to its {@link SparqlType}.
 * @param data     - The actual parameter values (type-checked at compile time
 *                   via {@link InferQueryParams}).
 * @returns The rendered SPARQL query string.
 *
 * @throws {Error} If a required parameter is missing, or if a value fails
 *         validation for its declared type.
 *
 * @example
 * ```ts
 * const query = renderQuery(
 *   "SELECT * WHERE { ?s a {{ type }} }",
 *   { type: SparqlType.IRI } as const,
 *   { type: "http://xmlns.com/foaf/0.1/Person" }
 * )
 * ```
 */
export function renderQuery<S extends QuerySchema>(
  template: string,
  schema: S,
  data: InferQueryParams<S>,
): string {
  const sanitized: Record<string, unknown> = {}

  for (const key in schema) {
    const type = schema[key]
    const value = (data as Record<string, unknown>)[key]

    if (value === undefined || value === null) {
      throw new Error(`Missing required parameter: ${key}`)
    }

    sanitized[key] = formatValue(value, type)
  }

  const tpl = getTemplate(template)
  return tpl.render(sanitized).trim()
}

// ---------------------------------------------------------------------------
// TypedQuery helper
// ---------------------------------------------------------------------------

/**
 * Convenience wrapper that renders a {@link TypedQuery} with the given params.
 *
 * @example
 * ```ts
 * const PersonQuery: TypedQuery<typeof schema> = { template, schema }
 * const sparql = executeQuery(PersonQuery, { type: "http://example.org/Person" })
 * ```
 */
export function executeQuery<S extends QuerySchema>(
  query: TypedQuery<S>,
  params: InferQueryParams<S>,
): string {
  return renderQuery(query.template, query.schema, params)
}
