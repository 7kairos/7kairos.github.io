import { readFileSync } from 'node:fs'
import { handleVisit } from '../server/worker.js'

function sqliteBinding(sqlite) {
  return {
    prepare(sql) {
      const statement = sqlite.prepare(sql)
      return {
        bind(...values) {
          return {
            first: () => statement.get(...values),
            all: () => ({ results: statement.all(...values) }),
          }
        },
      }
    },
  }
}

async function configureApi(server) {
  const { DatabaseSync } = await import('node:sqlite')
  const visits = new DatabaseSync(':memory:')
  visits.exec(readFileSync(new URL('../drizzle/0000_visit_sessions.sql', import.meta.url), 'utf8'))

  const visitDb = sqliteBinding(visits)
  server.httpServer?.once('close', () => visits.close())

  server.middlewares.use(async (req, res, next) => {
    const url = new URL(req.url, 'http://localhost')
    if (url.pathname !== '/api/visit') return next()

    const hasBody = req.method !== 'GET' && req.method !== 'HEAD'
    const request = new Request(url, {
      method: req.method,
      headers: { 'Content-Type': req.headers['content-type'] ?? '' },
      ...(hasBody && { body: req, duplex: 'half' }),
    })
    const result = await handleVisit(request, visitDb)
    res.writeHead(result.status, Object.fromEntries(result.headers))
    res.end(await result.text())
  })
}

export default function localApi() {
  return {
    name: 'local-portfolio-api',
    configureServer: configureApi,
    configurePreviewServer: configureApi,
  }
}
