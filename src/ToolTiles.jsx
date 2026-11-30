import React, { useState } from 'react'
import github from './assets/tools/github.png'
import photoshop from './assets/tools/adobephotoshop.png'
import illustrator from './assets/tools/adobeillustrator.png'
import canva from './assets/tools/canva.png'
import cloudflare from './assets/tools/cloudflare.png'
import figma from './assets/tools/figma.png'
import framer from './assets/tools/framer.png'

const tools = [
  { name: 'GitHub', icon: github, x: 12, y: 91, angle: -9 },
  { name: 'Photoshop', icon: photoshop, x: 37, y: 96, angle: -4 },
  { name: 'Illustrator', icon: illustrator, x: 63, y: 94, angle: 5 },
  { name: 'Canva', icon: canva, x: 88, y: 89, angle: 9 },
  { name: 'Cloudflare', icon: cloudflare, x: 24, y: 60, angle: -7 },
  { name: 'Figma', icon: figma, x: 50, y: 62, angle: 2 },
  { name: 'Framer', icon: framer, x: 76, y: 59, angle: 7 },
]

export default function ToolFolder() {
  const [open, setOpen] = useState(false)

  return (
    <div className="tool-folder" data-open={open} onKeyDown={(event) => {
      if (event.key === 'Escape') setOpen(false)
    }}>
      <div className="tool-folder-back" aria-hidden="true" />
      <button
        className="tool-folder-front" type="button" aria-expanded={open} aria-controls="tool-folder-items"
        onClick={() => setOpen((previous) => !previous)}
      >
        <span>my tool stack</span>
        <span className="tool-folder-chevron" aria-hidden="true" />
      </button>
      <ul className="tool-folder-items" id="tool-folder-items" aria-label="tools" aria-hidden={!open}>
        {tools.map(({ name, icon, x, y, angle }, index) => (
          <li key={name} className="tool-folder-item" title={open ? name : undefined} style={{
            '--fan-x': `${x}%`, '--fan-y': `${y}%`, '--fan-angle': `${angle}deg`,
            '--peek-x': `${33 + index * 5.6}%`, '--stagger': `${index * 27}ms`,
          }}>
            <img src={icon} alt={name} width="96" height="96" />
          </li>
        ))}
      </ul>
    </div>
  )
}
