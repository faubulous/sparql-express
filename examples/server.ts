/**
 * Example Express application demonstrating sparql-express usage.
 *
 * Run:  npx tsx examples/server.ts
 * Test: curl http://localhost:3000/people
 */
import express from "express"
import * as path from "node:path"

import {
  SparqlType,
  sparqlMiddleware,
  createQuery,
  createFileQuery,
} from "../src"

// ---------------------------------------------------------------------------
// 1. Define queries at module level
// ---------------------------------------------------------------------------

// File-based query — the .sparql file is read once at startup.
const PersonQuery = createFileQuery(
  "person.sparql",
  {
    type: SparqlType.IRI,
    graphs: SparqlType.IRI_ARRAY,
  } as const,
  { baseDir: path.resolve(__dirname, "queries") },
)

// Inline query — template is defined right here.
const ClassQuery = createQuery(
  `SELECT DISTINCT ?class WHERE {
  ?s a ?class .
  FILTER(STRSTARTS(STR(?class), STR({{ namespace }})))
}
ORDER BY ?class
LIMIT {{ limit }}`,
  {
    namespace: SparqlType.IRI,
    limit: SparqlType.INTEGER,
  } as const,
)

// ---------------------------------------------------------------------------
// 2. Create the Express app
// ---------------------------------------------------------------------------

const app = express()
app.use(sparqlMiddleware())

// ---------------------------------------------------------------------------
// 3. Routes
// ---------------------------------------------------------------------------

// File-based query — just call .render()
app.get("/people", (_req, res) => {
  const sparql = PersonQuery.render({
    type: "http://xmlns.com/foaf/0.1/Person",
    graphs: [
      "http://example.org/graph1",
      "http://example.org/graph2",
    ],
  })

  res.type("application/sparql-query").send(sparql)
})

// Inline query — same .render() API
app.get("/classes", (_req, res) => {
  const sparql = ClassQuery.render({
    namespace: "http://xmlns.com/foaf/0.1/",
    limit: 100,
  })

  res.type("application/sparql-query").send(sparql)
})

// ---------------------------------------------------------------------------
// 4. Start
// ---------------------------------------------------------------------------

const PORT = Number(process.env.PORT) || 3000
app.listen(PORT, () => {
  console.log(`SPARQL Express example running on http://localhost:${PORT}`)
  console.log("  GET /people  — file-based query")
  console.log("  GET /classes — inline query")
})
