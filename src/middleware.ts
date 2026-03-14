import type { Request, Response, NextFunction, RequestHandler } from "express"

import { renderQuery, executeQuery } from "./engine"
import type { InferQueryParams, QuerySchema, TypedQuery } from "./types"

// ---------------------------------------------------------------------------
// Augment the Express Request type
// ---------------------------------------------------------------------------

/**
 * Helper object attached to `req.sparql` by the middleware.
 */
export interface SparqlHelper {
  /**
   * Renders a SPARQL template string with typed parameters.
   *
   * @see {@link renderQuery}
   */
  renderQuery<S extends QuerySchema>(
    template: string,
    schema: S,
    data: InferQueryParams<S>,
  ): string

  /**
   * Renders a {@link TypedQuery} (template + schema bundle) with typed params.
   *
   * @see {@link executeQuery}
   */
  executeQuery<S extends QuerySchema>(
    query: TypedQuery<S>,
    params: InferQueryParams<S>,
  ): string
}

declare global {
  namespace Express {
    interface Request {
      sparql: SparqlHelper
    }
  }
}

// ---------------------------------------------------------------------------
// Middleware factory
// ---------------------------------------------------------------------------

/**
 * Express middleware that attaches a `req.sparql` helper to every request.
 *
 * @example
 * ```ts
 * import express from "express"
 * import { sparqlMiddleware } from "sparql-express"
 *
 * const app = express()
 * app.use(sparqlMiddleware())
 *
 * app.get("/people", (req, res) => {
 *   const query = req.sparql.renderQuery(
 *     "SELECT * WHERE { ?s a {{ type }} }",
 *     { type: SparqlType.IRI } as const,
 *     { type: "http://xmlns.com/foaf/0.1/Person" }
 *   )
 *   // … send query to a SPARQL endpoint
 * })
 * ```
 */
export function sparqlMiddleware(): RequestHandler {
  const helper: SparqlHelper = {
    renderQuery,
    executeQuery,
  }

  return (_req: Request, _res: Response, next: NextFunction): void => {
    _req.sparql = helper
    next()
  }
}
