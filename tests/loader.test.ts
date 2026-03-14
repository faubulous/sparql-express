import { describe, it, expect, beforeEach } from "vitest"
import * as path from "node:path"

import { loadQuery, registerQuery, getRegisteredQuery, clearRegistry } from "../src/loader"
import { executeQuery } from "../src/engine"
import { SparqlType } from "../src/types"

const FIXTURES = path.resolve(__dirname, "fixtures")

beforeEach(() => {
  clearRegistry()
})

// ---------------------------------------------------------------------------
// loadQuery
// ---------------------------------------------------------------------------

describe("loadQuery", () => {
  it("loads a .sparql file and pairs it with a schema", () => {
    const schema = {
      type: SparqlType.IRI,
      graphs: SparqlType.IRI_ARRAY,
    } as const

    const query = loadQuery("person.sparql", schema, { baseDir: FIXTURES })
    expect(query.template).toContain("SELECT ?s ?p ?o")
    expect(query.schema).toBe(schema)
  })

  it("appends .sparql extension when omitted", () => {
    const schema = { type: SparqlType.IRI, graphs: SparqlType.IRI_ARRAY } as const
    const query = loadQuery("person", schema, { baseDir: FIXTURES })
    expect(query.template).toContain("SELECT ?s ?p ?o")
  })

  it("throws when the file does not exist", () => {
    expect(() =>
      loadQuery("nonexistent.sparql", {}, { baseDir: FIXTURES }),
    ).toThrow("SPARQL template not found")
  })

  it("renders a file-loaded query correctly", () => {
    const schema = {
      type: SparqlType.IRI,
      graphs: SparqlType.IRI_ARRAY,
    } as const

    const query = loadQuery("person.sparql", schema, { baseDir: FIXTURES })
    const result = executeQuery(query, {
      type: "http://example.org/Person",
      graphs: ["http://example.org/graph1", "http://example.org/graph2"],
    })

    expect(result).toContain("<http://example.org/Person>")
    expect(result).toContain("FROM NAMED <http://example.org/graph1>")
    expect(result).toContain("FROM NAMED <http://example.org/graph2>")
  })
})

// ---------------------------------------------------------------------------
// registerQuery / getRegisteredQuery
// ---------------------------------------------------------------------------

describe("registerQuery", () => {
  it("registers and retrieves a query", () => {
    const schema = { type: SparqlType.IRI, graphs: SparqlType.IRI_ARRAY } as const
    registerQuery("person", "person.sparql", schema, { baseDir: FIXTURES })

    const q = getRegisteredQuery("person")
    expect(q.template).toContain("SELECT ?s ?p ?o")
  })

  it("returns cached instance on repeated registration", () => {
    const schema = { type: SparqlType.IRI, graphs: SparqlType.IRI_ARRAY } as const
    const a = registerQuery("person", "person.sparql", schema, { baseDir: FIXTURES })
    const b = registerQuery("person", "person.sparql", schema, { baseDir: FIXTURES })
    expect(a).toBe(b)
  })

  it("throws for unregistered queries", () => {
    expect(() => getRegisteredQuery("nope")).toThrow('No registered query with name "nope"')
  })
})
