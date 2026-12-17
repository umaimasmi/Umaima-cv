import { copyFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = fileURLToPath(new URL('../', import.meta.url))
const outputDirectory = resolve(projectRoot, 'docs')

mkdirSync(outputDirectory, { recursive: true })

for (const fileName of ['admin.html', 'mentions-legales.html', '404.html']) {
  copyFileSync(
    resolve(projectRoot, fileName),
    resolve(outputDirectory, fileName)
  )
}
