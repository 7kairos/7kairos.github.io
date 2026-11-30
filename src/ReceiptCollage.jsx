import React from 'react'
import ToolTiles from './ToolTiles'
import umbrella from './assets/receipt/umbrella.png'
import stars from './assets/receipt/stars.png'
import leaves from './assets/receipt/leaves.png'
import bunny from './assets/receipt/bunny.png'

function PhotoStrip() {
  return (
    <>
      <img className="receipt-sketch sketch-stars" src={stars} alt="" />
      <div className="photo-strip">
        <div className="photo-window" />
        <div className="photo-window" />
        <div className="photo-window" />
      </div>
      <img className="receipt-sketch sketch-umbrella" src={umbrella} alt="" />
    </>
  )
}

function Polaroids() {
  return (
    <>
      <img className="receipt-sketch sketch-leaves" src={leaves} alt="" />
      <div className="polaroid polaroid-back"><div className="photo-window" /></div>
      <div className="polaroid polaroid-front"><div className="photo-window" /></div>
      <img className="receipt-sketch sketch-bunny" src={bunny} alt="" />
    </>
  )
}

export default function ReceiptCollage({ side }) {
  return (
    <div className={`receipt-collage receipt-collage-${side}`}>
      <div className="collage-art" aria-hidden="true">
        {side === 'left' ? <PhotoStrip /> : <Polaroids />}
      </div>
      <ToolTiles side={side} />
    </div>
  )
}
