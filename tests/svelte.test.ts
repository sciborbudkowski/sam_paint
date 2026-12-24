import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { compile } from 'svelte/compiler'

const src = new URL('../src/', import.meta.url)
for (const filename of readdirSync(src).filter((file) =>
  file.endsWith('.svelte'),
)) {
  test(`${filename} uses runes without deprecated syntax`, () => {
    const source = readFileSync(new URL(filename, src), 'utf8')
    const { metadata, warnings } = compile(source, { filename, dev: true })
    assert.equal(metadata.runes, true)
    const deprecated = warnings.filter((w) => w.code.includes('deprecated'))
    assert.deepEqual(
      deprecated.map((w) => w.toString()),
      [],
    )
  })
}
