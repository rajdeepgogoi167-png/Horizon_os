import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const proxy = { '/api': { target: 'http://127.0.0.1:8000', changeOrigin: false } }

function offlineShell(): Plugin {
  return {
    name: 'horizon-offline-shell',
    apply: 'build',
    generateBundle(_options, bundle) {
      const worker = readFileSync(new URL('./offline-worker.js', import.meta.url), 'utf8')
      const files = Object.keys(bundle)
      const assets = ['/dithered-logo.svg', '/fonts/Nunito.ttf', '/fonts/AmaticSC-Bold.ttf', '/index.html', '/manifest.webmanifest', '/horizon-192.png', '/horizon-512.png', '/studio-render.png',
        ...files.filter(file => /\.(js|css)$/.test(file) && !/\/(rapier|howler|toss)-/.test(file)).map(file => `/${file}`)]
      const version = createHash('sha256').update(worker).update(files.join(',')).update(readFileSync(new URL('./public/studio-render.png', import.meta.url))).digest('hex').slice(0, 12)
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: worker.replace('__HORIZON_CACHE__', `horizon-shell-${version}`).replace('__HORIZON_ASSETS__', JSON.stringify(assets)) })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), offlineShell()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: { proxy },
  preview: { proxy },
})
