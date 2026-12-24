import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Public production artifacts are allowlisted, not copied from the local
// archive directory. Keep the bundled, non-personal Natural Earth map.
function demoAssets(): Plugin {
  let root = ''
  return {
    name: 'open-lineage-demo-assets',
    apply: 'build',
    configResolved(config) {
      root = config.root
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'world-110m.geojson',
        source: readFileSync(resolve(root, 'public/world-110m.geojson')),
      })
    },
  }
}

// A preview started before rebuilding an old, unsafe dist/ must fail closed.
function requireDemoPreview(): Plugin {
  return {
    name: 'open-lineage-demo-preview',
    configurePreviewServer(server) {
      const dist = resolve(server.config.root, server.config.build.outDir)
      if (!existsSync(dist)) return
      const allowed = new Set(['index.html', 'assets', 'world-110m.geojson'])
      if (readdirSync(dist).some(name => !allowed.has(name))) {
        throw new Error('Preview refused: unexpected files in dist/. Run npm run build to recreate the demo-only output.')
      }
    },
  }
}

export default defineConfig(({ command, isPreview }) => ({
  plugins: [react(), tailwindcss(), demoAssets(), requireDemoPreview()],
  base: './',
  // Only local development serves public/data/. No arbitrary public asset
  // is copied by Vite during builds, even when the workspace is populated.
  publicDir: command === 'build' || isPreview ? false : 'public',
  build: { copyPublicDir: false, emptyOutDir: true },
  server: { host: '127.0.0.1' },
  preview: { host: '127.0.0.1' },
}))
