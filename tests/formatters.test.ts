import { describe, it, expect } from "vitest"

import {
  formatIRI,
  escapeString,
  formatLangString,
  formatTypedLiteral,
  formatInteger,
  formatDecimal,
  formatBoolean,
} from "../src/formatters"

// ---------------------------------------------------------------------------
// formatIRI
// ---------------------------------------------------------------------------

describe("formatIRI", () => {
  it("wraps a valid IRI in angle brackets", () => {
    expect(formatIRI("http://example.org/Person")).toBe("<http://example.org/Person>")
  })

  it("accepts URNs", () => {
    expect(formatIRI("urn:isbn:0451450523")).toBe("<urn:isbn:0451450523>")
  })

  it("rejects IRIs with spaces", () => {
    expect(() => formatIRI("http://example.org/my resource")).toThrow("Invalid IRI")
  })

  it("rejects IRIs with angle brackets", () => {
    expect(() => formatIRI("http://example.org/<evil>")).toThrow("Invalid IRI")
  })

  it("rejects empty string", () => {
    expect(() => formatIRI("")).toThrow("Invalid IRI")
  })

  it("rejects injection attempts via closing bracket", () => {
    expect(() => formatIRI("http://x> . ?s ?p ?o")).toThrow("Invalid IRI")
  })

  it("rejects IRIs with double quotes", () => {
    expect(() => formatIRI('http://x"')).toThrow("Invalid IRI")
  })

  it("rejects IRIs with backslash", () => {
    expect(() => formatIRI("http://x\\y")).toThrow("Invalid IRI")
  })

  it("rejects IRIs with backtick", () => {
    expect(() => formatIRI("http://x`y")).toThrow("Invalid IRI")
  })

  it("rejects IRIs with curly braces", () => {
    expect(() => formatIRI("http://x{y}")).toThrow("Invalid IRI")
  })

  it("rejects IRIs with pipe", () => {
    expect(() => formatIRI("http://x|y")).toThrow("Invalid IRI")
  })

  it("rejects IRIs with caret", () => {
    expect(() => formatIRI("http://x^y")).toThrow("Invalid IRI")
  })
})

// ---------------------------------------------------------------------------
// escapeString
// ---------------------------------------------------------------------------

describe("escapeString", () => {
  it("wraps a simple string in double quotes", () => {
    expect(escapeString("hello")).toBe('"hello"')
  })

  it("escapes backslashes", () => {
    expect(escapeString("a\\b")).toBe('"a\\\\b"')
  })

  it("escapes double quotes", () => {
    expect(escapeString('say "hi"')).toBe('"say \\"hi\\""')
  })

  it("escapes newlines", () => {
    expect(escapeString("line1\nline2")).toBe('"line1\\nline2"')
  })

  it("escapes carriage returns", () => {
    expect(escapeString("a\rb")).toBe('"a\\rb"')
  })

  it("escapes tabs", () => {
    expect(escapeString("a\tb")).toBe('"a\\tb"')
  })

  it("handles empty string", () => {
    expect(escapeString("")).toBe('""')
  })
})

// ---------------------------------------------------------------------------
// formatLangString
// ---------------------------------------------------------------------------

describe("formatLangString", () => {
  it("produces a language-tagged literal", () => {
    expect(formatLangString("hello", "en")).toBe('"hello"@en')
  })

  it("accepts subtags", () => {
    expect(formatLangString("colour", "en-GB")).toBe('"colour"@en-GB')
  })

  it("rejects invalid language tags", () => {
    expect(() => formatLangString("hi", "123")).toThrow("Invalid language tag")
  })

  it("rejects empty language tag", () => {
    expect(() => formatLangString("hi", "")).toThrow("Invalid language tag")
  })
})

// ---------------------------------------------------------------------------
// formatTypedLiteral
// ---------------------------------------------------------------------------

describe("formatTypedLiteral", () => {
  it("produces a datatype-annotated literal", () => {
    expect(formatTypedLiteral("2024-01-01", "http://www.w3.org/2001/XMLSchema#date")).toBe(
      '"2024-01-01"^^<http://www.w3.org/2001/XMLSchema#date>',
    )
  })
})

// ---------------------------------------------------------------------------
// formatInteger
// ---------------------------------------------------------------------------

describe("formatInteger", () => {
  it("formats a positive integer", () => {
    expect(formatInteger(42)).toBe("42")
  })

  it("formats zero", () => {
    expect(formatInteger(0)).toBe("0")
  })

  it("formats a negative integer", () => {
    expect(formatInteger(-7)).toBe("-7")
  })

  it("rejects floats", () => {
    expect(() => formatInteger(3.14)).toThrow("Invalid integer")
  })

  it("rejects NaN", () => {
    expect(() => formatInteger(NaN)).toThrow("Invalid integer")
  })

  it("rejects Infinity", () => {
    expect(() => formatInteger(Infinity)).toThrow("Invalid integer")
  })
})

// ---------------------------------------------------------------------------
// formatDecimal
// ---------------------------------------------------------------------------

describe("formatDecimal", () => {
  it("formats a float", () => {
    expect(formatDecimal(3.14)).toBe("3.14")
  })

  it("rejects NaN", () => {
    expect(() => formatDecimal(NaN)).toThrow("Invalid decimal")
  })

  it("rejects Infinity", () => {
    expect(() => formatDecimal(Infinity)).toThrow("Invalid decimal")
  })
})

// ---------------------------------------------------------------------------
// formatBoolean
// ---------------------------------------------------------------------------

describe("formatBoolean", () => {
  it("formats true", () => {
    expect(formatBoolean(true)).toBe("true")
  })

  it("formats false", () => {
    expect(formatBoolean(false)).toBe("false")
  })
})
