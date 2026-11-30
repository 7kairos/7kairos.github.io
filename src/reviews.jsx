import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Click } from '@animate-ui/react/primitives/effects/click'
import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import { installClickSounds } from './sounds'
import Sketchboard, { PostedSketch } from './Sketchboard'
import { loadPosts, localPreview, submitPost } from './guestbook-api'
import { maxMessage, maxName } from './guestbook-model'
import './style.css'
import './reviews.css'

const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

function PinnedNote({ post }) {
  const { name, createdAt, message, board } = post
  return (
    <li className="pinned-note">
      <span className="pushpin" aria-hidden="true" />
      <article>
        <header className="note-byline">
          <h3>{name || 'anonymous visitor'}</h3>
          <time dateTime={createdAt}>{dateFormat.format(new Date(createdAt)).toLowerCase()}</time>
        </header>
        {message && <p>{message}</p>}
        {board && <PostedSketch board={board} />}
      </article>
    </li>
  )
}

function PinnedNotes({ posts, loading, error, next, onLoad }) {
  return (
    <section className="pinned-board" id="posted-notes" aria-labelledby="pinned-title">
      <h2 id="pinned-title">pinned messages</h2>
      {posts.length ? (
        <ul className="pinned-notes">{posts.map((post) => <PinnedNote key={post.id} post={post} />)}</ul>
      ) : !error && (
        <p className="empty-board" role="status">{loading ? 'loading messages…' : 'no messages yet.'}</p>
      )}
      {error && <p className="guestbook-error" role="alert">{error}</p>}
      {(next != null || error) && (
        <button className="paper-button secondary-paper-button" type="button" onClick={() => onLoad(next)} disabled={loading}>
          {loading ? 'loading…' : error ? 'try again' : 'more messages'}
        </button>
      )}
    </section>
  )
}

function Composer({ onPost }) {
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [phase, setPhase] = useState('editing')
  const [error, setError] = useState('')
  const boardSnapshot = useRef(null)
  const lastAttempt = useRef(null)
  const timer = useRef(null)
  const receiptHeading = useRef(null)
  const nameInput = useRef(null)
  const focusName = useRef(false)

  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    if (phase === 'sent') receiptHeading.current?.focus()
    if (phase === 'editing' && focusName.current) {
      nameInput.current?.focus()
      focusName.current = false
    }
  }, [phase])

  async function publish(event) {
    event.preventDefault()
    if (phase !== 'editing') return
    const draft = { name: name.trim(), message: message.trim(), board: boardSnapshot.current?.() ?? null }
    if (!draft.message && !draft.board) {
      setError('write a message, draw something, or add a sticker first.')
      return
    }
    const content = JSON.stringify(draft)
    if (lastAttempt.current?.content !== content) {
      lastAttempt.current = { content, submissionId: crypto.randomUUID() }
    }
    setError('')
    setPhase('sending')
    try {
      const post = await submitPost({ ...draft, submissionId: lastAttempt.current.submissionId })
      onPost(post)
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setPhase('sent')
      } else {
        setPhase('crumpling')
        timer.current = setTimeout(() => setPhase('sent'), 680)
      }
    } catch (err) {
      setError(err.name === 'TimeoutError' ? 'posting took too long. please try again.' : err.message.toLowerCase())
      setPhase('editing')
    }
  }

  function reset() {
    setName('')
    setMessage('')
    lastAttempt.current = null
    focusName.current = true
    setPhase('editing')
  }

  const isEditing = phase === 'editing'
  return (
    <section className="guestbook-composer" id="leave-a-note" aria-labelledby="composer-title">
      <header className="composer-heading">
        <h1 id="composer-title">want to leave a message?</h1>
        <a className="guestbook-link" href="#posted-notes">read messages ↓</a>
      </header>
      {phase === 'sent' ? (
        <div className="thank-you-note">
          <h2 tabIndex={-1} ref={receiptHeading}>thanks for leaving a message.</h2>
          <div className="receipt-actions">
            <a className="guestbook-link" href="#posted-notes">see your message ↓</a>
            <button className="paper-button secondary-paper-button" type="button" onClick={reset}>write another</button>
          </div>
        </div>
      ) : (
        <form className={phase === 'crumpling' ? 'note-form is-crumpling' : 'note-form'} onSubmit={publish} aria-busy={phase === 'sending'}>
          <fieldset disabled={!isEditing}>
            <div className="composer-fields">
              <label className="note-field">
                <span>name <span className="optional">(optional)</span></span>
                <input name="name" ref={nameInput} autoComplete="nickname" placeholder="anonymous visitor" value={name} maxLength={maxName}
                  onChange={(event) => { setName(event.target.value); setError('') }} />
              </label>
              <label className="note-field message-field">
                <span>message <span className="optional">(optional)</span></span>
                <textarea name="message" rows="4" placeholder="leave a little something…" maxLength={maxMessage} value={message}
                  onChange={(event) => { setMessage(event.target.value); setError('') }} />
                <span className="message-count" aria-hidden="true">{message.length}/{maxMessage}</span>
              </label>
            </div>
            <div className="composer-sketch">
              <div className="board-heading">
                <h2>whiteboard</h2>
                <span>drag or tap a sticker</span>
              </div>
              <Sketchboard registerSnapshot={boardSnapshot} onEdit={() => setError('')} />
            </div>
            <div className="submit-line">
              <button type="submit" className="paper-button">{phase === 'sending' ? 'posting…' : localPreview ? 'save message' : 'post message'} <span aria-hidden="true">↗</span></button>
            </div>
          </fieldset>
          {error && <p className="guestbook-error" role="alert">{error}</p>}
        </form>
      )}
    </section>
  )
}

function Guestbook() {
  const [posts, setPosts] = useState([])
  const [next, setNext] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function readBoard(before) {
    setLoading(true)
    setError('')
    try {
      const data = await loadPosts(before)
      setPosts((current) => {
        const merged = new Map([...current, ...data.posts].map((post) => [post.id, post]))
        return [...merged.values()].sort((a, b) => b.id - a.id)
      })
      setNext(data.next)
    } catch {
      setError('the pinned messages could not load.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { readBoard() }, [])

  function addPost(post) {
    setPosts((current) => [post, ...current.filter(({ id }) => id !== post.id)])
  }

  return (
    <div className="page guestbook-page">
      <Click variant="ring" color="rgb(73 98 69 / 45%)" size={40} />
      <header className="masthead">
        <a className="home-link" href="../">back home</a>
        <a className="home-link" href="../about/">about me</a>
      </header>
      <main>
        <Composer onPost={addPost} />
        <PinnedNotes posts={posts} loading={loading} error={error} next={next} onLoad={readBoard} />
      </main>
    </div>
  )
}

installClickSounds()
createRoot(document.getElementById('root')).render(<Guestbook />)
