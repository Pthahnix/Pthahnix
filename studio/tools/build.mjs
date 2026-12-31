import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const text = name => readFile(name, 'utf8')
const scroll = process.argv.includes('--future')
const entry = scroll ? 'future/main' : 'app'
const template = scroll ? 'future/page' : 'page'
const output = scroll ? 'future-work.html' : 'index.html'
const fonts = [
  ['Atlas', '@fontsource/archivo-black', '400'],
  ['Poster', '@fontsource/anton', '400'],
  ['Bodoni', '@fontsource-variable/bodoni-moda', 'wght', '400 900'],
  ['Space', '@fontsource-variable/space-grotesk', 'wght', '300 700'],
  ['Mono', '@fontsource/ibm-plex-mono', '500', '500'],
]
let fontCSS = ''
let credits = 'Three.js\n' + await text('node_modules/three/LICENSE')
for (const [alias, dir, cut, weight = cut] of fonts) {
  if (scroll && alias === 'Poster') continue
  const family = dir.split('/')[1]
  const path = 'node_modules/' + dir
  const bytes = await readFile(path + '/files/' + family + '-latin-' + cut + '-normal.woff2')
  fontCSS += '@font-face{font-family:' + alias + ';font-weight:' + weight +
    ';src:url(data:font/woff2;base64,' + bytes.toString('base64') + ') format("woff2")}\n'
  if (scroll && alias === 'Bodoni') {
    const italic = await readFile(path + '/files/' + family + '-latin-' + cut + '-italic.woff2')
    fontCSS += '@font-face{font-family:Bodoni;font-style:italic;font-weight:' + weight +
      ';src:url(data:font/woff2;base64,' + italic.toString('base64') + ') format("woff2")}\n'
  }
  credits += '\n\n' + family + '\n' + await text(path + '/LICENSE')
}
const bundle = await build({
  entryPoints: ['src/' + entry + '.js'], platform: 'browser', target: 'es2022',
  bundle: true, format: 'iife', minify: true, write: false, legalComments: 'none',
})
// One file, including the renderer and the exact typefaces used in the animation.
const html = (await text('src/' + template + '.html'))
  .replace('/* styles */', () => fontCSS)
  .replace('/* layout */', await text('src/' + template + '.css'))
  .replace('/* script */', () => bundle.outputFiles[0].text
    .replace(/[ \t]+$/gm, '').replaceAll('</script', '<\\/script'))
  .replace('<!-- licenses -->', () => '<!--\n' + credits.replaceAll('-->', '-- >') + '\n-->')
await writeFile(output, html)
console.log('studio/' + output + '  ' + (Buffer.byteLength(html) / 1024).toFixed(0) + ' KiB')
