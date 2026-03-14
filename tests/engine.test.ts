import { describe, it, expect, beforeEach } from "vitest"

import { renderQuery, executeQuery, clearTemplateCache } from "../src/engine"
import { SparqlType } from "../src/types"
import type { TypedQuery } from "../src/types"

beforeEach(() => {
  clearTemplateCache()
})

// ---------------------------------------------------------------------------
// renderQuery
// ---------------------------------------------------------------------------

describe("renderQuery", () => {
  it("renders a simple IRI parameter", () => {
    const result = renderQuery(
      "SELECT * WHERE { ?s a {{ type }} }",
      { type: SparqlType.IRI } as const,
      { type: "http://example.org/Person" },
    )
    expect(result).toBe("SELECT * WHERE { ?s a <http://example.org/Person> }")
  })

  it("renders a string parameter", () => {
    const result = renderQuery(
      'SELECT * WHERE { ?s rdfs:label {{ label }} }',
      { label: SparqlType.STRING } as const,
      { label: "Hello World" },
    )
    expect(result).toBe('SELECT * WHERE { ?s rdfs:label "Hello World" }')
  })

  it("renders an integer parameter", () => {
    const result = renderQuery(
      "SELECT * WHERE { ?s ex:age {{ age }} }",
      { age: SparqlType.INTEGER } as const,
      { age: 42 },
    )
    expect(result).toBe("SELECT * WHERE { ?s ex:age 42 }")
  })

  it("renders a boolean parameter", () => {
    const result = renderQuery(
      "SELECT * WHERE { ?s ex:active {{ active }} }",
      { active: SparqlType.BOOLEAN } as const,
      { active: true },
    )
    expect(result).toBe("SELECT * WHERE { ?s ex:active true }")
  })

  it("renders an IRI array with a for loop", () => {
    const template = `SELECT * WHERE {
{% for g in graphs %}
  GRAPH {{ g }} { ?s ?p ?o }
{% endfor %}
}`
    const result = renderQuery(
      template,
      { graphs: SparqlType.IRI_ARRAY } as const,
      { graphs: ["http://example.org/g1", "http://example.org/g2"] },
    )
    expect(result).toContain("<http://example.org/g1>")
    expect(result).toContain("<http://example.org/g2>")
  })

  it("renders a LANG_STRING parameter", () => {
    const result = renderQuery(
      "SELECT * WHERE { ?s rdfs:label {{ label }} }",
      { label: SparqlType.LANG_STRING } as const,
      { label: { value: "Hallo", lang: "de" } },
    )
    expect(result).toBe('SELECT * WHERE { ?s rdfs:label "Hallo"@de }')
  })

  it("renders a TYPED_LITERAL parameter", () => {
    const result = renderQuery(
      "SELECT * WHERE { ?s ex:date {{ date }} }",
      { date: SparqlType.TYPED_LITERAL } as const,
      { date: { value: "2024-01-01", datatype: "http://www.w3.org/2001/XMLSchema#date" } },
    )
    expect(result).toBe(
      'SELECT * WHERE { ?s ex:date "2024-01-01"^^<http://www.w3.org/2001/XMLSchema#date> }',
    )
  })

  it("renders a DECIMAL parameter", () => {
    const result = renderQuery(
      "SELECT * WHERE { ?s ex:score {{ score }} }",
      { score: SparqlType.DECIMAL } as const,
      { score: 3.14 },
    )
    expect(result).toBe("SELECT * WHERE { ?s ex:score 3.14 }")
  })

  it("throws on missing parameter", () => {
    expect(() =>
      renderQuery(
        "SELECT * WHERE { ?s a {{ type }} }",
        { type: SparqlType.IRI } as const,
        {} as any,
      ),
    ).toThrow("Missing required parameter: type")
  })

  it("throws on invalid IRI value", () => {
    expect(() =>
      renderQuery(
        "SELECT * WHERE { ?s a {{ type }} }",
        { type: SparqlType.IRI } as const,
        { type: "not a valid iri with spaces" },
      ),
    ).toThrow("Invalid IRI")
  })

  it("prevents SPARQL injection via IRI", () => {
    expect(() =>
      renderQuery(
        "SELECT * WHERE { ?s a {{ type }} }",
        { type: SparqlType.IRI } as const,
        { type: "http://x> . ?s ?p ?o . <http://y" },
      ),
    ).toThrow("Invalid IRI")
  })

  it("prevents SPARQL injection via string", () => {
    const result = renderQuery(
      "SELECT * WHERE { ?s rdfs:label {{ label }} }",
      { label: SparqlType.STRING } as const,
      { label: '" . ?s ?p ?o . "' },
    )
    // The injected quotes are escaped, so the SPARQL parser sees one string
    // literal rather than a breakout into triple patterns.
    expect(result).toBe(
      'SELECT * WHERE { ?s rdfs:label "\\" . ?s ?p ?o . \\"" }',
    )
  })

  it("combines multiple parameter types", () => {
    const template = `SELECT * WHERE {
  ?s a {{ type }} .
  ?s rdfs:label {{ label }} .
  ?s ex:age {{ age }} .
}`
    const schema = {
      type: SparqlType.IRI,
      label: SparqlType.STRING,
      age: SparqlType.INTEGER,
    } as const

    const result = renderQuery(template, schema, {
      type: "http://example.org/Person",
      label: "Alice",
      age: 30,
    })

    expect(result).toContain("<http://example.org/Person>")
    expect(result).toContain('"Alice"')
    expect(result).toContain("30")
  })
})

// ---------------------------------------------------------------------------
// executeQuery
// ---------------------------------------------------------------------------

describe("executeQuery", () => {
  it("renders a TypedQuery", () => {
    const schema = { type: SparqlType.IRI } as const
    const query: TypedQuery<typeof schema> = {
      template: "SELECT * WHERE { ?s a {{ type }} }",
      schema,
    }
    const result = executeQuery(query, { type: "http://example.org/Thing" })
    expect(result).toBe("SELECT * WHERE { ?s a <http://example.org/Thing> }")
  })
})
