import { pageSize } from './guestbook-model'

const configuredEndpoint = import.meta.env.VITE_GUESTBOOK_API_URL?.trim()
const endpoint = configuredEndpoint || '/api/guestbook'
export const localPreview = import.meta.env.MODE === 'pages' && !configuredEndpoint
const storageKey = 'portfolio-guestbook-preview'

function storedPosts() {
  return JSON.parse(localStorage.getItem(storageKey) ?? '[]')
}

async function request(url, options) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(12_000) })
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) {
    throw new Error(data?.error || 'The guestbook could not be reached. Please try again.')
  }
  return data
}

export async function loadPosts(before) {
  if (localPreview) {
    const rows = storedPosts().filter((post) => before == null || post.id < before)
    const posts = rows.slice(0, pageSize)
    return { posts, next: rows.length > pageSize ? posts.at(-1).id : null }
  }
  const url = new URL(endpoint, window.location.href)
  if (before != null) url.searchParams.set('before', before)
  return request(url)
}

export async function submitPost(draft) {
  if (localPreview) {
    const posts = storedPosts()
    const previous = posts.find(({ submissionId }) => submissionId === draft.submissionId)
    if (previous) return previous
    const post = { ...draft, id: (posts[0]?.id ?? 0) + 1, createdAt: new Date().toISOString() }
    localStorage.setItem(storageKey, JSON.stringify([post, ...posts]))
    return post
  }

  const { post } = await request(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(draft),
  })
  return post
}
