import {
  boardWidth, boardHeight, inks, maxName, maxMessage, maxPoints, maxStickers,
  maxStrokes, pageSize, stickerIds, stickerInset, uuidPattern,
} from '../src/guestbook-model.js'

const maxBodyBytes = 160_000
const postColumns = 'id, name, message, board, created_at AS createdAt'
const newestPosts = `
  SELECT ${postColumns} FROM guestbook_posts
  WHERE id < ? ORDER BY id DESC LIMIT ?
`
const savePost = `
  INSERT INTO guestbook_posts (submission_id, name, message, board)
  VALUES (?, ?, ?, ?)
  ON CONFLICT(submission_id) DO NOTHING
  RETURNING ${postColumns}
`

function integerInRange(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max
}

function validateBoard(board) {
  if (!board || !Array.isArray(board.strokes) || !Array.isArray(board.stickers)) return false
  const { strokes, stickers } = board
  if (strokes.length > maxStrokes || stickers.length > maxStickers) return false
  if (!strokes.length && !stickers.length) return false
  if (strokes.length && !strokes.some((stroke) => stroke?.ink >= 0)) return false

  const validStrokes = strokes.every((stroke) => (
    stroke && integerInRange(stroke.ink, -1, inks.length - 1) &&
    Array.isArray(stroke.points) && stroke.points.length > 0 && stroke.points.length <= maxPoints &&
    stroke.points.every((point) => (
      Array.isArray(point) && point.length === 2 &&
      integerInRange(point[0], 0, boardWidth) && integerInRange(point[1], 0, boardHeight)
    ))
  ))
  return validStrokes && stickers.every((sticker) => (
    sticker && stickerIds.includes(sticker.id) &&
    integerInRange(sticker.x, stickerInset, boardWidth - stickerInset) &&
    integerInRange(sticker.y, stickerInset, boardHeight - stickerInset)
  ))
}

async function readSubmission(request) {
  const reader = request.body?.getReader()
  if (!reader) return { error: 'The message is missing.', status: 400 }
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let bytes = 0
  let text = ''
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > maxBodyBytes) return { error: 'That doodle is too large to post.', status: 413 }
      text += decoder.decode(value, { stream: true })
    }
    const input = JSON.parse(text + decoder.decode())
    if (
      !input || typeof input.submissionId !== 'string' || !uuidPattern.test(input.submissionId) ||
      typeof input.name !== 'string' || typeof input.message !== 'string'
    ) {
      return { error: 'This note could not be read.', status: 400 }
    }
    const name = input.name.trim()
    const message = input.message.trim()
    const board = input.board ?? null
    if (name.length > maxName || message.length > maxMessage || (board !== null && !validateBoard(board))) {
      return { error: 'This note is over the guestbook limits.', status: 400 }
    }
    if (!message && !board) return { error: 'Write a note or add a doodle first.', status: 400 }
    return { submissionId: input.submissionId, name, message, board }
  } catch {
    return { error: 'This note could not be read.', status: 400 }
  } finally {
    if (bytes > maxBodyBytes) void reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}

function formatPost(post) {
  return { ...post, board: post.board ? JSON.parse(post.board) : null }
}

export async function handleGuestbook(request, env) {
  const url = new URL(request.url)
  const origin = request.headers.get('Origin')
  const crossOrigin = origin && origin !== url.origin
  const headers = { 'Cache-Control': 'no-store', Vary: 'Origin' }
  const reply = (body, status = 200) => Response.json(body, { status, headers })
  if (crossOrigin) {
    if (origin !== env.GUESTBOOK_SITE_ORIGIN) return reply({ error: 'Origin not allowed.' }, 403)
    headers['Access-Control-Allow-Origin'] = origin
  }
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        ...headers,
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    })
  }

  const { DB: db } = env
  try {
    if (request.method === 'GET') {
      const before = url.searchParams.has('before') ? Number(url.searchParams.get('before')) : Number.MAX_SAFE_INTEGER
      if (!Number.isSafeInteger(before) || before < 1) return reply({ error: 'That page is invalid.' }, 400)
      const { results } = await db.prepare(newestPosts).bind(before, pageSize + 1).all()
      const posts = results.slice(0, pageSize).map(formatPost)
      return reply({ posts, next: results.length > pageSize ? posts.at(-1).id : null })
    }

    if (request.method !== 'POST') {
      headers.Allow = 'GET, POST, OPTIONS'
      return reply({ error: 'Method not allowed.' }, 405)
    }
    if (request.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/json') {
      return reply({ error: 'Expected JSON.' }, 415)
    }
    const ip = request.headers.get('CF-Connecting-IP')
    if (ip && env.GUESTBOOK_WRITES) {
      const { success } = await env.GUESTBOOK_WRITES.limit({ key: `guestbook:${ip}` })
      if (!success) return reply({ error: 'Please wait a minute before posting again.' }, 429)
    }

    const input = await readSubmission(request)
    if (input.error) return reply({ error: input.error }, input.status)
    const { submissionId, name, message, board } = input
    const drawing = board && JSON.stringify({
      strokes: board.strokes.map(({ ink, points }) => ({ ink, points })),
      stickers: board.stickers.map(({ id, x, y }) => ({ id, x, y })),
    })
    const inserted = await db.prepare(savePost).bind(submissionId, name, message, drawing).first()
    const post = inserted ?? await db.prepare(`SELECT ${postColumns} FROM guestbook_posts WHERE submission_id = ?`).bind(submissionId).first()
    return reply({ post: formatPost(post) }, inserted ? 201 : 200)
  } catch {
    return reply({ error: 'The guestbook is unavailable right now.' }, 503)
  }
}
