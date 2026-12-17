import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

const projectRoot = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig({
  plugins: [tailwindcss(), viteSingleFile()],
  build: {
    outDir: 'docs',
    rolldownOptions: {
      input: resolve(projectRoot, 'index.html'),
    },
  },
})
