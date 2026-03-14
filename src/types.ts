/**
 * Supported SPARQL value types for query parameter binding.
 */
export enum SparqlType {
  /** A single IRI (e.g. `<http://example.org/resource>`) */
  IRI = "IRI",
  /** A plain string literal (e.g. `"hello"`) */
  STRING = "STRING",
  /** An integer literal */
  INTEGER = "INTEGER",
  /** A decimal / floating-point literal */
  DECIMAL = "DECIMAL",
  /** A boolean literal (`true` / `false`) */
  BOOLEAN = "BOOLEAN",
  /** A language-tagged string literal (e.g. `"hello"@en`) */
  LANG_STRING = "LANG_STRING",
  /** A datatype-annotated literal (e.g. `"2024-01-01"^^xsd:date`) */
  TYPED_LITERAL = "TYPED_LITERAL",
  /** An array of IRIs – useful for VALUES / FILTER IN clauses */
  IRI_ARRAY = "IRI_ARRAY",
  /** An array of plain string literals */
  STRING_ARRAY = "STRING_ARRAY",
}

/**
 * Maps {@link SparqlType} enum members to their TypeScript runtime types.
 */
export type SparqlValueMap = {
  [SparqlType.IRI]: string
  [SparqlType.STRING]: string
  [SparqlType.INTEGER]: number
  [SparqlType.DECIMAL]: number
  [SparqlType.BOOLEAN]: boolean
  [SparqlType.LANG_STRING]: { value: string; lang: string }
  [SparqlType.TYPED_LITERAL]: { value: string; datatype: string }
  [SparqlType.IRI_ARRAY]: string[]
  [SparqlType.STRING_ARRAY]: string[]
}

/**
 * A schema that maps parameter names to their {@link SparqlType}.
 *
 * @example
 * ```ts
 * const schema = {
 *   type: SparqlType.IRI,
 *   label: SparqlType.STRING,
 * } as const satisfies QuerySchema
 * ```
 */
export type QuerySchema = {
  [key: string]: SparqlType
}

/**
 * Infers the TypeScript parameter types from a {@link QuerySchema}.
 *
 * Each key in the schema is mapped to the corresponding TypeScript type from
 * {@link SparqlValueMap}, giving you compile-time safety when passing query
 * parameters.
 */
export type InferQueryParams<S extends QuerySchema> = {
  [K in keyof S]: SparqlValueMap[S[K]]
}

/**
 * A self-contained typed query that bundles a SPARQL template with its
 * parameter schema. This is the recommended way to define reusable queries.
 */
export interface TypedQuery<S extends QuerySchema> {
  /** Nunjucks SPARQL template string */
  template: string
  /** Parameter schema that describes the expected variables */
  schema: S
}
