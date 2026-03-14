import { describe, it, expect } from "vitest"
import * as path from "node:path"

import { SparqlQuery, createQuery, createFileQuery } from "../src/query"
import { SparqlType } from "../src/types"

const FIXTURES = path.resolve(__dirname, "fixtures")

// ---------------------------------------------------------------------------
// createQuery (inline template)
// ---------------------------------------------------------------------------

describe("createQuery", () => {
  it("returns a SparqlQuery instance", () => {
    const q = createQuery("SELECT * WHERE { ?s a {{ type }} }", {
      type: SparqlType.IRI,
    } as const)

    expect(q).toBeInstanceOf(SparqlQuery)
    expect(q.schema.type).toBe(SparqlType.IRI)
  })

  it("renders via .render()", () => {
    const q = createQuery("SELECT * WHERE { ?s a {{ type }} }", {
      type: SparqlType.IRI,
    } as const)

    const result = q.render({ type: "http://example.org/Person" })
    expect(result).toBe("SELECT * WHERE { ?s a <http://example.org/Person> }")
  })

  it("validates parameters on render", () => {
    const q = createQuery("SELECT * WHERE { ?s a {{ type }} }", {
      type: SparqlType.IRI,
    } as const)

    expect(() => q.render({ type: "not a valid iri with spaces" })).toThrow("Invalid IRI")
  })

  it("renders multiple parameters", () => {
    const q = createQuery(
      `SELECT * WHERE {
  ?s a {{ type }} .
  ?s rdfs:label {{ label }} .
}`,
      {
        type: SparqlType.IRI,
        label: SparqlType.STRING,
      } as const,
    )

    const result = q.render({
      type: "http://example.org/Person",
      label: "Alice",
    })

    expect(result).toContain("<http://example.org/Person>")
    expect(result).toContain('"Alice"')
  })
})

// ---------------------------------------------------------------------------
// createFileQuery (file-based template)
// ---------------------------------------------------------------------------

describe("createFileQuery", () => {
  it("loads a .sparql file and creates a SparqlQuery", () => {
    const q = createFileQuery(
      "person.sparql",
      { type: SparqlType.IRI, graphs: SparqlType.IRI_ARRAY } as const,
      { baseDir: FIXTURES },
    )

    expect(q).toBeInstanceOf(SparqlQuery)
    expect(q.template).toContain("SELECT ?s ?p ?o")
  })

  it("renders a file-loaded query via .render()", () => {
    const q = createFileQuery(
      "person",
      { type: SparqlType.IRI, graphs: SparqlType.IRI_ARRAY } as const,
      { baseDir: FIXTURES },
    )

    const result = q.render({
      type: "http://example.org/Person",
      graphs: ["http://example.org/g1", "http://example.org/g2"],
    })

    expect(result).toContain("<http://example.org/Person>")
    expect(result).toContain("FROM NAMED <http://example.org/g1>")
    expect(result).toContain("FROM NAMED <http://example.org/g2>")
  })

  it("throws when file does not exist", () => {
    expect(() =>
      createFileQuery("nonexistent.sparql", {}, { baseDir: FIXTURES }),
    ).toThrow("SPARQL template not found")
  })
})
