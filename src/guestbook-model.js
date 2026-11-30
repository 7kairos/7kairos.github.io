export const boardWidth = 800
export const boardHeight = 420
export const inks = [
  { name: 'ink', color: '#2d352d' },
  { name: 'moss', color: '#527457' },
  { name: 'blue', color: '#3379a5' },
  { name: 'poppy', color: '#be4b3a' },
]
export const stickerTrayIds = ['apple', 'cat-face', 'clover', 'sparkles', 'gold-star', 'fish', 'bunny-face']
export const stickerIds = [...stickerTrayIds, 'stamp', 'bunny', 'stars', 'leaves', 'umbrella']
export const emptyBoard = { strokes: [], stickers: [] }

export const maxName = 40
export const maxMessage = 600
export const maxStrokes = 48
export const maxPoints = 256
export const maxStickers = 12
export const stickerInset = 46
export const pageSize = 12
export const uuidPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i
