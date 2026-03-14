import { renderQuery } from "./engine"
import { loadQuery } from "./loader"
import type { LoadQueryOptions } from "./loader"
import type { InferQueryParams, QuerySchema } from "./types"

/**
 * A self-contained, typed SPARQL query object.
 *
 * Call `.render(params)` to produce the final SPARQL string with validated,
 * injection-safe parameters.
 *
 * @example
 * ```ts
 * const PersonQuery = createQuery(template, {
 *   type: SparqlType.IRI,
 *   graphs: SparqlType.IRI_ARRAY,
 * } as const)
 *
 * const sparql = PersonQuery.render({
 *   type: "http://example.org/Person",
 *   graphs: ["http://example.org/graph1"],
 * })
 * ```
 */
export class SparqlQuery<S extends QuerySchema> {
  constructor(
    /** The Nunjucks SPARQL template string. */
    public readonly template: string,
    /** The parameter schema describing the expected variables. */
    public readonly schema: S,
  ) {}

  /**
   * Renders this query with the given typed parameters.
   *
   * @param params - Parameter values (type-checked via the schema).
   * @returns The rendered SPARQL query string.
   * @throws {Error} On missing or invalid parameters.
   */
  render(params: InferQueryParams<S>): string {
    return renderQuery(this.template, this.schema, params)
  }
}

// ---------------------------------------------------------------------------
// Factory functions
// ---------------------------------------------------------------------------

/**
 * Creates a {@link SparqlQuery} from an inline template string.
 *
 * @param template - A Nunjucks-flavored SPARQL template.
 * @param schema   - Maps each parameter name to its {@link SparqlType}.
 *
 * @example
 * ```ts
 * const PersonQuery = createQuery(
 *   "SELECT * WHERE { ?s a {{ type }} }",
 *   { type: SparqlType.IRI } as const,
 * )
 * const sparql = PersonQuery.render({ type: "http://example.org/Person" })
 * ```
 */
export function createQuery<S extends QuerySchema>(
  template: string,
  schema: S,
): SparqlQuery<S> {
  return new SparqlQuery(template, schema)
}

/**
 * Creates a {@link SparqlQuery} by loading the template from a `.sparql` file.
 *
 * The file is read **once** at creation time and cached in the returned object,
 * so there is no file I/O at render time.
 *
 * @param filePath - Path to the `.sparql` template file (absolute or relative
 *                   to `options.baseDir`).
 * @param schema   - Maps each parameter name to its {@link SparqlType}.
 * @param options  - Loader options (base directory, default extension, etc.).
 *
 * @example
 * ```ts
 * const PersonQuery = createFileQuery("queries/person.sparql", {
 *   type: SparqlType.IRI,
 *   graphs: SparqlType.IRI_ARRAY,
 * } as const)
 *
 * const sparql = PersonQuery.render({
 *   type: "http://example.org/Person",
 *   graphs: ["http://example.org/graph1"],
 * })
 * ```
 */
export function createFileQuery<S extends QuerySchema>(
  filePath: string,
  schema: S,
  options?: LoadQueryOptions,
): SparqlQuery<S> {
  const { template } = loadQuery(filePath, schema, options)
  return new SparqlQuery(template, schema)
}
