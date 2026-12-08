import React, { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import designs from './designs.json'
import './design-index.css'

const imageUrl = (entry) => `${import.meta.env.BASE_URL}${entry.image}`
const clamp = (value, min, max) => Math.max(min, Math.min(value, max))

function positionPreview(preview, x, y, snap = false) {
  if (!preview) return
  const width = preview.offsetWidth
  const height = preview.offsetHeight
  const gap = 24
  const margin = 12
  const left = x + gap + width <= window.innerWidth - margin ? x + gap : x - gap - width
  const top = y - height / 2
  preview.style.setProperty('--preview-x', `${clamp(left, margin, window.innerWidth - width - margin)}px`)
  preview.style.setProperty('--preview-y', `${clamp(top, margin, window.innerHeight - height - margin)}px`)
  if (snap) preview.dataset.snap = 'true'
  else delete preview.dataset.snap
}

export default function DesignIndex({ open }) {
  const id = useId()
  const [hovered, setHovered] = useState(null)
  const [expanded, setExpanded] = useState(null)
  const previewRef = useRef(null)
  const activeRef = useRef(null)
  const pointRef = useRef(null)
  const settleTimer = useRef(null)

  function clearHover() {
    activeRef.current = null
    setHovered(null)
    clearTimeout(settleTimer.current)
    previewRef.current?.style.setProperty('--motion-blur', '0px')
  }

  useEffect(() => {
    if (!open) {
      clearHover()
      setExpanded(null)
    }
    return () => clearTimeout(settleTimer.current)
  }, [open])

  useEffect(() => {
    if (!open) return
    function dismiss() { clearHover() }
    window.addEventListener('scroll', dismiss, { passive: true })
    window.addEventListener('resize', dismiss)
    window.addEventListener('blur', dismiss)
    return () => {
      window.removeEventListener('scroll', dismiss)
      window.removeEventListener('resize', dismiss)
      window.removeEventListener('blur', dismiss)
    }
  }, [open])

  function reveal(index, x, y) {
    if (expanded === index || !open) return
    activeRef.current = index
    pointRef.current = { x, y }
    positionPreview(previewRef.current, x, y, true)
    setHovered(index)
  }

  function track(event, index) {
    if (event.pointerType === 'touch' || activeRef.current !== index || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const { clientX: x, clientY: y } = event
    const previous = pointRef.current ?? { x, y }
    pointRef.current = { x, y }
    positionPreview(previewRef.current, x, y)
    const blur = Math.min(7, Math.hypot(x - previous.x, y - previous.y) * 0.17)
    previewRef.current?.style.setProperty('--motion-blur', `${blur}px`)
    clearTimeout(settleTimer.current)
    settleTimer.current = setTimeout(() => {
      previewRef.current?.style.setProperty('--motion-blur', '0px')
    }, 90)
  }

  function toggle(index) {
    clearHover()
    setExpanded((current) => current === index ? null : index)
  }

  const visible = open && hovered !== null && expanded !== hovered

  return (
    <>
      <ul className="entry-list design-index" data-active={visible ? hovered : undefined}>
        {designs.map((entry, index) => (
          <li key={entry.image} className="design-index-item" data-active={visible && hovered === index ? '' : undefined}>
            <button
              className="entry-row design-index-row"
              type="button"
              aria-expanded={expanded === index}
              aria-controls={`${id}-${index}`}
              onPointerEnter={(event) => {
                if (event.pointerType !== 'touch' && matchMedia('(any-hover: hover)').matches) {
                  const rect = event.currentTarget.getBoundingClientRect()
                  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
                  reveal(index, reduced ? rect.right : event.clientX, reduced ? rect.top + rect.height / 2 : event.clientY)
                }
              }}
              onPointerMove={(event) => track(event, index)}
              onPointerLeave={clearHover}
              onFocus={(event) => {
                if (event.currentTarget.matches(':focus-visible') && matchMedia('(any-hover: hover)').matches) {
                  const rect = event.currentTarget.getBoundingClientRect()
                  reveal(index, rect.right, rect.top + rect.height / 2)
                }
              }}
              onBlur={clearHover}
              onClick={() => toggle(index)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  clearHover()
                  setExpanded(null)
                }
              }}
            >
              <span className="entry-title">{entry.title}</span>
              <span className="entry-year">{entry.year}</span>
              <span className="design-index-arrow" aria-hidden="true">↗</span>
            </button>
            <div id={`${id}-${index}`} hidden={expanded !== index} className="design-inline-preview">
              <img src={imageUrl(entry)} alt={entry.alt} loading="lazy" decoding="async" />
            </div>
          </li>
        ))}
      </ul>
      {createPortal(
        <div className={`design-hover-preview${visible ? ' is-visible' : ''}`} ref={previewRef} aria-hidden="true">
          <div className="design-hover-surface">
            {designs.map((entry, index) => (
              <img key={entry.image} src={imageUrl(entry)} alt="" decoding="async" className={hovered === index ? 'is-current' : ''} />
            ))}
          </div>
        </div>,
        document.body
      )}
    </>
  )
}
