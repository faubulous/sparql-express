# sparql-express

Type-safe SPARQL query templating for Express.js (and any Node.js app).

`sparql-express` lets you write SPARQL queries as templates (Nunjucks syntax), and then render them with **typed**, **validated** parameters.
Every parameter is validated and serialized into a SPARQL token *before* it reaches the template, which makes SPARQL injection significantly harder to accidentally introduce.

## Install

```bash
npm install sparql-express
```

Express is an optional peer dependency — only needed if you use the middleware.

## Quick start (inline template)

Define a schema (`as const`) and create a query object with `.render()`:

```ts
import { SparqlType, createQuery } from "sparql-express"

const PersonQuery = createQuery(
  `SELECT ?s WHERE {
    ?s a {{ type }} .
    ?s rdfs:label {{ label }} .
  }
  LIMIT {{ limit }}`,
  {
    type: SparqlType.IRI,
    label: SparqlType.STRING,
    limit: SparqlType.INTEGER,
  } as const,
)

const sparql = PersonQuery.render({
  type: "http://example.org/Person",
  label: "Alice",
  limit: 25,
})
```

If you try to pass the wrong types (e.g. `limit: "25"`), TypeScript will complain at compile time.

## File-based queries (recommended for production)

Keep queries in `.sparql` files and load them once at startup.

```sparql
# queries/person.sparql
SELECT ?s ?p ?o
{% for g in graphs %}
FROM NAMED {{ g }}
{% endfor %}
WHERE {
  GRAPH ?g {
    ?s a {{ type }} .
    ?s ?p ?o .
  }
}
```

```ts
import { SparqlType, createFileQuery } from "sparql-express"

export const PersonQuery = createFileQuery(
  "person.sparql",
  {
    type: SparqlType.IRI,
    graphs: SparqlType.IRI_ARRAY,
  } as const,
  { baseDir: "./queries" },
)

const sparql = PersonQuery.render({
  type: "http://example.org/Person",
  graphs: [
    "http://example.org/graph1",
    "http://example.org/graph2",
  ],
})
```

Notes:

- `baseDir` is **fully dynamic** (use any folder structure you want).
- The file is read **once** when you call `createFileQuery(...)`.
- Rendering is pure string generation; sending queries to a SPARQL endpoint is up to you.

## Express integration

If you like having helpers on the request object, use the middleware:

```ts
import express from "express"
import { sparqlMiddleware, SparqlType, createFileQuery } from "sparql-express"

const PersonQuery = createFileQuery(
  "person.sparql",
  { type: SparqlType.IRI, graphs: SparqlType.IRI_ARRAY } as const,
  { baseDir: "./queries" },
)

const app = express()
app.use(sparqlMiddleware())

app.get("/people", (req, res) => {
  // You can use either:
  //   - PersonQuery.render(...)
  //   - req.sparql.renderQuery(template, schema, params)
  const sparql = PersonQuery.render({
    type: "http://xmlns.com/foaf/0.1/Person",
    graphs: ["http://example.org/graph1"],
  })

  res.type("application/sparql-query").send(sparql)
})
```

Production guidance:

- Prefer `createFileQuery(...)` at process startup so request handling never does disk I/O.
- Keep user input out of templates unless it goes through typed parameters.

## Supported value types

`SparqlType` currently supports:

- `IRI` → `<...>` with strict validation (SPARQL `IRIREF` forbidden characters rejected)
- `STRING` → escaped `"..."`
- `INTEGER` → safe integers only
- `DECIMAL` → finite numbers only
- `BOOLEAN` → `true` / `false`
- `LANG_STRING` → `{ value: string, lang: string }` → `"..."@en`
- `TYPED_LITERAL` → `{ value: string, datatype: string }` → `"..."^^<datatypeIRI>`
- `IRI_ARRAY` / `STRING_ARRAY` → arrays rendered as arrays of tokens (use Nunjucks `{% for %}`)

## Security model (why this helps prevent SPARQL injection)

The library’s core rule is:

> Templates never receive raw user input.

Instead, you declare a schema, and values are:

1. validated at runtime (e.g. IRI and language-tag checks)
2. serialized into a SPARQL lexical form (e.g. quoted/escaped strings)
3. rendered into the template

This makes common injection attacks (breaking out of an IRI or string literal) fail validation or render as harmless literal content.

Important: this is not a full SPARQL parser, so you should still treat templates as code and keep them under your control (don’t accept templates from users).

## API overview

Most users only need:

- `createQuery(template, schema)` → returns an object with `.render(params)`
- `createFileQuery(filePath, schema, { baseDir })` → same, but template comes from disk
- `SparqlType` → the enum of supported parameter types

Lower-level / advanced exports:

- `renderQuery(template, schema, params)`
- `executeQuery({ template, schema }, params)`
- `loadQuery(filePath, schema, options)`
- `registerQuery(name, filePath, schema, options)` / `getRegisteredQuery(name)` (registry cache)
- `sparqlMiddleware()` (adds `req.sparql.renderQuery` + `req.sparql.executeQuery`)

## Development

```bash
npm test
npm run build
```

## License

ISC
