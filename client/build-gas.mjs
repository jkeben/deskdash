import { readFileSync, writeFileSync, existsSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const projectRoot = 'H:\\My Drive\\Antigravity\\DeskDash'

// Read the Vite-built HTML output
const distHtml = readFileSync(join(__dirname, 'dist', 'index.html'), 'utf-8')

// The first script tag in the source is our tiny inline theme cache script.
// Explicitly extract it to place in <head>; everything else goes in <body>.
const themeScriptMatch = distHtml.match(/<script>([\s\S]*?)<\/script>/)
const themeScript = themeScriptMatch ? themeScriptMatch[1].trim() : ''

// Extract the main Vite module script (type="module" crossorigin)
const moduleScriptMatch = distHtml.match(/<script[^>]*type="module"[^>]*>([\s\S]*?)<\/script>/)
const moduleScript = moduleScriptMatch ? moduleScriptMatch[1].trim() : ''

// Extract style content
const styleMatch = distHtml.match(/<style[^>]*>([\s\S]*?)<\/style>/)
const styleContent = styleMatch ? styleMatch[1].trim() : ''

// Write App.html — theme script in <head> (blocks paint), module script at body end
const appHtml = `<!DOCTYPE html>
<html lang="en">
  <head>
    <base target="_top">
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>DeskDash Classroom Dashboard</title>
    ${styleContent ? `<style>${styleContent}</style>` : ''}
    ${themeScript ? `<script>${themeScript}<\/script>` : ''}
  </head>
  <body>
    <div id="root"></div>
    ${moduleScript ? `<script>${moduleScript}<\/script>` : ''}
  </body>
</html>
`
writeFileSync(join(projectRoot, 'App.html'), appHtml, 'utf-8')
console.log(`Wrote App.html (${appHtml.length} bytes)`)

// Copy code.gs if it exists in the build context
console.log('Build complete!')
