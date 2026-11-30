import { mkdirSync, readFileSync } from 'node:fs'
import { handleVisit } from '../server/worker.js'
import { handleGuestbook } from '../server/guestbook.js'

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

  const localData = new URL('../node_modules/.cache/', import.meta.url)
  mkdirSync(localData, { recursive: true })
  const guestbook = new DatabaseSync(new URL('portfolio-guestbook.sqlite', localData))
  guestbook.exec(readFileSync(new URL('../drizzle/0001_guestbook.sql', import.meta.url), 'utf8'))
  const visitDb = sqliteBinding(visits)
  const guestbookDb = sqliteBinding(guestbook)
  server.httpServer?.once('close', () => { visits.close(); guestbook.close() })

  server.middlewares.use(async (req, res, next) => {
    const url = new URL(req.url, 'http://localhost')
    if (url.pathname !== '/api/visit' && url.pathname !== '/api/guestbook') return next()

    const hasBody = req.method !== 'GET' && req.method !== 'HEAD'
    const request = new Request(url, {
      method: req.method,
      headers: { 'Content-Type': req.headers['content-type'] ?? '' },
      ...(hasBody && { body: req, duplex: 'half' }),
    })
    const result = url.pathname === '/api/visit'
      ? await handleVisit(request, visitDb)
      : await handleGuestbook(request, { DB: guestbookDb })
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
