import { readFileSync, writeFileSync, existsSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const projectRoot = 'H:\\My Drive\\Antigravity\\DeskDash'

// Read the Vite-built HTML output
const distHtml = readFileSync(join(__dirname, 'dist', 'index.html'), 'utf-8')

// Extract script content (tag may have attributes like type/crossorigin)
const scriptMatch = distHtml.match(/<script[^>]*>([\s\S]*?)<\/script>/)
if (!scriptMatch) {
  console.error('No inline script found in dist/index.html')
  process.exit(1)
}

const scriptContent = scriptMatch[1].trim()

// Extract style content (tag may have attributes like rel/crossorigin)
const styleMatch = distHtml.match(/<style[^>]*>([\s\S]*?)<\/style>/)
const styleContent = styleMatch ? styleMatch[1].trim() : ''

// Write App.html - complete standalone HTML document (no template engine)
const appHtml = `<!DOCTYPE html>
<html lang="en">
  <head>
    <base target="_top">
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>DeskDash Classroom Dashboard</title>
    ${styleContent ? `<style>${styleContent}</style>` : ''}
  </head>
  <body>
    <div id="root"></div>
    <script>${scriptContent}<\/script>
  </body>
</html>
`
writeFileSync(join(projectRoot, 'App.html'), appHtml, 'utf-8')
console.log(`Wrote App.html (${appHtml.length} bytes)`)

// Copy code.gs if it exists in the build context
console.log('Build complete!')
