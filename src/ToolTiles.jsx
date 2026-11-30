import React, { useEffect, useRef, useState } from 'react'

const icons = import.meta.glob('./assets/tools/*.png', { eager: true, query: '?url', import: 'default' })

// Positions follow the edges of the photo strip and polaroids.
const tools = {
  left: [
    ['Photoshop', 'adobephotoshop', 15, 14, -11],
    ['Illustrator', 'adobeillustrator', 49, 6, 8],
    ['After Effects', 'adobeaftereffects', 87, 24, -7],
    ['Figma', 'figma', 10, 43, -8],
    ['Framer', 'framer', 87, 56, 10],
    ['Canva', 'canva', 15, 79, 8],
    ['DaVinci Resolve', 'davinciresolve', 70, 91, -10],
  ],
  right: [
    ['GitHub', 'github', 19, 10, -8],
    ['VS Code', 'visualstudiocode', 52, 5, 8],
    ['Cloudflare', 'cloudflare', 88, 18, -9],
    ['Docker', 'docker', 10, 53, 9],
    ['Cinema 4D', 'cinema4d', 89, 54, 12],
    ['Blender', 'blender', 54, 94, -9],
  ],
}

export default function ToolTiles({ side }) {
  const [open, setOpen] = useState(null)
  const list = useRef(null)

  useEffect(() => {
    if (!open) return

    function dismissOutside(event) {
      if (!list.current.contains(event.target)) setOpen(null)
    }

    function dismissOnEscape(event) {
      if (event.key === 'Escape') setOpen(null)
    }

    document.addEventListener('pointerdown', dismissOutside)
    document.addEventListener('keydown', dismissOnEscape)
    return () => {
      document.removeEventListener('pointerdown', dismissOutside)
      document.removeEventListener('keydown', dismissOnEscape)
    }
  }, [open])

  return (
    <ul className="tool-orbit" aria-label="tools i use" ref={list}>
      {tools[side].map(([name, icon, x, y, angle], index) => (
        <li
          className="tool-float"
          key={icon}
          data-label-align={x < 30 ? 'start' : x > 70 ? 'end' : 'center'}
          data-open={open === icon}
          style={{
            '--tool-x': `${x}%`, '--tool-y': `${y}%`, '--tool-angle': `${angle}deg`,
            '--tool-period': `${5.2 + (index % 3) * 0.85}s`, '--tool-delay': `${-(index * 0.89 + (side === 'right' ? 1.2 : 0))}s`,
            '--tool-drift': `${angle < 0 ? -4 : 4}px`,
          }}
        >
          <button
            className="tool-tile" type="button" aria-label={name}
            aria-expanded={open === icon} aria-controls={`tool-label-${icon}`}
            onClick={() => setOpen(open === icon ? null : icon)}
          >
            <span className="tool-face">
              <img src={icons[`./assets/tools/${icon}.png`]} width="96" height="96" alt="" />
            </span>
          </button>
          <span className="tool-label" id={`tool-label-${icon}`} hidden={open !== icon}>{name}</span>
        </li>
      ))}
    </ul>
  )
}
