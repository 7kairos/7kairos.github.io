import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import localApi from './scripts/local-api.js'

const pages = [
  'index.html',
  'about/index.html',
  'reviews/index.html',
  'receipt/index.html',
  'works/scam-awareness/index.html',
  'works/rpi-lost-and-found/index.html',
]

export default defineConfig({
  plugins: [localApi()],
  build: {
    rollupOptions: {
      input: pages.map((page) => fileURLToPath(new URL(page, import.meta.url))),
    },
  },
})
