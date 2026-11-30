import React from 'react'

const icons = import.meta.glob('./assets/tools/*.png', { eager: true, query: '?url', import: 'default' })
const tools = [
  ['Photoshop', 'adobephotoshop'], ['Illustrator', 'adobeillustrator'], ['After Effects', 'adobeaftereffects'],
  ['Figma', 'figma'], ['Framer', 'framer'], ['GitHub', 'github'], ['VS Code', 'visualstudiocode'],
  ['Cloudflare', 'cloudflare'], ['Canva', 'canva'], ['Docker', 'docker'],
  ['DaVinci Resolve', 'davinciresolve'], ['Cinema 4D', 'cinema4d'], ['Blender', 'blender'],
]

function tiltTile(event) {
  const tile = event.currentTarget
  const box = tile.getBoundingClientRect()
  const x = (event.clientX - box.left) / box.width - 0.5
  const y = (event.clientY - box.top) / box.height - 0.5
  tile.style.setProperty('--tile-x', `${-y * 22}deg`)
  tile.style.setProperty('--tile-y', `${x * 22}deg`)
}

export default function ToolTiles() {
  return (
    <section className="tool-shelf" aria-labelledby="tools-heading">
      <h2 id="tools-heading">what i use</h2>
      <ul className="tool-grid">
        {tools.map(([name, icon]) => (
          <li className="tool-tile" key={icon} onPointerMove={tiltTile}>
            <img src={icons[`./assets/tools/${icon}.png`]} width="96" height="96" alt="" />
            <span>{name}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
