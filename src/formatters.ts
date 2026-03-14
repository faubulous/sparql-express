import { SparqlType } from "./types"

// ---------------------------------------------------------------------------
// IRI validation
// ---------------------------------------------------------------------------

/**
 * Strict IRI pattern.  Rejects characters that could break out of `<…>` syntax
 * or be used for SPARQL injection (`<`, `>`, `"`, `{`, `}`, `|`, `\`, `` ` ``,
 * whitespace and ASCII control chars).
 *
 * @see https://www.w3.org/TR/sparql11-query/#rIRIREF
 */
const IRI_PATTERN = /^[^\x00-\x20<>"{}|\\^`]*$/

/**
 * Validates and formats a string as a SPARQL IRI reference (`<…>`).
 *
 * @throws {Error} If the value is not a valid IRI.
 */
export function formatIRI(value: string): string {
  if (typeof value !== "string" || !IRI_PATTERN.test(value) || value.length === 0) {
    throw new Error(`Invalid IRI: ${value}`)
  }
  return `<${value}>`
}

// ---------------------------------------------------------------------------
// String literal escaping
// ---------------------------------------------------------------------------

/**
 * Escapes a string for embedding inside a SPARQL double-quoted literal.
 *
 * Handles `"`, `\`, newlines, carriage returns and tabs per the SPARQL grammar.
 */
export function escapeString(value: string): string {
  if (typeof value !== "string") {
    throw new Error(`Expected string, got ${typeof value}`)
  }
  const escaped = value
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\n/g, "\\n")
    .replace(/\r/g, "\\r")
    .replace(/\t/g, "\\t")
  return `"${escaped}"`
}

// ---------------------------------------------------------------------------
// Language-tagged string
// ---------------------------------------------------------------------------

const LANG_TAG_PATTERN = /^[a-zA-Z]{1,8}(-[a-zA-Z0-9]{1,8})*$/

/**
 * Formats a language-tagged string literal (e.g. `"hello"@en`).
 *
 * @throws {Error} If `lang` is not a valid BCP 47-style tag.
 */
export function formatLangString(value: string, lang: string): string {
  if (!LANG_TAG_PATTERN.test(lang)) {
    throw new Error(`Invalid language tag: ${lang}`)
  }
  return `${escapeString(value)}@${lang}`
}

// ---------------------------------------------------------------------------
// Typed literal
// ---------------------------------------------------------------------------

/**
 * Formats a datatype-annotated literal (e.g. `"2024-01-01"^^<xsd:date>`).
 */
export function formatTypedLiteral(value: string, datatype: string): string {
  return `${escapeString(value)}^^${formatIRI(datatype)}`
}

// ---------------------------------------------------------------------------
// Numeric
// ---------------------------------------------------------------------------

/**
 * Formats an integer value for SPARQL.
 *
 * @throws {Error} If the value is not a safe integer.
 */
export function formatInteger(value: number): string {
  if (typeof value !== "number" || !Number.isInteger(value) || !Number.isSafeInteger(value)) {
    throw new Error(`Invalid integer: ${value}`)
  }
  return value.toString()
}

/**
 * Formats a decimal / floating-point value for SPARQL.
 *
 * @throws {Error} If the value is not a finite number.
 */
export function formatDecimal(value: number): string {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`Invalid decimal: ${value}`)
  }
  return value.toString()
}

// ---------------------------------------------------------------------------
// Boolean
// ---------------------------------------------------------------------------

/**
 * Formats a boolean value for SPARQL (`true` / `false`).
 */
export function formatBoolean(value: boolean): string {
  if (typeof value !== "boolean") {
    throw new Error(`Expected boolean, got ${typeof value}`)
  }
  return value ? "true" : "false"
}

// ---------------------------------------------------------------------------
// Generic dispatcher
// ---------------------------------------------------------------------------

/**
 * Formats a value according to its declared {@link SparqlType}.
 *
 * This is the single dispatch point that the render engine uses.  Every value
 * passes through validation **and** serialization before being interpolated
 * into a template.
 *
 * @returns The formatted SPARQL token(s).  Array types return `string[]` so
 *          Nunjucks can iterate over them.
 */
export function formatValue(value: unknown, type: SparqlType): string | string[] {
  switch (type) {
    case SparqlType.IRI:
      return formatIRI(value as string)

    case SparqlType.STRING:
      return escapeString(value as string)

    case SparqlType.INTEGER:
      return formatInteger(value as number)

    case SparqlType.DECIMAL:
      return formatDecimal(value as number)

    case SparqlType.BOOLEAN:
      return formatBoolean(value as boolean)

    case SparqlType.LANG_STRING: {
      const v = value as { value: string; lang: string }
      if (!v || typeof v.value !== "string" || typeof v.lang !== "string") {
        throw new Error("LANG_STRING requires { value: string; lang: string }")
      }
      return formatLangString(v.value, v.lang)
    }

    case SparqlType.TYPED_LITERAL: {
      const v = value as { value: string; datatype: string }
      if (!v || typeof v.value !== "string" || typeof v.datatype !== "string") {
        throw new Error("TYPED_LITERAL requires { value: string; datatype: string }")
      }
      return formatTypedLiteral(v.value, v.datatype)
    }

    case SparqlType.IRI_ARRAY: {
      if (!Array.isArray(value)) {
        throw new Error("Expected array for IRI_ARRAY")
      }
      return (value as string[]).map(formatIRI)
    }

    case SparqlType.STRING_ARRAY: {
      if (!Array.isArray(value)) {
        throw new Error("Expected array for STRING_ARRAY")
      }
      return (value as string[]).map(escapeString)
    }

    default:
      throw new Error(`Unsupported SparqlType: ${type}`)
  }
}
