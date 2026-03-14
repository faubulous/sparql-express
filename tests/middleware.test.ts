import { describe, it, expect } from "vitest"
import express from "express"
import type { Request, Response } from "express"

import { sparqlMiddleware } from "../src/middleware"
import { SparqlType } from "../src/types"

describe("sparqlMiddleware", () => {
  it("attaches req.sparql with renderQuery and executeQuery", async () => {
    const app = express()
    app.use(sparqlMiddleware())

    let captured: string | undefined

    app.get("/test", (req: Request, res: Response) => {
      captured = req.sparql.renderQuery(
        "SELECT * WHERE { ?s a {{ type }} }",
        { type: SparqlType.IRI } as const,
        { type: "http://example.org/Person" },
      )
      res.json({ query: captured })
    })

    // Use Node's built-in fetch (available in Node 18+) or a lightweight
    // approach: create a supertest-style request via the http module.
    const { createServer } = await import("node:http")
    const server = createServer(app)

    const result = await new Promise<string>((resolve, reject) => {
      server.listen(0, () => {
        const addr = server.address()
        if (!addr || typeof addr === "string") return reject(new Error("bad address"))

        fetch(`http://127.0.0.1:${addr.port}/test`)
          .then((r) => r.json() as Promise<{ query: string }>)
          .then((body) => resolve(body.query))
          .catch(reject)
          .finally(() => server.close())
      })
    })

    expect(result).toBe("SELECT * WHERE { ?s a <http://example.org/Person> }")
  })
})
