import { readFileSync, writeFileSync } from 'node:fs'
const html = readFileSync('dist/index.html', 'utf8')
const embed = (path) => readFileSync('dist' + path, 'utf8')
const page = html
  .replace(
    /<script type="module" crossorigin src="([^"]+)"><\/script>/,
    (_, path) => '<script type="module">' + embed(path) + '</script>',
  )
  .replace(
    /<link rel="stylesheet" crossorigin href="([^"]+)">/,
    (_, path) => '<style>' + embed(path) + '</style>',
  )
if (page === html || page.includes('="/assets/'))
  throw Error('Nie udało się osadzić zasobów')
writeFileSync('dist/SAM-Paint.html', page)
