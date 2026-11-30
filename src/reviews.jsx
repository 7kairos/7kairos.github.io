import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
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
          <time dateTime={createdAt}>{dateFormat.format(new Date(createdAt))}</time>
        </header>
        {message && <p>{message}</p>}
        {board && <PostedSketch board={board} />}
      </article>
    </li>
  )
}

function PinnedNotes({ posts, loading, error, next, onLoad }) {
  return (
    <section className="guestbook-leaf pinned-leaf" id="posted-notes" aria-labelledby="pinned-title">
      <div className="leaf-heading">
        <h2 id="pinned-title">Pinned notes</h2>
        <p>Messages, reviews, and little drawings left here.</p>
      </div>
      <div className="pinned-board">
        {posts.length ? (
          <ul className="pinned-notes">{posts.map((post) => <PinnedNote key={post.id} post={post} />)}</ul>
        ) : !error && (
          <div className="pinned-note empty-note">
            <span className="pushpin" aria-hidden="true" />
            <p>{loading ? 'Opening the guestbook…' : 'The board is yours to start.'}</p>
          </div>
        )}
        {error && <p className="guestbook-error" role="alert">{error}</p>}
        {(next != null || error) && (
          <button className="paper-button secondary-paper-button" type="button" onClick={() => onLoad(next)} disabled={loading}>
            {loading ? 'loading…' : error ? 'try again' : 'more notes'}
          </button>
        )}
      </div>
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
      setError('Write a note, draw something, or add a sticker first.')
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
      setError(err.name === 'TimeoutError' ? 'Posting took too long. Please try again.' : err.message)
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
    <section className="guestbook-leaf composer-leaf" id="leave-a-note" aria-labelledby="composer-title">
      <div className="leaf-heading">
        <h2 id="composer-title">Leave a note</h2>
        <p>Write a message, sketch a doodle, or peel a sticker onto the whiteboard.</p>
      </div>
      {phase === 'sent' ? (
        <div className="thank-you-note">
          <img src="../flower-postage-stamp.png" alt="" width="304" height="400" />
          <h3 tabIndex={-1} ref={receiptHeading}>Thanks for leaving a note.</h3>
          <p>{localPreview ? 'Your note was saved in this browser.' : 'Your note is on the board.'}</p>
          <div className="receipt-actions">
            <a href="#posted-notes">see pinned notes</a>
            <button className="paper-button secondary-paper-button" type="button" onClick={reset}>write another</button>
          </div>
        </div>
      ) : (
        <form className={phase === 'crumpling' ? 'note-form is-crumpling' : 'note-form'} onSubmit={publish} aria-busy={phase === 'sending'}>
          <fieldset disabled={!isEditing}>
            <label className="note-field">
              <span>name <span className="optional">(optional)</span></span>
              <input name="name" ref={nameInput} autoComplete="nickname" placeholder="anonymous visitor" value={name} maxLength={maxName}
                onChange={(event) => { setName(event.target.value); setError('') }} />
            </label>
            <label className="note-field message-field">
              <span>message <span className="optional">(optional)</span></span>
              <textarea name="message" rows="3" placeholder="leave a little something…" maxLength={maxMessage} value={message}
                onChange={(event) => { setMessage(event.target.value); setError('') }} />
              <span className="message-count" aria-hidden="true">{message.length}/{maxMessage}</span>
            </label>
            <div className="board-heading">
              <h3>whiteboard</h3>
              <span>drag or tap a sticker</span>
            </div>
            <Sketchboard registerSnapshot={boardSnapshot} onEdit={() => setError('')} />
            <div className="submit-line">
              <span>{localPreview ? 'Saved in this browser' : 'Visible to anyone who visits'}</span>
              <button type="submit" className="paper-button">{phase === 'sending' ? 'posting…' : localPreview ? 'save note' : 'pin my note'} <span aria-hidden="true">↗</span></button>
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
      setError('The pinned notes could not load.')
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
      <header className="masthead">
        <a className="home-link" href="../">back home</a>
        <a className="home-link" href="../about/">about me</a>
      </header>
      <main>
        <header className="guestbook-header">
          <div>
            <p className="guestbook-label">the guestbook</p>
            <h1>enjoying this site?</h1>
          </div>
          <img className="guestbook-stamp" src="../flower-postage-stamp.png" alt="" width="304" height="400" />
        </header>
        <nav className="guestbook-jump" aria-label="guestbook sections">
          <a href="#posted-notes">pinned notes</a>
          <a href="#leave-a-note">leave a note ↓</a>
        </nav>
        {localPreview && <p className="preview-notice">Local preview · Notes stay in this browser until the shared guestbook is connected.</p>}
        <div className="guestbook-spread">
          <PinnedNotes posts={posts} loading={loading} error={error} next={next} onLoad={readBoard} />
          <Composer onPost={addPost} />
        </div>
      </main>
    </div>
  )
}

createRoot(document.getElementById('root')).render(<Guestbook />)
