import * as fs from "node:fs"
import * as path from "node:path"

import type { QuerySchema, TypedQuery } from "./types"

// ---------------------------------------------------------------------------
// File-based query loader
// ---------------------------------------------------------------------------

/**
 * Options for {@link loadQuery}.
 */
export interface LoadQueryOptions {
  /**
   * Base directory that template paths are resolved against.
   * Defaults to `process.cwd()`.
   */
  baseDir?: string
  /**
   * File extension appended when `filePath` has none. Defaults to `".sparql"`.
   */
  defaultExtension?: string
}

/**
 * Loads a SPARQL template from disk and pairs it with a typed schema.
 *
 * @param filePath - Absolute or relative path to the `.sparql` file.
 * @param schema   - The {@link QuerySchema} that describes the expected
 *                   template parameters.
 * @param options  - Optional loader configuration.
 * @returns A {@link TypedQuery} ready to be passed to `executeQuery`.
 *
 * @example
 * ```ts
 * const PersonQuery = loadQuery("queries/person.sparql", personSchema)
 * const sparql = executeQuery(PersonQuery, { … })
 * ```
 */
export function loadQuery<S extends QuerySchema>(
  filePath: string,
  schema: S,
  options: LoadQueryOptions = {},
): TypedQuery<S> {
  const { baseDir = process.cwd(), defaultExtension = ".sparql" } = options

  let resolved = path.isAbsolute(filePath) ? filePath : path.resolve(baseDir, filePath)

  // Append default extension when none is present.
  if (!path.extname(resolved)) {
    resolved += defaultExtension
  }

  if (!fs.existsSync(resolved)) {
    throw new Error(`SPARQL template not found: ${resolved}`)
  }

  const template = fs.readFileSync(resolved, "utf-8")

  return { template, schema }
}

// ---------------------------------------------------------------------------
// Preloaded query registry (caches file reads)
// ---------------------------------------------------------------------------

const registry = new Map<string, TypedQuery<QuerySchema>>()

/**
 * Loads a query file once and caches the result.  Subsequent calls with the
 * same `name` return the cached instance.
 *
 * This is the recommended approach for production: load all queries at startup
 * so that file I/O never happens during request handling.
 *
 * @param name     - A unique name used as the cache key.
 * @param filePath - Path to the `.sparql` template file.
 * @param schema   - The parameter schema.
 * @param options  - Loader options forwarded to {@link loadQuery}.
 */
export function registerQuery<S extends QuerySchema>(
  name: string,
  filePath: string,
  schema: S,
  options?: LoadQueryOptions,
): TypedQuery<S> {
  if (registry.has(name)) {
    return registry.get(name)! as TypedQuery<S>
  }
  const query = loadQuery(filePath, schema, options)
  registry.set(name, query)
  return query
}

/**
 * Retrieves a previously registered query by name.
 *
 * @throws {Error} If the query was never registered.
 */
export function getRegisteredQuery<S extends QuerySchema>(name: string): TypedQuery<S> {
  const query = registry.get(name)
  if (!query) {
    throw new Error(`No registered query with name "${name}"`)
  }
  return query as TypedQuery<S>
}

/**
 * Clears the query registry.  Primarily useful in tests.
 */
export function clearRegistry(): void {
  registry.clear()
}
