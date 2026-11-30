import React, { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import apple from './assets/stickers/apple.png'
import catFace from './assets/stickers/cat-face.png'
import clover from './assets/stickers/clover.png'
import sparkles from './assets/stickers/sparkles.png'
import goldStar from './assets/stickers/gold-star.png'
import fish from './assets/stickers/fish.png'
import bunnyFace from './assets/stickers/bunny-face.png'
import bunny from './assets/stickers/bunny.png'
import stars from './assets/stickers/stars.png'
import leaves from './assets/stickers/leaves.png'
import umbrella from './assets/stickers/umbrella.png'
import { boardHeight, boardWidth, emptyBoard, inks, maxPoints, maxStickers, maxStrokes, stickerTrayIds, stickerInset } from './guestbook-model'

const stickers = {
  apple: { label: 'apple', src: apple },
  'cat-face': { label: 'cat', src: catFace },
  clover: { label: 'clover', src: clover },
  sparkles: { label: 'sparkles', src: sparkles },
  'gold-star': { label: 'gold star', src: goldStar },
  fish: { label: 'fish', src: fish },
  'bunny-face': { label: 'bunny', src: bunnyFace },
  bunny: { label: 'bunny', src: bunny },
  stars: { label: 'stars', src: stars },
  leaves: { label: 'leaves', src: leaves },
  umbrella: { label: 'umbrella', src: umbrella },
}
const arrowKeys = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
}

function paint(context, ink, points) {
  const [first, ...rest] = points
  const erasing = ink === -1
  const color = erasing ? '#000' : inks[ink].color
  context.globalCompositeOperation = erasing ? 'destination-out' : 'source-over'
  context.lineWidth = erasing ? 25 : 5
  context.lineCap = 'round'
  context.lineJoin = 'round'
  context.strokeStyle = color
  context.fillStyle = color
  context.beginPath()
  if (rest.length) {
    context.moveTo(...first)
    rest.forEach(([x, y]) => context.lineTo(x, y))
    context.stroke()
  } else {
    context.arc(first[0], first[1], context.lineWidth / 2, 0, Math.PI * 2)
    context.fill()
  }
  context.globalCompositeOperation = 'source-over'
}

function renderBoard(canvas, board, draft) {
  const context = canvas.getContext('2d', { willReadFrequently: true })
  context.clearRect(0, 0, boardWidth, boardHeight)
  for (const stroke of board.strokes) paint(context, stroke.ink, stroke.points)
  if (draft) paint(context, draft.ink, draft.points)
}

function boardPoint(event, element) {
  const box = element.getBoundingClientRect()
  return [
    Math.round((event.clientX - box.left) * boardWidth / box.width),
    Math.round((event.clientY - box.top) * boardHeight / box.height),
  ]
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function stickerPosition(x, y) {
  return {
    x: clamp(x, stickerInset, boardWidth - stickerInset),
    y: clamp(y, stickerInset, boardHeight - stickerInset),
  }
}

function StickerImage({ id }) {
  return <img src={stickers[id].src} alt="" draggable="false" />
}

export function PostedSketch({ board }) {
  const canvas = useRef(null)
  const visibleStickers = board.stickers.filter(({ id }) => Object.hasOwn(stickers, id))
  useLayoutEffect(() => {
    if (canvas.current) renderBoard(canvas.current, board)
  }, [board])

  if (!board.strokes.length && !visibleStickers.length) return null

  return (
    <div className="sketch-surface posted-sketch" role="img" aria-label="visitor’s doodle">
      <canvas ref={canvas} width={boardWidth} height={boardHeight} aria-hidden="true" />
      {visibleStickers.map(({ id, x, y }, index) => (
        <span className="placed-sticker" key={index} style={{ left: `${x / boardWidth * 100}%`, top: `${y / boardHeight * 100}%` }}>
          <StickerImage id={id} />
        </span>
      ))}
    </div>
  )
}

export default function Sketchboard({ registerSnapshot, onEdit }) {
  const [history, setHistory] = useState([emptyBoard])
  const [ink, setInk] = useState(0)
  const [drag, setDrag] = useState(null)
  const [notice, setNotice] = useState('')
  const board = history.at(-1)
  const surface = useRef(null)
  const canvas = useRef(null)
  const stroke = useRef(null)
  const pointer = useRef(null)

  useLayoutEffect(() => renderBoard(canvas.current, board), [board])
  useLayoutEffect(() => {
    registerSnapshot.current = () => {
      const pixels = canvas.current.getContext('2d').getImageData(0, 0, boardWidth, boardHeight).data
      const hasInk = pixels.some((value, index) => index % 4 === 3 && value > 0)
      if (!hasInk && !board.stickers.length) return null
      return { ...board, strokes: hasInk ? board.strokes : [] }
    }
    return () => { registerSnapshot.current = null }
  }, [board, registerSnapshot])

  function commit(next) {
    setHistory((previous) => [...previous.slice(-23), next])
    onEdit()
  }

  function startStroke(event) {
    if (event.button !== 0 || stroke.current || pointer.current) return
    if (board.strokes.length >= maxStrokes) {
      setNotice('the ink layer is full. undo or clear a mark to keep drawing.')
      return
    }
    setNotice('')
    event.currentTarget.setPointerCapture(event.pointerId)
    const [x, y] = boardPoint(event, surface.current)
    const point = [clamp(x, 0, boardWidth), clamp(y, 0, boardHeight)]
    stroke.current = { pointerId: event.pointerId, ink, points: [point] }
    paint(canvas.current.getContext('2d'), ink, [point])
  }

  function moveStroke(event) {
    const current = stroke.current
    if (current?.pointerId !== event.pointerId) return
    const [x, y] = boardPoint(event, surface.current)
    const point = [clamp(x, 0, boardWidth), clamp(y, 0, boardHeight)]
    const last = current.points.at(-1)
    if (Math.hypot(last[0] - point[0], last[1] - point[1]) < 2) return
    if (current.points.length >= maxPoints) {
      current.points = current.points.filter((_, index) => index % 2 === 0 || index === maxPoints - 1)
      current.points.push(point)
      renderBoard(canvas.current, board, current)
    } else {
      current.points.push(point)
      paint(canvas.current.getContext('2d'), current.ink, [last, point])
    }
  }

  function endStroke(event, cancelled = false) {
    if (stroke.current?.pointerId !== event.pointerId) return
    const { ink, points } = stroke.current
    stroke.current = null
    if (cancelled) renderBoard(canvas.current, board)
    else commit({ ...board, strokes: [...board.strokes, { ink, points }] })
  }

  function updateSticker(index, position) {
    commit({
      ...board,
      stickers: board.stickers.map((sticker, i) => i === index ? { ...sticker, ...position } : sticker),
    })
  }

  function addSticker(id, position) {
    if (board.stickers.length >= maxStickers) {
      setNotice('the sticker sheet is full. undo or remove a sticker to add another.')
      return
    }
    commit({ ...board, stickers: [...board.stickers, { id, ...position }] })
    setNotice(`${stickers[id].label} placed.`)
  }

  function startSticker(event, id, index) {
    if (event.button !== 0 || pointer.current || stroke.current) return
    const placed = board.stickers[index]
    const [x, y] = boardPoint(event, surface.current)
    const offsetX = placed ? x - placed.x : 0
    const offsetY = placed ? y - placed.y : 0
    pointer.current = { id, index, pointerId: event.pointerId, x: event.clientX, y: event.clientY, offsetX, offsetY }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function moveSticker(event) {
    const current = pointer.current
    if (current?.pointerId !== event.pointerId) return
    if (!current.moved && Math.hypot(event.clientX - current.x, event.clientY - current.y) < 5) return
    current.moved = true
    setDrag({ id: current.id, index: current.index, x: event.clientX, y: event.clientY })
  }

  function endSticker(event, cancelled = false) {
    const current = pointer.current
    if (current?.pointerId !== event.pointerId) return
    pointer.current = null
    setDrag(null)
    if (cancelled) return
    const { id, index, moved, offsetX, offsetY } = current
    if (!moved) {
      if (index === undefined) placeNearCenter(id)
      return
    }
    const [x, y] = boardPoint(event, surface.current)
    if (x < 0 || x > boardWidth || y < 0 || y > boardHeight) return
    const position = stickerPosition(x - offsetX, y - offsetY)
    if (index === undefined) addSticker(id, position)
    else updateSticker(index, position)
  }

  function placeNearCenter(id) {
    const offset = board.stickers.length * 22
    addSticker(id, stickerPosition(boardWidth / 2 - 88 + offset, boardHeight / 2 - 45 + (offset % 110)))
  }

  function editWithKeyboard(event, index) {
    const { x, y } = board.stickers[index]
    const direction = arrowKeys[event.key]
    if (direction) {
      event.preventDefault()
      const step = event.shiftKey ? 35 : 10
      updateSticker(index, stickerPosition(x + step * direction[0], y + step * direction[1]))
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault()
      commit({ ...board, stickers: board.stickers.filter((_, i) => i !== index) })
      setNotice('sticker removed.')
    }
  }

  const stickerEvents = {
    onPointerMove: moveSticker,
    onPointerUp: (event) => endSticker(event),
    onPointerCancel: (event) => endSticker(event, true),
    onLostPointerCapture: (event) => endSticker(event, true),
  }

  return (
    <div className="sketch-editor">
      <div className="sketch-toolbar" role="group" aria-label="drawing tools">
        <div className="ink-palette" role="group" aria-label="ink colors">
          {inks.map(({ name, color }, index) => (
            <button
              type="button" className="ink-swatch" key={name} aria-label={`${name} ink`}
              aria-pressed={ink === index} title={`${name} ink`} style={{ '--ink': color }}
              onClick={() => { setInk(index); setNotice('') }}
            />
          ))}
        </div>
        <button type="button" className="sketch-tool" aria-pressed={ink === -1} onClick={() => setInk(-1)}>eraser</button>
        <button type="button" className="sketch-tool" disabled={history.length === 1} onClick={() => { setHistory(history.slice(0, -1)); setNotice(''); onEdit() }}>undo</button>
        <button type="button" className="sketch-tool" disabled={!board.stickers.length && !board.strokes.length} onClick={() => { commit(emptyBoard); setNotice('') }}>clear</button>
      </div>
      <div className="sketch-surface" ref={surface}>
        {!board.strokes.length && !board.stickers.length && <span className="sketch-placeholder" aria-hidden="true">the doodle goes here</span>}
        <canvas
          className={ink === -1 ? 'is-erasing' : undefined}
          ref={canvas} width={boardWidth} height={boardHeight} aria-label="whiteboard drawing area"
          onPointerDown={startStroke} onPointerMove={moveStroke}
          onPointerUp={(event) => endStroke(event)} onPointerCancel={(event) => endStroke(event, true)}
          onLostPointerCapture={(event) => endStroke(event, true)}
        />
        {board.stickers.map(({ id, x, y }, index) => (
          <button
            type="button" className="placed-sticker" key={`${id}-${index}`}
            style={{ left: `${x / boardWidth * 100}%`, top: `${y / boardHeight * 100}%` }}
            aria-label={`${stickers[id].label} sticker`} aria-describedby="sticker-help"
            data-moving={drag?.index === index ? '' : undefined}
            onPointerDown={(event) => startSticker(event, id, index)}
            onKeyDown={(event) => editWithKeyboard(event, index)}
            {...stickerEvents}
          >
            <StickerImage id={id} />
          </button>
        ))}
      </div>
      <div className="sticker-sheet" role="group" aria-label="peelable stickers">
        <span className="sticker-label">stickers</span>
        {stickerTrayIds.map((id) => (
          <button
            className="peel-sticker" type="button" key={id} aria-label={`add ${stickers[id].label} sticker`}
            title={stickers[id].label} onPointerDown={(event) => startSticker(event, id)}
            onClick={(event) => { if (event.detail === 0) placeNearCenter(id) }}
            {...stickerEvents}
          >
            <StickerImage id={id} />
          </button>
        ))}
      </div>
      <span className="guestbook-sr-only" id="sticker-help">Use the arrow keys to move this sticker and Delete to remove it.</span>
      <span className="guestbook-sr-only" role="status">{notice}</span>
      {drag && createPortal(
        <span className="drag-sticker" style={{ left: drag.x, top: drag.y }} aria-hidden="true">
          <StickerImage id={drag.id} />
        </span>,
        document.body,
      )}
    </div>
  )
}
